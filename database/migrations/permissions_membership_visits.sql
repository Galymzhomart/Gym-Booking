-- permissions_membership_visits.sql (Shokan).
-- Run as postgres AFTER permissions.sql and 07_membership_visits.sql. Safe to re-run.
-- permissions.sql resets gym_app on every run, so run this file again after it.

DO $do$
DECLARE f regprocedure;
BEGIN
    FOR f IN SELECT p.oid::regprocedure
             FROM pg_proc p
             WHERE p.pronamespace = 'public'::regnamespace
               AND p.proname = 'app_membership_summary'
    LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO gym_app', f);
    END LOOP;
END
$do$;
