BEGIN;
DO $$
DECLARE
  k text;
  uid uuid;
  h bytea;
  ticket uuid := gen_random_uuid();
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  FOREACH k IN ARRAY ARRAY['one','two','other','customer'] LOOP
    uid := gen_random_uuid();
    h := sha256(uuid_send(gen_random_uuid()));
    INSERT INTO users(id,email,display_name,password_hash,role)
      VALUES(uid,uid::text||'@example.invalid','Fixture','unusable',
        CASE WHEN k IN ('one','two') THEN 'support' ELSE 'customer' END);
    INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(h,uid,now()+interval '1 hour');
    PERFORM set_config('travel.test_'||k,uid::text,true);
    PERFORM set_config('travel.hash_'||k,encode(h,'hex'),true);
  END LOOP;
  INSERT INTO support_tickets(id,user_id,category,subject) VALUES(ticket,uid,'Other','Demo question');
  INSERT INTO support_messages(user_id,ticket_id,message) VALUES(uid,ticket,'Demo message');
  PERFORM set_config('travel.test_ticket',ticket::text,true);
END $$;

SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  ticket uuid := current_setting('travel.test_ticket')::uuid;
  ref text := left(encode(sha256(uuid_send(ticket)),'hex'),24);
  token uuid;
  fresh uuid;
BEGIN
  PERFORM set_config('travel.case_actor',current_setting('travel.test_other'),true);
  PERFORM set_config('travel.case_session',current_setting('travel.hash_other'),true);
  IF EXISTS(SELECT FROM demo_case_queue()) OR change_demo_case(ref,'claim',NULL,NULL)
    THEN RAISE EXCEPTION 'customer bypass'; END IF;
  PERFORM set_config('travel.case_actor',current_setting('travel.test_one'),true);
  IF change_demo_case(ref,'claim',NULL,NULL) THEN RAISE EXCEPTION 'wrong session'; END IF;
  PERFORM set_config('travel.case_session',current_setting('travel.hash_one'),true);
  IF NOT EXISTS(SELECT FROM demo_case_queue() q WHERE reference=ref AND NOT mine
      AND to_jsonb(q)-ARRAY['reference','category','created_at','mine']='{}'::jsonb)
    OR EXISTS(SELECT FROM demo_case_thread(ref)) THEN RAISE EXCEPTION 'queue boundary'; END IF;
  FOR i IN 1..2 LOOP
    IF NOT change_demo_case(ref,'claim',NULL,NULL) THEN RAISE EXCEPTION 'claim'; END IF;
  END LOOP;
  SELECT claim INTO STRICT token FROM demo_case_thread(ref) WHERE subject='Demo question'
    AND messages->0->>'message'='Demo message';
  IF change_demo_case(ref,'reply',token,'private@example.invalid') THEN RAISE EXCEPTION 'contact'; END IF;
  IF NOT change_demo_case(ref,'reply',token,'Demo response') THEN RAISE EXCEPTION 'reply'; END IF;
  PERFORM set_config('travel.case_actor',current_setting('travel.test_two'),true);
  PERFORM set_config('travel.case_session',current_setting('travel.hash_two'),true);
  IF EXISTS(SELECT FROM demo_case_queue() WHERE reference=ref) OR EXISTS(SELECT FROM demo_case_thread(ref))
    OR change_demo_case(ref,'claim',NULL,NULL) OR change_demo_case(ref,'reply',token,'Hidden')
    OR change_demo_case(ref,'release',token,NULL) THEN RAISE EXCEPTION 'cross agent'; END IF;
  PERFORM set_config('travel.case_actor',current_setting('travel.test_one'),true);
  PERFORM set_config('travel.case_session',current_setting('travel.hash_one'),true);
  FOR i IN 1..2 LOOP
    IF NOT change_demo_case(ref,'release',token,NULL) THEN RAISE EXCEPTION 'release'; END IF;
  END LOOP;
  PERFORM set_config('travel.case_actor',current_setting('travel.test_two'),true);
  PERFORM set_config('travel.case_session',current_setting('travel.hash_two'),true);
  IF NOT change_demo_case(ref,'claim',NULL,NULL) THEN RAISE EXCEPTION 'reassign'; END IF;
  SELECT claim INTO STRICT fresh FROM demo_case_thread(ref) WHERE jsonb_array_length(messages)=1;
  IF change_demo_case(ref,'reply',token,'Old') THEN RAISE EXCEPTION 'stale'; END IF;
  PERFORM set_config('travel.customer_id',current_setting('travel.test_other'),true);
  IF EXISTS(SELECT ticket_id FROM demo_case_responses WHERE ticket_id=ticket) THEN RAISE EXCEPTION 'other customer'; END IF;
  PERFORM set_config('travel.customer_id',current_setting('travel.test_customer'),true);
  IF NOT EXISTS(SELECT message FROM demo_case_responses WHERE ticket_id=ticket AND message='Demo response')
    THEN RAISE EXCEPTION 'missing response'; END IF;
  UPDATE support_tickets SET status='closed' WHERE id=ticket;
  PERFORM set_config('travel.customer_id','',true);
  IF change_demo_case(ref,'claim',NULL,NULL) OR change_demo_case(ref,'reply',fresh,'Closed')
    OR EXISTS(SELECT FROM demo_case_thread(ref)) THEN RAISE EXCEPTION 'closed'; END IF;
  PERFORM set_config('travel.customer_id',current_setting('travel.test_customer'),true);
  UPDATE support_tickets SET status='open' WHERE id=ticket;
  PERFORM set_config('travel.customer_id','',true);
  IF NOT EXISTS(SELECT FROM demo_case_queue() WHERE reference=ref AND NOT mine)
    OR change_demo_case(ref,'reply',fresh,'Stale') THEN RAISE EXCEPTION 'reopened'; END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM audit_events WHERE actor_id IN
    (current_setting('travel.test_one')::uuid,current_setting('travel.test_two')::uuid)
    AND action IN ('demo_case_claim','demo_case_release','demo_case_reply'))<>4
    THEN RAISE EXCEPTION 'audit mismatch'; END IF;
END $$;
ROLLBACK;
