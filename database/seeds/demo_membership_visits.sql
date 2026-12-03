-- demo_membership_visits.sql (Shokan). Demo data for membership expiry & remaining visits.
-- Run as postgres AFTER 07_membership_visits.sql. Safe to re-run (ON CONFLICT DO NOTHING).

BEGIN;

INSERT INTO public.trainers (trainer_id, full_name, specialization, is_active)
VALUES ('T-MV1', 'Demo Trainer Aidar', 'Strength', true)
ON CONFLICT DO NOTHING;

INSERT INTO public.members (member_id, full_name, membership_status, membership_start, membership_expiry, visit_limit)
VALUES
  ('M-MV1', 'Demo Active 3/8',   'Active',    (now() AT TIME ZONE 'Asia/Almaty')::date - 10, (now() AT TIME ZONE 'Asia/Almaty')::date + 17, 8),
  ('M-MV2', 'Demo Expired',      'Active',    (now() AT TIME ZONE 'Asia/Almaty')::date - 35, (now() AT TIME ZONE 'Asia/Almaty')::date - 5,  8),
  ('M-MV3', 'Demo No Membership','Suspended', NULL,                                          NULL,                                          0)
ON CONFLICT DO NOTHING;

-- 3 past attended sessions + 1 future confirmed session for M-MV1
WITH d AS (SELECT (now() AT TIME ZONE 'Asia/Almaty')::date AS today)
INSERT INTO public.sessions (session_id, trainer_id, start_time, end_time, location)
SELECT v.session_id, 'T-MV1',
       make_timestamptz(extract(year FROM d.today + v.offset_days)::int, extract(month FROM d.today + v.offset_days)::int, extract(day FROM d.today + v.offset_days)::int, 10, 0, 0, 'Asia/Almaty'),
       make_timestamptz(extract(year FROM d.today + v.offset_days)::int, extract(month FROM d.today + v.offset_days)::int, extract(day FROM d.today + v.offset_days)::int, 11, 0, 0, 'Asia/Almaty'),
       'Fitness Hall'
FROM d, (VALUES
  ('S-MV1', -5),
  ('S-MV2', -3),
  ('S-MV3', -1),
  ('S-MV4',  3)
) AS v(session_id, offset_days)
ON CONFLICT DO NOTHING;

-- Insert past bookings safely by temporarily bypassing trigger check only if needed,
-- or insert only if not exists (demo_weekly_progress style). Here we insert with trigger-safe session_id check:
DO $do$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.bookings WHERE booking_id IN ('B-MV1', 'B-MV2', 'B-MV3', 'B-MV4')) THEN
        ALTER TABLE public.bookings DISABLE TRIGGER USER;
        INSERT INTO public.bookings (booking_id, member_id, session_id, status) VALUES
          ('B-MV1', 'M-MV1', 'S-MV1', 'Attended'),
          ('B-MV2', 'M-MV1', 'S-MV2', 'Attended'),
          ('B-MV3', 'M-MV1', 'S-MV3', 'Attended'),
          ('B-MV4', 'M-MV1', 'S-MV4', 'Confirmed')
        ON CONFLICT DO NOTHING;
        ALTER TABLE public.bookings ENABLE TRIGGER USER;
    END IF;
END
$do$;

COMMIT;
