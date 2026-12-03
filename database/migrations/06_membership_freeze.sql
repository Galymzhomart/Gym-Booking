-- 06_membership_freeze.sql (Ruslan). Membership freeze.
-- Run as postgres AFTER 05_trainer_absence.sql. Safe to re-run.
-- Rights for gym_app: permissions_membership_freeze.sql (run it after permissions.sql and this file).
--
-- Rules (all of them are checked inside PostgreSQL, the server only passes the dates):
--   1. Only an active membership can be frozen (status Active and not expired). Otherwise 'not_active' / 'expired'.
--   2. The end date is not earlier than the start date, both dates belong to the period (inclusive),
--      the start date is not in the past (Asia/Almaty) and the period ends inside the current membership term.
--   3. If the member has a Confirmed booking inside the period, the freeze is refused ('has_bookings'),
--      the bookings are returned in `conflicts`. Nothing is cancelled automatically.
--   4. After the freeze is saved, a booking for a session whose date is inside the period is refused by the
--      booking trigger (validate_booking), also for the replacement of a missed session.
--   5. The freeze is saved once and the membership_expiry is moved by the number of frozen days in the same
--      transaction. A repeated request for the same period ('exists') or a period that overlaps an existing one
--      ('overlap') does not extend anything. The exclusion constraint is a second guard under the function.
--   6. After the period ends nothing special is needed: the usual rules (active status, expiry, free slot) apply.
--
-- What it adds
--   * table membership_freezes (one row = one freeze, with old and new expiry date for reports and for Shokan's calculation)
--   * function app_membership_freeze(member_id, start, end, apply) -> one row (status, freeze_id, period_start, period_end,
--       frozen_days, old_expiry, new_expiry, conflicts). apply = false only checks and shows the new date ('preview').
--   * validate_booking() with one more check: the session date is not inside a freeze period
--   * app_trainer_slots_for_member() with reason 'membership_frozen' (nearest-session search skips frozen dates)

BEGIN;

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public;

-- 1. Table ------------------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.membership_freezes (
    freeze_id    bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id    varchar(20) NOT NULL REFERENCES public.members(member_id),
    start_date   date        NOT NULL,
    end_date     date        NOT NULL,
    frozen_days  integer     NOT NULL,
    old_expiry   date        NOT NULL,
    new_expiry   date        NOT NULL,
    created_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT freeze_dates_order  CHECK (end_date >= start_date),
    CONSTRAINT freeze_days_match   CHECK (frozen_days = end_date - start_date + 1),
    CONSTRAINT freeze_expiry_match CHECK (new_expiry = old_expiry + frozen_days),
    -- one day cannot be frozen (and so added to the term) twice
    CONSTRAINT freeze_no_overlap   EXCLUDE USING gist (member_id WITH =, daterange(start_date, end_date, '[]') WITH &&)
);
CREATE INDEX IF NOT EXISTS membership_freezes_member_idx ON public.membership_freezes (member_id, start_date DESC);
REVOKE ALL ON TABLE public.membership_freezes FROM PUBLIC;

-- 2. Booking trigger: the session date must not be inside a freeze --------------------------------------
-- Same body as in 04/migration_delta.sql plus one check. Triggers and grants stay as they are.
CREATE OR REPLACE FUNCTION public.validate_booking() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    selected_member members%ROWTYPE;
    selected_session sessions%ROWTYPE;
BEGIN
    -- Отмена и закрытие брони не требуют нового абонемента.
    IF NEW.status <> 'Confirmed' THEN
        RETURN NEW;
    END IF;

    SELECT * INTO selected_member FROM members WHERE member_id = NEW.member_id FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Member does not exist';
    END IF;

    SELECT * INTO selected_session FROM sessions WHERE session_id = NEW.session_id FOR SHARE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Session does not exist';
    END IF;

    IF selected_member.membership_status <> 'Active' THEN
        RAISE EXCEPTION 'Membership must be active';
    END IF;

    IF selected_member.membership_expiry < (selected_session.start_time AT TIME ZONE 'Asia/Almaty')::DATE THEN
        RAISE EXCEPTION 'Membership expires before the session date';
    END IF;

    -- Freeze: the FOR SHARE lock on members above waits for a freeze that is being saved, so this check sees it.
    IF EXISTS (SELECT 1 FROM membership_freezes f
                WHERE f.member_id = NEW.member_id
                  AND (selected_session.start_time AT TIME ZONE 'Asia/Almaty')::DATE BETWEEN f.start_date AND f.end_date) THEN
        RAISE EXCEPTION 'Membership is frozen on the session date';
    END IF;

    IF selected_session.start_time <= CURRENT_TIMESTAMP THEN
        RAISE EXCEPTION 'Cannot book a session in the past';
    END IF;

    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.validate_booking() FROM PUBLIC;

-- 3. Nearest-session search skips frozen dates ---------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_trainer_slots_for_member(p_member_id text, p_session_id text)
RETURNS TABLE (session_id text, trainer_id text, trainer_name text, start_time timestamptz,
               end_time timestamptz, location text, reason text)
LANGUAGE sql
STABLE
SET search_path = public, pg_catalog
AS $$
    SELECT c.session_id::text, c.trainer_id::text, t.full_name::text, c.start_time, c.end_time, c.location::text,
           CASE
             WHEN m.membership_status <> 'Active'
                  THEN 'membership_inactive'
             WHEN m.membership_expiry < (c.start_time AT TIME ZONE 'Asia/Almaty')::date
                  THEN 'membership_expires'
             WHEN EXISTS (SELECT 1 FROM public.membership_freezes f
                           WHERE f.member_id = m.member_id
                             AND (c.start_time AT TIME ZONE 'Asia/Almaty')::date BETWEEN f.start_date AND f.end_date)
                  THEN 'membership_frozen'
             WHEN EXISTS (SELECT 1 FROM public.bookings b
                           WHERE b.session_id = c.session_id AND b.status <> 'Cancelled')
                  THEN 'booked'
             WHEN EXISTS (SELECT 1 FROM public.bookings mb
                            JOIN public.sessions o ON o.session_id = mb.session_id
                           WHERE mb.member_id = m.member_id AND mb.status <> 'Cancelled'
                             AND tstzrange(o.start_time, o.end_time, '[)')
                              && tstzrange(c.start_time, c.end_time, '[)'))
                  THEN 'overlaps_own_booking'
             ELSE 'ok'
           END AS reason
    FROM public.sessions ref
    JOIN public.sessions c ON c.trainer_id = ref.trainer_id
                          AND c.session_id <> ref.session_id
                          AND c.start_time > greatest(ref.start_time, now())
    JOIN public.trainers t ON t.trainer_id = c.trainer_id AND t.is_active
    JOIN public.members  m ON m.member_id = p_member_id
    WHERE ref.session_id = p_session_id
    ORDER BY c.start_time, c.session_id
$$;
REVOKE ALL ON FUNCTION public.app_trainer_slots_for_member(text, text) FROM PUBLIC;

-- 4. The freeze ------------------------------------------------------------------------------------------
-- Result `status`:
--   ok            saved (apply = true)
--   preview       all rules passed, nothing saved (apply = false)
--   not_found     no such member
--   not_active    membership status is not Active (no membership / suspended)
--   expired       membership term has ended
--   bad_range     a date is missing or the end date is before the start date
--   in_past       the start date is before today (Asia/Almaty)
--   beyond_expiry the period ends after the current membership end date
--   exists        exactly this period is already frozen (a repeated request, nothing is added)
--   overlap       the period overlaps another freeze (the common days would be added twice)
--   has_bookings  there are Confirmed bookings inside the period; they are listed in `conflicts`
CREATE OR REPLACE FUNCTION public.app_membership_freeze(p_member_id text, p_start date, p_end date, p_apply boolean DEFAULT true)
RETURNS TABLE (status text, freeze_id bigint, period_start date, period_end date, frozen_days integer,
               old_expiry date, new_expiry date, conflicts jsonb)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'public', 'pg_catalog'
AS $$
#variable_conflict use_column
DECLARE
    m        members%ROWTYPE;
    today    date := (now() AT TIME ZONE 'Asia/Almaty')::date;
    days     integer;
    bad      jsonb;
    new_id   bigint;
BEGIN
    -- The member row is locked until the end of the transaction: two quick clicks, or a freeze and a booking
    -- of the same member, are processed one after another.
    SELECT * INTO m FROM members WHERE member_id = p_member_id FOR UPDATE;
    IF NOT FOUND THEN
        RETURN QUERY SELECT 'not_found'::text, NULL::bigint, p_start, p_end, NULL::integer, NULL::date, NULL::date, NULL::jsonb;
        RETURN;
    END IF;

    days := CASE WHEN p_start IS NULL OR p_end IS NULL THEN NULL ELSE p_end - p_start + 1 END;

    IF m.membership_status <> 'Active' THEN
        RETURN QUERY SELECT 'not_active'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;
    IF m.membership_expiry < today THEN
        RETURN QUERY SELECT 'expired'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;
    IF p_start IS NULL OR p_end IS NULL OR p_end < p_start THEN
        RETURN QUERY SELECT 'bad_range'::text, NULL::bigint, p_start, p_end, NULL::integer, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;
    IF p_start < today THEN
        RETURN QUERY SELECT 'in_past'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;
    IF p_end > m.membership_expiry THEN
        RETURN QUERY SELECT 'beyond_expiry'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;

    IF EXISTS (SELECT 1 FROM membership_freezes f
                WHERE f.member_id = m.member_id AND f.start_date = p_start AND f.end_date = p_end) THEN
        RETURN QUERY SELECT 'exists'::text, f.freeze_id, f.start_date, f.end_date, f.frozen_days, f.old_expiry, f.new_expiry, NULL::jsonb
                       FROM membership_freezes f
                      WHERE f.member_id = m.member_id AND f.start_date = p_start AND f.end_date = p_end;
        RETURN;
    END IF;
    IF EXISTS (SELECT 1 FROM membership_freezes f
                WHERE f.member_id = m.member_id AND daterange(f.start_date, f.end_date, '[]') && daterange(p_start, p_end, '[]')) THEN
        RETURN QUERY SELECT 'overlap'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, NULL::jsonb;
        RETURN;
    END IF;

    -- Active bookings inside the period (a session that has already ended and only waits for the reception mark does not count).
    SELECT jsonb_agg(jsonb_build_object('booking_id', b.booking_id, 'session_id', b.session_id,
                                        'start_time', s.start_time, 'end_time', s.end_time) ORDER BY s.start_time)
      INTO bad
      FROM bookings b
      JOIN sessions s ON s.session_id = b.session_id
     WHERE b.member_id = m.member_id
       AND b.status = 'Confirmed'
       AND s.end_time > now()
       AND (s.start_time AT TIME ZONE 'Asia/Almaty')::date BETWEEN p_start AND p_end;
    IF bad IS NOT NULL THEN
        RETURN QUERY SELECT 'has_bookings'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, NULL::date, bad;
        RETURN;
    END IF;

    IF NOT p_apply THEN
        RETURN QUERY SELECT 'preview'::text, NULL::bigint, p_start, p_end, days, m.membership_expiry, m.membership_expiry + days, NULL::jsonb;
        RETURN;
    END IF;

    INSERT INTO membership_freezes (member_id, start_date, end_date, frozen_days, old_expiry, new_expiry)
    VALUES (m.member_id, p_start, p_end, days, m.membership_expiry, m.membership_expiry + days)
    RETURNING freeze_id INTO new_id;

    UPDATE members SET membership_expiry = m.membership_expiry + days WHERE member_id = m.member_id;

    RETURN QUERY SELECT 'ok'::text, new_id, p_start, p_end, days, m.membership_expiry, m.membership_expiry + days, NULL::jsonb;
END;
$$;
REVOKE ALL ON FUNCTION public.app_membership_freeze(text, date, date, boolean) FROM PUBLIC;

COMMIT;
