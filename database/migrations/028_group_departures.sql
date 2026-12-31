-- Separate fixed-date full batches from ordinary departure holds; existing inventory unchanged.
ALTER TABLE demo_departures ADD COLUMN group_batch boolean NOT NULL DEFAULT false, ADD COLUMN group_price integer CHECK(group_price>0), ADD COLUMN group_cutoff date, ADD CONSTRAINT group_cutoff_before_trip CHECK(group_cutoff IS NULL OR group_cutoff<departure);
CREATE TABLE demo_group_reservations(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), departure_id uuid NOT NULL REFERENCES demo_departures,
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE, request_key uuid NOT NULL,
 seats integer NOT NULL CHECK(seats BETWEEN 1 AND 12), price integer NOT NULL CHECK(price>0), created_at timestamptz NOT NULL DEFAULT now(),
 held_until timestamptz NOT NULL, reserved_at timestamptz, cancelled_at timestamptz,
 UNIQUE(owner_id,request_key)
);
CREATE INDEX demo_group_reservations_departure ON demo_group_reservations(departure_id) WHERE cancelled_at IS NULL;
REVOKE ALL ON demo_group_reservations FROM PUBLIC;
CREATE OR REPLACE VIEW public_departures WITH (security_barrier=true) AS
SELECT d.id,d.slug,d.demo,to_char(d.departure,'YYYY-MM-DD') AS date,
  (d.capacity-coalesce((SELECT sum(h.seats) FROM demo_holds h WHERE h.departure_id=d.id
   AND h.released IS NULL AND (h.test_allocated_at IS NOT NULL OR h.expires>statement_timestamp())),0))::int AS remaining
FROM demo_departures d JOIN public_catalog c ON c.slug=d.slug
WHERE d.active AND d.is_public AND d.demo AND NOT d.group_batch
 AND d.departure>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
CREATE VIEW public_group_departures WITH(security_barrier=true) AS
SELECT d.id,d.slug,d.demo,to_char(d.departure,'YYYY-MM-DD') AS date,
 to_char(coalesce(d.group_cutoff,d.departure-2),'YYYY-MM-DD') AS confirmation_deadline,d.capacity,coalesce(d.group_price,c.price) AS price,
 counted.booked,counted.held,greatest(0,d.capacity-counted.booked-counted.held) AS remaining,
 CASE WHEN counted.booked>=d.capacity AND d.departure+c.days-1<(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Completed'
 WHEN counted.booked>=d.capacity THEN 'Confirmed'
 WHEN coalesce(d.group_cutoff,d.departure-2)<=(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN 'Cancelled'
 ELSE 'Filling up' END AS state
FROM demo_departures d JOIN public_catalog c ON c.slug=d.slug
CROSS JOIN LATERAL(SELECT coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NOT NULL),0)::int AS booked,
 coalesce(sum(g.seats) FILTER(WHERE g.reserved_at IS NULL AND g.held_until>statement_timestamp()),0)::int AS held
 FROM demo_group_reservations g WHERE g.departure_id=d.id AND g.cancelled_at IS NULL) counted
WHERE d.active AND d.is_public AND d.demo AND d.group_batch;
REVOKE ALL ON public_group_departures FROM PUBLIC;
CREATE FUNCTION demo_group_action(actor uuid, token bytea,op text,target uuid,qty integer,nonce uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE d public.demo_departures; g public.demo_group_reservations; projection public.public_group_departures; chosen uuid; result jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor AND u.role='customer'
  AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
  FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op='hold' AND target IS NOT NULL AND qty BETWEEN 1 AND 12 AND nonce IS NOT NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE owner_id=actor AND request_key=nonce;
  IF FOUND THEN
   IF g.departure_id<>target OR g.seats<>qty THEN RETURN '{"status":409}'; END IF;
   chosen:=g.id;
  ELSE
   SELECT * INTO d FROM public.demo_departures WHERE id=target AND group_batch AND active AND is_public FOR UPDATE;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
   IF NOT FOUND OR projection.state<>'Filling up' OR projection.remaining<qty THEN RETURN '{"status":409}'; END IF;
   INSERT INTO public.demo_group_reservations(departure_id,owner_id,request_key,seats,price,held_until)
    VALUES(d.id,actor,nonce,qty,projection.price,least(clock_timestamp()+interval '10 minutes',coalesce(d.group_cutoff,d.departure-2)::timestamp AT TIME ZONE 'Asia/Kolkata'))
    RETURNING id INTO chosen;
  END IF;
 ELSIF op IN('reserve','cancel') AND target IS NOT NULL AND qty IS NULL AND nonce IS NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO d FROM public.demo_departures WHERE id=g.departure_id FOR UPDATE;
  SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor FOR UPDATE;
  chosen:=g.id;
  IF op='reserve' AND g.reserved_at IS NULL THEN
    IF g.cancelled_at IS NOT NULL OR g.held_until<=clock_timestamp() OR projection.state IS DISTINCT FROM 'Filling up'
      THEN RETURN '{"status":409}'; END IF;
    UPDATE public.demo_group_reservations SET reserved_at=clock_timestamp() WHERE id=g.id;
  ELSIF op='cancel' AND g.cancelled_at IS NULL THEN
    IF g.reserved_at IS NOT NULL AND projection.state IN ('Confirmed','Completed') THEN RETURN '{"status":409}'; END IF;
    UPDATE public.demo_group_reservations SET cancelled_at=clock_timestamp() WHERE id=g.id;
  END IF;
 ELSIF op='history' AND target IS NULL AND qty IS NULL AND nonce IS NULL THEN chosen:=NULL;
 ELSE RETURN '{"status":400}'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',rec.id,'slug',p.slug,'title',c.title,'date',p.date,'deadline',p.confirmation_deadline,'seats',rec.seats,'price',rec.price,'total',rec.price::bigint*rec.seats,
 'held_until',rec.held_until,'state',p.state,'reservation',CASE WHEN rec.cancelled_at IS NOT NULL THEN 'Cancelled' WHEN p.state='Cancelled' THEN 'Batch cancelled'
 WHEN rec.reserved_at IS NOT NULL THEN 'Reserved' WHEN rec.held_until>clock_timestamp() THEN 'Held' ELSE 'Expired' END)
 ORDER BY rec.created_at DESC),'[]'::jsonb) INTO result
 FROM public.demo_group_reservations rec JOIN public.public_group_departures p ON p.id=rec.departure_id JOIN public.public_catalog c ON c.slug=p.slug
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
    'title',c.title,'seats',h.seats,'expires',h.expires,'demo',true,
    'status',CASE WHEN h.test_allocated_at IS NOT NULL THEN 'test_allocated' WHEN h.released IS NOT NULL THEN 'released' WHEN h.expires<=moment THEN 'expired'
      WHEN c.slug IS NULL THEN 'unavailable' ELSE 'active' END) ORDER BY h.created_at DESC,h.id)
    INTO result FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id
    LEFT JOIN public.public_catalog c ON c.slug=d.slug AND d.active AND d.is_public
    WHERE h.owner_id=actor AND (selected IS NULL OR h.id=selected);
  RETURN jsonb_build_object('status',200,'items',coalesce(result,'[]'::jsonb));
END $$;
