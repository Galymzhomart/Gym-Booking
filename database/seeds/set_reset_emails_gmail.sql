-- set_reset_emails_gmail.sql (Ruslan). Run as postgres on YOUR copy of the database. Safe to re-run.
-- Binds two REAL mailboxes to the two demo accounts: the reset letter goes to the address of the account
-- for which the recovery was requested (the server takes it from app_users.email).
-- 1) Replace the two addresses below with your own Gmail addresses (they must be different).
-- 2) Run the file. The last query shows the result.
UPDATE public.app_users SET email = lower('REPLACE_ME_CLIENT@gmail.com')    WHERE username = 'ayan';
UPDATE public.app_users SET email = lower('REPLACE_ME_RECEPTION@gmail.com') WHERE username = 'reception1';

SELECT username, role, email FROM public.app_users WHERE username IN ('ayan', 'reception1') ORDER BY username;
