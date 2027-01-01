-- Run against the disposable local test database after migration 037 and runtime grant.
-- All fixture rows roll back; never use an actual person's session or account.
BEGIN;
DO $$ BEGIN IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Unexpected database'; END IF; END $$;
CREATE TEMP TABLE qa_circle_fixture(actor uuid,token bytea,tag text) ON COMMIT DROP;
INSERT INTO qa_circle_fixture SELECT gen_random_uuid(),sha256(uuid_send(gen_random_uuid())),tag FROM (VALUES ('owner'),('member'),('outsider'),('staff')) q(tag);
INSERT INTO users(id,email,display_name,password_hash,role)
 SELECT actor,actor::text||'@example.invalid','Temporary circle QA','unusable',CASE WHEN tag='staff' THEN 'support' ELSE 'customer' END FROM qa_circle_fixture;
INSERT INTO sessions(token_hash,user_id,expires_at) SELECT token,actor,now()+interval '1 hour' FROM qa_circle_fixture;
GRANT SELECT ON qa_circle_fixture TO travel_app;
SET LOCAL ROLE travel_app;
DO $$
DECLARE a uuid; b uuid; c uuid; staff uuid; ta bytea; tb bytea; tc bytea; ts bytea;
 code bytea:=sha256(uuid_send(gen_random_uuid())); code2 bytea:=sha256(uuid_send(gen_random_uuid()));
 x jsonb; board_id uuid; option_id uuid; member_id uuid; today date:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
BEGIN
 SELECT actor,token INTO a,ta FROM qa_circle_fixture WHERE tag='owner';
 SELECT actor,token INTO b,tb FROM qa_circle_fixture WHERE tag='member';
 SELECT actor,token INTO c,tc FROM qa_circle_fixture WHERE tag='outsider';
 SELECT actor,token INTO staff,ts FROM qa_circle_fixture WHERE tag='staff';
 IF (planning_circle_action(staff,ts,'list',NULL,NULL,NULL,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Staff access'; END IF;
 IF (planning_circle_action(a,tb,'list',NULL,NULL,NULL,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Session identity mismatch'; END IF;
 x:=planning_circle_action(a,ta,'create',NULL,NULL,'{"title":"QA plan"}',NULL);
 IF (x->>'status')::int<>200 THEN RAISE EXCEPTION 'Create failed: %',x; END IF;
 board_id:=(x#>>'{report,board,id}')::uuid;
 IF x#>>'{report,board,role}'<>'owner' OR x#>>'{report,board,memberCount}'<>'1' THEN RAISE EXCEPTION 'Owner projection'; END IF;
 IF (planning_circle_action(b,tb,'detail',board_id,NULL,NULL,NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Cross-board access'; END IF;
 IF (planning_circle_action(a,ta,'invite',board_id,NULL,NULL,code)->>'status')::int<>200 THEN RAISE EXCEPTION 'Invite creation failed'; END IF;
 x:=planning_circle_action(b,tb,'redeem',NULL,NULL,NULL,code);
 IF x#>>'{report,board,role}'<>'member' OR x#>>'{report,board,memberCount}'<>'2'
 OR x#>'{report,board,members}'<>'[]'::jsonb OR x#>'{report,board,invites}'<>'[]'::jsonb THEN RAISE EXCEPTION 'Redeem or private metadata projection'; END IF;
 IF (planning_circle_action(c,tc,'redeem',NULL,NULL,NULL,code)->>'status')::int<>404 THEN RAISE EXCEPTION 'Replay succeeded'; END IF;
 x:=planning_circle_action(a,ta,'detail',board_id,NULL,NULL,NULL);
 member_id:=(x#>>'{report,board,members,1,id}')::uuid;
 IF x::text~'secret_hash|token_hash|owner_id|user_id|example.invalid' OR x::text LIKE '%'||encode(code,'hex')||'%' THEN RAISE EXCEPTION 'Private projection leak'; END IF;
 IF (planning_circle_action(b,tb,'add-option',board_id,NULL,'{"kind":"package","value":"lake-cruise"}',NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Member add option'; END IF;
 x:=planning_circle_action(a,ta,'add-option',board_id,NULL,'{"kind":"package","value":"lake-cruise"}',NULL);
 IF (x->>'status')::int<>200 THEN RAISE EXCEPTION 'Published package option'; END IF;
 option_id:=(x#>>'{report,board,options,0,id}')::uuid;
 IF (planning_circle_action(c,tc,'vote',board_id,option_id,'{"approved":true}',NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Unauthorized vote'; END IF;
 IF (planning_circle_action(b,tb,'vote',board_id,option_id,'{"approved":true,"actor":"forged"}',NULL)->>'status')::int<>400 THEN RAISE EXCEPTION 'Unexpected fields'; END IF;
 x:=planning_circle_action(b,tb,'vote',board_id,option_id,'{"approved":true}',NULL);
 x:=planning_circle_action(b,tb,'vote',board_id,option_id,'{"approved":true}',NULL);
 IF x#>>'{report,board,options,0,approvals}'<>'1' OR x#>>'{report,board,options,0,approvedByMe}'<>'true' THEN RAISE EXCEPTION 'Vote idempotency'; END IF;
 IF (planning_circle_action(b,tb,'remove-member',board_id,member_id,NULL,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Member owner operation'; END IF;
 IF (planning_circle_action(a,ta,'leave',board_id,NULL,NULL,NULL)->>'status')::int<>409 THEN RAISE EXCEPTION 'Owner leave'; END IF;
 x:=planning_circle_action(a,ta,'remove-member',board_id,member_id,NULL,NULL);
 IF x#>>'{report,board,options,0,approvals}'<>'0' THEN RAISE EXCEPTION 'Removed vote counted'; END IF;
 IF (planning_circle_action(b,tb,'detail',board_id,NULL,NULL,NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Removed member retained access'; END IF;
 IF (planning_circle_action(a,ta,'invite',board_id,NULL,NULL,code2)->>'status')::int<>200 THEN RAISE EXCEPTION 'Second invitation'; END IF;
 x:=planning_circle_action(b,tb,'redeem',NULL,NULL,NULL,code2);
 IF x#>>'{report,board,options,0,approvedByMe}'<>'false' OR x#>>'{report,board,memberCount}'<>'2' THEN RAISE EXCEPTION 'Rejoin stale approval'; END IF;
 IF (planning_circle_action(a,ta,'add-option',board_id,NULL,jsonb_build_object('kind','date','value',to_char(today+3,'YYYY-MM-DD')),NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Future date option'; END IF;
 IF (planning_circle_action(a,ta,'add-option',board_id,NULL,'{"kind":"date","value":"2027-02-31"}',NULL)->>'status')::int<>400 THEN RAISE EXCEPTION 'Invalid date'; END IF;
 IF (planning_circle_action(a,ta,'archive',board_id,NULL,NULL,NULL)->>'status')::int<>200 THEN RAISE EXCEPTION 'Archive'; END IF;
 IF (planning_circle_action(b,tb,'vote',board_id,option_id,'{"approved":true}',NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Archived mutation'; END IF;
 IF has_table_privilege(current_user,'planning_circle_invites','SELECT') THEN RAISE EXCEPTION 'Raw invite grant'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
