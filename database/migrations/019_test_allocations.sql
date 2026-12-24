ALTER TABLE demo_holds ADD COLUMN test_allocated_at timestamptz,
  ADD CONSTRAINT allocation_not_released CHECK(test_allocated_at IS NULL OR released IS NULL);
CREATE TABLE test_bindings (
  booking uuid PRIMARY KEY REFERENCES demo_bookings ON DELETE CASCADE,
  hold_id uuid UNIQUE NOT NULL REFERENCES demo_holds ON DELETE CASCADE,
  bound_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON test_bindings FROM PUBLIC;

-- Caller locks booking first. A null candidate requires an existing immutable binding.
CREATE FUNCTION valid_test_hold(b demo_bookings,candidate uuid) RETURNS uuid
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
    AND active AND is_public AND demo FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO h FROM public.demo_holds WHERE id=candidate AND owner_id=b.user_id
    AND departure_id=d.id AND seats=b.travelers AND released IS NULL AND test_allocated_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  PERFORM 1 FROM public.catalog_packages p JOIN public.catalog_destinations dest ON dest.slug=p.destination
    JOIN public.catalog_operators o ON o.slug=p.operator_slug
    WHERE p.slug=b.slug AND p.demo AND p.status='published' AND p.is_public AND dest.is_public AND o.is_public
    FOR SHARE OF p,dest,o;
  IF NOT FOUND OR h.expires<=clock_timestamp() OR d.departure<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
    THEN RETURN NULL; END IF;
  RETURN h.id;
END $$;

CREATE FUNCTION test_binding(actor uuid,token bytea,target uuid,candidate uuid) RETURNS jsonb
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
      INTO choices FROM public.demo_holds h JOIN public.public_departures d ON d.id=h.departure_id
      WHERE h.owner_id=actor AND h.seats=b.travelers AND h.released IS NULL AND h.expires>clock_timestamp()
      AND h.test_allocated_at IS NULL AND d.slug=b.slug AND d.date=to_char(b.start_date,'YYYY-MM-DD')
      AND NOT EXISTS(SELECT FROM public.test_bindings x WHERE x.hold_id=h.id);
  END IF;
  SELECT jsonb_build_object('expires',h.expires,'allocated',h.test_allocated_at IS NOT NULL,
    'active',public.valid_test_hold(b,NULL) IS NOT NULL) INTO info FROM public.demo_holds h WHERE h.id=linked;
  RETURN jsonb_build_object('status',200,'items',jsonb_build_array(jsonb_build_object(
    'choices',coalesce(choices,'[]'::jsonb),'bound',info,'payment',payment_state)));
END $$;

CREATE FUNCTION guard_test_cancel() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF EXISTS(SELECT FROM public.test_bindings x JOIN public.demo_holds h ON h.id=x.hold_id
      WHERE x.booking=OLD.id AND h.test_allocated_at IS NOT NULL)
    THEN RAISE EXCEPTION 'Test allocation requires review' USING ERRCODE='P0190'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER test_cancel BEFORE UPDATE OF cancelled_at ON demo_bookings
  FOR EACH ROW EXECUTE FUNCTION guard_test_cancel();
REVOKE ALL ON FUNCTION valid_test_hold(demo_bookings,uuid),test_binding(uuid,bytea,uuid,uuid),guard_test_cancel() FROM PUBLIC;

CREATE OR REPLACE VIEW public_departures WITH (security_barrier=true) AS
SELECT d.id,d.slug,d.demo,to_char(d.departure,'YYYY-MM-DD') AS date,
  (d.capacity-coalesce((SELECT sum(h.seats) FROM demo_holds h WHERE h.departure_id=d.id
    AND h.released IS NULL AND (h.test_allocated_at IS NOT NULL OR h.expires>statement_timestamp())),0))::int AS remaining
FROM demo_departures d JOIN public_catalog c ON c.slug=d.slug
WHERE d.active AND d.is_public AND d.demo
  AND d.departure>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date;
REVOKE ALL ON demo_departures,demo_holds,public_departures FROM PUBLIC;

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
      SELECT * INTO trip FROM public.demo_departures WHERE id=target AND active AND is_public FOR UPDATE;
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
REVOKE ALL ON FUNCTION customer_holds(uuid,bytea,text,uuid,integer,uuid) FROM PUBLIC;


CREATE OR REPLACE FUNCTION test_reserve(actor uuid, token bytea, target uuid, start_order boolean)
RETURNS TABLE(id uuid,amount float8,state text,order_id text,fresh boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE b public.demo_bookings; created uuid;
BEGIN
  SELECT d.* INTO b FROM public.demo_bookings d JOIN public.users u ON u.id=d.user_id
    JOIN public.sessions s ON s.user_id=u.id
    WHERE d.id=target AND u.id=actor AND u.role='customer' AND u.disabled_at IS NULL
    AND s.token_hash=token AND s.expires_at>clock_timestamp() AND s.revoked_at IS NULL
    FOR UPDATE OF d;
  IF NOT FOUND THEN RETURN; END IF;
  IF start_order AND public.valid_test_hold(b,NULL) IS NULL THEN RETURN; END IF;
  IF start_order AND b.cancelled_at IS NULL AND b.start_date>(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date THEN
    INSERT INTO public.test_intents AS i(booking,amount) VALUES(target,b.total*100)
      ON CONFLICT(booking) DO NOTHING RETURNING i.id INTO created;
  END IF;
  RETURN QUERY SELECT i.id,i.amount::float8,
    CASE WHEN i.state IN ('captured','review') THEN i.state
      WHEN b.cancelled_at IS NOT NULL OR b.start_date<=(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
        OR i.expires<=clock_timestamp() THEN 'expired' ELSE i.state END,
    i.order_id,created IS NOT NULL FROM public.test_intents i WHERE i.booking=target;
END $$;

CREATE OR REPLACE FUNCTION test_order(intent uuid, provider_id text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE b public.demo_bookings;
BEGIN
  SELECT d.* INTO b FROM public.demo_bookings d JOIN public.test_intents i ON i.booking=d.id
    WHERE i.id=intent FOR UPDATE OF d;
  UPDATE public.test_intents SET order_id=provider_id,
    state=CASE WHEN provider_id IS NULL THEN 'unknown' ELSE 'ordered' END
    WHERE id=intent AND state='creating';
  IF NOT FOUND THEN RETURN false; END IF;
  RETURN public.valid_test_hold(b,NULL) IS NOT NULL;
END $$;

CREATE OR REPLACE FUNCTION test_capture(ord text,pay text,paise bigint,evt text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE matched uuid; i public.test_intents; b public.demo_bookings;
BEGIN
  SELECT d.* INTO b FROM public.demo_bookings d JOIN public.test_intents t ON t.booking=d.id
    WHERE t.order_id=ord FOR UPDATE OF d;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  SELECT * INTO STRICT i FROM public.test_intents WHERE order_id=ord FOR UPDATE;
  IF i.amount IS DISTINCT FROM paise OR pay IS NULL THEN RETURN 'conflict'; END IF;
  IF i.payment IS NOT NULL AND i.payment<>pay THEN RETURN 'conflict'; END IF;
  IF evt IS NOT NULL THEN
    INSERT INTO public.test_events VALUES(evt,i.id) ON CONFLICT DO NOTHING;
    IF NOT FOUND THEN RETURN 'duplicate'; END IF;
  END IF;
  IF i.state='ordered' THEN
    matched:=public.valid_test_hold(b,NULL);
    IF matched IS NOT NULL AND i.amount=b.total*100 THEN
      UPDATE public.demo_holds SET test_allocated_at=clock_timestamp()
        WHERE id=matched AND test_allocated_at IS NULL AND released IS NULL
          AND least(expires,i.expires)>clock_timestamp();
      IF NOT FOUND THEN matched:=NULL; END IF;
    ELSE matched:=NULL;
    END IF;
    UPDATE public.test_intents SET payment=pay,
      state=CASE WHEN matched IS NULL THEN 'review' ELSE 'captured' END
      WHERE id=i.id RETURNING state INTO i.state;
  END IF;
  RETURN i.state;
END $$;
REVOKE ALL ON FUNCTION test_reserve(uuid,bytea,uuid,boolean),test_order(uuid,text),
  test_capture(text,text,bigint,text) FROM PUBLIC;
