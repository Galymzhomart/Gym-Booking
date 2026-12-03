-- demo_membership_freeze.sql (Ruslan). Prepares the freeze demo for the member 'ayan'. Run as postgres, on a TEST copy.
-- Removes the freezes of this member and sets the membership end date to 20 days from today (Asia/Almaty),
-- so the demo in the interface is: Freeze -> start today+3, end today+5 -> new end date = today+23.
-- Safe to re-run. Bookings of the member are not touched (a booking inside the chosen dates blocks the freeze, this is the demo of rule 3).
BEGIN;
DELETE FROM public.membership_freezes WHERE member_id = (SELECT member_id FROM public.app_users WHERE username = 'ayan');
UPDATE public.members SET membership_status = 'Active', membership_expiry = (now() AT TIME ZONE 'Asia/Almaty')::date + 20
 WHERE member_id = (SELECT member_id FROM public.app_users WHERE username = 'ayan');
COMMIT;
SELECT m.member_id, m.membership_status, m.membership_expiry FROM public.members m JOIN public.app_users u USING (member_id) WHERE u.username = 'ayan';
