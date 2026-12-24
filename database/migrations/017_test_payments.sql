CREATE TABLE test_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking uuid UNIQUE NOT NULL REFERENCES demo_bookings(id) ON DELETE CASCADE,
  amount bigint NOT NULL CHECK(amount BETWEEN 100 AND 9007199254740991),
  currency text NOT NULL DEFAULT 'INR' CHECK(currency='INR'),
  mode text NOT NULL DEFAULT 'test' CHECK(mode='test'),
  expires timestamptz NOT NULL DEFAULT clock_timestamp()+interval '15 minutes',
  state text NOT NULL DEFAULT 'creating' CHECK(state IN ('creating','unknown','ordered','captured','review')),
  order_id text UNIQUE CHECK(order_id ~ '^order_[a-zA-Z0-9]+$'),
  payment text UNIQUE CHECK(payment ~ '^pay_[a-zA-Z0-9]+$')
);
CREATE TABLE test_events (
  event_id text PRIMARY KEY,
  intent uuid NOT NULL REFERENCES test_intents ON DELETE CASCADE
);
REVOKE ALL ON test_intents,test_events FROM PUBLIC;

CREATE FUNCTION test_reserve(actor uuid, token bytea, target uuid, start_order boolean)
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

CREATE FUNCTION test_order(intent uuid, provider_id text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  UPDATE public.test_intents SET order_id=provider_id,
    state=CASE WHEN provider_id IS NULL THEN 'unknown' ELSE 'ordered' END
    WHERE id=intent AND state='creating';
  RETURN FOUND;
END $$;

CREATE FUNCTION test_capture(ord text,pay text,paise bigint,evt text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE i public.test_intents; b public.demo_bookings;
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
    UPDATE public.test_intents SET payment=pay,state=CASE
      WHEN b.cancelled_at IS NULL AND b.start_date>(clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
        AND i.expires>clock_timestamp() THEN 'captured' ELSE 'review' END
      WHERE id=i.id RETURNING state INTO i.state;
  END IF;
  RETURN i.state;
END $$;
REVOKE ALL ON FUNCTION test_reserve(uuid,bytea,uuid,boolean),test_order(uuid,text),
  test_capture(text,text,bigint,text) FROM PUBLIC;
