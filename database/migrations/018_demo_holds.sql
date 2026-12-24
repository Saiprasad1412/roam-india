CREATE TABLE demo_departures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL REFERENCES catalog_packages(slug),
  departure date NOT NULL,
  capacity integer NOT NULL CHECK(capacity BETWEEN 1 AND 1000),
  active boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT false,
  demo boolean NOT NULL DEFAULT true CHECK(demo),
  UNIQUE(slug,departure)
);
CREATE TABLE demo_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_key uuid NOT NULL,
  departure_id uuid NOT NULL REFERENCES demo_departures,
  seats integer NOT NULL CHECK(seats BETWEEN 1 AND 12),
  created_at timestamptz NOT NULL,
  expires timestamptz NOT NULL CHECK(expires>created_at AND expires<=created_at+interval '10 minutes'),
  released timestamptz,
  UNIQUE(owner_id,request_key)
);
CREATE INDEX demo_consumption ON demo_holds(departure_id,expires) WHERE released IS NULL;

CREATE VIEW public_departures WITH (security_barrier=true) AS
SELECT d.id,d.slug,d.demo,to_char(d.departure,'YYYY-MM-DD') AS date,
  (d.capacity-coalesce((SELECT sum(h.seats) FROM demo_holds h WHERE h.departure_id=d.id
    AND h.released IS NULL AND h.expires>statement_timestamp()),0))::int AS remaining
FROM demo_departures d JOIN public_catalog c ON c.slug=d.slug
WHERE d.active AND d.is_public AND d.demo
  AND d.departure>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
REVOKE ALL ON demo_departures,demo_holds,public_departures FROM PUBLIC;

CREATE FUNCTION customer_holds(actor uuid,token bytea,op text,target uuid,qty integer,nonce uuid)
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
      SELECT * INTO trip FROM public.demo_departures WHERE id=target AND active AND is_public FOR UPDATE;
      IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
      PERFORM 1 FROM public.public_catalog WHERE slug=trip.slug;
      IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
      moment:=clock_timestamp();
      cutoff:=trip.departure::timestamp AT TIME ZONE 'Asia/Kolkata';
      IF cutoff<=moment OR qty+(SELECT coalesce(sum(seats),0) FROM public.demo_holds
        WHERE departure_id=target AND released IS NULL AND expires>moment)>trip.capacity
        THEN RETURN '{"status":409}'; END IF;
      INSERT INTO public.demo_holds(owner_id,request_key,departure_id,seats,created_at,expires)
        VALUES(actor,nonce,target,qty,moment,least(moment+interval '10 minutes',cutoff)) RETURNING id INTO selected;
      INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_hold_created');
    END IF;
  ELSIF op='release' AND target IS NOT NULL AND qty IS NULL AND nonce IS NULL THEN
    SELECT id INTO selected FROM public.demo_holds WHERE owner_id=actor AND id=target;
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
    'status',CASE WHEN h.released IS NOT NULL THEN 'released' WHEN h.expires<=moment THEN 'expired'
      WHEN c.slug IS NULL THEN 'unavailable' ELSE 'active' END) ORDER BY h.created_at DESC,h.id)
    INTO result FROM public.demo_holds h JOIN public.demo_departures d ON d.id=h.departure_id
    LEFT JOIN public.public_catalog c ON c.slug=d.slug AND d.active AND d.is_public
    WHERE h.owner_id=actor AND (selected IS NULL OR h.id=selected);
  RETURN jsonb_build_object('status',200,'items',coalesce(result,'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION customer_holds(uuid,bytea,text,uuid,integer,uuid) FROM PUBLIC;
