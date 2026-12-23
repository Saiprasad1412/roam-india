-- A row means checked. No checklist data is written to demo_bookings.
CREATE TABLE demo_fulfilment_checks (
  booking_id uuid NOT NULL REFERENCES demo_bookings(id) ON DELETE CASCADE,
  item text NOT NULL CHECK (item IN ('itinerary','transport','accommodation')),
  PRIMARY KEY (booking_id,item)
);
REVOKE ALL ON demo_fulfilment_checks FROM PUBLIC;
ALTER TABLE demo_fulfilment_checks ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX demo_ops_reference ON demo_bookings
  ((left(encode(sha256(uuid_send(id)),'hex'),24)));

CREATE FUNCTION demo_ops_actor() RETURNS uuid
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT u.id FROM public.users u JOIN public.sessions s ON s.user_id=u.id
  WHERE u.id=nullif(current_setting('travel.ops_actor',true),'')::uuid
    AND s.token_hash=decode(current_setting('travel.ops_session',true),'hex')
    AND u.role='ops' AND u.disabled_at IS NULL AND s.revoked_at IS NULL
    AND s.expires_at>statement_timestamp()
    AND coalesce(current_setting('travel.customer_id',true),'')=''
$$;

CREATE FUNCTION demo_ops_queue()
RETURNS TABLE(reference text,title text,trip_date text,travelers integer,pickup text,
              itinerary boolean,transport boolean,accommodation boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT left(encode(sha256(uuid_send(b.id)),'hex'),24),b.title,
    to_char(b.start_date,'YYYY-MM-DD'),b.travelers,b.pickup,
    EXISTS(SELECT FROM public.demo_fulfilment_checks c WHERE c.booking_id=b.id AND c.item='itinerary'),
    EXISTS(SELECT FROM public.demo_fulfilment_checks c WHERE c.booking_id=b.id AND c.item='transport'),
    EXISTS(SELECT FROM public.demo_fulfilment_checks c WHERE c.booking_id=b.id AND c.item='accommodation')
  FROM public.demo_bookings b
  WHERE public.demo_ops_actor() IS NOT NULL AND b.cancelled_at IS NULL
  ORDER BY b.start_date,b.id
$$;

CREATE FUNCTION set_demo_ops_check(target text, task text, desired boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  actor uuid := public.demo_ops_actor();
  booking uuid;
BEGIN
  IF actor IS NULL OR target IS NULL OR target !~ '^[0-9a-f]{24}$' OR desired IS NULL
    OR task IS NULL OR task NOT IN ('itinerary','transport','accommodation') THEN RETURN false; END IF;
  -- Serialize against cancellation and other checklist changes before any mutation.
  SELECT b.id INTO booking FROM public.demo_bookings b
    WHERE left(encode(sha256(uuid_send(b.id)),'hex'),24)=target AND b.cancelled_at IS NULL
    FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  IF desired THEN
    INSERT INTO public.demo_fulfilment_checks(booking_id,item) VALUES(booking,task)
      ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.demo_fulfilment_checks WHERE booking_id=booking AND item=task;
  END IF;
  IF FOUND THEN
    INSERT INTO public.audit_events(actor_id,action)
      VALUES(actor,'demo_ops_'||task||CASE WHEN desired THEN '_checked' ELSE '_unchecked' END);
  END IF;
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION demo_ops_actor(),demo_ops_queue(),set_demo_ops_check(text,text,boolean) FROM PUBLIC;
