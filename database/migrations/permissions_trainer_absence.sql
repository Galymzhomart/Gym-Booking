-- permissions_trainer_absence.sql (Ruslan). Run as postgres AFTER permissions.sql, permissions_additions.sql,
-- permissions_2fa.sql, permissions_password_reset.sql and 05_trainer_absence.sql. Safe to re-run.
-- permissions.sql resets gym_app on every run, so run this file again after it.
-- gym_app gets: SELECT on the claims table (to show the list) and EXECUTE on three functions.
-- gym_app gets NO INSERT / UPDATE / DELETE on trainer_absence_claims: a claim can only change through the functions.
DO $do$
DECLARE f regprocedure;
BEGIN
    FOR f IN SELECT p.oid::regprocedure FROM pg_proc p
             WHERE p.pronamespace = 'public'::regnamespace
               AND p.proname IN ('app_claim_create', 'app_claim_review', 'app_claim_replace')
    LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO gym_app', f);
    END LOOP;
    REVOKE ALL ON TABLE public.trainer_absence_claims FROM PUBLIC;
    REVOKE ALL ON TABLE public.trainer_absence_claims FROM gym_app;
    GRANT SELECT ON TABLE public.trainer_absence_claims TO gym_app;
END
$do$;
