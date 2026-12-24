-- Only for an empty, separately provisioned scratch database, never travel_local.
\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE
  who uuid:=gen_random_uuid();
  token bytea:=sha256(uuid_send(gen_random_uuid()));
  dep uuid; seat uuid; ticket uuid;
BEGIN
  IF current_database()<>'travel_race' OR EXISTS(SELECT FROM users)
    OR EXISTS(SELECT FROM demo_departures) OR NOT EXISTS(SELECT FROM public_catalog WHERE slug='lake-cruise')
    THEN RAISE EXCEPTION 'Require isolated schema and fictional catalogue only'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role)
    VALUES(who,who::text||'@example.invalid','Fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(token,who,now()+interval '15 minutes');
  FOR n IN 1..4 LOOP
    dep:=gen_random_uuid();
    seat:=gen_random_uuid();
    ticket:=gen_random_uuid();
    INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public)
      VALUES(dep,'lake-cruise',date '2099-10-01'+n,2,true,true);
    INSERT INTO demo_holds(id,owner_id,request_key,departure_id,seats,created_at,expires)
      VALUES(seat,who,gen_random_uuid(),dep,2,now(),now()+interval '10 minutes');
    INSERT INTO demo_bookings(id,user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price)
      VALUES(ticket,who,gen_random_uuid(),gen_random_uuid(),repeat('0',64),'lake-cruise',
        'Synthetic race','Kochi',date '2099-10-01'+n,2,5000);
    INSERT INTO test_bindings(booking,hold_id) VALUES(ticket,seat);
    INSERT INTO test_intents(booking,amount,state,order_id) VALUES(ticket,1000000,'ordered','order_Race'||n);
  END LOOP;
END $$;
COMMIT;
