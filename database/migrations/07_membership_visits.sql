-- 07_membership_visits.sql (Shokan). Membership start date, visit limit, and summary calculation.
-- Run as postgres AFTER 06_membership_freeze.sql. Safe to re-run.
-- Rights for gym_app: permissions_membership_visits.sql (run it after permissions.sql and this file).
--
-- What it adds:
--   * columns on public.members:
--       - membership_start (date): start date of the current membership period
--       - visit_limit (integer, default 8): total visits allowed in the current membership period
--   * backfill for existing rows in public.members
--   * function public.app_membership_summary(p_member_id text):
--       calculates status ('Абонемент активен' / 'Заморожен' / 'Истёк' / 'Нет активного абонемента'),
--       expiry date, days_left (from current members.membership_expiry, without double-counting freeze days),
--       visit_limit, visits_used (only status = 'Attended' within current membership_start),
--       visits_remaining, and current/upcoming freeze dates from membership_freezes.
--
-- How existing data behaves after migration:
--   * Existing members with visit_limit IS NULL get visit_limit = 8.
--   * Existing Active members with membership_start IS NULL get membership_start = LEAST(today_almaty, membership_expiry).
--   * Existing non-Active members with membership_expiry IS NOT NULL get membership_start = LEAST(today_almaty, membership_expiry).
--   * Accounts without an active/dated membership (membership_expiry IS NULL) keep membership_start = NULL.
--   * Weekly progress app_weekly_progress() and booking trigger validate_booking() remain unchanged.

BEGIN;

ALTER TABLE public.members
    ADD COLUMN IF NOT EXISTS membership_start date,
    ADD COLUMN IF NOT EXISTS visit_limit integer DEFAULT 8;

DO $do$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'members_visit_limit_non_negative'
          AND conrelid = 'public.members'::regclass
    ) THEN
        ALTER TABLE public.members
            ADD CONSTRAINT members_visit_limit_non_negative
            CHECK (visit_limit IS NULL OR visit_limit >= 0);
    END IF;
END
$do$;

-- Backfill existing rows safely (idempotent)
UPDATE public.members
SET visit_limit = 8
WHERE visit_limit IS NULL;

UPDATE public.members
SET membership_start = LEAST((now() AT TIME ZONE 'Asia/Almaty')::date, membership_expiry)
WHERE membership_start IS NULL
  AND membership_expiry IS NOT NULL;

CREATE OR REPLACE FUNCTION public.app_membership_summary(p_member_id text)
RETURNS TABLE (
    state             text,
    status_text       text,
    membership_status text,
    membership_start  date,
    expiry            date,
    today             date,
    days_left         integer,
    visit_limit       integer,
    visits_used       integer,
    visits_remaining  integer,
    freeze_phase      text,
    freeze_start      date,
    freeze_end        date,
    freeze_days       integer,
    freeze_old_expiry date,
    freeze_new_expiry date
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
    WITH params AS (
        SELECT (now() AT TIME ZONE 'Asia/Almaty')::date AS today_almaty
    ),
    member_row AS (
        SELECT m.member_id,
               m.membership_status,
               m.membership_start,
               m.membership_expiry,
               COALESCE(m.visit_limit, 8) AS visit_limit
        FROM public.members m
        WHERE m.member_id = p_member_id
    ),
    freeze_row AS (
        SELECT f.start_date,
               f.end_date,
               f.frozen_days,
               f.old_expiry,
               f.new_expiry,
               CASE
                   WHEN p.today_almaty BETWEEN f.start_date AND f.end_date THEN 'current'
                   WHEN f.start_date > p.today_almaty THEN 'upcoming'
               END AS phase
        FROM public.membership_freezes f, params p
        WHERE f.member_id = p_member_id
          AND (p.today_almaty BETWEEN f.start_date AND f.end_date OR f.start_date > p.today_almaty)
        ORDER BY
            CASE WHEN p.today_almaty BETWEEN f.start_date AND f.end_date THEN 0 ELSE 1 END,
            f.start_date ASC
        LIMIT 1
    ),
    used_visits AS (
        SELECT count(*)::int AS cnt
        FROM member_row m
        JOIN public.bookings b ON b.member_id = m.member_id
        JOIN public.sessions s ON s.session_id = b.session_id
        WHERE b.status = 'Attended'
          AND m.membership_start IS NOT NULL
          AND (s.start_time AT TIME ZONE 'Asia/Almaty')::date >= m.membership_start
    ),
    calc AS (
        SELECT m.membership_status,
               m.membership_start,
               m.membership_expiry,
               p.today_almaty,
               m.visit_limit,
               COALESCE(u.cnt, 0) AS used_cnt,
               fr.phase,
               fr.start_date,
               fr.end_date,
               fr.frozen_days,
               fr.old_expiry,
               fr.new_expiry,
               CASE
                   WHEN m.membership_status <> 'Active' OR m.membership_expiry IS NULL THEN 'inactive'
                   WHEN m.membership_expiry < p.today_almaty THEN 'expired'
                   WHEN fr.phase = 'current' THEN 'frozen'
                   ELSE 'active'
               END AS calc_state
        FROM member_row m
        CROSS JOIN params p
        CROSS JOIN used_visits u
        LEFT JOIN freeze_row fr ON true
    )
    SELECT c.calc_state AS state,
           CASE c.calc_state
               WHEN 'active'   THEN 'Абонемент активен'
               WHEN 'frozen'   THEN 'Заморожен'
               WHEN 'expired'  THEN 'Истёк'
               ELSE 'Нет активного абонемента'
           END AS status_text,
           c.membership_status::text,
           c.membership_start,
           CASE WHEN c.calc_state = 'inactive' THEN NULL::date ELSE c.membership_expiry END AS expiry,
           c.today_almaty AS today,
           CASE
               WHEN c.calc_state IN ('active', 'frozen')
                   THEN GREATEST(0, c.membership_expiry - c.today_almaty + 1)
               ELSE 0
           END AS days_left,
           CASE WHEN c.calc_state = 'inactive' THEN 0 ELSE c.visit_limit END AS visit_limit,
           CASE WHEN c.calc_state = 'inactive' THEN 0 ELSE c.used_cnt END AS visits_used,
           CASE
               WHEN c.calc_state = 'inactive' THEN 0
               ELSE GREATEST(0, c.visit_limit - c.used_cnt)
           END AS visits_remaining,
           c.phase AS freeze_phase,
           c.start_date AS freeze_start,
           c.end_date AS freeze_end,
           c.frozen_days AS freeze_days,
           c.old_expiry AS freeze_old_expiry,
           c.new_expiry AS freeze_new_expiry
    FROM calc c;
$$;

REVOKE ALL ON FUNCTION public.app_membership_summary(text) FROM PUBLIC;

COMMIT;
