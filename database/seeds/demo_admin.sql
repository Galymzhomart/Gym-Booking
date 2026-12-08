-- demo_admin.sql (Ruslan). FICTIONAL demo administrator. Run as postgres AFTER 09_admin_panel.sql. Safe to re-run.
-- Login: admin1 / Admin#Demo1. The account needs 2FA like all others: add 'admin1' to the list in
-- database/migrations/enroll_2fa.sql and run that file (it is already added there).
INSERT INTO public.app_users (username, password_hash, role, member_id)
VALUES ('admin1', crypt('Admin#Demo1', gen_salt('bf', 10)), 'Admin', NULL)
ON CONFLICT (username) DO UPDATE
    SET password_hash = EXCLUDED.password_hash, role = 'Admin', member_id = NULL, is_active = true;
