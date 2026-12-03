-- demo_trainer_absence.sql (Ruslan). Optional demo data for "Trainer did not come". Run as postgres on a TEST copy,
-- after 05_trainer_absence.sql. Safe to re-run (removes its own rows first). Needs: member M-101 (ayan) with an active membership.
-- It creates, for the demo, one session that STARTED 20 minutes ago and is booked by ayan (button "Trainer did not come"
-- is visible in his bookings), and three free future sessions of another trainer for the replacement.
-- Real clock is used: run it right before the demo. Fixture ids start with S-RA / T-RA.
DELETE FROM public.trainer_absence_claims WHERE booking_id IN (SELECT booking_id FROM public.bookings WHERE session_id LIKE 'S-RA%')
   OR replacement_booking_id IN (SELECT booking_id FROM public.bookings WHERE session_id LIKE 'S-RA%');
DELETE FROM public.bookings WHERE session_id LIKE 'S-RA%';
DELETE FROM public.sessions WHERE session_id LIKE 'S-RA%';
DELETE FROM public.trainers WHERE trainer_id LIKE 'T-RA%';

UPDATE public.members SET membership_status = 'Active', membership_expiry = GREATEST(membership_expiry, current_date + 60) WHERE member_id = 'M-101';
INSERT INTO public.trainers (trainer_id, full_name, specialization, is_active) VALUES
  ('T-RA1', 'Demo Trainer (absent)', 'Strength', true),
  ('T-RA2', 'Demo Trainer (replacement)', 'Strength', true);
-- Created in the future first (a booking in the past is forbidden), booked, then moved to "started 20 minutes ago".
INSERT INTO public.sessions (session_id, trainer_id, start_time, end_time, location) VALUES
  ('S-RA01', 'T-RA1', now() + interval '3 days', now() + interval '3 days 1 hour', 'Main hall'),
  ('S-RA11', 'T-RA2', now() + interval '2 days',  now() + interval '2 days 1 hour', 'Main hall'),
  ('S-RA12', 'T-RA2', now() + interval '2 days 2 hours', now() + interval '2 days 3 hours', 'Main hall'),
  ('S-RA13', 'T-RA2', now() + interval '2 days 4 hours', now() + interval '2 days 5 hours', 'Main hall');
INSERT INTO public.bookings (member_id, session_id) VALUES ('M-101', 'S-RA01');
UPDATE public.sessions SET start_time = now() - interval '20 minutes', end_time = now() + interval '40 minutes' WHERE session_id = 'S-RA01';

SELECT b.booking_id, b.status, s.session_id, s.start_time FROM public.bookings b JOIN public.sessions s USING (session_id) WHERE s.session_id = 'S-RA01';
