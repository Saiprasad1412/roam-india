BEGIN;
DO $$ DECLARE a uuid:=gen_random_uuid(); missed uuid; full_batch uuid; BEGIN
 INSERT INTO users(id,email,display_name,password_hash) VALUES(a,a::text||'@example.invalid','Group cutoff QA','disabled');
 INSERT INTO demo_departures(slug,departure,capacity,active,is_public,group_batch,group_price,group_cutoff)
 VALUES('south-coastal-karnataka','2001-01-15',12,true,true,true,7999,'2001-01-13') RETURNING id INTO missed;
 INSERT INTO demo_departures(slug,departure,capacity,active,is_public,group_batch,group_price,group_cutoff)
 VALUES('south-coastal-karnataka','2001-02-15',12,true,true,true,7999,'2001-02-13') RETURNING id INTO full_batch;
 INSERT INTO demo_group_reservations(departure_id,owner_id,request_key,seats,price,held_until,reserved_at)
 VALUES(full_batch,a,gen_random_uuid(),12,7999,'2001-02-10 12:10Z','2001-02-10 12:01Z');
 IF (SELECT state FROM public_group_departures WHERE id=missed) IS DISTINCT FROM 'Cancelled'
 OR (SELECT state FROM public_group_departures WHERE id=full_batch) IS DISTINCT FROM 'Completed' THEN
 RAISE EXCEPTION 'Incorrect group cutoff or completion state'; END IF;
END $$;
ROLLBACK;
