-- Disposable local database only; synthetic owner, outsider, and staff fixtures roll back.
BEGIN;
DO $$ BEGIN IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Unexpected database'; END IF; END $$;
CREATE TEMP TABLE qa_collection_fixture(actor uuid,token bytea,tag text) ON COMMIT DROP;
INSERT INTO qa_collection_fixture SELECT gen_random_uuid(),sha256(uuid_send(gen_random_uuid())),tag FROM (VALUES ('owner'),('outsider'),('staff')) t(tag);
INSERT INTO users(id,email,display_name,password_hash,role)
 SELECT actor,actor::text||'@example.invalid','Temporary collection QA','unusable',CASE WHEN tag='staff' THEN 'support' ELSE 'customer' END FROM qa_collection_fixture;
INSERT INTO sessions(token_hash,user_id,expires_at) SELECT token,actor,now()+interval '1 hour' FROM qa_collection_fixture;
GRANT SELECT ON qa_collection_fixture TO travel_app;
SET LOCAL ROLE travel_app;
DO $$
DECLARE a uuid;b uuid;staff uuid;ta bytea;tb bytea;ts bytea; x jsonb; cid uuid; item_id uuid; other_id uuid; n integer;
BEGIN
 SELECT actor,token INTO a,ta FROM qa_collection_fixture WHERE tag='owner';
 SELECT actor,token INTO b,tb FROM qa_collection_fixture WHERE tag='outsider';
 SELECT actor,token INTO staff,ts FROM qa_collection_fixture WHERE tag='staff';
 IF (private_collection_action(staff,ts,'list',NULL,NULL,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Staff access'; END IF;
 IF (private_collection_action(a,tb,'list',NULL,NULL,NULL)->>'status')::int<>403 THEN RAISE EXCEPTION 'Wrong token'; END IF;
 x:=private_collection_action(a,ta,'create',NULL,NULL,'{"title":"Weekend ideas"}');
 IF (x->>'status')::int<>200 THEN RAISE EXCEPTION 'Create failed: %',x; END IF;
 cid:=(x#>>'{report,collection,id}')::uuid;
 IF x#>>'{report,collection,itemCount}'<>'0' THEN RAISE EXCEPTION 'Initial count'; END IF;
 IF (private_collection_action(b,tb,'detail',cid,NULL,NULL)->>'status')::int<>404
 OR (private_collection_action(b,tb,'rename',cid,NULL,'{"title":"Other"}')->>'status')::int<>404
 OR (private_collection_action(b,tb,'list',NULL,NULL,NULL)#>'{report,collections}')<>'[]'::jsonb THEN RAISE EXCEPTION 'Cross-owner visibility'; END IF;
 x:=private_collection_action(a,ta,'rename',cid,NULL,'{"title":"South India ideas"}');
 IF x#>>'{report,collection,title}'<>'South India ideas' THEN RAISE EXCEPTION 'Rename failed'; END IF;
 IF (private_collection_action(a,ta,'add',cid,NULL,'{"kind":"package","value":"no-such-package"}')->>'status')::int<>404
 OR (private_collection_action(a,ta,'add',cid,NULL,'{"kind":"draft","value":"lake-cruise"}')->>'status')::int<>400
 OR (private_collection_action(a,ta,'add',cid,NULL,'{"kind":"package","value":"lake-cruise","owner":"forged"}')->>'status')::int<>400 THEN RAISE EXCEPTION 'Invalid source or payload'; END IF;
 x:=private_collection_action(a,ta,'add',cid,NULL,'{"kind":"package","value":"lake-cruise"}');
 IF (x->>'status')::int<>200 THEN RAISE EXCEPTION 'Published package fixture missing'; END IF;
 item_id:=(x#>>'{report,collection,items,0,id}')::uuid;
 x:=private_collection_action(a,ta,'add',cid,NULL,'{"kind":"package","value":"lake-cruise"}');
 IF x#>>'{report,collection,itemCount}'<>'1' THEN RAISE EXCEPTION 'Duplicate item'; END IF;
 x:=private_collection_action(a,ta,'add',cid,NULL,'{"kind":"destination","value":"alappuzha"}');
 IF x#>>'{report,collection,itemCount}'<>'2' THEN RAISE EXCEPTION 'Destination addition'; END IF;
 IF x::text~'owner_id|user_id|token_hash|example.invalid' THEN RAISE EXCEPTION 'Private identity leaked'; END IF;
 x:=private_collection_action(b,tb,'create',NULL,NULL,'{"title":"Other list"}');
 other_id:=(x#>>'{report,collection,id}')::uuid;
 IF (private_collection_action(b,tb,'remove',other_id,item_id,NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Cross-collection entry removed'; END IF;
 x:=private_collection_action(a,ta,'remove',cid,item_id,NULL);
 IF x#>>'{report,collection,itemCount}'<>'1' THEN RAISE EXCEPTION 'Remove count'; END IF;
 x:=private_collection_action(a,ta,'archive',cid,NULL,NULL);
 IF x#>>'{report,collection,archived}'<>'true' THEN RAISE EXCEPTION 'Archive failed'; END IF;
 IF (private_collection_action(a,ta,'rename',cid,NULL,'{"title":"New"}')->>'status')::int<>409
 OR (private_collection_action(a,ta,'add',cid,NULL,'{"kind":"package","value":"lake-cruise"}')->>'status')::int<>409 THEN RAISE EXCEPTION 'Archived write allowed'; END IF;
 FOR n IN 2..12 LOOP
  IF (private_collection_action(a,ta,'create',NULL,NULL,jsonb_build_object('title','QA list '||n))->>'status')::int<>200 THEN RAISE EXCEPTION 'Collection cap too soon'; END IF;
 END LOOP;
 IF (private_collection_action(a,ta,'create',NULL,NULL,'{"title":"Thirteenth"}')->>'status')::int<>409 THEN RAISE EXCEPTION 'Collection cap bypassed'; END IF;
 IF has_table_privilege(current_user,'private_travel_collections','SELECT') OR
 has_table_privilege(current_user,'private_travel_collection_items','INSERT') THEN RAISE EXCEPTION 'Raw table grant'; END IF;
END $$;
RESET ROLE;
ROLLBACK;
