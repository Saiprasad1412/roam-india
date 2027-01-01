-- Private, capture-time itinerary snapshots protect existing records when public listings retire.
-- Historical rows backfilled from the retained catalogue (no earlier snapshot existed).
-- Never grant the raw/private projection to the runtime role.
ALTER TABLE demo_group_reservations ADD COLUMN catalog_snapshot jsonb;
ALTER TABLE demo_holds ADD COLUMN catalog_snapshot jsonb;
ALTER TABLE trip_plans ADD COLUMN catalog_snapshot jsonb;
CREATE FUNCTION retained_catalog_snapshot(code text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT jsonb_build_object('slug',p.slug,'title',p.title,'days',p.days,'price',p.price_inr,'pickup',p.pickup,'route_stops',p.route_stops,'itinerary',p.itinerary,'stay',p.stay,'meals',p.meals,'transport',p.transport,'tiers',p.tiers)
 FROM public.catalog_packages p WHERE p.slug=code AND p.demo
$$;
REVOKE ALL ON FUNCTION retained_catalog_snapshot(text) FROM PUBLIC;
CREATE FUNCTION snapshot_owner_plan() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE d public.demo_departures;
BEGIN
 IF TG_TABLE_NAME='trip_plans' THEN
   IF TG_OP='UPDATE' AND NEW.package_slug IS NOT DISTINCT FROM OLD.package_slug THEN NEW.catalog_snapshot:=OLD.catalog_snapshot; RETURN NEW; END IF;
   NEW.catalog_snapshot:=public.retained_catalog_snapshot(NEW.package_slug);
 ELSE
   SELECT * INTO STRICT d FROM public.demo_departures WHERE id=NEW.departure_id;
   NEW.catalog_snapshot:=public.retained_catalog_snapshot(d.slug)||jsonb_build_object('date',to_char(d.departure,'YYYY-MM-DD'),'deadline',to_char(coalesce(d.group_cutoff,d.departure-2),'YYYY-MM-DD'));
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION snapshot_owner_plan() FROM PUBLIC;
UPDATE demo_group_reservations r SET catalog_snapshot=retained_catalog_snapshot(d.slug)||jsonb_build_object('date',to_char(d.departure,'YYYY-MM-DD'),'deadline',to_char(coalesce(d.group_cutoff,d.departure-2),'YYYY-MM-DD')) FROM demo_departures d WHERE d.id=r.departure_id;
UPDATE demo_holds h SET catalog_snapshot=retained_catalog_snapshot(d.slug)||jsonb_build_object('date',to_char(d.departure,'YYYY-MM-DD')) FROM demo_departures d WHERE d.id=h.departure_id;
UPDATE trip_plans SET catalog_snapshot=retained_catalog_snapshot(package_slug) WHERE package_slug IS NOT NULL;
CREATE TRIGGER group_catalog_snapshot BEFORE INSERT ON demo_group_reservations FOR EACH ROW EXECUTE FUNCTION snapshot_owner_plan();
CREATE TRIGGER hold_catalog_snapshot BEFORE INSERT ON demo_holds FOR EACH ROW EXECUTE FUNCTION snapshot_owner_plan();
CREATE TRIGGER draft_catalog_snapshot BEFORE INSERT OR UPDATE OF package_slug,catalog_snapshot ON trip_plans FOR EACH ROW EXECUTE FUNCTION snapshot_owner_plan();
DO $$BEGIN IF EXISTS(SELECT FROM pg_roles WHERE rolname='travel_app') THEN GRANT SELECT(catalog_snapshot) ON trip_plans TO travel_app; END IF; END$$;
CREATE VIEW owner_group_projection WITH(security_barrier=true) AS
SELECT d.id,d.slug,coalesce(p.slug IS NOT NULL,false) AND d.is_public AND d.active AS discoverable,counted.booked,counted.held,
 CASE WHEN d.group_cancelled_at IS NOT NULL THEN 'Cancelled' WHEN counted.booked>=d.capacity AND d.departure+c.days-1<(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Completed'
 WHEN counted.booked>=d.capacity THEN 'Confirmed' WHEN coalesce(d.group_cutoff,d.departure-2)<=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Cancelled' ELSE 'Filling up' END AS state
FROM demo_departures d JOIN catalog_packages c ON c.slug=d.slug LEFT JOIN public_catalog p ON p.slug=d.slug
CROSS JOIN LATERAL(SELECT coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NOT NULL),0)::int AS booked,coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NULL AND g.held_until>statement_timestamp()),0)::int AS held FROM demo_group_reservations g WHERE g.departure_id=d.id AND g.cancelled_at IS NULL) counted
WHERE d.demo AND d.group_batch;
REVOKE ALL ON owner_group_projection FROM PUBLIC;
CREATE OR REPLACE FUNCTION demo_group_action(actor uuid,token bytea,op text,target uuid,qty integer,nonce uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE d public.demo_departures; g public.demo_group_reservations; projection record; chosen uuid; result jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor AND u.role='customer'
  AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op='hold' AND target IS NOT NULL AND qty=1 AND nonce IS NOT NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE owner_id=actor AND request_key=nonce;
  IF FOUND THEN
   IF g.departure_id<>target OR g.seats<>qty THEN RETURN '{"status":409}'; END IF;
   chosen:=g.id;
  ELSE
   SELECT * INTO d FROM public.demo_departures WHERE id=target AND group_batch AND active AND is_public FOR UPDATE;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   -- Owner row lock above serializes distinct nonce retries. Departure lock serializes all customers.
   SELECT * INTO g FROM public.demo_group_reservations WHERE owner_id=actor AND departure_id=target AND cancelled_at IS NULL
     AND (reserved_at IS NOT NULL OR held_until>clock_timestamp()) ORDER BY reserved_at DESC NULLS LAST,created_at DESC LIMIT 1;
   IF FOUND THEN chosen:=g.id;
   ELSE
    SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
    IF NOT FOUND OR projection.state<>'Filling up' OR projection.remaining<1 THEN RETURN '{"status":409}'; END IF;
    INSERT INTO public.demo_group_reservations(departure_id,owner_id,request_key,seats,price,held_until)
     VALUES(d.id,actor,nonce,1,projection.price,least(clock_timestamp()+interval '10 minutes',coalesce(d.group_cutoff,d.departure-2)::timestamp AT TIME ZONE 'Asia/Kolkata'))
     RETURNING id INTO chosen;
   END IF;
  END IF;
 ELSIF op IN('pay_success','pay_failure','cancel','reserve') AND target IS NOT NULL AND qty IS NULL AND nonce IS NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO d FROM public.demo_departures WHERE id=g.departure_id FOR UPDATE;
  SELECT * INTO projection FROM public.owner_group_projection WHERE id=d.id;
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor FOR UPDATE;
  chosen:=g.id;
  IF op='reserve' THEN
   -- Compatibility for an already-recorded legacy reservation only; cannot skip checkout.
   IF g.reserved_at IS NULL THEN RETURN '{"status":409}'; END IF;
  ELSIF op='pay_success' THEN
   IF g.cancelled_at IS NOT NULL THEN RETURN '{"status":409}'; END IF;
   IF g.reserved_at IS NULL THEN
    IF g.held_until<=clock_timestamp() OR projection.state IS DISTINCT FROM 'Filling up' THEN RETURN '{"status":409}'; END IF;
    UPDATE public.demo_group_reservations SET reserved_at=clock_timestamp(),
      advance_paid=least(g.price::bigint*g.seats,CASE WHEN g.price::bigint*g.seats<=7000 THEN 1000 ELSE 2000 END)::int WHERE id=g.id;
   END IF;
  ELSIF op='pay_failure' THEN
   IF g.reserved_at IS NOT NULL THEN RETURN '{"status":409}'; END IF;
   UPDATE public.demo_group_reservations SET cancelled_at=coalesce(cancelled_at,clock_timestamp()) WHERE id=g.id;
  ELSIF op='cancel' AND g.cancelled_at IS NULL THEN
   IF g.reserved_at IS NOT NULL AND projection.state IN ('Confirmed','Completed') THEN RETURN '{"status":409}'; END IF;
   UPDATE public.demo_group_reservations SET cancelled_at=clock_timestamp() WHERE id=g.id;
  END IF;
 ELSIF op='history' AND target IS NULL AND qty IS NULL AND nonce IS NULL THEN chosen:=NULL;
 ELSE RETURN '{"status":400}'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',rec.id,'slug',p.slug,'title',rec.catalog_snapshot->>'title','date',rec.catalog_snapshot->>'date','deadline',rec.catalog_snapshot->>'deadline','archived',NOT p.discoverable,'plan',rec.catalog_snapshot,
 'seats',rec.seats,'price',rec.price,'total',rec.price::bigint*rec.seats,'advance_due',least(rec.price::bigint*rec.seats,CASE WHEN rec.price::bigint*rec.seats<=7000 THEN 1000 ELSE 2000 END),
 'advance_paid',rec.advance_paid,'balance',CASE WHEN rec.advance_paid IS NOT NULL THEN rec.price::bigint*rec.seats-rec.advance_paid ELSE NULL END,
 'held_until',rec.held_until,'state',p.state,'reservation',CASE WHEN rec.cancelled_at IS NOT NULL THEN 'Cancelled' WHEN p.state='Cancelled' THEN 'Batch cancelled'
 WHEN rec.reserved_at IS NOT NULL THEN 'Reserved' WHEN rec.held_until>clock_timestamp() THEN 'Held' ELSE 'Expired' END)
 ORDER BY rec.created_at DESC),'[]'::jsonb) INTO result
 FROM public.demo_group_reservations rec JOIN public.owner_group_projection p ON p.id=rec.departure_id
 WHERE rec.owner_id=actor AND (chosen IS NULL OR rec.id=chosen);
 RETURN jsonb_build_object('status',200,'items',result);
END $$;
REVOKE ALL ON FUNCTION demo_group_action(uuid,bytea,text,uuid,integer,uuid) FROM PUBLIC;


CREATE OR REPLACE FUNCTION customer_holds(actor uuid,token bytea,op text,target uuid,qty integer,nonce uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  prior public.demo_holds;
  trip public.demo_departures;
  selected uuid;
  moment timestamptz;
  cutoff timestamptz;
  result jsonb;
BEGIN
  IF current_setting('transaction_isolation')<>'read committed' THEN
    RAISE EXCEPTION 'Hold operations require read committed';
  END IF;
  PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL
      AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
    FOR UPDATE OF u,s;
  IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
  IF op='create' AND qty BETWEEN 1 AND 12 AND nonce IS NOT NULL AND target IS NOT NULL THEN
    SELECT * INTO prior FROM public.demo_holds WHERE owner_id=actor AND request_key=nonce;
    IF FOUND THEN
      IF prior.departure_id<>target OR prior.seats<>qty THEN RETURN '{"status":409}'; END IF;
      selected:=prior.id;
    ELSE
      -- Serialize competing customers. Count in a fresh statement after acquiring the lock.
      SELECT * INTO trip FROM public.demo_departures WHERE id=target AND active AND is_public AND NOT group_batch FOR UPDATE;
      IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
      PERFORM 1 FROM public.public_catalog WHERE slug=trip.slug;
      IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
      moment:=clock_timestamp();
      cutoff:=trip.departure::timestamp AT TIME ZONE 'Asia/Kolkata';
      IF cutoff<=moment OR qty+(SELECT coalesce(sum(seats),0) FROM public.demo_holds
        WHERE departure_id=target AND released IS NULL AND (test_allocated_at IS NOT NULL OR expires>moment))>trip.capacity
        THEN RETURN '{"status":409}'; END IF;
      INSERT INTO public.demo_holds(owner_id,request_key,departure_id,seats,created_at,expires)
        VALUES(actor,nonce,target,qty,moment,least(moment+interval '10 minutes',cutoff)) RETURNING id INTO selected;
      INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_hold_created');
    END IF;
  ELSIF op='release' AND target IS NOT NULL AND qty IS NULL AND nonce IS NULL THEN
    SELECT * INTO prior FROM public.demo_holds WHERE owner_id=actor AND id=target FOR UPDATE;
    IF prior.test_allocated_at IS NOT NULL THEN RETURN '{"status":409}'; END IF;
    selected:=prior.id;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
    UPDATE public.demo_holds SET released=clock_timestamp()
      WHERE id=selected AND owner_id=actor AND released IS NULL AND expires>clock_timestamp();
    IF FOUND THEN INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_hold_released'); END IF;
  ELSIF op='history' AND target IS NULL AND qty IS NULL AND nonce IS NULL THEN
    selected:=NULL;
  ELSE RETURN '{"status":400}';
  END IF;
  moment:=clock_timestamp();
  SELECT jsonb_agg(jsonb_build_object('id',h.id,'date',to_char(d.departure,'YYYY-MM-DD'),
    'title',h.catalog_snapshot->>'title','archived',c.slug IS NULL,'plan',h.catalog_snapshot,'seats',h.seats,'expires',h.expires,'demo',true,
    'status',CASE WHEN h.test_allocated_at IS NOT NULL THEN 'test_allocated' WHEN h.released IS NOT NULL THEN 'released' WHEN h.expires<=moment THEN 'expired'
      WHEN c.slug IS NULL THEN 'unavailable' ELSE 'active' END) ORDER BY h.created_at DESC,h.id)
    INTO result FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id
    LEFT JOIN public.public_catalog c ON c.slug=d.slug AND d.active AND d.is_public
    WHERE h.owner_id=actor AND (selected IS NULL OR h.id=selected);
  RETURN jsonb_build_object('status',200,'items',coalesce(result,'[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION admin_catalog_action(actor uuid,token bytea,op text,kind text,target text,payload jsonb)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE p public.catalog_packages; batch_row public.demo_departures; code text; dest text; day_count integer; entries jsonb; stops text[]; offers jsonb; base_price integer; img text; tier text; data jsonb; batch uuid; dep date; cutoff date; cap integer; groupprice integer; result jsonb;
BEGIN
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor AND u.role='admin'
 AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op='list' AND kind='all' THEN
  SELECT jsonb_build_object('packages',(SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.position_no,x.slug),'[]') FROM (SELECT * FROM public.catalog_packages ORDER BY position_no LIMIT 250)x),
 'destinations',(SELECT coalesce(jsonb_agg(jsonb_build_object('slug',slug,'place',place,'region',region) ORDER BY region,place),'[]') FROM public.catalog_destinations WHERE is_public),
 'groups',(SELECT coalesce(jsonb_agg(jsonb_build_object('id',d.id,'slug',d.slug,'departure',d.departure,'cutoff',d.group_cutoff,'capacity',d.capacity,'price',d.group_price,'active',d.active,'state',coalesce(g.state,'Archived'),'booked',coalesce(g.booked,0),'held',coalesce(g.held,0)) ORDER BY d.departure),'[]')
 FROM public.demo_departures d LEFT JOIN public.owner_group_projection g ON g.id=d.id WHERE d.group_batch)) INTO result;
  RETURN jsonb_build_object('status',200,'items',jsonb_build_array(result));
 END IF;
 IF kind='package' THEN
  code=target;
  IF code IS NULL OR code !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(code)>80 THEN RETURN '{"status":400}'; END IF;
  SELECT * INTO p FROM public.catalog_packages WHERE slug=code FOR UPDATE;
  IF op='archive' THEN
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   -- Existing references stay private and retain their immutable snapshots.
   UPDATE public.catalog_packages SET status='archived',is_public=false WHERE slug=code;
  ELSIF op IN ('create','update') THEN
   IF (op='create' AND FOUND) OR (op='update' AND (NOT FOUND OR p.status='archived')) THEN RETURN '{"status":409}'; END IF;
   IF op='update' AND (EXISTS(SELECT FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id WHERE d.slug=code AND h.released IS NULL AND(h.test_allocated_at IS NOT NULL OR h.expires>clock_timestamp()))
   OR EXISTS(SELECT FROM public.demo_departures d JOIN public.demo_group_reservations g ON g.departure_id=d.id WHERE d.slug=code AND g.cancelled_at IS NULL AND(g.reserved_at IS NOT NULL OR g.held_until>clock_timestamp()))) THEN RETURN '{"status":409}'; END IF;
   dest=payload->>'destination';day_count=(payload->>'days')::int;entries=payload->'itinerary';offers=payload->'tiers';img=nullif(payload->>'image_key','');
   SELECT array_agg(value) INTO stops FROM jsonb_array_elements_text(payload->'route_stops');
   IF NOT EXISTS(SELECT FROM public.catalog_destinations WHERE slug=dest AND is_public) OR day_count NOT BETWEEN 1 AND 30 OR cardinality(stops) NOT BETWEEN 1 AND 30
    OR jsonb_array_length(entries)<>day_count OR jsonb_typeof(offers)<>'object' OR jsonb_typeof(payload->'route_stops')<>'array' OR cardinality(stops)=0
    OR (img IS NOT NULL AND img NOT IN('kerala','kerala-hero','araku-mist','hyderabad','gokarna','murudeshwar','mysuru','coorg','warangal','vizag','munnar','madurai','rameswaram')) THEN RETURN '{"status":400}'; END IF;
   FOR tier IN SELECT unnest(ARRAY['Essential','Comfort','Luxury']) LOOP
    data=offers->tier;
    IF data IS NULL OR (data->>'price')::int NOT BETWEEN 1 AND 1000000 OR length(trim(coalesce(data->>'stay','')))=0 OR length(trim(coalesce(data->>'meals','')))=0 OR length(trim(coalesce(data->>'transport','')))=0 OR length(trim(coalesce(data->>'activities','')))=0 THEN RETURN '{"status":400}'; END IF;
   END LOOP;
   base_price=(offers->'Essential'->>'price')::int;
   IF base_price>(offers->'Comfort'->>'price')::int OR (offers->'Comfort'->>'price')::int>(offers->'Luxury'->>'price')::int THEN RETURN '{"status":400}'; END IF;
   IF op='create' THEN
    INSERT INTO public.catalog_packages(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo,route_stops,end_city,itinerary,tiers,price_basis,image_key)
    VALUES(code,dest,'demo',payload->>'title',day_count,base_price,payload->>'pickup',offers->'Essential'->>'activities',payload->>'exclusions',offers->'Essential'->>'stay',offers->'Essential'->>'meals',offers->'Essential'->>'transport','Listed tier activities',100,'published',true,true,stops,payload->>'end_city',entries,offers,'Illustrative INR per adult; no live quote',img);
   ELSE
    UPDATE public.catalog_packages SET destination=dest,title=payload->>'title',days=day_count,price_inr=base_price,pickup=payload->>'pickup',inclusions=offers->'Essential'->>'activities',exclusions=payload->>'exclusions',stay=offers->'Essential'->>'stay',meals=offers->'Essential'->>'meals',transport=offers->'Essential'->>'transport',route_stops=stops,end_city=payload->>'end_city',itinerary=entries,tiers=offers,image_key=img WHERE slug=code;
   END IF;
  ELSE RETURN '{"status":400}'; END IF;
 ELSIF kind='group' THEN
  IF op='create' THEN
   code=payload->>'slug'; dep=(payload->>'date')::date; cutoff=(payload->>'cutoff')::date; cap=(payload->>'capacity')::int;groupprice=(payload->>'price')::int;
   IF dep<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date OR cutoff>dep-1 OR cutoff<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date OR cap NOT BETWEEN 1 AND 50 OR groupprice NOT BETWEEN 1 AND 1000000 OR NOT EXISTS(SELECT FROM public.public_catalog WHERE slug=code) THEN RETURN '{"status":400}'; END IF;
   INSERT INTO public.demo_departures(slug,departure,capacity,active,is_public,group_batch,group_price,group_cutoff) VALUES(code,dep,cap,true,true,true,groupprice,cutoff) ON CONFLICT DO NOTHING;
   IF NOT FOUND THEN RETURN '{"status":409}'; END IF;
  ELSE
   batch=target::uuid; SELECT * INTO batch_row FROM public.demo_departures WHERE id=batch AND group_batch FOR UPDATE;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   IF op='cancel' THEN
    IF batch_row.departure<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN RETURN '{"status":409}'; END IF;
    UPDATE public.demo_departures SET group_cancelled_at=coalesce(group_cancelled_at,clock_timestamp()) WHERE id=batch;
   ELSIF op IN ('archive','update') THEN
    IF op='update' AND EXISTS(SELECT FROM public.demo_group_reservations WHERE departure_id=batch) THEN RETURN '{"status":409}'; END IF;
    IF op='archive' THEN UPDATE public.demo_departures SET active=false,is_public=false WHERE id=batch;
    ELSE
     dep=(payload->>'date')::date; cutoff=(payload->>'cutoff')::date;cap=(payload->>'capacity')::int;groupprice=(payload->>'price')::int;
     IF dep<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date OR cutoff>dep-1 OR cutoff<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date OR cap NOT BETWEEN 1 AND 50 OR groupprice NOT BETWEEN 1 AND 1000000 THEN RETURN '{"status":400}'; END IF;
     IF EXISTS(SELECT FROM public.demo_departures WHERE slug=batch_row.slug AND departure=dep AND id<>batch) THEN RETURN '{"status":409}'; END IF;
     UPDATE public.demo_departures SET departure=dep,group_cutoff=cutoff,capacity=cap,group_price=groupprice WHERE id=batch;
    END IF;
   ELSE RETURN '{"status":400}'; END IF;
  END IF;
 ELSE RETURN '{"status":400}'; END IF;
 INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'admin_catalog_'||kind||'_'||op);
 RETURN '{"status":200,"items":[]}';
EXCEPTION WHEN data_exception OR check_violation OR not_null_violation OR foreign_key_violation THEN RETURN '{"status":400}';
END $$;
REVOKE ALL ON FUNCTION admin_catalog_action(uuid,bytea,text,text,text,jsonb) FROM PUBLIC;
CREATE OR REPLACE FUNCTION valid_test_hold(b demo_bookings,candidate uuid) RETURNS uuid
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
DECLARE d public.demo_departures; h public.demo_holds;
BEGIN
  IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
  IF b.cancelled_at IS NOT NULL THEN RETURN NULL; END IF;
  IF candidate IS NULL THEN
    SELECT hold_id INTO candidate FROM public.test_bindings WHERE booking=b.id;
    IF NOT FOUND THEN RETURN NULL; END IF;
  END IF;
  SELECT * INTO d FROM public.demo_departures WHERE slug=b.slug AND departure=b.start_date
    AND demo AND NOT group_batch FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO h FROM public.demo_holds WHERE id=candidate AND owner_id=b.user_id
    AND departure_id=d.id AND seats=b.travelers AND released IS NULL AND test_allocated_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF h.expires<=clock_timestamp() OR d.departure<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
    THEN RETURN NULL; END IF;
  RETURN h.id;
END $$;

CREATE OR REPLACE FUNCTION test_binding(actor uuid,token bytea,target uuid,candidate uuid) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE b public.demo_bookings; linked uuid; choices jsonb; info jsonb; payment_state text;
BEGIN
  SELECT x.* INTO b FROM public.demo_bookings x JOIN public.users u ON u.id=x.user_id
    JOIN public.sessions s ON s.user_id=u.id WHERE x.id=target AND u.id=actor AND u.role='customer'
    AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
    FOR UPDATE OF u,s,x;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT hold_id INTO linked FROM public.test_bindings WHERE booking=target;
  SELECT state INTO payment_state FROM public.test_intents WHERE booking=target;
  IF candidate IS NOT NULL AND candidate IS DISTINCT FROM linked THEN
    IF linked IS NOT NULL OR payment_state IS NOT NULL OR public.valid_test_hold(b,candidate) IS NULL
      THEN RETURN '{"status":409}'; END IF;
    INSERT INTO public.test_bindings(booking,hold_id) VALUES(target,candidate) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN '{"status":409}'; END IF;
    linked:=candidate;
    INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'test_hold_bound');
  END IF;
  IF linked IS NULL AND payment_state IS NULL AND b.cancelled_at IS NULL THEN
    SELECT jsonb_agg(jsonb_build_object('id',h.id,'expires',h.expires) ORDER BY h.expires,h.id)
      INTO choices FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id
      WHERE h.owner_id=actor AND h.seats=b.travelers AND h.released IS NULL AND h.expires>clock_timestamp()
      AND h.test_allocated_at IS NULL AND d.demo AND NOT d.group_batch AND d.slug=b.slug AND d.departure=b.start_date
      AND NOT EXISTS(SELECT FROM public.test_bindings x WHERE x.hold_id=h.id);
  END IF;
  SELECT jsonb_build_object('expires',h.expires,'allocated',h.test_allocated_at IS NOT NULL,
    'active',public.valid_test_hold(b,NULL) IS NOT NULL) INTO info FROM public.demo_holds h WHERE h.id=linked;
  RETURN jsonb_build_object('status',200,'items',jsonb_build_array(jsonb_build_object(
    'choices',coalesce(choices,'[]'::jsonb),'bound',info,'payment',payment_state)));
END $$;


REVOKE ALL ON FUNCTION valid_test_hold(demo_bookings,uuid),test_binding(uuid,bytea,uuid,uuid) FROM PUBLIC;
