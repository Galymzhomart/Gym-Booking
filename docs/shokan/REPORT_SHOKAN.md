# Task 1 Report: Database Permissions Fix (Shokan)

## 1. Issue Found
When running `database/tests/verify_password_reset.sql` before the fix, not all checks passed:
- In PostgreSQL, newly created functions automatically grant `EXECUTE` privileges to the `PUBLIC` role by default, so explicit `REVOKE ALL ON FUNCTION ... FROM PUBLIC` is required for security.
- Additionally, running the general `permissions.sql` resets `gym_app` privileges, leaving `EXECUTE` permissions on `app_password_reset_request`, `app_password_reset_check`, and `app_password_reset_confirm` missing (`false`) until password reset permissions are re-applied.

## 2. Changes Made
Created and applied `fix_password_reset_public_permissions.sql`:
1. Revoked `EXECUTE` privileges from `PUBLIC` (`REVOKE ALL ON FUNCTION ... FROM PUBLIC`) for `app_password_reset_request`, `app_password_reset_check`, and `app_password_reset_confirm`.
2. Granted `EXECUTE` privileges to `gym_app` (`GRANT EXECUTE ON FUNCTION ... TO gym_app`) on all three password reset functions.
3. Revoked direct table privileges on `public.app_password_resets` from `gym_app`.
4. Applied `database/seeds/seed_reset_emails.sql` so demo accounts have valid email addresses.

## 3. Verification Result
After applying `fix_password_reset_public_permissions.sql`, re-running `database/tests/verify_password_reset.sql` passed **9 out of 9 checks** (all `ok` values returned `true`).

## 4. Screenshots
- `screenshot_before.png` — output of `verify_password_reset.sql` before applying the fix.
- `screenshot_after.png` — output of `verify_password_reset.sql` after applying the fix (9/9 `true`).
