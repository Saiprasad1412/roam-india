-- Disposable database only. Run as migration owner, with psql ON_ERROR_STOP.
BEGIN;
DO $$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  booking uuid;
  ticket uuid;
BEGIN
  INSERT INTO users(id,email,display_name,password_hash)
    SELECT uid,uid::text || '@example.invalid','Support test','disabled' FROM unnest(ARRAY[a,b]) AS u(uid);
  INSERT INTO demo_bookings(user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price)
    VALUES (a,gen_random_uuid(),gen_random_uuid(),repeat('0',64),'fixture','Simulation','Test',current_date+1,1,100)
    RETURNING id INTO booking;
  BEGIN
    INSERT INTO support_tickets(user_id,booking_id,category,subject) VALUES (b,booking,'Other','Invalid link');
    RAISE EXCEPTION 'Foreign booking reference allowed';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  INSERT INTO support_tickets(user_id,booking_id,category,subject) VALUES (a,booking,'Other','Test')
    RETURNING id INTO ticket;
  INSERT INTO support_messages(user_id,ticket_id,message) VALUES (a,ticket,'First');
  BEGIN
    INSERT INTO support_messages(user_id,ticket_id,message) VALUES (b,ticket,'Wrong owner');
    RAISE EXCEPTION 'Foreign message allowed';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
  DELETE FROM support_tickets WHERE id=ticket;
  IF EXISTS (SELECT FROM support_messages WHERE ticket_id=ticket) THEN
    RAISE EXCEPTION 'Orphan message';
  END IF;
END $$;
ROLLBACK;
