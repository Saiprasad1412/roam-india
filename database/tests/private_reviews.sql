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
    (actor,actor::text||'@example.invalid','Fixture','unusable','support'),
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

  actor:=gen_random_uuid();
  fixture_hash:=sha256(uuid_send(gen_random_uuid()));
  INSERT INTO users(id,email,display_name,password_hash,role)
    VALUES(actor,actor::text||'@example.invalid','Other','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(fixture_hash,actor,now()+interval '1 hour');
  PERFORM set_config('travel.other',actor::text,true);
  PERFORM set_config('travel.other_hash',encode(fixture_hash,'hex'),true);
  PERFORM set_config('travel.catalog_before',(SELECT jsonb_agg(to_jsonb(p) ORDER BY slug)::text FROM public_catalog p),true);
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
BEGIN
  IF has_table_privilege('private_reviews','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('private_review_decisions','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('review_eligible','SELECT') THEN RAISE EXCEPTION 'Direct access'; END IF;
  IF private_review(current_setting('travel.test_customer')::uuid,decode(current_setting('travel.test_other'),'hex'),
    false,'save',current_setting('travel.test_booking')::uuid,0,4,'Demo experience',NULL)->>'status'<>'404'
    THEN RAISE EXCEPTION 'Incomplete checklist'; END IF;
END $$;
RESET ROLE;
INSERT INTO demo_fulfilment_checks(booking_id,item)
 SELECT current_setting('travel.test_booking')::uuid,v FROM unnest(ARRAY['transport','itinerary','accommodation']) v;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid:=current_setting('travel.test_customer')::uuid;
  h bytea:=decode(current_setting('travel.test_other'),'hex');
  f uuid:=current_setting('travel.test_actor')::uuid;
  fh bytea:=decode(current_setting('travel.test_hash'),'hex');
  b uuid:=current_setting('travel.test_booking')::uuid;
  r uuid;
  q jsonb;
BEGIN
  IF private_review(a,h,true,'list',NULL,NULL,NULL,NULL,1)->>'status'<>'403'
    OR private_review(f,h,true,'list',NULL,NULL,NULL,NULL,1)->>'status'<>'403'
    OR private_review(f,fh,false,'list',NULL,NULL,NULL,NULL,1)->>'status'<>'403'
    THEN RAISE EXCEPTION 'Scope bypass'; END IF;
  IF private_review(current_setting('travel.other')::uuid,decode(current_setting('travel.other_hash'),'hex'),
    false,'save',b,0,4,'Demo experience',NULL)->>'status'<>'404' THEN RAISE EXCEPTION 'Other owner'; END IF;
  FOR i IN 1..2 LOOP
    IF private_review(a,h,false,'save',b,0,4,'Demo experience',NULL)->>'status'<>'204'
      THEN RAISE EXCEPTION 'Draft replay'; END IF;
  END LOOP;
  IF private_review(a,h,false,'save',b,0,3,'Changed experience',NULL)->>'status'<>'409'
    THEN RAISE EXCEPTION 'Stale edit'; END IF;
  IF private_review(f,fh,true,'list',NULL,NULL,NULL,NULL,1)->'items'<>'[]'::jsonb
    THEN RAISE EXCEPTION 'Private draft exposed. Use clean scratch data'; END IF;
  FOR i IN 1..2 LOOP
    IF private_review(a,h,false,'submit',b,1,NULL,NULL,NULL)->>'status'<>'204'
      THEN RAISE EXCEPTION 'Submit replay'; END IF;
  END LOOP;
  q:=private_review(f,fh,true,'list',NULL,NULL,NULL,NULL,1)#>'{items,0}';
  r:=(q->>'reference')::uuid;
  IF r IS NULL OR r=b OR q-ARRAY['reference','revision','rating','body','status','demo']<>'{}'::jsonb
    THEN RAISE EXCEPTION 'Queue projection'; END IF;
  FOR i IN 1..2 LOOP
    IF private_review(f,fh,true,'changes',r,2,NULL,NULL,NULL)->>'status'<>'204'
      THEN RAISE EXCEPTION 'Decision replay'; END IF;
  END LOOP;
  IF private_review(a,h,false,'save',b,3,3,'Revised demo experience',NULL)->>'status'<>'204'
    THEN RAISE EXCEPTION 'Edit'; END IF;
  IF private_review(a,h,false,'submit',b,4,NULL,NULL,NULL)->>'status'<>'204'
    THEN RAISE EXCEPTION 'Resubmit'; END IF;
  IF private_review(f,fh,true,'reviewed',r,2,NULL,NULL,NULL)->>'status'<>'409'
    THEN RAISE EXCEPTION 'Stale decision'; END IF;
  IF private_review(f,fh,true,'reviewed',r,5,NULL,NULL,NULL)->>'status'<>'204'
    THEN RAISE EXCEPTION 'Review'; END IF;
  IF private_review(a,h,false,'save',b,6,4,'Edited after review',NULL)->>'status'<>'409'
    THEN RAISE EXCEPTION 'Final edit'; END IF;
END $$;
RESET ROLE;
DO $$
DECLARE b uuid:=current_setting('travel.test_booking')::uuid;
BEGIN
  IF (SELECT count(*) FROM private_review_decisions d JOIN private_reviews r ON d.review_id=r.id
    WHERE r.booking=b)<>2 THEN RAISE EXCEPTION 'History'; END IF;
  BEGIN
    DELETE FROM private_review_decisions WHERE review_id=(SELECT id FROM private_reviews WHERE booking=b);
    RAISE EXCEPTION 'Mutable history' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  UPDATE demo_bookings SET cancelled_at=now() WHERE id=b;
  IF EXISTS(SELECT FROM review_eligible WHERE id=b) THEN RAISE EXCEPTION 'Cancelled booking'; END IF;
  IF (SELECT jsonb_agg(to_jsonb(p) ORDER BY slug)::text FROM public_catalog p)
    IS DISTINCT FROM current_setting('travel.catalog_before') THEN RAISE EXCEPTION 'Public change'; END IF;
END $$;
ROLLBACK;
