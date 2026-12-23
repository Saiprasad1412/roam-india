-- The schema owner can read across demo rows. Callers receive only one aggregate.
CREATE FUNCTION finance_demo_report(first_day date, last_day date)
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
    coalesce(sum(b.total) FILTER (WHERE b.status='simulated'),0),
    coalesce(sum(b.total) FILTER (WHERE b.status='simulated_cancelled'),0),
    coalesce(sum(b.total),0)
  FROM public.demo_bookings b
  WHERE b.created_at >= (first_day::timestamp AT TIME ZONE 'Asia/Kolkata')
    AND b.created_at < ((last_day+1)::timestamp AT TIME ZONE 'Asia/Kolkata');
END $$;
REVOKE ALL ON FUNCTION finance_demo_report(date,date) FROM PUBLIC;
