BEGIN;
DO $$ DECLARE admin_id uuid:=gen_random_uuid(); customer_id uuid:=gen_random_uuid(); atoken bytea:=sha256(convert_to(admin_id::text,'UTF8')); ctoken bytea:=sha256(convert_to(customer_id::text,'UTF8')); code text:='qa-admin-'||replace(gen_random_uuid()::text,'-',''); payload jsonb; result jsonb; batch uuid; reservation uuid; date1 date:=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+50; BEGIN
 INSERT INTO users(id,email,display_name,password_hash,role) VALUES(admin_id,admin_id::text||'@example.invalid','Admin QA','disabled','admin'),(customer_id,customer_id::text||'@example.invalid','Customer QA','disabled','customer');
 INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(atoken,admin_id,now()+interval '1 hour'),(ctoken,customer_id,now()+interval '1 hour');
 SELECT jsonb_build_object('title','QA Tour','destination',destination,'days',days,'pickup',pickup,'end_city',end_city,'route_stops',route_stops,'itinerary',itinerary,'exclusions',exclusions,'tiers',tiers,'image_key','gokarna') INTO payload FROM public_catalog WHERE slug='south-coastal-karnataka';
 result:=admin_catalog_action(customer_id,ctoken,'list','all',NULL,NULL);
 IF result->>'status'<>'403' THEN RAISE EXCEPTION 'Customer admin access'; END IF;
 result:=admin_catalog_action(admin_id,atoken,'list','all',NULL,NULL);
 IF result->>'status'<>'200' THEN RAISE EXCEPTION 'Admin list failed %',result; END IF;
 result:=admin_catalog_action(admin_id,atoken,'create','package',code,payload);
 IF result->>'status'<>'200' OR NOT EXISTS(SELECT FROM public_catalog WHERE slug=code AND title='QA Tour' AND image_key='gokarna') THEN RAISE EXCEPTION 'Admin create failed %',result; END IF;
 result:=admin_catalog_action(admin_id,atoken,'update','package',code,jsonb_set(payload,'{title}','"QA Edited"'));
 IF result->>'status'<>'200' OR NOT EXISTS(SELECT FROM public_catalog WHERE slug=code AND title='QA Edited') THEN RAISE EXCEPTION 'Admin edit failed %',result; END IF;
 result:=admin_catalog_action(admin_id,atoken,'create','group',NULL,jsonb_build_object('slug',code,'date',date1,'cutoff',date1-2,'capacity',12,'price',7999));
 IF result->>'status'<>'200' THEN RAISE EXCEPTION 'Admin group create %',result; END IF;
 SELECT id INTO batch FROM public_group_departures WHERE slug=code;
 IF batch IS NULL THEN RAISE EXCEPTION 'Public group projection'; END IF;
 result:=admin_catalog_action(admin_id,atoken,'update','group',batch::text,jsonb_build_object('slug',code,'date',date1+1,'cutoff',date1-1,'capacity',10,'price',6999));
 IF result->>'status'<>'200' OR NOT EXISTS(SELECT FROM public_group_departures WHERE id=batch AND capacity=10 AND price=6999) THEN RAISE EXCEPTION 'Group edit failed %',result; END IF;
 result:=demo_group_action(customer_id,ctoken,'hold',batch,1,gen_random_uuid());
 IF result->>'status'<>'200' THEN RAISE EXCEPTION 'Group hold failed %',result; END IF;
 reservation=(result->'items'->0->>'id')::uuid;
 result:=demo_group_action(customer_id,ctoken,'reserve',reservation,NULL,NULL);
 IF result->>'status'<>'200' THEN RAISE EXCEPTION 'Reservation failed %',result; END IF;
 IF admin_catalog_action(admin_id,atoken,'archive','group',batch::text,NULL)->>'status'<>'409'
 OR admin_catalog_action(admin_id,atoken,'archive','package',code,NULL)->>'status'<>'409'
 OR admin_catalog_action(admin_id,atoken,'update','package',code,payload)->>'status'<>'409'
 THEN RAISE EXCEPTION 'Referenced data was editable'; END IF;
 result:=admin_catalog_action(admin_id,atoken,'cancel','group',batch::text,NULL);
 IF result->>'status'<>'200' OR NOT EXISTS(SELECT FROM public_group_departures WHERE id=batch AND state='Cancelled') THEN RAISE EXCEPTION 'Cancellation failed %',result; END IF;
 IF demo_group_action(customer_id,ctoken,'history',NULL,NULL,NULL)->'items'->0->>'reservation' IS DISTINCT FROM 'Batch cancelled' THEN RAISE EXCEPTION 'Cancelled reservation history lost'; END IF;
END $$;
ROLLBACK;
