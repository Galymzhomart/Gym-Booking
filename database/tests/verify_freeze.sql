-- verify_freeze.sql (Ruslan). Checks the membership freeze rules inside PostgreSQL.
-- Run as postgres AFTER 06_membership_freeze.sql and permissions_membership_freeze.sql, on any copy of the database.
-- Everything runs in one transaction and is rolled back at the end, no data is left. Expected: every row ok = true.
-- In pgAdmin open the Messages tab: it lists every check as PASS/FAIL and the line 'RESULT: 29 checks, failed: 0'.
-- The last statement is ROLLBACK, so the Data Output tab only says that the rollback succeeded: that is normal.
BEGIN;
CREATE TEMP TABLE fz_results (n serial, title text, ok boolean, detail text);
GRANT ALL ON fz_results TO PUBLIC;
GRANT USAGE ON SEQUENCE fz_results_n_seq TO PUBLIC;

DO $t$
DECLARE
    today date := (now() AT TIME ZONE 'Asia/Almaty')::date;
    r record;
    msg text;
    cnt int;
    exp date;
    ts timestamptz;
BEGIN
    -- ---------- fixtures ----------
    INSERT INTO trainers (trainer_id, full_name, specialization, is_active) VALUES ('T-FZ1', 'Freeze Test Trainer', 'Test', true);
    INSERT INTO members (member_id, full_name, membership_status, membership_expiry) VALUES
        ('M-FZ1', 'Freeze Active',        'Active',    today + 10),
        ('M-FZ2', 'Freeze Suspended',     'Suspended', today + 10),
        ('M-FZ3', 'Freeze Term Over',     'Active',    today - 1),
        ('M-FZ4', 'Freeze Status Expired','Expired',   today + 10),
        ('M-FZ5', 'Freeze Already Over',  'Active',    today + 30);
    -- one session per day at 10:00 Almaty (slot 'd' days from today)
    INSERT INTO sessions (session_id, trainer_id, start_time, end_time, location)
    SELECT 'S-FZ' || d, 'T-FZ1',
           make_timestamptz(extract(year FROM today + d)::int, extract(month FROM today + d)::int, extract(day FROM today + d)::int, 10, 0, 0, 'Asia/Almaty'),
           make_timestamptz(extract(year FROM today + d)::int, extract(month FROM today + d)::int, extract(day FROM today + d)::int, 11, 0, 0, 'Asia/Almaty'),
           'Freeze hall'
    FROM generate_series(1, 12) AS d;

    -- ---------- rules 2, 1 : preview and validation ----------
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 3, today + 5, false);
    INSERT INTO fz_results (title, ok, detail) VALUES ('preview: status preview, 3 days, new expiry = old + 3',
        r.status = 'preview' AND r.frozen_days = 3 AND r.new_expiry = today + 13, r.status);
    SELECT count(*) INTO cnt FROM membership_freezes WHERE member_id = 'M-FZ1';
    SELECT membership_expiry INTO exp FROM members WHERE member_id = 'M-FZ1';
    INSERT INTO fz_results (title, ok, detail) VALUES ('preview saves nothing', cnt = 0 AND exp = today + 10, cnt || ' rows');

    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 5, today + 3, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('end before start -> bad_range', r.status = 'bad_range', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', NULL, today + 3, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('missing date -> bad_range', r.status = 'bad_range', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today - 1, today + 2, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('start in the past -> in_past', r.status = 'in_past', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 9, today + 11, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('period ends after the membership end -> beyond_expiry', r.status = 'beyond_expiry', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ2', today + 1, today + 2, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('suspended membership -> not_active', r.status = 'not_active', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ4', today + 1, today + 2, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('status Expired -> not_active', r.status = 'not_active', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-FZ3', today + 1, today + 2, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('term over -> expired', r.status = 'expired', r.status);
    SELECT * INTO r FROM app_membership_freeze('M-NOBODY', today + 1, today + 2, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('unknown member -> not_found', r.status = 'not_found', r.status);

    -- ---------- rule 5: saved once, expiry moved by the frozen days ----------
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 3, today + 5, true);
    SELECT membership_expiry INTO exp FROM members WHERE member_id = 'M-FZ1';
    INSERT INTO fz_results (title, ok, detail) VALUES ('freeze saved: ok, expiry +3 days (3 days frozen)',
        r.status = 'ok' AND r.frozen_days = 3 AND r.old_expiry = today + 10 AND r.new_expiry = today + 13 AND exp = today + 13, r.status || ' ' || exp);

    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 3, today + 5, true);
    SELECT membership_expiry INTO exp FROM members WHERE member_id = 'M-FZ1';
    SELECT count(*) INTO cnt FROM membership_freezes WHERE member_id = 'M-FZ1';
    INSERT INTO fz_results (title, ok, detail) VALUES ('repeated request (double click) -> exists, nothing added',
        r.status = 'exists' AND exp = today + 13 AND cnt = 1, r.status || ' ' || exp || ' rows=' || cnt);

    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 5, today + 6, true);
    SELECT membership_expiry INTO exp FROM members WHERE member_id = 'M-FZ1';
    INSERT INTO fz_results (title, ok, detail) VALUES ('overlapping period -> overlap, common day not added twice',
        r.status = 'overlap' AND exp = today + 13, r.status || ' ' || exp);
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 1, today + 3, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('overlap at the first day -> overlap', r.status = 'overlap', r.status);

    BEGIN
        INSERT INTO membership_freezes (member_id, start_date, end_date, frozen_days, old_expiry, new_expiry)
        VALUES ('M-FZ1', today + 4, today + 4, 1, today + 13, today + 14);
        INSERT INTO fz_results (title, ok, detail) VALUES ('constraint: direct INSERT of an overlapping period is rejected', false, 'inserted');
    EXCEPTION WHEN exclusion_violation THEN
        INSERT INTO fz_results (title, ok, detail) VALUES ('constraint: direct INSERT of an overlapping period is rejected', true, 'exclusion_violation');
    END;

    -- ---------- rule 4: booking inside the period is refused, outside is allowed ----------
    BEGIN
        INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ4');
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking inside the freeze is refused', false, 'inserted');
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS msg = MESSAGE_TEXT;
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking inside the freeze is refused', msg LIKE '%frozen%', msg);
    END;
    BEGIN
        INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ3');
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking on the first frozen day is refused', false, 'inserted');
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS msg = MESSAGE_TEXT;
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking on the first frozen day is refused', msg LIKE '%frozen%', msg);
    END;
    BEGIN
        INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ5');
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking on the last frozen day is refused', false, 'inserted');
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS msg = MESSAGE_TEXT;
        INSERT INTO fz_results (title, ok, detail) VALUES ('booking on the last frozen day is refused', msg LIKE '%frozen%', msg);
    END;
    INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ2');
    INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ8');
    SELECT count(*) INTO cnt FROM bookings WHERE member_id = 'M-FZ1' AND status = 'Confirmed';
    INSERT INTO fz_results (title, ok, detail) VALUES ('booking the day before and after the freeze works', cnt = 2, cnt || ' bookings');

    -- the extended term is used: S-FZ12 is after the old end (today+10) but before the new one (today+13)
    INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ1', 'S-FZ12');
    INSERT INTO fz_results (title, ok, detail) VALUES ('a session between the old and the new end date can be booked', true, 'S-FZ12');

    -- ---------- rule 3: active booking inside the period blocks the freeze, nothing is cancelled ----------
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 7, today + 9, true);
    SELECT count(*) INTO cnt FROM bookings WHERE member_id = 'M-FZ1' AND status = 'Confirmed';
    SELECT membership_expiry INTO exp FROM members WHERE member_id = 'M-FZ1';
    INSERT INTO fz_results (title, ok, detail) VALUES ('freeze over a Confirmed booking -> has_bookings, booking listed',
        r.status = 'has_bookings' AND jsonb_array_length(r.conflicts) = 1 AND r.conflicts->0->>'booking_id' IS NOT NULL, r.status);
    INSERT INTO fz_results (title, ok, detail) VALUES ('has_bookings: bookings stay Confirmed, expiry unchanged',
        cnt = 3 AND exp = today + 13, cnt || ' ' || exp);

    -- a cancelled booking does not block
    UPDATE bookings SET status = 'Cancelled' WHERE member_id = 'M-FZ1' AND session_id = 'S-FZ8';
    SELECT * INTO r FROM app_membership_freeze('M-FZ1', today + 7, today + 9, false);
    INSERT INTO fz_results (title, ok, detail) VALUES ('after cancelling the booking the same period passes (preview)', r.status = 'preview', r.status);

    -- ---------- nearest-session search skips frozen dates ----------
    SELECT reason INTO msg FROM app_trainer_slots_for_member('M-FZ1', 'S-FZ1') WHERE session_id = 'S-FZ4';
    INSERT INTO fz_results (title, ok, detail) VALUES ('nearest-session search marks a frozen date as membership_frozen', msg = 'membership_frozen', msg);

    -- ---------- rule 6: after the period the usual rules apply ----------
    INSERT INTO membership_freezes (member_id, start_date, end_date, frozen_days, old_expiry, new_expiry)
    VALUES ('M-FZ5', today - 5, today - 3, 3, today + 27, today + 30);      -- a period that is already over
    INSERT INTO bookings (member_id, session_id) VALUES ('M-FZ5', 'S-FZ6');
    INSERT INTO fz_results (title, ok, detail) VALUES ('after the period ends, booking works by the usual rules', true, 'S-FZ6');
    SELECT * INTO r FROM app_membership_freeze('M-FZ5', today + 7, today + 7, true);
    INSERT INTO fz_results (title, ok, detail) VALUES ('a second, later freeze after the first ended is allowed', r.status = 'ok' AND r.new_expiry = today + 31, r.status);

    -- ---------- the application role cannot write directly ----------
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gym_app') THEN
        SET LOCAL ROLE gym_app;
        BEGIN
            INSERT INTO membership_freezes (member_id, start_date, end_date, frozen_days, old_expiry, new_expiry)
            VALUES ('M-FZ2', today + 1, today + 1, 1, today + 10, today + 11);
            msg := 'inserted';
        EXCEPTION WHEN insufficient_privilege THEN msg := 'denied';
        END;
        RESET ROLE;
        INSERT INTO fz_results (title, ok, detail) VALUES ('gym_app cannot INSERT into membership_freezes', msg = 'denied', msg);
        SET LOCAL ROLE gym_app;
        BEGIN
            UPDATE members SET membership_expiry = membership_expiry + 100 WHERE member_id = 'M-FZ2';
            msg := 'updated';
        EXCEPTION WHEN insufficient_privilege THEN msg := 'denied';
        END;
        RESET ROLE;
        INSERT INTO fz_results (title, ok, detail) VALUES ('gym_app cannot UPDATE members directly', msg = 'denied', msg);
        SET LOCAL ROLE gym_app;
        BEGIN
            PERFORM * FROM app_membership_freeze('M-FZ2', today + 1, today + 2, false);
            msg := 'allowed';
        EXCEPTION WHEN insufficient_privilege THEN msg := 'denied';
        END;
        RESET ROLE;
        INSERT INTO fz_results (title, ok, detail) VALUES ('gym_app can call app_membership_freeze()', msg = 'allowed', msg);
    END IF;

    -- pgAdmin shows only the result of the LAST statement (ROLLBACK), so the report is also printed as messages
    -- (Messages tab in pgAdmin, the console in psql).
    FOR r IN SELECT * FROM fz_results ORDER BY n LOOP
        RAISE NOTICE '% | % | %', CASE WHEN r.ok THEN 'PASS' ELSE 'FAIL' END, r.title, r.detail;
    END LOOP;
    SELECT count(*) INTO cnt FROM fz_results;
    RAISE NOTICE 'RESULT: % checks, failed: %', cnt, (SELECT count(*) FROM fz_results WHERE NOT ok);
END
$t$;

SELECT n, title, ok, detail FROM fz_results ORDER BY n;
SELECT bool_and(ok) AS all_ok, count(*) AS checks FROM fz_results;
ROLLBACK;