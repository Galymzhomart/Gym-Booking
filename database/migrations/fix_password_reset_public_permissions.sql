-- fix_password_reset_public_permissions.sql (Shokan)
-- Revoke extra EXECUTE privileges from PUBLIC on password reset functions
-- and ensure EXECUTE privileges are granted to the application role gym_app.
-- Run as superuser postgres in the target project database.

DO $do$
DECLARE
    f regprocedure;
BEGIN
    FOR f IN
        SELECT p.oid::regprocedure
        FROM pg_proc p
        WHERE p.pronamespace = 'public'::regnamespace
          AND p.proname IN (
              'app_password_reset_request',
              'app_password_reset_check',
              'app_password_reset_confirm'
          )
    LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO gym_app', f);
    END LOOP;

    IF to_regclass('public.app_password_resets') IS NOT NULL THEN
        EXECUTE 'REVOKE ALL ON TABLE public.app_password_resets FROM gym_app';
    END IF;
END
$do$;
