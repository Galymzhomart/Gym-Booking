-- 05_trainer_absence.sql (Ruslan). "Trainer did not come" + replacement session.
-- Run as postgres AFTER 04_nearest_and_progress.sql and the password-reset migration. Safe to re-run.
--
-- What it adds
--   1. Booking status 'Trainer-absent'. It is NOT 'No-show' (the member did not miss anything) and NOT
--      'Attended' (so the weekly progress does not count it).
--   2. Table trainer_absence_claims: one claim per booking (Pending -> Confirmed | Rejected) and a link to
--      the replacement booking, so one confirmed claim gives exactly one replacement.
--   3. Three SECURITY DEFINER functions. All checks and writes of a claim run inside PostgreSQL:
--        app_claim_create(member_id, booking_id)               -> 'ok' | not_found | not_confirmed | not_started | expired | exists
--        app_claim_review(user_id, claim_id, 'confirm'|'reject') -> confirmed | rejected | forbidden | not_found | already_reviewed | booking_changed | bad_decision
--        app_claim_replace(member_id, claim_id, session_id)    -> (status, booking_id)
--      The replacement INSERT fires the usual booking triggers (membership, overlap, trainer active, one
--      booking per session). If it fails, the whole call is rolled back and the claim stays unused.
--   4. The two existing trigger functions that must know the new status are re-created with the same body
--      plus the new status (check_status_transition, check_member_overlap).
-- Rights for gym_app are in permissions_trainer_absence.sql (run it after permissions.sql).

BEGIN;

-- 1. New status -------------------------------------------------------------------------------------
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_status_check;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_status_check
    CHECK (status::text = ANY (ARRAY['Confirmed','Cancelled','Attended','No-show','Trainer-absent']::text[]));

-- 2. Claims table -------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.trainer_absence_claims (
    claim_id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    booking_id             varchar(20) NOT NULL UNIQUE REFERENCES public.bookings(booking_id),
    member_id              varchar(20) NOT NULL REFERENCES public.members(member_id),
    status                 varchar(20) NOT NULL DEFAULT 'Pending'
                               CHECK (status IN ('Pending', 'Confirmed', 'Rejected')),
    created_at             timestamptz NOT NULL DEFAULT now(),
    reviewed_at            timestamptz,
    reviewed_by            integer REFERENCES public.app_users(user_id),
    replacement_booking_id varchar(20) UNIQUE REFERENCES public.bookings(booking_id),
    replacement_at         timestamptz,
    CONSTRAINT claim_review_consistent CHECK ((status = 'Pending') = (reviewed_at IS NULL)),
    CONSTRAINT claim_replacement_needs_confirm CHECK (replacement_booking_id IS NULL OR status = 'Confirmed')
);
CREATE INDEX IF NOT EXISTS trainer_absence_claims_member_idx ON public.trainer_absence_claims (member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS trainer_absence_claims_pending_idx ON public.trainer_absence_claims (created_at) WHERE status = 'Pending';

-- 3. Trigger functions that must know 'Trainer-absent' ---------------------------------------------
CREATE OR REPLACE FUNCTION public.check_status_transition() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    sess sessions%ROWTYPE;
BEGIN
    IF OLD.status = NEW.status THEN
        RETURN NEW;
    END IF;

    IF OLD.status <> 'Confirmed' THEN
        RAISE EXCEPTION 'Status transition % -> % is not allowed', OLD.status, NEW.status;
    END IF;

    SELECT * INTO sess FROM sessions WHERE session_id = NEW.session_id;

    IF NEW.status = 'Cancelled' THEN
        IF sess.start_time <= CURRENT_TIMESTAMP THEN
            RAISE EXCEPTION 'Cannot cancel: the session has already started';
        END IF;
    ELSIF NEW.status IN ('Attended', 'No-show') THEN
        IF sess.end_time > CURRENT_TIMESTAMP THEN
            RAISE EXCEPTION 'Cannot set %: the session has not ended yet', NEW.status;
        END IF;
    ELSIF NEW.status = 'Trainer-absent' THEN
        IF sess.start_time > CURRENT_TIMESTAMP THEN
            RAISE EXCEPTION 'Cannot set Trainer-absent: the session has not started yet';
        END IF;
        -- Only a confirmed claim can lead here (checked in the database, not only in the application).
        IF NOT EXISTS (SELECT 1 FROM trainer_absence_claims c
                        WHERE c.booking_id = NEW.booking_id AND c.status = 'Confirmed') THEN
            RAISE EXCEPTION 'Cannot set Trainer-absent: no confirmed trainer-absence claim';
        END IF;
    ELSE
        RAISE EXCEPTION 'Status transition % -> % is not allowed', OLD.status, NEW.status;
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_status_transition() FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.check_member_overlap() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    new_range tstzrange;
BEGIN
    IF NEW.status IN ('Cancelled', 'Trainer-absent') THEN
        RETURN NEW;
    END IF;

    SELECT tstzrange(s.start_time, s.end_time, '[)')
    INTO new_range
    FROM sessions s
    WHERE s.session_id = NEW.session_id;

    IF new_range IS NULL THEN
        RETURN NEW;  -- unknown session: the foreign key will reject it
    END IF;

    PERFORM pg_advisory_xact_lock(hashtext('member_overlap:' || NEW.member_id));

    IF EXISTS (
        SELECT 1
        FROM bookings b
        JOIN sessions s ON s.session_id = b.session_id
        WHERE b.member_id = NEW.member_id
          AND b.booking_id <> NEW.booking_id
          AND b.status NOT IN ('Cancelled', 'Trainer-absent')      -- the session the trainer skipped does not block the replacement
          AND tstzrange(s.start_time, s.end_time, '[)') && new_range
    ) THEN
        RAISE EXCEPTION 'Member already has a booking that overlaps in time';
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_member_overlap() FROM PUBLIC;

-- 4. Application functions --------------------------------------------------------------------------
-- 4a. The member reports that the trainer did not come.
CREATE OR REPLACE FUNCTION public.app_claim_create(p_member_id text, p_booking_id text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    b bookings%ROWTYPE;
    s sessions%ROWTYPE;
BEGIN
    SELECT * INTO b FROM bookings
     WHERE booking_id = p_booking_id AND member_id = p_member_id
       FOR UPDATE;                                    -- two quick clicks cannot make two claims
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    IF b.status <> 'Confirmed' THEN RETURN 'not_confirmed'; END IF;

    SELECT * INTO s FROM sessions WHERE session_id = b.session_id;
    IF s.start_time > now() THEN RETURN 'not_started'; END IF;
    IF now() > s.end_time + interval '24 hours' THEN RETURN 'expired'; END IF;
    IF EXISTS (SELECT 1 FROM trainer_absence_claims WHERE booking_id = b.booking_id) THEN RETURN 'exists'; END IF;

    INSERT INTO trainer_absence_claims (booking_id, member_id) VALUES (b.booking_id, b.member_id);
    RETURN 'ok';
END;
$$;

-- 4b. Reception confirms or rejects. Confirm: the booking becomes 'Trainer-absent'.
CREATE OR REPLACE FUNCTION public.app_claim_review(p_user_id integer, p_claim_id bigint, p_decision text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    c trainer_absence_claims%ROWTYPE;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM app_users WHERE user_id = p_user_id AND role = 'Reception' AND is_active) THEN
        RETURN 'forbidden';
    END IF;
    IF p_decision NOT IN ('confirm', 'reject') THEN RETURN 'bad_decision'; END IF;

    SELECT * INTO c FROM trainer_absence_claims WHERE claim_id = p_claim_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    IF c.status <> 'Pending' THEN RETURN 'already_reviewed'; END IF;

    IF p_decision = 'confirm' THEN
        PERFORM 1 FROM bookings WHERE booking_id = c.booking_id AND status = 'Confirmed' FOR UPDATE;
        IF NOT FOUND THEN RETURN 'booking_changed'; END IF;      -- e.g. reception marked it in the meantime
        UPDATE trainer_absence_claims                              -- first the claim: the booking trigger looks for it
           SET status = 'Confirmed', reviewed_at = now(), reviewed_by = p_user_id
         WHERE claim_id = c.claim_id;
        UPDATE bookings SET status = 'Trainer-absent' WHERE booking_id = c.booking_id;
        RETURN 'confirmed';
    END IF;

    UPDATE trainer_absence_claims
       SET status = 'Rejected', reviewed_at = now(), reviewed_by = p_user_id
     WHERE claim_id = c.claim_id;
    RETURN 'rejected';
END;
$$;

-- 4c. The member picks a replacement session. One confirmed claim = one replacement; the right is spent only
--     after the INSERT succeeds (if the slot was just taken, the exception rolls everything back).
CREATE OR REPLACE FUNCTION public.app_claim_replace(p_member_id text, p_claim_id bigint, p_session_id text)
    RETURNS TABLE (status text, booking_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    c trainer_absence_claims%ROWTYPE;
    new_id text;
BEGIN
    SELECT * INTO c FROM trainer_absence_claims
     WHERE claim_id = p_claim_id AND member_id = p_member_id
       FOR UPDATE;
    IF NOT FOUND THEN RETURN QUERY SELECT 'not_found'::text, NULL::text; RETURN; END IF;
    IF c.status <> 'Confirmed' THEN RETURN QUERY SELECT 'not_confirmed'::text, NULL::text; RETURN; END IF;
    IF c.replacement_booking_id IS NOT NULL THEN RETURN QUERY SELECT 'already_used'::text, NULL::text; RETURN; END IF;

    INSERT INTO bookings (member_id, session_id) VALUES (p_member_id, p_session_id)
    RETURNING bookings.booking_id INTO new_id;

    UPDATE trainer_absence_claims
       SET replacement_booking_id = new_id, replacement_at = now()
     WHERE claim_id = c.claim_id;

    RETURN QUERY SELECT 'ok'::text, new_id;
END;
$$;

-- Functions are created executable by PUBLIC. Remove that here, grants are in permissions_trainer_absence.sql.
REVOKE ALL ON FUNCTION public.app_claim_create(text, text)            FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_claim_review(integer, bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_claim_replace(text, bigint, text)   FROM PUBLIC;
REVOKE ALL ON TABLE public.trainer_absence_claims FROM PUBLIC;

COMMIT;
