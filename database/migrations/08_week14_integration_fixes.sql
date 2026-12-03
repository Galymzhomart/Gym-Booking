-- Apply after 06_client_registration.sql and 07_membership_visits.sql.
BEGIN;

CREATE OR REPLACE FUNCTION public.app_register_member(
    p_full_name text, p_username text, p_email text, p_password text, p_secret bytea, p_code text
)
RETURNS TABLE (user_id integer, member_id text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
    v_member_id text;
    v_user_id integer;
    v_email text := lower(btrim(p_email));
    v_start date := (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Almaty')::date;
    v_expiry date := v_start + 6;
    v_step bigint := floor(extract(epoch FROM clock_timestamp()) / 30)::bigint;
    v_matched_step bigint;
    v_member_id_width integer;
BEGIN
    IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 1 AND 100
       OR p_username IS NULL OR p_username !~ '^[a-z0-9._-]{3,50}$'
       OR v_email IS NULL OR char_length(v_email) > 254
       OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
       OR p_password IS NULL OR char_length(p_password) < 10 OR octet_length(p_password) > 72
       OR p_secret IS NULL OR octet_length(p_secret) <> 20
       OR p_code IS NULL OR p_code !~ '^[0-9]{6}$' THEN
        RAISE EXCEPTION 'Invalid registration input' USING ERRCODE = '22023';
    END IF;

    SELECT max(step) INTO v_matched_step
    FROM generate_series(v_step - 1, v_step + 1) AS steps(step)
    WHERE public.totp_code_at(p_secret, step) = p_code;
    IF v_matched_step IS NULL THEN RETURN; END IF;

    SELECT least(coalesce(character_maximum_length, 20), 20) INTO v_member_id_width
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'members' AND column_name = 'member_id';

    INSERT INTO public.members AS m (member_id, full_name, membership_status, membership_expiry, membership_start)
    SELECT left('M-' || encode(public.gen_random_bytes(9), 'hex'), v_member_id_width),
           btrim(p_full_name), 'Active', v_expiry, v_start
    RETURNING m.member_id INTO v_member_id;

    INSERT INTO public.app_users AS u (username, email, password_hash, role, member_id, trial_expiry)
    VALUES (p_username, v_email, public.crypt(p_password, public.gen_salt('bf', 10)), 'Member', v_member_id, v_expiry)
    RETURNING u.user_id INTO v_user_id;

    INSERT INTO public.app_user_totp (user_id, secret, enabled, last_used_step)
    VALUES (v_user_id, p_secret, true, v_matched_step);

    RETURN QUERY SELECT v_user_id, v_member_id;
END;
$$;

UPDATE public.members AS m
SET membership_start = u.trial_expiry - 6
FROM public.app_users AS u
WHERE u.member_id = m.member_id AND u.role = 'Member'
  AND u.trial_expiry IS NOT NULL AND m.membership_start IS NULL;

CREATE OR REPLACE FUNCTION public.app_member_profile_email(p_user_id integer, p_member_id text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
    SELECT u.email FROM public.app_users AS u
    WHERE u.user_id = p_user_id AND u.member_id = p_member_id
      AND u.role = 'Member' AND u.is_active;
$$;

REVOKE ALL ON FUNCTION public.app_member_profile_email(integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_member_profile_email(integer, text) TO gym_app;
COMMIT;
