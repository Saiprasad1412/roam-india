-- Owner connection with existing SET ROLE authority. Temporary synthetic rows only.
BEGIN;
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  customer uuid := gen_random_uuid();
  fixture_hash bytea := sha256(uuid_send(gen_random_uuid()));
  other_hash bytea := sha256(uuid_send(gen_random_uuid()));
  trip uuid := gen_random_uuid();
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role) VALUES
    (actor,actor::text||'@example.invalid','Fixture','unusable','customer'),
    (customer,customer::text||'@example.invalid','Fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES
    (fixture_hash,actor,now()+interval '1 hour'),(other_hash,customer,now()+interval '1 hour');
  INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public)
    VALUES(trip,'lake-cruise',DATE '2099-06-12',2,true,true);
  INSERT INTO demo_holds(owner_id,request_key,departure_id,seats,created_at,expires)
    VALUES(actor,gen_random_uuid(),trip,2,now()-interval '20 minutes',now()-interval '10 minutes');
  PERFORM set_config('travel.test_actor',actor::text,true);
  PERFORM set_config('travel.test_hash',encode(fixture_hash,'hex'),true);
  PERFORM set_config('travel.test_customer',customer::text,true);
  PERFORM set_config('travel.test_other',encode(other_hash,'hex'),true);
  PERFORM set_config('travel.test_trip',trip::text,true);
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid := current_setting('travel.test_actor')::uuid;
  b uuid := current_setting('travel.test_customer')::uuid;
  ha bytea := decode(current_setting('travel.test_hash'),'hex');
  hb bytea := decode(current_setting('travel.test_other'),'hex');
  t uuid := current_setting('travel.test_trip')::uuid;
  k uuid := gen_random_uuid();
  r jsonb;
  h uuid;
BEGIN
  IF has_table_privilege('demo_holds','SELECT,INSERT,UPDATE,DELETE') OR
     has_table_privilege('demo_departures','SELECT,INSERT,UPDATE,DELETE') THEN RAISE EXCEPTION 'unsafe grants'; END IF;
  IF customer_holds(a,hb,'history',NULL,NULL,NULL)->>'status'<>'403' THEN RAISE EXCEPTION 'wrong session'; END IF;
  IF customer_holds(a,ha,'history',NULL,NULL,NULL)#>>'{items,0,status}'<>'expired'
    OR NOT EXISTS(SELECT FROM public_departures WHERE id=t AND remaining=2) THEN RAISE EXCEPTION 'expiry'; END IF;
  r:=customer_holds(a,ha,'create',t,2,k);
  h:=(r#>>'{items,0,id}')::uuid;
  IF h IS NULL OR customer_holds(a,ha,'create',t,2,k)<>r THEN RAISE EXCEPTION 'retry'; END IF;
  IF customer_holds(a,ha,'create',t,1,k)->>'status'<>'409' THEN RAISE EXCEPTION 'changed quantity'; END IF;
  IF customer_holds(b,hb,'create',t,1,k)->>'status'<>'409' THEN RAISE EXCEPTION 'overbook'; END IF;
  IF customer_holds(b,hb,'history',NULL,NULL,NULL)->'items'<>'[]'::jsonb OR
     customer_holds(b,hb,'release',h,NULL,NULL)->>'status'<>'404' THEN RAISE EXCEPTION 'owner'; END IF;
  FOR n IN 1..2 LOOP
    IF customer_holds(a,ha,'release',h,NULL,NULL)#>>'{items,0,status}'<>'released' THEN RAISE EXCEPTION 'release'; END IF;
  END LOOP;
  IF NOT EXISTS(SELECT FROM public_departures WHERE id=t AND remaining=2) THEN RAISE EXCEPTION 'count'; END IF;
END $$;
RESET ROLE;
UPDATE demo_departures SET active=false WHERE id=current_setting('travel.test_trip')::uuid;
DO $$
BEGIN
  IF EXISTS(SELECT FROM public_departures WHERE id=current_setting('travel.test_trip')::uuid)
    THEN RAISE EXCEPTION 'inactive exposed'; END IF;
END $$;
ROLLBACK;
