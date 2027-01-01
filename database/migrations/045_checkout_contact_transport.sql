-- Add optional only to new direct simulator bookings; existing base totals and records remain intact.
ALTER TABLE demo_bookings ADD COLUMN booking_contact jsonb;
ALTER TABLE demo_bookings ADD COLUMN checkout_transport jsonb;
ALTER TABLE demo_bookings ADD COLUMN transport_supplement integer NOT NULL DEFAULT 0 CHECK(transport_supplement>=0);
ALTER TABLE demo_bookings ADD COLUMN checkout_total bigint GENERATED ALWAYS AS (price::bigint*travelers+transport_supplement) STORED;
ALTER TABLE demo_bookings ADD CONSTRAINT booking_contact_transport_shape CHECK (
 (booking_contact IS NULL AND checkout_transport IS NULL AND transport_supplement=0) OR
 (simulation_payment_id IS NOT NULL AND booking_contact IS NOT NULL AND checkout_transport IS NOT NULL
  AND jsonb_typeof(booking_contact)='object' AND jsonb_typeof(checkout_transport)='object'));
ALTER TABLE package_checkout_attempts ADD COLUMN transport_request jsonb CHECK(transport_request IS NULL OR jsonb_typeof(transport_request)='object');
DO $$ BEGIN
 IF EXISTS(SELECT FROM pg_roles WHERE rolname='travel_app') THEN
  GRANT INSERT(booking_contact,checkout_transport,transport_supplement) ON demo_bookings TO travel_app;
  GRANT INSERT(transport_request) ON package_checkout_attempts TO travel_app;
 END IF;
END $$;

-- The schema owner can read across demo rows. Callers receive only one aggregate.
CREATE OR REPLACE FUNCTION finance_demo_report(first_day date, last_day date)
RETURNS TABLE(records bigint, active bigint, cancelled bigint,
              active_inr numeric, cancelled_inr numeric, combined_inr numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  IF first_day IS NULL OR last_day IS NULL OR NOT isfinite(first_day) OR NOT isfinite(last_day)
     OR first_day < DATE '2000-01-01' OR last_day > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
     OR last_day < first_day OR last_day-first_day > 365 THEN
    RAISE EXCEPTION 'Invalid report period' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (
    SELECT FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=nullif(current_setting('travel.finance_actor',true),'')::uuid
      AND u.role='finance' AND u.disabled_at IS NULL
      AND s.token_hash=decode(current_setting('travel.finance_session',true),'hex')
      AND s.revoked_at IS NULL AND s.expires_at>statement_timestamp()
      AND coalesce(current_setting('travel.customer_id',true),'')=''
  ) THEN RETURN; END IF;

  RETURN QUERY SELECT count(*),
    count(*) FILTER (WHERE b.status='simulated'),
    count(*) FILTER (WHERE b.status='simulated_cancelled'),
    coalesce(sum(b.checkout_total) FILTER (WHERE b.status='simulated'),0),
    coalesce(sum(b.checkout_total) FILTER (WHERE b.status='simulated_cancelled'),0),
    coalesce(sum(b.checkout_total),0)
  FROM public.demo_bookings b
  WHERE b.created_at >= (first_day::timestamp AT TIME ZONE 'Asia/Kolkata')
    AND b.created_at < ((last_day+1)::timestamp AT TIME ZONE 'Asia/Kolkata');
END $$;
REVOKE ALL ON FUNCTION finance_demo_report(date,date) FROM PUBLIC;

