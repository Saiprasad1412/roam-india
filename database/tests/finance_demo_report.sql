-- Disposable owner connection only. All rows and settings roll back.
BEGIN;
DO $$
DECLARE
  actor uuid := gen_random_uuid();
  customer uuid := gen_random_uuid();
  fixture_hash bytea := sha256(uuid_send(gen_random_uuid()));
  other_hash bytea := sha256(uuid_send(gen_random_uuid()));
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  IF EXISTS (SELECT FROM demo_bookings WHERE created_at >= '2004-02-27 18:30+00'
      AND created_at < '2004-03-02 18:30+00') THEN RAISE EXCEPTION 'Fixture period occupied'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role) VALUES
    (actor,actor::text||'@example.invalid','Temporary fixture','unusable','finance'),
    (customer,customer::text||'@example.invalid','Temporary fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES
    (fixture_hash,actor,now()+interval '1 hour'),(other_hash,customer,now()+interval '1 hour');
  INSERT INTO demo_bookings(user_id,request_key,draft,revision,slug,title,pickup,start_date,
    travelers,price,created_at,cancelled_at)
  SELECT customer,gen_random_uuid(),gen_random_uuid(),repeat('0',64),'fixture','Demo','Test',
    DATE '2004-04-01',people,amount,created,cancelled
  FROM (VALUES
    (1,100,timestamptz '2004-02-28 18:29:59+00',NULL::timestamptz),
    (3,8500,timestamptz '2004-02-28 18:30+00',NULL),
    (1,8500,timestamptz '2004-02-29 08:00+00',timestamptz '2004-03-02 09:00+00'),
    (2,9800,timestamptz '2004-02-29 18:29:59.999999+00',NULL),
    (1,400,timestamptz '2004-02-29 18:30+00',NULL)
  ) AS sample(people,amount,created,cancelled);
  PERFORM set_config('travel.test_actor',actor::text,true);
  PERFORM set_config('travel.test_hash',encode(fixture_hash,'hex'),true);
  PERFORM set_config('travel.test_customer',customer::text,true);
  PERFORM set_config('travel.test_other',encode(other_hash,'hex'),true);
END $$;

SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  result record;
  d date := DATE '2004-02-29';
BEGIN
  IF NOT row_security_active('demo_bookings') OR EXISTS(SELECT FROM demo_bookings)
    THEN RAISE EXCEPTION 'Runtime must not see individual records'; END IF;
  IF EXISTS(SELECT FROM finance_demo_report(d,d)) THEN RAISE EXCEPTION 'Missing context accepted'; END IF;
  PERFORM set_config('travel.finance_actor',current_setting('travel.test_customer'),true);
  PERFORM set_config('travel.finance_session',current_setting('travel.test_other'),true);
  IF EXISTS(SELECT FROM finance_demo_report(d,d)) THEN RAISE EXCEPTION 'Customer accepted'; END IF;
  PERFORM set_config('travel.finance_actor',current_setting('travel.test_actor'),true);
  IF EXISTS(SELECT FROM finance_demo_report(d,d)) THEN RAISE EXCEPTION 'Mismatched session accepted'; END IF;
  PERFORM set_config('travel.finance_session',current_setting('travel.test_hash'),true);
  SELECT * INTO STRICT result FROM finance_demo_report(d,d);
  IF (result.records,result.active,result.cancelled,result.active_inr,result.cancelled_inr,result.combined_inr)
      IS DISTINCT FROM (3::bigint,2::bigint,1::bigint,45100::numeric,8500::numeric,53600::numeric)
    THEN RAISE EXCEPTION 'Unexpected IST aggregate'; END IF;
  SELECT * INTO STRICT result FROM finance_demo_report(d-1,d+1);
  IF result.records<>5 OR result.combined_inr<>54100 THEN RAISE EXCEPTION 'Wrong multi-day report'; END IF;
  BEGIN
    PERFORM finance_demo_report(d,d+366);
    RAISE EXCEPTION 'Unbounded range accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
END $$;
DO $$
BEGIN
  IF NOT EXISTS(SELECT FROM finance_demo_report('2004-03-02','2004-03-02')
    WHERE records=0 AND active=0 AND cancelled=0 AND active_inr=0 AND cancelled_inr=0 AND combined_inr=0)
    THEN RAISE EXCEPTION 'Empty range did not return zeros'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
