-- permissions_admin_panel.sql (Ruslan). Run as postgres AFTER 09_admin_panel.sql.
-- Run it again after every run of permissions.sql (that file revokes all function rights from gym_app).
-- gym_app gets EXECUTE on the admin functions only. It still has no INSERT/UPDATE/DELETE on trainers or sessions.

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gym_app') THEN
        GRANT EXECUTE ON FUNCTION public.app_admin_trainers(integer) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_sessions(integer) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_trainer_create(integer, text, text) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_trainer_update(integer, text, text, text, boolean) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_trainer_delete(integer, text) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_session_create(integer, text, timestamp, timestamp, text) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_session_update(integer, text, text, timestamp, timestamp, text) TO gym_app;
        GRANT EXECUTE ON FUNCTION public.app_admin_session_delete(integer, text) TO gym_app;
    END IF;
END $$;
