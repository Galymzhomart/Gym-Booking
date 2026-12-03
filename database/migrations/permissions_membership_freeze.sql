-- permissions_membership_freeze.sql (Ruslan). Run as postgres AFTER permissions.sql, permissions_trainer_absence.sql
-- and 06_membership_freeze.sql. Safe to re-run.
-- permissions.sql resets gym_app on every run, so run this file again after it.
-- gym_app gets: SELECT on membership_freezes (to show the history) and EXECUTE on app_membership_freeze().
-- gym_app gets NO INSERT / UPDATE / DELETE on membership_freezes and NO UPDATE on members:
-- a freeze and the new expiry date can only change through the function.
DO $do$
DECLARE f regprocedure;
BEGIN
    FOR f IN SELECT p.oid::regprocedure FROM pg_proc p
             WHERE p.pronamespace = 'public'::regnamespace
               AND p.proname = 'app_membership_freeze'
    LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO gym_app', f);
    END LOOP;
    REVOKE ALL ON TABLE public.membership_freezes FROM PUBLIC;
    REVOKE ALL ON TABLE public.membership_freezes FROM gym_app;
    GRANT SELECT ON TABLE public.membership_freezes TO gym_app;
END
$do$;
