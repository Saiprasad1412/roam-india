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
-- 020: run after the 019 assertions in this same rollback transaction.
DO $$
DECLARE
  f uuid:=gen_random_uuid();
  h bytea:=sha256(uuid_send(gen_random_uuid()));
BEGIN
  INSERT INTO users(id,email,display_name,password_hash,role)
    VALUES(f,f::text||'@example.invalid','Fixture','unusable','finance');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(h,f,now()+interval '1 hour');
  PERFORM set_config('travel.f',f::text,true);
  PERFORM set_config('travel.fh',encode(h,'hex'),true);
  PERFORM set_config('travel.i1',(SELECT id::text FROM test_intents WHERE order_id='order_Fixture1'),true);
  PERFORM set_config('travel.i2',(SELECT id::text FROM test_intents WHERE order_id='order_Fixture2'),true);
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid:=current_setting('travel.test_customer')::uuid;
  h bytea:=decode(current_setting('travel.test_other'),'hex');
  f uuid:=current_setting('travel.f')::uuid;
  fh bytea:=decode(current_setting('travel.fh'),'hex');
  b uuid:=current_setting('travel.b1')::uuid;
  i uuid:=current_setting('travel.i1')::uuid;
  j uuid:=current_setting('travel.i2')::uuid;
  r jsonb;
BEGIN
  IF has_table_privilege('customer_notices','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('notice_sources','SELECT') OR has_function_privilege('record_notice()','EXECUTE')
    THEN RAISE EXCEPTION 'Direct notice access'; END IF;
  IF customer_inbox(a,fh,NULL,10,NULL)->>'status'<>'403' THEN RAISE EXCEPTION 'Wrong inbox session'; END IF;
  IF customer_inbox(f,fh,NULL,10,NULL)->>'status'<>'403' THEN RAISE EXCEPTION 'Finance inbox'; END IF;
  IF has_table_privilege('test_review_events','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'Direct ledger access'; END IF;
  IF test_review(a,h,true,NULL,'queue')->>'status'<>'403' THEN RAISE EXCEPTION 'Role'; END IF;
  IF test_review(f,h,true,NULL,'queue')->>'status'<>'403' THEN RAISE EXCEPTION 'Session'; END IF;
  IF test_review(current_setting('travel.test_actor')::uuid,decode(current_setting('travel.test_hash'),'hex'),
      false,b,'request')->>'status'<>'404' THEN RAISE EXCEPTION 'Other customer'; END IF;
  IF test_review(f,fh,true,i,'cancel')->>'status'<>'409' THEN RAISE EXCEPTION 'No request'; END IF;
  r:=test_review(a,h,false,b,'request');
  IF r#>>'{items,0,allocated}' IS DISTINCT FROM 'true' OR test_review(a,h,false,b,'request')<>r
    THEN RAISE EXCEPTION 'Request replay'; END IF;
  r:=test_review(f,fh,true,NULL,'queue');
  IF NOT EXISTS(SELECT FROM jsonb_array_elements(r->'items') q WHERE q->>'reference'=i::text)
    OR r::text LIKE '%'||a::text||'%' THEN RAISE EXCEPTION 'Queue projection'; END IF;
  FOR n IN 1..2 LOOP
    IF test_review(f,fh,true,j,'acknowledge')->>'status'<>'200' THEN RAISE EXCEPTION 'Exception'; END IF;
    IF test_review(f,fh,true,i,'cancel')->>'status'<>'200' THEN RAISE EXCEPTION 'Resolution'; END IF;
  END LOOP;
  IF test_review(f,fh,true,i,'decline')->>'status'<>'409' THEN RAISE EXCEPTION 'Decision changed'; END IF;
  IF NOT EXISTS(SELECT FROM public_departures WHERE id=current_setting('travel.d1')::uuid AND remaining=2)
    THEN RAISE EXCEPTION 'Capacity not restored'; END IF;
  r:=test_review(a,h,false,b,'status');
  IF r#>>'{items,0,decision}' IS DISTINCT FROM 'cancel' OR r#>>'{items,0,cancelled}' IS DISTINCT FROM 'true'
    THEN RAISE EXCEPTION 'Customer projection'; END IF;
  IF EXISTS(SELECT FROM customer_payment_history(current_setting('travel.test_actor')::uuid,
       decode(current_setting('travel.test_hash'),'hex'),b,1))
    OR EXISTS(SELECT FROM customer_payment_history(a,fh,NULL,1))
    OR EXISTS(SELECT FROM customer_payment_history(f,fh,NULL,1))
    OR EXISTS(SELECT FROM customer_payment_history(a,h,b,2))
    THEN RAISE EXCEPTION 'History isolation'; END IF;
  IF (SELECT count(*) FROM customer_payment_history(a,h,b,1) q
       WHERE booking=b AND cancelled AND NOT expired AND state='captured'
       AND paise='1000000' AND currency='INR'
       AND to_jsonb(q)-ARRAY['booking','title','trip_date','paise','currency','state','cancelled','expired']='{}'::jsonb)<>1
    OR NOT EXISTS(SELECT FROM customer_payment_history(a,h,current_setting('travel.b2')::uuid,1)
                  WHERE state='review' AND NOT expired)
    THEN RAISE EXCEPTION 'History projection'; END IF;
  PERFORM test_review(a,h,false,current_setting('travel.b2')::uuid,'request');
  IF test_review(f,fh,true,j,'decline')->>'status'<>'200' THEN RAISE EXCEPTION 'Decline'; END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM customer_notices WHERE booking=current_setting('travel.b1')::uuid
      AND kind IN ('booking_created','test_captured','review_requested','cancel_accepted','booking_cancelled')
      AND owner_id=current_setting('travel.test_customer')::uuid AND read_at IS NULL)<>5
    THEN RAISE EXCEPTION 'Booking notification history'; END IF;
  IF (SELECT count(*) FROM customer_notices WHERE booking=current_setting('travel.b2')::uuid
      AND kind IN ('test_review','exception_seen','cancel_declined'))<>3
    THEN RAISE EXCEPTION 'Review notices'; END IF;
  IF (SELECT count(*) FROM customer_notices n JOIN test_bindings x ON x.hold_id=n.hold_id
      WHERE x.booking=current_setting('travel.b1')::uuid AND n.kind IN ('hold_created','hold_released'))<>2
    THEN RAISE EXCEPTION 'Hold notices'; END IF;
  IF (SELECT count(*) FROM test_review_events WHERE intent IN
    (current_setting('travel.i1')::uuid,current_setting('travel.i2')::uuid))<>5
    THEN RAISE EXCEPTION 'Ledger mismatch'; END IF;
  IF NOT EXISTS(SELECT FROM test_intents WHERE id=current_setting('travel.i1')::uuid AND state='captured'
    AND payment='pay_Fixture1') THEN RAISE EXCEPTION 'Payment changed'; END IF;
  BEGIN
    DELETE FROM test_review_events WHERE intent=current_setting('travel.i1')::uuid;
    RAISE EXCEPTION 'Mutable ledger' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
END $$;
ROLLBACK;
