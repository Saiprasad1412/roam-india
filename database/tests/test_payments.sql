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
    (actor,actor::text||'@example.invalid','Fixture','unusable','customer'),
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

END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid := current_setting('travel.test_customer')::uuid;
  h bytea := decode(current_setting('travel.test_other'),'hex');
  b uuid := current_setting('travel.test_booking')::uuid;
  i record;
BEGIN
  IF has_table_privilege('test_intents','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Direct access'; END IF;
  IF EXISTS(SELECT FROM test_reserve(current_setting('travel.test_actor')::uuid,
    decode(current_setting('travel.test_hash'),'hex'),b,true)) THEN RAISE EXCEPTION 'Other customer'; END IF;
  SELECT * INTO STRICT i FROM test_reserve(a,h,b,true);
  IF NOT i.fresh OR i.amount<>1000000 THEN RAISE EXCEPTION 'Invalid reservation'; END IF;
  IF EXISTS(SELECT FROM test_reserve(a,h,b,true) WHERE fresh) THEN RAISE EXCEPTION 'Duplicate'; END IF;
  IF NOT test_order(i.id,'order_Fixture') THEN RAISE EXCEPTION 'Order'; END IF;
  IF test_order(i.id,'order_Second') THEN RAISE EXCEPTION 'Replaced'; END IF;
  IF test_capture('order_Fixture','pay_Fixture',1,NULL)<>'conflict' THEN RAISE EXCEPTION 'Amount'; END IF;
  IF test_capture('order_Fixture','pay_Fixture',1000000,'evt')<>'captured' THEN RAISE EXCEPTION 'Capture'; END IF;
  IF test_capture('order_Fixture','pay_Fixture',1000000,'evt')<>'duplicate' THEN RAISE EXCEPTION 'Replay'; END IF;
  IF test_capture('order_Fixture','pay_Other',1000000,NULL)<>'conflict' THEN RAISE EXCEPTION 'Replacement'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
