-- verify_admin.sql (Ruslan). Checks the admin panel rules inside PostgreSQL.
-- Run as postgres AFTER 09_admin_panel.sql and permissions_admin_panel.sql, on any copy of the database.
-- Everything runs in one transaction and is rolled back at the end, no data is left. Expected: every row ok = true.
-- In pgAdmin open the Messages tab: it lists every check as PASS/FAIL and the line 'RESULT: N checks, failed: 0'.
BEGIN;
CREATE TEMP TABLE ad_results (n serial, title text, ok boolean, detail text);

DO $t$
DECLARE
    today date := (now() AT TIME ZONE 'Asia/Almaty')::date;
    adm int; rec int; mem int;
    r record;
    st text;
    cnt int;
    tid text; tid2 text; sid text; sid2 text;
    d1 timestamp := (today + 20)::timestamp + time '10:00';
    d2 timestamp := (today + 20)::timestamp + time '11:00';
    longname text := repeat('x', 101);
BEGIN
    -- ---------- fixtures ----------
    INSERT INTO members (member_id, full_name, membership_status, membership_expiry) VALUES ('M-AD1', 'Admin Test Member', 'Active', today + 90);
    INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('adm_t', crypt('Pass#12345', gen_salt('bf', 4)), 'Admin', NULL) RETURNING user_id INTO adm;
    INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('rec_t', crypt('Pass#12345', gen_salt('bf', 4)), 'Reception', NULL) RETURNING user_id INTO rec;
    INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('mem_t', crypt('Pass#12345', gen_salt('bf', 4)), 'Member', 'M-AD1') RETURNING user_id INTO mem;

    -- ---------- role constraint ----------
    BEGIN
        INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('adm_bad', 'x', 'Admin', 'M-AD1');
        INSERT INTO ad_results (title, ok, detail) VALUES ('Admin with a member_id is refused', false, 'inserted');
    EXCEPTION WHEN check_violation THEN
        INSERT INTO ad_results (title, ok, detail) VALUES ('Admin with a member_id is refused', true, 'check_violation');
    END;
    BEGIN
        INSERT INTO app_users (username, password_hash, role, member_id) VALUES ('role_bad', 'x', 'Superuser', NULL);
        INSERT INTO ad_results (title, ok, detail) VALUES ('unknown role is refused', false, 'inserted');
    EXCEPTION WHEN check_violation THEN
        INSERT INTO ad_results (title, ok, detail) VALUES ('unknown role is refused', true, 'check_violation');
    END;

    -- ---------- only an active Admin can use the functions ----------
    INSERT INTO ad_results (title, ok, detail) VALUES ('app_is_admin: Admin true, Reception false, Member false, unknown false',
        app_is_admin(adm) AND NOT app_is_admin(rec) AND NOT app_is_admin(mem) AND NOT app_is_admin(-1), '');
    SELECT status INTO st FROM app_admin_trainer_create(rec, 'Hack Trainer', 'Hack');
    INSERT INTO ad_results (title, ok, detail) VALUES ('Reception cannot create a trainer (forbidden)', st = 'forbidden', st);
    SELECT status INTO st FROM app_admin_trainer_create(mem, 'Hack Trainer', 'Hack');
    INSERT INTO ad_results (title, ok, detail) VALUES ('Member cannot create a trainer (forbidden)', st = 'forbidden', st);
    SELECT count(*) INTO cnt FROM trainers WHERE full_name = 'Hack Trainer';
    INSERT INTO ad_results (title, ok, detail) VALUES ('nothing was inserted by a non-admin', cnt = 0, cnt::text);
    BEGIN
        PERFORM * FROM app_admin_trainers(rec);
        INSERT INTO ad_results (title, ok, detail) VALUES ('Reception cannot read the admin list (error 42501)', false, 'no error');
    EXCEPTION WHEN insufficient_privilege THEN
        INSERT INTO ad_results (title, ok, detail) VALUES ('Reception cannot read the admin list (error 42501)', true, 'insufficient_privilege');
    END;
    INSERT INTO ad_results (title, ok, detail) VALUES ('Member: update / delete trainer and session are forbidden',
        app_admin_trainer_update(mem, 'T-001', 'A', 'B', true) = 'forbidden'
        AND app_admin_trainer_delete(mem, 'T-001') = 'forbidden'
        AND app_admin_session_update(mem, 'S-001', 'T-001', d1, d2, 'X') = 'forbidden'
        AND app_admin_session_delete(mem, 'S-001') = 'forbidden', '');
    UPDATE app_users SET is_active = false WHERE user_id = adm;
    SELECT status INTO st FROM app_admin_trainer_create(adm, 'Inactive Admin Trainer', 'Test');
    INSERT INTO ad_results (title, ok, detail) VALUES ('a deactivated Admin account is forbidden', st = 'forbidden', st);
    UPDATE app_users SET is_active = true WHERE user_id = adm;

    -- ---------- trainers: create / read / update / delete ----------
    SELECT * INTO r FROM app_admin_trainer_create(adm, '  Admin Test Trainer  ', 'Pilates');
    tid := r.entity_id;
    INSERT INTO ad_results (title, ok, detail) VALUES ('create trainer: ok, id T-..., trimmed name, active',
        r.status = 'ok' AND tid LIKE 'T-%' AND EXISTS (SELECT 1 FROM trainers WHERE trainer_id = tid AND full_name = 'Admin Test Trainer' AND specialization = 'Pilates' AND is_active), coalesce(tid, ''));
    SELECT status INTO st FROM app_admin_trainer_create(adm, '   ', 'Pilates');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create trainer: empty name is bad_input', st = 'bad_input', st);
    SELECT status INTO st FROM app_admin_trainer_create(adm, longname, 'Pilates');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create trainer: name over 100 characters is bad_input', st = 'bad_input', st);
    SELECT status INTO st FROM app_admin_trainer_create(adm, 'No Spec', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create trainer: empty specialization is bad_input', st = 'bad_input', st);
    SELECT count(*) INTO cnt FROM app_admin_trainers(adm) WHERE trainer_id = tid AND sessions_total = 0;
    INSERT INTO ad_results (title, ok, detail) VALUES ('read trainers: the new trainer is listed with 0 sessions', cnt = 1, cnt::text);
    st := app_admin_trainer_update(adm, tid, 'Admin Test Trainer 2', 'Yoga', false);
    INSERT INTO ad_results (title, ok, detail) VALUES ('update trainer: ok and values saved (inactive)',
        st = 'ok' AND EXISTS (SELECT 1 FROM trainers WHERE trainer_id = tid AND full_name = 'Admin Test Trainer 2' AND specialization = 'Yoga' AND NOT is_active), st);
    INSERT INTO ad_results (title, ok, detail) VALUES ('update trainer: unknown id is not_found, empty name is bad_input, null flag is bad_input',
        app_admin_trainer_update(adm, 'T-NOPE', 'A', 'B', true) = 'not_found'
        AND app_admin_trainer_update(adm, tid, '', 'B', true) = 'bad_input'
        AND app_admin_trainer_update(adm, tid, 'A', 'B', NULL) = 'bad_input', '');
    st := app_admin_trainer_delete(adm, tid);
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete trainer without sessions: ok and the row is gone',
        st = 'ok' AND NOT EXISTS (SELECT 1 FROM trainers WHERE trainer_id = tid), st);
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete trainer: unknown id is not_found', app_admin_trainer_delete(adm, tid) = 'not_found', '');

    -- ---------- sessions: create ----------
    SELECT * INTO r FROM app_admin_trainer_create(adm, 'Session Trainer', 'Boxing'); tid := r.entity_id;
    SELECT * INTO r FROM app_admin_trainer_create(adm, 'Second Trainer', 'Yoga');    tid2 := r.entity_id;
    SELECT * INTO r FROM app_admin_session_create(adm, tid, d1, d2, 'Admin Hall');
    sid := r.entity_id;
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: ok, id S-..., local Almaty time stored correctly',
        r.status = 'ok' AND sid LIKE 'S-%' AND EXISTS (SELECT 1 FROM sessions WHERE session_id = sid AND trainer_id = tid
            AND (start_time AT TIME ZONE 'Asia/Almaty') = d1 AND (end_time AT TIME ZONE 'Asia/Almaty') = d2 AND location = 'Admin Hall'), coalesce(sid, ''));
    SELECT status INTO st FROM app_admin_session_create(adm, tid, d1 + interval '30 minutes', d2 + interval '30 minutes', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: same trainer, overlapping time is overlap', st = 'overlap', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid, d2, d2 + interval '1 hour', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: adjacent time (end = next start) is allowed', st = 'ok', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid2, d1, d2, 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: another trainer at the same time is allowed', st = 'ok', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid, d2 + interval '3 hours', d1 + interval '3 hours', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: end before start is bad_range', st = 'bad_range', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid, (today - 1)::timestamp + time '10:00', (today - 1)::timestamp + time '11:00', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: start in the past is in_past', st = 'in_past', st);
    SELECT status INTO st FROM app_admin_session_create(adm, 'T-NOPE', d1 + interval '5 hours', d2 + interval '5 hours', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: unknown trainer is trainer_not_found', st = 'trainer_not_found', st);
    UPDATE trainers SET is_active = false WHERE trainer_id = tid2;
    SELECT status INTO st FROM app_admin_session_create(adm, tid2, d1 + interval '6 hours', d2 + interval '6 hours', 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: inactive trainer is trainer_inactive', st = 'trainer_inactive', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid, d1 + interval '7 hours', d2 + interval '7 hours', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: empty location is bad_input', st = 'bad_input', st);
    SELECT status INTO st FROM app_admin_session_create(adm, tid, NULL, d2, 'Admin Hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('create session: missing time is bad_input', st = 'bad_input', st);

    -- ---------- sessions: read, update ----------
    SELECT * INTO r FROM app_admin_sessions(adm) WHERE session_id = sid;
    INSERT INTO ad_results (title, ok, detail) VALUES ('read sessions: local time text and booking counts',
        r.start_local = to_char(d1, 'YYYY-MM-DD"T"HH24:MI') AND r.bookings_active = 0 AND r.trainer_name = 'Session Trainer', coalesce(r.start_local, ''));
    st := app_admin_session_update(adm, sid, tid, d1 + interval '1 day', d2 + interval '1 day', 'Admin Hall 2');
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session: ok and values saved',
        st = 'ok' AND EXISTS (SELECT 1 FROM sessions WHERE session_id = sid AND location = 'Admin Hall 2' AND (start_time AT TIME ZONE 'Asia/Almaty') = d1 + interval '1 day'), st);
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session: bad_range, bad_input, not_found, trainer_not_found',
        app_admin_session_update(adm, sid, tid, d2, d1, 'X') = 'bad_range'
        AND app_admin_session_update(adm, sid, tid, d1, d2, ' ') = 'bad_input'
        AND app_admin_session_update(adm, 'S-NOPE', tid, d1, d2, 'X') = 'not_found'
        AND app_admin_session_update(adm, sid, 'T-NOPE', d1, d2, 'X') = 'trainer_not_found', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session: moving to a past time is in_past',
        app_admin_session_update(adm, sid, tid, (today - 2)::timestamp + time '10:00', (today - 2)::timestamp + time '11:00', 'X') = 'in_past', '');
    SELECT session_id INTO sid2 FROM sessions WHERE trainer_id = tid AND session_id <> sid ORDER BY start_time LIMIT 1;
    st := app_admin_session_update(adm, sid2, tid, d1 + interval '1 day', d2 + interval '1 day', 'X');
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session: overlap with another session of the trainer is overlap', st = 'overlap', st);

    -- ---------- history is protected ----------
    INSERT INTO bookings (member_id, session_id) VALUES ('M-AD1', sid) RETURNING booking_id INTO st;
    INSERT INTO ad_results (title, ok, detail) VALUES ('fixture: a member booked the new session through the normal rules', st IS NOT NULL, coalesce(st, ''));
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session with an active booking is has_bookings',
        app_admin_session_update(adm, sid, tid, d1 + interval '2 days', d2 + interval '2 days', 'X') = 'has_bookings', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete session with an active booking is has_bookings and the row stays',
        app_admin_session_delete(adm, sid) = 'has_bookings' AND EXISTS (SELECT 1 FROM sessions WHERE session_id = sid), '');
    UPDATE bookings SET status = 'Cancelled' WHERE session_id = sid;
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete session with only a Cancelled booking is still has_bookings (history is kept)',
        app_admin_session_delete(adm, sid) = 'has_bookings', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('update session with only a Cancelled booking is allowed',
        app_admin_session_update(adm, sid, tid, d1 + interval '2 days', d2 + interval '2 days', 'Admin Hall 3') = 'ok', '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete trainer with sessions is has_sessions and the trainer stays',
        app_admin_trainer_delete(adm, tid) = 'has_sessions' AND EXISTS (SELECT 1 FROM trainers WHERE trainer_id = tid), '');
    -- a started session is history
    INSERT INTO sessions (session_id, trainer_id, start_time, end_time, location)
    VALUES ('S-ADPAST', tid2, now() - interval '30 minutes', now() + interval '30 minutes', 'Past hall');
    INSERT INTO ad_results (title, ok, detail) VALUES ('update a session that has already started is in_past',
        app_admin_session_update(adm, 'S-ADPAST', tid2, d1 + interval '9 days', d2 + interval '9 days', 'X') = 'in_past', '');

    -- ---------- delete session ----------
    SELECT session_id INTO sid2 FROM sessions WHERE trainer_id = tid2 AND session_id LIKE 'S-7%' ORDER BY start_time LIMIT 1;
    st := app_admin_session_delete(adm, sid2);
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete session without bookings: ok and the row is gone',
        st = 'ok' AND NOT EXISTS (SELECT 1 FROM sessions WHERE session_id = sid2), st);
    INSERT INTO ad_results (title, ok, detail) VALUES ('delete session: unknown id is not_found', app_admin_session_delete(adm, 'S-NOPE') = 'not_found', '');

    -- ---------- booking rules still work for sessions created by the admin ----------
    SELECT session_id INTO sid2 FROM sessions WHERE trainer_id = tid AND session_id <> sid AND start_time > now() ORDER BY start_time LIMIT 1;
    UPDATE trainers SET is_active = false WHERE trainer_id = tid;
    BEGIN
        INSERT INTO bookings (member_id, session_id) VALUES ('M-AD1', sid2);
        INSERT INTO ad_results (title, ok, detail) VALUES ('deactivated trainer: booking is refused by the existing trigger', false, 'inserted');
    EXCEPTION WHEN OTHERS THEN
        INSERT INTO ad_results (title, ok, detail) VALUES ('deactivated trainer: booking is refused by the existing trigger', SQLERRM LIKE '%Trainer is not active%', SQLERRM);
    END;

    -- ---------- the application account has no direct rights ----------
    INSERT INTO ad_results (title, ok, detail) VALUES ('gym_app has no INSERT / UPDATE / DELETE on trainers and sessions',
        NOT has_table_privilege('gym_app', 'public.trainers', 'INSERT') AND NOT has_table_privilege('gym_app', 'public.trainers', 'UPDATE')
        AND NOT has_table_privilege('gym_app', 'public.trainers', 'DELETE') AND NOT has_table_privilege('gym_app', 'public.sessions', 'INSERT')
        AND NOT has_table_privilege('gym_app', 'public.sessions', 'UPDATE') AND NOT has_table_privilege('gym_app', 'public.sessions', 'DELETE'), '');
    INSERT INTO ad_results (title, ok, detail) VALUES ('gym_app can EXECUTE the admin functions and nobody else (PUBLIC) can',
        has_function_privilege('gym_app', 'public.app_admin_session_delete(integer, text)', 'EXECUTE')
        AND has_function_privilege('gym_app', 'public.app_admin_trainers(integer)', 'EXECUTE')
        AND NOT has_function_privilege('public', 'public.app_admin_session_delete(integer, text)', 'EXECUTE'), '');

    -- ---------- result ----------
    FOR r IN SELECT * FROM ad_results ORDER BY n LOOP
        RAISE NOTICE '% | % | %', CASE WHEN r.ok THEN 'PASS' ELSE 'FAIL' END, r.title, r.detail;
    END LOOP;
    SELECT count(*) INTO cnt FROM ad_results;
    RAISE NOTICE 'RESULT: % checks, failed: %', cnt, (SELECT count(*) FROM ad_results WHERE NOT ok);
END
$t$;

SELECT n, title, ok, detail FROM ad_results ORDER BY n;
SELECT bool_and(ok) AS all_ok, count(*) AS checks FROM ad_results;
ROLLBACK;
