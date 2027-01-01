-- Rollback-only after migration 047; synthetic local actors and synthetic catalogue copy.
DO $qa$
DECLARE admin_id uuid:=gen_random_uuid(); admin_token bytea:=sha256(uuid_send(gen_random_uuid())); a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); ta bytea:=sha256(uuid_send(gen_random_uuid())); tb bytea:=sha256(uuid_send(gen_random_uuid()));
 g uuid; d uuid; gr uuid; h uuid; draft uuid; booking uuid; res jsonb; code text:='archive-qa-'||replace(gen_random_uuid()::text,'-','');
 original public.catalog_packages; dt date:=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+30;
BEGIN
 IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Local fixture only'; END IF;
 IF has_table_privilege('travel_app','owner_group_projection','SELECT') OR has_function_privilege('travel_app','retained_catalog_snapshot(text)','EXECUTE') THEN RAISE EXCEPTION 'Private snapshot exposed'; END IF;
 SELECT * INTO STRICT original FROM public.catalog_packages WHERE slug='lake-cruise';
 original.slug:=code; original.status:='published'; original.is_public:=true; original.position_no:=99999;
 INSERT INTO public.catalog_packages SELECT (original).*;
 INSERT INTO users(id,email,display_name,password_hash,role) VALUES(a,a::text||'@example.invalid','Archive QA owner','disabled','customer'),(b,b::text||'@example.invalid','Archive QA other','disabled','customer');
 INSERT INTO users(id,email,display_name,password_hash,role) VALUES(admin_id,admin_id::text||'@example.invalid','Archive QA admin','disabled','admin');
 INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(ta,a,clock_timestamp()+interval '1 hour'),(tb,b,clock_timestamp()+interval '1 hour'),(admin_token,admin_id,clock_timestamp()+interval '1 hour');
 INSERT INTO demo_departures(slug,departure,group_batch,group_price,group_cutoff,capacity,active,is_public) VALUES(code,dt,true,9999,dt-2,3,true,true) RETURNING id INTO g;
 INSERT INTO demo_departures(slug,departure,capacity,active,is_public) VALUES(code,dt+1,5,true,true) RETURNING id INTO d;
 res:=demo_group_action(a,ta,'hold',g,1,gen_random_uuid()); IF (res->>'status')::int<>200 THEN RAISE EXCEPTION 'group hold failed %',res; END IF; gr:=(res->'items'->0->>'id')::uuid;
 res:=customer_holds(a,ta,'create',d,1,gen_random_uuid()); IF (res->>'status')::int<>200 THEN RAISE EXCEPTION 'hold failed %',res; END IF; h:=(res->'items'->0->>'id')::uuid;
 INSERT INTO trip_plans(user_id,package_slug,destination,start_date,travelers,stay,meals,transport) VALUES(a,code,'Alappuzha',dt+1,1,'Hotel','Vegetarian','Shared') RETURNING id INTO draft;
 INSERT INTO demo_bookings(user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price) VALUES(a,gen_random_uuid(),draft,repeat('a',64),code,original.title,original.pickup,dt+1,1,original.price_inr) RETURNING id INTO booking;
 res:=admin_catalog_action(admin_id,admin_token,'archive','package',code,NULL); IF (res->>'status')::int<>200 THEN RAISE EXCEPTION 'Admin archive failed %',res; END IF;
 IF EXISTS(SELECT 1 FROM public_catalog WHERE slug=code) OR EXISTS(SELECT 1 FROM public_group_departures WHERE id=g) OR EXISTS(SELECT 1 FROM public_departures WHERE id=d) THEN RAISE EXCEPTION 'Archived package still exposed'; END IF;
 res:=demo_group_action(a,ta,'history',NULL,NULL,NULL); IF res->'items'->0->>'title' IS DISTINCT FROM original.title OR res->'items'->0->>'archived'<>'true' THEN RAISE EXCEPTION 'history missing %',res; END IF;
 IF jsonb_array_length(demo_group_action(b,tb,'history',NULL,NULL,NULL)->'items')<>0 OR (demo_group_action(b,tb,'cancel',gr,NULL,NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Group owner isolation broken'; END IF;
 IF (demo_group_action(b,tb,'hold',g,1,gen_random_uuid())->>'status')::int NOT IN(404,409) OR (customer_holds(b,tb,'create',d,1,gen_random_uuid())->>'status')::int<>404 THEN RAISE EXCEPTION 'New archive hold allowed'; END IF;
 res:=demo_group_action(a,ta,'pay_success',gr,NULL,NULL); IF res->'items'->0->>'reservation'<>'Reserved' THEN RAISE EXCEPTION 'Existing held group cannot pay %',res; END IF;
 res:=demo_group_action(a,ta,'cancel',gr,NULL,NULL); IF res->'items'->0->>'reservation'<>'Cancelled' THEN RAISE EXCEPTION 'Existing cancel failed %',res; END IF;
 res:=customer_holds(a,ta,'history',NULL,NULL,NULL); IF res->'items'->0->>'title' IS DISTINCT FROM original.title THEN RAISE EXCEPTION 'Ordinary hold lost title %',res; END IF;
 IF (customer_holds(b,tb,'release',h,NULL,NULL)->>'status')::int<>404 THEN RAISE EXCEPTION 'Hold owner isolation broken'; END IF;
 res:=test_binding(a,ta,booking,NULL); IF res->'items'->0->'choices'->0->>'id' IS DISTINCT FROM h::text THEN RAISE EXCEPTION 'Archive hold bind choice unavailable %',res; END IF;
 res:=test_binding(a,ta,booking,h); IF res->'items'->0->'bound'->>'active'<>'true' THEN RAISE EXCEPTION 'Owner archived hold not bindable %',res; END IF;
 res:=customer_holds(a,ta,'release',h,NULL,NULL); IF res->'items'->0->>'status'<>'released' THEN RAISE EXCEPTION 'Archive hold release failed %',res; END IF;
 IF (SELECT catalog_snapshot->>'title' FROM trip_plans WHERE id=draft) IS DISTINCT FROM original.title THEN RAISE EXCEPTION 'Draft snapshot missing'; END IF;
END $qa$;