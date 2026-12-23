-- Owner connection with existing SET ROLE authority. Temporary synthetic rows only.
BEGIN;
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  customer uuid := gen_random_uuid();
  fixture_hash bytea := sha256(uuid_send(gen_random_uuid()));
  other_hash bytea := sha256(uuid_send(gen_random_uuid()));
  booking uuid := gen_random_uuid();
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role) VALUES
    (actor,actor::text||'@example.invalid','Fixture','unusable','ops'),
    (customer,customer::text||'@example.invalid','Fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES
    (fixture_hash,actor,now()+interval '1 hour'),(other_hash,customer,now()+interval '1 hour');
  INSERT INTO demo_bookings(id,user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price)
    VALUES(booking,customer,gen_random_uuid(),gen_random_uuid(),repeat('0',64),'fixture',
      'Demo walk','Kochi',DATE '2099-03-01',2,5000);
  PERFORM set_config('travel.test_actor',actor::text,true);
  PERFORM set_config('travel.test_hash',encode(fixture_hash,'hex'),true);
  PERFORM set_config('travel.test_customer',customer::text,true);
  PERFORM set_config('travel.test_other',encode(other_hash,'hex'),true);
  PERFORM set_config('travel.test_booking',booking::text,true);
  PERFORM set_config('travel.test_ref',left(encode(sha256(uuid_send(booking)),'hex'),24),true);
  PERFORM set_config('travel.test_before',(SELECT to_jsonb(b)::text FROM demo_bookings b WHERE id=booking),true);
END $$;

SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  ref text := current_setting('travel.test_ref');
  entry record;
BEGIN
  IF NOT row_security_active('demo_bookings') OR EXISTS(SELECT FROM demo_bookings)
     OR has_table_privilege('demo_fulfilment_checks','SELECT,INSERT,UPDATE,DELETE')
    THEN RAISE EXCEPTION 'Unexpected direct access'; END IF;
  IF EXISTS(SELECT FROM demo_ops_queue()) THEN RAISE EXCEPTION 'Missing context accepted'; END IF;
  PERFORM set_config('travel.ops_actor',current_setting('travel.test_customer'),true);
  PERFORM set_config('travel.ops_session',current_setting('travel.test_other'),true);
  IF EXISTS(SELECT FROM demo_ops_queue()) OR set_demo_ops_check(ref,'transport',true)
    THEN RAISE EXCEPTION 'Customer allowed'; END IF;
  PERFORM set_config('travel.ops_actor',current_setting('travel.test_actor'),true);
  IF EXISTS(SELECT FROM demo_ops_queue()) THEN RAISE EXCEPTION 'Mismatched hash'; END IF;
  PERFORM set_config('travel.ops_session',current_setting('travel.test_hash'),true);
  SELECT * INTO STRICT entry FROM demo_ops_queue() WHERE reference=ref;
  IF to_jsonb(entry) IS DISTINCT FROM jsonb_build_object('reference',ref,'title','Demo walk',
    'trip_date','2099-03-01','travelers',2,'pickup','Kochi','itinerary',false,'transport',false,'accommodation',false)
    THEN RAISE EXCEPTION 'Incorrect initial projection'; END IF;
  IF set_demo_ops_check(ref,'cancelled_at',true) OR set_demo_ops_check(ref,'transport',NULL)
    THEN RAISE EXCEPTION 'Invalid check accepted'; END IF;
  PERFORM set_demo_ops_check(ref,'transport',false);
  PERFORM set_demo_ops_check(ref,'transport',true);
  PERFORM set_demo_ops_check(ref,'transport',true);
  PERFORM set_demo_ops_check(ref,'itinerary',true);
  PERFORM set_demo_ops_check(ref,'accommodation',true);
  IF NOT EXISTS(SELECT FROM demo_ops_queue() WHERE reference=ref AND transport AND accommodation AND itinerary)
    THEN RAISE EXCEPTION 'Checks missing'; END IF;
  PERFORM set_demo_ops_check(ref,'transport',false);
  IF NOT EXISTS(SELECT FROM demo_ops_queue() WHERE reference=ref AND NOT transport AND accommodation AND itinerary)
    THEN RAISE EXCEPTION 'Reversal failed'; END IF;
END $$;

RESET ROLE;
DO $$
DECLARE
  booking uuid := current_setting('travel.test_booking')::uuid;
BEGIN
  IF (SELECT to_jsonb(b)::text FROM demo_bookings b WHERE id=booking) IS DISTINCT FROM current_setting('travel.test_before')
    THEN RAISE EXCEPTION 'Checklist changed booking'; END IF;
  -- Simulate a separate cancellation only on this rollback fixture.
  UPDATE demo_bookings SET cancelled_at=clock_timestamp() WHERE id=booking;
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  ref text := current_setting('travel.test_ref');
BEGIN
  IF EXISTS(SELECT FROM demo_ops_queue() WHERE reference=ref) OR set_demo_ops_check(ref,'transport',true)
    OR set_demo_ops_check(ref,'itinerary',false)
    THEN RAISE EXCEPTION 'Cancelled record accessible'; END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM audit_events WHERE actor_id=current_setting('travel.test_actor')::uuid)<>4
     OR (SELECT count(*) FROM demo_fulfilment_checks WHERE booking_id=current_setting('travel.test_booking')::uuid)<>2
    THEN RAISE EXCEPTION 'Unexpected audit or state change'; END IF;
END $$;
ROLLBACK;
