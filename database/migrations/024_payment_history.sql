CREATE FUNCTION customer_payment_history(actor uuid, token bytea, target uuid, page_no integer)
RETURNS TABLE(booking uuid, title text, trip_date text, paise text, currency text,
              state text, cancelled boolean, expired boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT b.id, b.title, to_char(b.start_date,'YYYY-MM-DD'), i.amount::text, i.currency,
         i.state, b.cancelled_at IS NOT NULL,
         i.state NOT IN ('captured','review') AND
           (b.cancelled_at IS NOT NULL OR i.expires <= statement_timestamp()
            OR b.start_date <= (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date)
  FROM public.demo_bookings b
  JOIN public.test_intents i ON i.booking=b.id
  JOIN public.users u ON u.id=b.user_id
  JOIN public.sessions s ON s.user_id=u.id
  WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL
    AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>statement_timestamp()
    AND i.mode='test' AND i.currency='INR' AND (target IS NULL OR b.id=target)
    AND page_no BETWEEN 1 AND 10000
  ORDER BY b.created_at DESC, b.id
  LIMIT 11 OFFSET (greatest(1,least(page_no,10000))-1)*10
$$;
REVOKE ALL ON FUNCTION customer_payment_history(uuid,bytea,uuid,integer) FROM PUBLIC;
