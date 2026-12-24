-- Owner connection with existing SET ROLE authority. Temporary synthetic rows only.
BEGIN;
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  customer uuid := gen_random_uuid();
  fixture_hash bytea := sha256(uuid_send(gen_random_uuid()));
  other_hash bytea := sha256(uuid_send(gen_random_uuid()));
  booking uuid; trip uuid;
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role) VALUES
    (actor,actor::text||'@example.invalid','Fixture','unusable','customer'),
    (customer,customer::text||'@example.invalid','Fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES
    (fixture_hash,actor,now()+interval '1 hour'),(other_hash,customer,now()+interval '1 hour');
  FOR n IN 1..6 LOOP
    booking:=gen_random_uuid();
    trip:=gen_random_uuid();
    INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public)
      VALUES(trip,'lake-cruise',DATE '2099-03-01'+n,2,true,true);
    INSERT INTO demo_bookings(id,user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price)
      VALUES(booking,customer,gen_random_uuid(),gen_random_uuid(),repeat('0',64),'lake-cruise',
        'Demo walk','Kochi',DATE '2099-03-01'+n,2,5000);
    PERFORM set_config('travel.b'||n,booking::text,true);
    PERFORM set_config('travel.d'||n,trip::text,true);
  END LOOP;
  PERFORM set_config('travel.test_actor',actor::text,true);
  PERFORM set_config('travel.test_hash',encode(fixture_hash,'hex'),true);
  PERFORM set_config('travel.test_customer',customer::text,true);
  PERFORM set_config('travel.test_other',encode(other_hash,'hex'),true);
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid := current_setting('travel.test_customer')::uuid;
  h bytea := decode(current_setting('travel.test_other'),'hex');
  other uuid := current_setting('travel.test_actor')::uuid;
  oh bytea := decode(current_setting('travel.test_hash'),'hex');
  b uuid; d uuid; seat uuid; r jsonb; i record;
BEGIN
  IF has_table_privilege('test_bindings','SELECT,INSERT,UPDATE,DELETE') OR
     has_table_privilege('test_intents','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Direct access'; END IF;
  PERFORM set_config('travel.customer_id',a::text,true);
  FOR n IN 1..6 LOOP
    b:=current_setting('travel.b'||n)::uuid;
    d:=current_setting('travel.d'||n)::uuid;
    IF EXISTS(SELECT FROM test_reserve(a,h,b,true)) THEN RAISE EXCEPTION 'Unbound order'; END IF;
    IF n=1 THEN
      seat:=(customer_holds(a,h,'create',d,1,gen_random_uuid())#>>'{items,0,id}')::uuid;
      IF test_binding(a,h,b,seat)->>'status'<>'409' THEN RAISE EXCEPTION 'Count mismatch'; END IF;
      PERFORM customer_holds(a,h,'release',seat,NULL,NULL);
    END IF;
    seat:=(customer_holds(a,h,'create',d,2,gen_random_uuid())#>>'{items,0,id}')::uuid;
    IF seat IS NULL THEN RAISE EXCEPTION 'Missing hold'; END IF;
    IF test_binding(other,oh,b,seat)->>'status'<>'404' THEN RAISE EXCEPTION 'Other customer'; END IF;
    IF n=1 AND test_binding(a,h,current_setting('travel.b2')::uuid,seat)->>'status'<>'409'
      THEN RAISE EXCEPTION 'Date mismatch'; END IF;
    r:=test_binding(a,h,b,seat);
    IF r#>>'{items,0,bound,active}' IS DISTINCT FROM 'true' OR test_binding(a,h,b,seat)<>r
      THEN RAISE EXCEPTION 'Binding'; END IF;
    SELECT * INTO STRICT i FROM test_reserve(a,h,b,true);
    IF NOT i.fresh OR i.amount<>1000000 THEN RAISE EXCEPTION 'Invalid reservation'; END IF;
    IF EXISTS(SELECT FROM test_reserve(a,h,b,true) WHERE fresh) THEN RAISE EXCEPTION 'Duplicate'; END IF;
    IF NOT test_order(i.id,'order_Fixture'||n) THEN RAISE EXCEPTION 'Order'; END IF;
    IF test_order(i.id,'order_Second') THEN RAISE EXCEPTION 'Replaced'; END IF;
    IF test_capture('order_Fixture'||n,'pay_Fixture'||n,1,NULL)<>'conflict' THEN RAISE EXCEPTION 'Amount'; END IF;
    IF n=1 THEN
      IF test_capture('order_Fixture1','pay_Fixture1',1000000,'evt')<>'captured' THEN RAISE EXCEPTION 'Capture'; END IF;
      IF test_capture('order_Fixture1','pay_Fixture1',1000000,'evt')<>'duplicate' THEN RAISE EXCEPTION 'Replay'; END IF;
      IF test_capture('order_Fixture1','pay_Other',1000000,NULL)<>'conflict' THEN RAISE EXCEPTION 'Replacement'; END IF;
      IF customer_holds(a,h,'release',seat,NULL,NULL)->>'status'<>'409' THEN RAISE EXCEPTION 'Released'; END IF;
      BEGIN
        UPDATE demo_bookings SET cancelled_at=now() WHERE id=b;
        RAISE EXCEPTION 'Cancellation allowed';
      EXCEPTION WHEN SQLSTATE 'P0190' THEN NULL;
      END;
    ELSIF n=3 THEN
      PERFORM customer_holds(a,h,'release',seat,NULL,NULL);
    ELSIF n=4 THEN
      UPDATE demo_bookings SET cancelled_at=now() WHERE id=b;
    END IF;
  END LOOP;
END $$;
RESET ROLE;
UPDATE demo_holds SET created_at=now()-interval '20 minutes',expires=now()-interval '10 minutes'
 WHERE departure_id IN (current_setting('travel.d1')::uuid,current_setting('travel.d2')::uuid);
UPDATE demo_departures SET is_public=false WHERE id=current_setting('travel.d5')::uuid;
UPDATE test_intents SET expires=now()-interval '1 minute' WHERE booking=current_setting('travel.b6')::uuid;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  other uuid := current_setting('travel.test_actor')::uuid;
  oh bytea := decode(current_setting('travel.test_hash'),'hex');
BEGIN
  IF customer_holds(other,oh,'create',current_setting('travel.d1')::uuid,1,gen_random_uuid())->>'status'<>'409'
    THEN RAISE EXCEPTION 'Allocated seats reused'; END IF;
  IF customer_holds(other,oh,'create',current_setting('travel.d2')::uuid,2,gen_random_uuid())->>'status'<>'200'
    THEN RAISE EXCEPTION 'Expired seats unavailable'; END IF;
  FOR n IN 2..6 LOOP
    IF test_capture('order_Fixture'||n,'pay_Fixture'||n,1000000,NULL)<>'review'
      THEN RAISE EXCEPTION 'Late capture allocated %',n; END IF;
  END LOOP;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM test_bindings x JOIN demo_holds h ON h.id=x.hold_id
    JOIN test_intents i ON i.booking=x.booking WHERE i.order_id LIKE 'order_Fixture%'
    AND h.test_allocated_at IS NOT NULL)<>1 THEN RAISE EXCEPTION 'Allocation count'; END IF;
END $$;
ROLLBACK;
