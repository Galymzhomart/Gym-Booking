-- 09_admin_panel.sql (Ruslan). Admin panel: role Admin + CRUD of trainers and sessions.
-- Run as postgres AFTER 08_week14_integration_fixes.sql. Safe to re-run.
-- Rights for gym_app: permissions_admin_panel.sql (run it after permissions.sql and this file).
--
-- Design (same pattern as app_claim_review in 05_trainer_absence.sql):
--   * gym_app gets NO INSERT/UPDATE/DELETE on trainers or sessions. It can only EXECUTE the app_admin_* functions.
--   * Every function is SECURITY DEFINER and checks IN THE DATABASE that p_user_id is an active Admin.
--     So even if a route forgot requireRole("Admin"), a Member or Reception user would get 'forbidden'.
--   * Every function returns a status text. The server only translates it to an HTTP code and a message.
--   * Booking history is protected: a session that has any booking row cannot be deleted, a session that has a
--     non-cancelled booking cannot be changed. A trainer that has sessions cannot be deleted (deactivate instead).
--
-- Statuses
--   ok | forbidden | not_found | bad_input | trainer_not_found | trainer_inactive | bad_range | in_past
--   has_sessions | has_bookings | overlap

BEGIN;

-- 1. Role Admin in app_users --------------------------------------------------------------------------------
ALTER TABLE public.app_users DROP CONSTRAINT IF EXISTS app_users_role_check;
ALTER TABLE public.app_users ADD CONSTRAINT app_users_role_check CHECK (role IN ('Member', 'Reception', 'Admin'));
ALTER TABLE public.app_users DROP CONSTRAINT IF EXISTS app_users_role_member;
ALTER TABLE public.app_users ADD CONSTRAINT app_users_role_member CHECK (
    (role = 'Member' AND member_id IS NOT NULL) OR
    (role IN ('Reception', 'Admin') AND member_id IS NULL));

-- 2. Id generators (trainer_id and session_id are text keys like T-201 / S-201) -----------------------------
CREATE SEQUENCE IF NOT EXISTS public.admin_trainer_id_seq START WITH 7001;
CREATE SEQUENCE IF NOT EXISTS public.admin_session_id_seq START WITH 7001;

-- 3. Is this user an active Admin? --------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_is_admin(p_user_id integer) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
    SELECT EXISTS (SELECT 1 FROM app_users WHERE user_id = p_user_id AND role = 'Admin' AND is_active);
$$;
REVOKE ALL ON FUNCTION public.app_is_admin(integer) FROM PUBLIC;

-- 4. READ ---------------------------------------------------------------------------------------------------
-- Trainers with the number of their sessions and of upcoming sessions.
CREATE OR REPLACE FUNCTION public.app_admin_trainers(p_user_id integer)
RETURNS TABLE (trainer_id text, full_name text, specialization text, is_active boolean, sessions_total bigint, sessions_upcoming bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RAISE EXCEPTION 'permission denied: admin only' USING ERRCODE = '42501'; END IF;
    RETURN QUERY
    SELECT t.trainer_id::text, t.full_name::text, t.specialization::text, t.is_active,
           count(s.session_id), count(s.session_id) FILTER (WHERE s.start_time > now())
      FROM trainers t
      LEFT JOIN sessions s ON s.trainer_id = t.trainer_id
     GROUP BY t.trainer_id, t.full_name, t.specialization, t.is_active
     ORDER BY t.trainer_id;
END;
$$;

-- Sessions with the trainer name, a local (Asia/Almaty) start/end for the edit form and the booking count.
CREATE OR REPLACE FUNCTION public.app_admin_sessions(p_user_id integer)
RETURNS TABLE (session_id text, trainer_id text, trainer_name text, start_time timestamptz, end_time timestamptz,
               start_local text, end_local text, location text, bookings_active bigint, bookings_total bigint)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RAISE EXCEPTION 'permission denied: admin only' USING ERRCODE = '42501'; END IF;
    RETURN QUERY
    SELECT s.session_id::text, s.trainer_id::text, t.full_name::text, s.start_time, s.end_time,
           to_char(s.start_time AT TIME ZONE 'Asia/Almaty', 'YYYY-MM-DD"T"HH24:MI'),
           to_char(s.end_time   AT TIME ZONE 'Asia/Almaty', 'YYYY-MM-DD"T"HH24:MI'),
           s.location::text,
           count(b.booking_id) FILTER (WHERE b.status <> 'Cancelled'),
           count(b.booking_id)
      FROM sessions s
      JOIN trainers t ON t.trainer_id = s.trainer_id
      LEFT JOIN bookings b ON b.session_id = s.session_id
     GROUP BY s.session_id, s.trainer_id, t.full_name, s.start_time, s.end_time, s.location
     ORDER BY s.start_time DESC, s.session_id
     LIMIT 300;
END;
$$;

-- 5. TRAINERS: create / update / delete ----------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.app_admin_trainer_create(p_user_id integer, p_full_name text, p_specialization text)
RETURNS TABLE (status text, entity_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    new_id text;
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN QUERY SELECT 'forbidden'::text, NULL::text; RETURN; END IF;
    p_full_name := btrim(coalesce(p_full_name, ''));
    p_specialization := btrim(coalesce(p_specialization, ''));
    IF p_full_name = '' OR length(p_full_name) > 100 OR p_specialization = '' OR length(p_specialization) > 100 THEN
        RETURN QUERY SELECT 'bad_input'::text, NULL::text; RETURN;
    END IF;
    LOOP
        new_id := 'T-' || nextval('public.admin_trainer_id_seq');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM trainers WHERE trainer_id = new_id);
    END LOOP;
    INSERT INTO trainers (trainer_id, full_name, specialization, is_active) VALUES (new_id, p_full_name, p_specialization, true);
    RETURN QUERY SELECT 'ok'::text, new_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.app_admin_trainer_update(p_user_id integer, p_trainer_id text, p_full_name text,
                                                           p_specialization text, p_is_active boolean)
RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN 'forbidden'; END IF;
    p_full_name := btrim(coalesce(p_full_name, ''));
    p_specialization := btrim(coalesce(p_specialization, ''));
    IF p_full_name = '' OR length(p_full_name) > 100 OR p_specialization = '' OR length(p_specialization) > 100
       OR p_is_active IS NULL THEN
        RETURN 'bad_input';
    END IF;
    UPDATE trainers SET full_name = p_full_name, specialization = p_specialization, is_active = p_is_active
     WHERE trainer_id = p_trainer_id;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    RETURN 'ok';
END;
$$;

CREATE OR REPLACE FUNCTION public.app_admin_trainer_delete(p_user_id integer, p_trainer_id text)
RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN 'forbidden'; END IF;
    PERFORM 1 FROM trainers WHERE trainer_id = p_trainer_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    -- Sessions (and their bookings) are history. A trainer with sessions is deactivated, not deleted.
    IF EXISTS (SELECT 1 FROM sessions WHERE trainer_id = p_trainer_id) THEN RETURN 'has_sessions'; END IF;
    DELETE FROM trainers WHERE trainer_id = p_trainer_id;
    RETURN 'ok';
EXCEPTION WHEN foreign_key_violation THEN
    RETURN 'has_sessions';
END;
$$;

-- 6. SESSIONS: create / update / delete ----------------------------------------------------------------------
-- p_start / p_end are LOCAL Asia/Almaty times without a zone (as the browser sends them).
CREATE OR REPLACE FUNCTION public.app_admin_session_create(p_user_id integer, p_trainer_id text,
                                                           p_start timestamp, p_end timestamp, p_location text)
RETURNS TABLE (status text, entity_id text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    new_id text;
    t_active boolean;
    s timestamptz;
    e timestamptz;
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN QUERY SELECT 'forbidden'::text, NULL::text; RETURN; END IF;
    p_location := btrim(coalesce(p_location, ''));
    IF p_location = '' OR length(p_location) > 100 OR p_start IS NULL OR p_end IS NULL THEN
        RETURN QUERY SELECT 'bad_input'::text, NULL::text; RETURN;
    END IF;
    s := p_start AT TIME ZONE 'Asia/Almaty';
    e := p_end   AT TIME ZONE 'Asia/Almaty';
    IF e <= s THEN RETURN QUERY SELECT 'bad_range'::text, NULL::text; RETURN; END IF;
    IF s <= now() THEN RETURN QUERY SELECT 'in_past'::text, NULL::text; RETURN; END IF;
    SELECT is_active INTO t_active FROM trainers WHERE trainer_id = p_trainer_id FOR SHARE;
    IF NOT FOUND THEN RETURN QUERY SELECT 'trainer_not_found'::text, NULL::text; RETURN; END IF;
    IF NOT t_active THEN RETURN QUERY SELECT 'trainer_inactive'::text, NULL::text; RETURN; END IF;
    LOOP
        new_id := 'S-' || nextval('public.admin_session_id_seq');
        EXIT WHEN NOT EXISTS (SELECT 1 FROM sessions WHERE session_id = new_id);
    END LOOP;
    INSERT INTO sessions (session_id, trainer_id, start_time, end_time, location) VALUES (new_id, p_trainer_id, s, e, p_location);
    RETURN QUERY SELECT 'ok'::text, new_id;
EXCEPTION WHEN exclusion_violation THEN
    -- no_trainer_time_overlap: the trainer already has a session at this time
    RETURN QUERY SELECT 'overlap'::text, NULL::text;
END;
$$;

CREATE OR REPLACE FUNCTION public.app_admin_session_update(p_user_id integer, p_session_id text, p_trainer_id text,
                                                           p_start timestamp, p_end timestamp, p_location text)
RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
DECLARE
    cur sessions%ROWTYPE;
    t_active boolean;
    s timestamptz;
    e timestamptz;
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN 'forbidden'; END IF;
    p_location := btrim(coalesce(p_location, ''));
    IF p_location = '' OR length(p_location) > 100 OR p_start IS NULL OR p_end IS NULL THEN RETURN 'bad_input'; END IF;
    s := p_start AT TIME ZONE 'Asia/Almaty';
    e := p_end   AT TIME ZONE 'Asia/Almaty';
    IF e <= s THEN RETURN 'bad_range'; END IF;

    -- The row lock makes a booking (validate_booking takes FOR SHARE on the session) wait for the change.
    SELECT * INTO cur FROM sessions WHERE session_id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    IF EXISTS (SELECT 1 FROM bookings WHERE session_id = p_session_id AND status <> 'Cancelled') THEN RETURN 'has_bookings'; END IF;
    IF cur.start_time <= now() THEN RETURN 'in_past'; END IF;       -- a started or finished session is history
    IF s <= now() THEN RETURN 'in_past'; END IF;

    SELECT is_active INTO t_active FROM trainers WHERE trainer_id = p_trainer_id FOR SHARE;
    IF NOT FOUND THEN RETURN 'trainer_not_found'; END IF;
    IF NOT t_active AND p_trainer_id <> cur.trainer_id THEN RETURN 'trainer_inactive'; END IF;

    UPDATE sessions SET trainer_id = p_trainer_id, start_time = s, end_time = e, location = p_location
     WHERE session_id = p_session_id;
    RETURN 'ok';
EXCEPTION WHEN exclusion_violation THEN
    RETURN 'overlap';
END;
$$;

CREATE OR REPLACE FUNCTION public.app_admin_session_delete(p_user_id integer, p_session_id text)
RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_catalog'
AS $$
BEGIN
    IF NOT app_is_admin(p_user_id) THEN RETURN 'forbidden'; END IF;
    PERFORM 1 FROM sessions WHERE session_id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    -- Any booking row (also Cancelled / Attended) is history and keeps the session.
    IF EXISTS (SELECT 1 FROM bookings WHERE session_id = p_session_id) THEN RETURN 'has_bookings'; END IF;
    DELETE FROM sessions WHERE session_id = p_session_id;
    RETURN 'ok';
EXCEPTION WHEN foreign_key_violation THEN
    RETURN 'has_bookings';
END;
$$;

REVOKE ALL ON FUNCTION public.app_admin_trainers(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_sessions(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_trainer_create(integer, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_trainer_update(integer, text, text, text, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_trainer_delete(integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_session_create(integer, text, timestamp, timestamp, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_session_update(integer, text, text, timestamp, timestamp, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_admin_session_delete(integer, text) FROM PUBLIC;

COMMIT;
