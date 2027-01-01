-- Rollback-only synthetic local fixture. No existing user, departure, hold or notice is changed.
BEGIN;
DO $$ BEGIN IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Unexpected database'; END IF; END $$;
CREATE TEMP TABLE qa_waitlist_notice_actor(actor uuid,token bytea,tag text PRIMARY KEY) ON COMMIT DROP;
INSERT INTO qa_waitlist_notice_actor
 SELECT gen_random_uuid(),sha256(uuid_send(gen_random_uuid())),tag FROM (VALUES ('owner'),('other'),('staff')) t(tag);
INSERT INTO users(id,email,display_name,password_hash,role)
 SELECT actor,actor::text||'@example.invalid','Temporary waitlist inbox QA','unusable',
   CASE WHEN tag='staff' THEN 'support' ELSE 'customer' END FROM qa_waitlist_notice_actor;
INSERT INTO sessions(token_hash,user_id,expires_at)
 SELECT token,actor,clock_timestamp()+interval '1 hour' FROM qa_waitlist_notice_actor;

CREATE TEMP TABLE qa_waitlist_notice_departure(tag text PRIMARY KEY,did uuid,rid uuid,holder uuid,day date) ON COMMIT DROP;
WITH safe_date AS (
 SELECT greatest((statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+30,
   coalesce(max(departure)+10,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+30)) AS first_day
 FROM demo_departures WHERE slug='south-coastal-karnataka'
)
INSERT INTO qa_waitlist_notice_departure
 SELECT x.tag,gen_random_uuid(),gen_random_uuid(),a.actor,first_day+x.offset_days
 FROM safe_date CROSS JOIN (VALUES ('available',0),('removed',10),('changed',20),('own',30),('prior',40)) x(tag,offset_days)
 JOIN qa_waitlist_notice_actor a ON a.tag=CASE WHEN x.tag='prior' THEN 'owner' ELSE 'other' END;
INSERT INTO demo_departures(id,slug,departure,capacity,active,is_public,group_batch,group_price,group_cutoff)
 SELECT did,'south-coastal-karnataka',day,4,true,true,true,7999,day-2 FROM qa_waitlist_notice_departure;
INSERT INTO demo_group_reservations(id,departure_id,owner_id,request_key,seats,price,held_until)
 SELECT rid,did,holder,gen_random_uuid(),CASE WHEN tag='prior' THEN 1 ELSE 2 END,7999,clock_timestamp()+interval '1 hour'
 FROM qa_waitlist_notice_departure;

-- The only grants are on disposable fixture lookup tables, never protected data.
GRANT SELECT ON qa_waitlist_notice_actor,qa_waitlist_notice_departure TO travel_app;
SET LOCAL ROLE travel_app;
DO $$
DECLARE a uuid;b uuid;staff uuid;ta bytea;tb bytea;ts bytea; x jsonb; w uuid; d record;
BEGIN
 SELECT actor,token INTO a,ta FROM qa_waitlist_notice_actor WHERE tag='owner';
 SELECT actor,token INTO b,tb FROM qa_waitlist_notice_actor WHERE tag='other';
 SELECT actor,token INTO staff,ts FROM qa_waitlist_notice_actor WHERE tag='staff';
 IF (customer_inbox(a,tb,NULL,25,NULL)->>'status')::int<>403
 OR (customer_inbox(staff,ts,NULL,25,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Authentication boundary'; END IF;
 IF (customer_inbox(a,ta,NULL,26,NULL)->>'status')::int<>400 THEN RAISE EXCEPTION 'Page limit'; END IF;
 FOR d IN SELECT * FROM qa_waitlist_notice_departure WHERE tag<>'prior' LOOP
  IF (SELECT remaining FROM public_group_departures WHERE id=d.did) IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Expected synthetic held stock'; END IF;
  x:=demo_group_waitlist_action(a,ta,'join',d.did,3);
  IF (x->>'status')::int<>200 OR NOT EXISTS(SELECT FROM jsonb_array_elements(x->'items') i WHERE i->>'departure_id'=d.did::text AND i->>'status'='Waiting')
    THEN RAISE EXCEPTION 'Waitlist join failed for %',d.tag; END IF;
 END LOOP;
 x:=customer_inbox(a,ta,NULL,25,NULL);
 IF (x->>'status')::int<>200 OR jsonb_array_length(x#>'{inbox,items}')<>1
 OR x#>>'{inbox,items,0,kind}'<>'group_held' OR x#>'{inbox,items,0,waitlist_id}' IS DISTINCT FROM 'null'::jsonb
 OR x#>>'{inbox,unread}'<>'1' THEN RAISE EXCEPTION 'Waiting must not create availability notice; existing group notice expected'; END IF;
 IF (customer_inbox(b,tb,NULL,25,NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Other owner inbox failed'; END IF;
 SELECT (i->>'id')::uuid INTO w FROM jsonb_array_elements(demo_group_waitlist_action(a,ta,'history',NULL,NULL)->'items') i
 WHERE i->>'departure_id'=(SELECT did::text FROM qa_waitlist_notice_departure WHERE tag='removed');
 IF w IS NULL OR (demo_group_waitlist_action(a,ta,'remove',w,NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Remove fixture failed'; END IF;
 FOR d IN SELECT * FROM qa_waitlist_notice_departure WHERE tag<>'prior' LOOP
  IF (demo_group_action(b,tb,'cancel',d.rid,NULL,NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Release fixture failed for %',d.tag; END IF;
 END LOOP;
 -- Exactly enough seats remain for the requested quantity, but owner already holds one.
 IF (demo_group_action(a,ta,'hold',(SELECT did FROM qa_waitlist_notice_departure WHERE tag='own'),1,gen_random_uuid())->>'status')::int<>200
 THEN RAISE EXCEPTION 'Own hold fixture failed'; END IF;
END $$;
RESET ROLE;
CREATE TEMP TABLE qa_waitlist_notice_prior(prior_notice uuid) ON COMMIT DROP;
INSERT INTO qa_waitlist_notice_prior SELECT n.id FROM customer_notices n
 WHERE n.owner_id=(SELECT actor FROM qa_waitlist_notice_actor WHERE tag='owner')
   AND n.group_reservation=(SELECT rid FROM qa_waitlist_notice_departure WHERE tag='prior')
   AND n.kind='group_held';
GRANT SELECT ON qa_waitlist_notice_prior TO travel_app;

-- Simulate a published date change only on the synthetic departure after join.
UPDATE demo_departures SET departure=departure+1
 WHERE id=(SELECT did FROM qa_waitlist_notice_departure WHERE tag='changed');
DO $$
DECLARE a uuid;w uuid;g uuid;
BEGIN
 SELECT actor INTO a FROM qa_waitlist_notice_actor WHERE tag='owner';
 SELECT id INTO w FROM demo_group_waitlists WHERE owner_id=a AND departure_id=(SELECT did FROM qa_waitlist_notice_departure WHERE tag='available');
 SELECT rid INTO g FROM qa_waitlist_notice_departure WHERE tag='prior';
 IF w IS NULL OR g IS NULL THEN RAISE EXCEPTION 'Fixture missing'; END IF;
 BEGIN
  INSERT INTO customer_notices(owner_id,waitlist_id,group_reservation,kind) VALUES(a,w,g,'waitlist_available');
  RAISE EXCEPTION 'Multiple notice references accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  INSERT INTO customer_notices(owner_id,waitlist_id,kind) VALUES(a,w,'booking_created');
  RAISE EXCEPTION 'Non-waitlist kind accepted with waitlist reference';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
  INSERT INTO customer_notices(owner_id,group_reservation,kind) VALUES(a,g,'waitlist_available');
  RAISE EXCEPTION 'Waitlist kind accepted without waitlist reference';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;

SET LOCAL ROLE travel_app;
DO $$
DECLARE a uuid;b uuid;ta bytea;tb bytea;x jsonb; y jsonb; notice jsonb; prior_id uuid; notice_id uuid; w uuid;
 before_stock jsonb;after_stock jsonb;first_read text;
BEGIN
 SELECT actor,token INTO a,ta FROM qa_waitlist_notice_actor WHERE tag='owner';
 SELECT actor,token INTO b,tb FROM qa_waitlist_notice_actor WHERE tag='other';
 SELECT (i->>'id')::uuid INTO w FROM jsonb_array_elements(demo_group_waitlist_action(a,ta,'history',NULL,NULL)->'items') i
 WHERE i->>'departure_id'=(SELECT did::text FROM qa_waitlist_notice_departure WHERE tag='available');
 IF w IS NULL THEN RAISE EXCEPTION 'Owner active waitlist fixture missing'; END IF;
 -- Recover the pre-existing first notice with the latest read temporarily
 -- avoided: the first notice ID is obtained via the stored fixture below.
 SELECT prior_notice INTO prior_id FROM qa_waitlist_notice_prior;
 IF prior_id IS NULL THEN RAISE EXCEPTION 'Prior cursor fixture missing'; END IF;
 IF (SELECT remaining FROM public_group_departures WHERE id=(SELECT did FROM qa_waitlist_notice_departure WHERE tag='available')) IS DISTINCT FROM 4
 OR (SELECT remaining FROM public_group_departures WHERE id=(SELECT did FROM qa_waitlist_notice_departure WHERE tag='own')) IS DISTINCT FROM 3
 THEN RAISE EXCEPTION 'Unexpected release or own hold stock'; END IF;
 SELECT jsonb_agg(jsonb_build_object('id',p.id,'booked',p.booked,'held',p.held,'remaining',p.remaining,'state',p.state) ORDER BY p.id)
 INTO before_stock FROM public_group_departures p JOIN qa_waitlist_notice_departure q ON q.did=p.id;
 x:=customer_inbox(a,ta,prior_id,25,NULL);
 IF (x->>'status')::int<>200 OR x#>>'{inbox,unread}'<>'1' OR jsonb_array_length(x#>'{inbox,items}')<>0 THEN RAISE EXCEPTION 'Pagination produced an observation'; END IF;
 IF (customer_inbox(a,ta,prior_id,NULL,prior_id)->>'status')::int<>400 THEN RAISE EXCEPTION 'Mixed cursor and mark accepted'; END IF;
 x:=customer_inbox(a,ta,NULL,25,NULL);
 IF (x->>'status')::int<>200 OR (SELECT count(*) FROM jsonb_array_elements(x#>'{inbox,items}') i WHERE i->>'kind'='waitlist_available')<>1
 THEN RAISE EXCEPTION 'Expected exactly one owner availability notice; removed/date changed/own hold suppressed'; END IF;
 SELECT i INTO notice FROM jsonb_array_elements(x#>'{inbox,items}') i WHERE i->>'kind'='waitlist_available';
 notice_id:=(notice->>'id')::uuid;
 IF notice_id IS NULL OR notice->>'waitlist_id' IS DISTINCT FROM w::text
 OR notice->'booking' IS DISTINCT FROM 'null'::jsonb OR notice->'group_reservation' IS DISTINCT FROM 'null'::jsonb
 OR notice->'read_at' IS DISTINCT FROM 'null'::jsonb OR notice->>'recorded_at' IS NULL
 OR notice->>'imported' IS DISTINCT FROM 'false' THEN RAISE EXCEPTION 'Invalid historical observation projection'; END IF;
 IF x::text~'owner_id|token_hash|example.invalid|user_id' THEN RAISE EXCEPTION 'Private data projected'; END IF;
 y:=customer_inbox(b,tb,NULL,25,NULL);
 IF (y->>'status')::int<>200 OR EXISTS(SELECT FROM jsonb_array_elements(y#>'{inbox,items}') i WHERE i->>'kind'='waitlist_available' OR i->>'waitlist_id'=w::text)
 OR (customer_inbox(b,tb,notice_id,25,NULL)->>'status')::int<>404
 OR (customer_inbox(b,tb,NULL,NULL,notice_id)->>'status')::int<>404
 THEN RAISE EXCEPTION 'Other owner can see or mark observation'; END IF;
 y:=customer_inbox(a,ta,NULL,25,NULL);
 IF (SELECT count(*) FROM jsonb_array_elements(y#>'{inbox,items}') i WHERE i->>'kind'='waitlist_available')<>1
 OR NOT EXISTS(SELECT FROM jsonb_array_elements(y#>'{inbox,items}') i WHERE i->>'id'=notice_id::text)
 THEN RAISE EXCEPTION 'Duplicate observation'; END IF;
 IF (customer_inbox(a,ta,NULL,NULL,notice_id)->>'status')::int<>204 THEN RAISE EXCEPTION 'Mark read failed'; END IF;
 SELECT i->>'read_at' INTO first_read FROM jsonb_array_elements(customer_inbox(a,ta,NULL,25,NULL)#>'{inbox,items}') i WHERE i->>'id'=notice_id::text;
 IF first_read IS NULL OR (customer_inbox(a,ta,NULL,NULL,notice_id)->>'status')::int<>204 THEN RAISE EXCEPTION 'Idempotent mark failed'; END IF;
 IF (SELECT i->>'read_at' FROM jsonb_array_elements(customer_inbox(a,ta,NULL,25,NULL)#>'{inbox,items}') i WHERE i->>'id'=notice_id::text) IS DISTINCT FROM first_read
 THEN RAISE EXCEPTION 'First read timestamp changed'; END IF;
 IF (demo_group_waitlist_action(a,ta,'remove',w,NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Remove observed waitlist failed'; END IF;
 y:=customer_inbox(a,ta,NULL,25,NULL);
 IF (SELECT count(*) FROM jsonb_array_elements(y#>'{inbox,items}') i WHERE i->>'kind'='waitlist_available')<>1
 OR NOT EXISTS(SELECT FROM jsonb_array_elements(y#>'{inbox,items}') i WHERE i->>'id'=notice_id::text)
 THEN RAISE EXCEPTION 'Historical notice lost or recreated after removal'; END IF;
 SELECT jsonb_agg(jsonb_build_object('id',p.id,'booked',p.booked,'held',p.held,'remaining',p.remaining,'state',p.state) ORDER BY p.id)
 INTO after_stock FROM public_group_departures p JOIN qa_waitlist_notice_departure q ON q.did=p.id;
 IF before_stock IS DISTINCT FROM after_stock THEN RAISE EXCEPTION 'Inbox or waitlist removal mutated inventory'; END IF;
 IF has_table_privilege(current_user,'public.customer_notices','SELECT,INSERT,UPDATE,DELETE')
 OR has_table_privilege(current_user,'public.demo_group_waitlists','SELECT,INSERT,UPDATE,DELETE')
 OR has_table_privilege(current_user,'public.demo_group_reservations','INSERT,UPDATE,DELETE')
 THEN RAISE EXCEPTION 'Unexpected direct table grant'; END IF;
END $$;
RESET ROLE;
DO $$
DECLARE a uuid;
BEGIN
 SELECT actor INTO a FROM qa_waitlist_notice_actor WHERE tag='owner';
 IF (SELECT count(*) FROM customer_notices WHERE owner_id=a AND kind='waitlist_available')<>1
 OR EXISTS(SELECT FROM customer_notices n JOIN demo_group_waitlists w ON w.id=n.waitlist_id WHERE n.kind='waitlist_available' AND n.owner_id<>w.owner_id)
 THEN RAISE EXCEPTION 'Unexpected persisted observation count or ownership'; END IF;
END $$;
ROLLBACK;
