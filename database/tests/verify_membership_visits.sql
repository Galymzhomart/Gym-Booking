-- verify_membership_visits.sql (Shokan).
-- Checks app_membership_summary() against all required scenarios inside PostgreSQL.
-- Run as postgres AFTER 07_membership_visits.sql and permissions_membership_visits.sql.
-- Everything runs in one transaction and rolls back at the end. Expected: every row ok = true.

BEGIN;

CREATE TEMP TABLE mv_results (n serial, title text, ok boolean, detail text);

DO $t$
DECLARE
    today date := (now() AT TIME ZONE 'Asia/Almaty')::date;
    r record;
    fz record;
BEGIN
    INSERT INTO public.trainers (trainer_id, full_name, specialization, is_active)
    VALUES ('T-MVT1', 'Visits Test Trainer', 'Fitness', true);

    INSERT INTO public.members (member_id, full_name, membership_status, membership_start, membership_expiry, visit_limit)
    VALUES
        ('M-MVT1', 'Active Member',       'Active',    today - 10, today + 19, 8),
        ('M-MVT2', 'Expired Member',      'Active',    today - 35, today - 2,  8),
        ('M-MVT3', 'No Membership',       'Suspended', NULL,       NULL,       0);

    -- Create sessions: 1 old (before membership_start), 7 inside current membership, 1 future
    INSERT INTO public.sessions (session_id, trainer_id, start_time, end_time, location)
    SELECT 'S-MVT' || idx, 'T-MVT1',
           make_timestamptz(extract(year FROM today + off)::int, extract(month FROM today + off)::int, extract(day FROM today + off)::int, 10, 0, 0, 'Asia/Almaty'),
           make_timestamptz(extract(year FROM today + off)::int, extract(month FROM today + off)::int, extract(day FROM today + off)::int, 11, 0, 0, 'Asia/Almaty'),
           'Fitness Hall'
    FROM (VALUES
        (0, -15), -- before membership_start
        (1, -8),
        (2, -7),
        (3, -6),
        (4, -5),
        (5, -4),
        (6, -3),
        (7, -2),
        (8,  5)   -- future
    ) AS s(idx, off);

    -- Populate historical bookings safely for test setup
    ALTER TABLE public.bookings DISABLE TRIGGER USER;
    INSERT INTO public.bookings (booking_id, member_id, session_id, status) VALUES
        ('B-MVT0', 'M-MVT1', 'S-MVT0', 'Attended'),       -- old membership: must NOT count
        ('B-MVT1', 'M-MVT1', 'S-MVT1', 'Attended'),       -- 1
        ('B-MVT2', 'M-MVT1', 'S-MVT2', 'Attended'),       -- 2
        ('B-MVT3', 'M-MVT1', 'S-MVT3', 'Attended'),       -- 3
        ('B-MVT4', 'M-MVT1', 'S-MVT4', 'Cancelled'),      -- must NOT count
        ('B-MVT5', 'M-MVT1', 'S-MVT5', 'No-show'),        -- must NOT count
        ('B-MVT6', 'M-MVT1', 'S-MVT6', 'Trainer-absent'), -- must NOT count
        ('B-MVT7', 'M-MVT1', 'S-MVT7', 'Confirmed'),      -- not yet attended: must NOT count
        ('B-MVT8', 'M-MVT1', 'S-MVT8', 'Confirmed');      -- future booking: must NOT count
    ALTER TABLE public.bookings ENABLE TRIGGER USER;

    -- 1. 3 attended out of 8 -> 5 remaining; old/cancelled/no-show/trainer-absent/confirmed ignored
    SELECT * INTO r FROM public.app_membership_summary('M-MVT1');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        '3 attended out of 8 -> used=3, remaining=5, status=Абонемент активен',
        r.state = 'active' AND r.status_text = 'Абонемент активен'
        AND r.visit_limit = 8 AND r.visits_used = 3 AND r.visits_remaining = 5
        AND r.days_left = 20,
        format('state=%s used=%s rem=%s days=%s', r.state, r.visits_used, r.visits_remaining, r.days_left)
    );

    -- 2. Confirm 4th attended -> used=4, remaining=4
    UPDATE public.bookings SET status = 'Attended' WHERE booking_id = 'B-MVT7';
    SELECT * INTO r FROM public.app_membership_summary('M-MVT1');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        'After 4th Attended -> used=4, remaining=4',
        r.visits_used = 4 AND r.visits_remaining = 4,
        format('used=%s rem=%s', r.visits_used, r.visits_remaining)
    );

    -- 3. Expired membership
    SELECT * INTO r FROM public.app_membership_summary('M-MVT2');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        'Expired membership -> state=expired, status=Истёк, days_left=0',
        r.state = 'expired' AND r.status_text = 'Истёк' AND r.days_left = 0,
        format('state=%s status=%s days=%s', r.state, r.status_text, r.days_left)
    );

    -- 4. Account without active membership
    SELECT * INTO r FROM public.app_membership_summary('M-MVT3');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        'No active membership -> state=inactive, status=Нет активного абонемента',
        r.state = 'inactive' AND r.status_text = 'Нет активного абонемента' AND r.expiry IS NULL,
        format('state=%s status=%s expiry=%s', r.state, r.status_text, r.expiry)
    );

    -- 5. Freeze shifts expiry by 3 days (e.g. +19 -> +22) and upcoming freeze dates are returned
    SELECT * INTO fz FROM public.app_membership_freeze('M-MVT1', today + 1, today + 3, true);
    SELECT * INTO r FROM public.app_membership_summary('M-MVT1');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        'Upcoming freeze: expiry shifted +3 days, days_left=23 (not double-counted), freeze_phase=upcoming',
        fz.status = 'ok' AND r.expiry = today + 22 AND r.days_left = 23
        AND r.freeze_phase = 'upcoming' AND r.freeze_start = today + 1 AND r.freeze_end = today + 3,
        format('fz=%s expiry=%s days=%s phase=%s', fz.status, r.expiry, r.days_left, r.freeze_phase)
    );

    -- 6. Current freeze: status becomes Заморожен with freeze dates
    INSERT INTO public.members (member_id, full_name, membership_status, membership_start, membership_expiry, visit_limit)
    VALUES ('M-MVT4', 'Frozen Now', 'Active', today - 5, today + 15, 8);
    SELECT * INTO fz FROM public.app_membership_freeze('M-MVT4', today, today + 2, true);
    SELECT * INTO r FROM public.app_membership_summary('M-MVT4');
    INSERT INTO mv_results (title, ok, detail) VALUES (
        'Current freeze: state=frozen, status=Заморожен, freeze_phase=current',
        fz.status = 'ok' AND r.state = 'frozen' AND r.status_text = 'Заморожен'
        AND r.freeze_phase = 'current' AND r.freeze_start = today AND r.freeze_end = today + 2
        AND r.days_left = 19,
        format('state=%s status=%s days=%s phase=%s', r.state, r.status_text, r.days_left, r.freeze_phase)
    );
END
$t$;

SELECT n, title, ok, detail FROM mv_results ORDER BY n;

ROLLBACK;
