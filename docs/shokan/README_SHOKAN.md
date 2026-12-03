# How to Run the Database Fix (01_Shokan_DB)

## Prerequisites
Make sure the database is restored from `database/backup/gym_booking_test.backup` and the `gym_app` role exists.

## Execution Order

1. Apply the password reset migration and base permissions (if not applied yet):
   ```bash
   psql -U postgres -d gym_booking_test -f database/migrations/migration_password_reset.sql
   psql -U postgres -d gym_booking_test -f database/migrations/permissions.sql
   psql -U postgres -d gym_booking_test -f database/migrations/permissions_additions.sql
   psql -U postgres -d gym_booking_test -f database/migrations/permissions_2fa.sql
   psql -U postgres -d gym_booking_test -f database/migrations/permissions_password_reset.sql
   psql -U postgres -d gym_booking_test -f database/seeds/seed_reset_emails.sql
   ```

2. Run the permission fix script as `postgres`:
   ```bash
   psql -U postgres -d gym_booking_test -f fix_password_reset_public_permissions.sql
   ```

3. Verify that all 9 checks pass (`true`):
   ```bash
   psql -U postgres -d gym_booking_test -f database/tests/verify_password_reset.sql
   ```

> **Note for Integration:** If `permissions.sql` is re-run later, re-apply `permissions_password_reset.sql` and `fix_password_reset_public_permissions.sql` right after it.
