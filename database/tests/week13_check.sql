SELECT current_database(), (SELECT count(*) FROM members) AS members,
 (SELECT count(*) FROM trainers) AS trainers, (SELECT count(*) FROM sessions) AS sessions,
 (SELECT count(*) FROM bookings) AS bookings;
SELECT s.session_id, s.start_time AT TIME ZONE 'Asia/Almaty' AS local_start,
 b.member_id, b.status FROM sessions s LEFT JOIN bookings b ON b.session_id=s.session_id AND b.status <> 'Cancelled'
 WHERE s.session_id LIKE 'S-G%' OR s.session_id LIKE 'S-N%' ORDER BY s.start_time;
BEGIN;
DO $$
BEGIN
 IF (SELECT session_id FROM app_nearest_session('M-101','S-N01')) IS DISTINCT FROM 'S-N03' THEN
    RAISE EXCEPTION 'W08 expected S-N03 before booking';
 END IF;
 INSERT INTO bookings(member_id,session_id) VALUES ('M-G01','S-N03');
 IF (SELECT session_id FROM app_nearest_session('M-101','S-N01')) IS DISTINCT FROM 'S-N05' THEN
    RAISE EXCEPTION 'W08 expected S-N05 after booking';
 END IF;
 RAISE NOTICE 'PASS W08: S-N03 then S-N05';
END $$;
ROLLBACK;
