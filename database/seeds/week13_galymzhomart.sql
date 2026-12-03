-- Apply once to a fresh copy of the supplied Week 12 dump, before the defence.
BEGIN;
SET LOCAL TIME ZONE 'Asia/Almaty';

INSERT INTO public.members(member_id, full_name, membership_status, membership_expiry)
VALUES ('M-G01','Arman Demo','Active','2026-12-31'),
       ('M-G02','Sara Demo','Expired','2026-11-23');

INSERT INTO public.trainers(trainer_id,full_name,specialization,is_active)
VALUES ('T-G01','Aliya Demo','Strength',true), ('T-G02','Dias Demo','Boxing',true),
       ('T-G03','Azamat Demo','Boxing',true);

INSERT INTO public.sessions(session_id,trainer_id,start_time,end_time,location)
SELECT id, trainer, start_at, start_at + interval '1 hour', hall FROM (VALUES
 ('S-G01','T-G01',timestamptz '2026-11-24 21:00','Fitness Hall'),
 ('S-G02','T-G02',timestamptz '2026-11-25 19:00','Boxing Hall'),
 ('S-G03','T-G01',timestamptz '2026-11-27 09:00','Fitness Hall'),
 ('S-G04','T-G02',timestamptz '2026-11-27 10:00','Boxing Hall'),
 ('S-G05','T-G01',timestamptz '2026-11-27 16:00','Fitness Hall'),
 ('S-G06','T-G02',timestamptz '2026-11-27 16:00','Boxing Hall')
) AS slots(id,trainer,start_at,hall);
INSERT INTO public.bookings(member_id,session_id) VALUES ('M-G01','S-G04');

-- Preserve last week's booking history and isolate the test from unrelated slots.
UPDATE public.bookings SET status='Cancelled'
WHERE booking_id='B-2004' AND session_id='S-N03' AND status='Confirmed';
UPDATE public.sessions
SET start_time = date '2026-11-27' + (start_time AT TIME ZONE 'Asia/Almaty')::time,
    end_time = date '2026-11-27' + (end_time AT TIME ZONE 'Asia/Almaty')::time,
    trainer_id = CASE WHEN session_id='S-N04' THEN 'T-G02' ELSE 'T-G03' END
WHERE session_id IN ('S-N01','S-N02','S-N03','S-N04','S-N05');
-- Place the existing progress history in the defence week.
UPDATE public.sessions SET start_time=start_time+interval '7 days',
                           end_time=end_time+interval '7 days'
WHERE session_id IN ('S-P00','S-P01','S-P02','S-P03','S-P04','S-P05');
DO $$
BEGIN
 IF (SELECT session_id FROM public.app_nearest_session('M-101','S-N01')) IS DISTINCT FROM 'S-N03' THEN
    RAISE EXCEPTION 'W08 initial state must return S-N03';
 END IF;
END $$;
COMMIT;
