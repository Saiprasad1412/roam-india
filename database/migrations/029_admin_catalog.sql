ALTER TABLE catalog_packages ADD COLUMN image_key text CHECK(image_key IS NULL OR image_key ~ '^[a-z0-9-]{1,80}$');
ALTER TABLE demo_departures ADD COLUMN group_cancelled_at timestamptz;
CREATE OR REPLACE VIEW public_catalog WITH (security_barrier=true) AS
SELECT p.slug AS id,p.slug,p.title,p.days,p.price_inr AS price,'INR'::text AS currency,
       p.pickup,p.inclusions AS includes,p.exclusions,p.stay,p.meals,p.transport,p.guide,
       p.demo,p.position_no,d.region,d.place,d.aliases,d.slug AS destination,o.label AS operator_name,
       CASE WHEN cardinality(p.route_stops)>0 THEN p.route_stops ELSE ARRAY[d.place] END AS route_stops,
       coalesce(p.end_city,p.pickup) AS end_city,p.itinerary,p.price_basis,p.tiers,p.image_key
FROM catalog_packages p JOIN catalog_destinations d ON d.slug=p.destination JOIN catalog_operators o ON o.slug=p.operator_slug
WHERE p.status='published' AND p.is_public AND d.is_public AND o.is_public AND p.demo;
CREATE OR REPLACE VIEW public_group_departures WITH(security_barrier=true) AS
SELECT d.id,d.slug,d.demo,to_char(d.departure,'YYYY-MM-DD') AS date,
 to_char(coalesce(d.group_cutoff,d.departure-2),'YYYY-MM-DD') AS confirmation_deadline,d.capacity,coalesce(d.group_price,c.price) AS price,
 counted.booked,counted.held,greatest(0,d.capacity-counted.booked-counted.held) AS remaining,
 CASE WHEN d.group_cancelled_at IS NOT NULL THEN 'Cancelled' WHEN counted.booked>=d.capacity AND d.departure+c.days-1<(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Completed'
 WHEN counted.booked>=d.capacity THEN 'Confirmed'
 WHEN coalesce(d.group_cutoff,d.departure-2)<=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Cancelled'
 ELSE 'Filling up' END AS state
FROM demo_departures d JOIN public_catalog c ON c.slug=d.slug
CROSS JOIN LATERAL(SELECT coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NOT NULL),0)::int AS booked,
 coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NULL AND g.held_until>statement_timestamp()),0)::int AS held
 FROM demo_group_reservations g WHERE g.departure_id=d.id AND g.cancelled_at IS NULL) counted
WHERE d.active AND d.is_public AND d.demo AND d.group_batch;

CREATE FUNCTION admin_catalog_action(actor uuid,token bytea,op text,kind text,target text,payload jsonb)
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
 FROM public.demo_departures d LEFT JOIN public.public_group_departures g ON g.id=d.id WHERE d.group_batch)) INTO result;
  RETURN jsonb_build_object('status',200,'items',jsonb_build_array(result));
 END IF;
 IF kind='package' THEN
  code=target;
  IF code IS NULL OR code !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(code)>80 THEN RETURN '{"status":400}'; END IF;
  SELECT * INTO p FROM public.catalog_packages WHERE slug=code FOR UPDATE;
  IF op='archive' THEN
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   -- Preserve history and avoid breaking any held, booked or group batch reference.
   IF EXISTS(SELECT FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id WHERE d.slug=code AND h.released IS NULL AND(h.test_allocated_at IS NOT NULL OR h.expires>clock_timestamp()))
     OR EXISTS(SELECT FROM public.demo_departures d JOIN public.demo_group_reservations g ON g.departure_id=d.id WHERE d.slug=code) THEN RETURN '{"status":409}'; END IF;
   UPDATE public.catalog_packages SET status='archived',is_public=false WHERE slug=code;
  ELSIF op IN ('create','update') THEN
   IF (op='create' AND FOUND) OR (op='update' AND NOT FOUND) THEN RETURN '{"status":409}'; END IF;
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
    IF EXISTS(SELECT FROM public.demo_group_reservations WHERE departure_id=batch) THEN RETURN '{"status":409}'; END IF;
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
