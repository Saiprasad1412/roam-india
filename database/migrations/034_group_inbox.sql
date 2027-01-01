-- Add group notices without mutating existing bookings or notice records.
ALTER TABLE customer_notices ADD COLUMN group_reservation uuid REFERENCES demo_group_reservations ON DELETE CASCADE;
ALTER TABLE customer_notices DROP CONSTRAINT customer_notices_check,
  ADD CONSTRAINT customer_notices_check CHECK(num_nonnulls(booking,hold_id,group_reservation)=1),
  DROP CONSTRAINT customer_notices_kind_check,
  ADD CONSTRAINT customer_notices_kind_check CHECK(kind IN (
    'booking_created','booking_cancelled','hold_created','hold_released','test_captured','test_review',
    'review_requested','exception_seen','cancel_accepted','cancel_declined',
    'group_held','group_reserved','group_cancelled','group_expired','group_confirmed','group_completed','group_batch_cancelled')),
  ADD CONSTRAINT customer_notices_group_kind UNIQUE(group_reservation,kind),
  ADD CONSTRAINT customer_notices_group_kind_reference CHECK((kind LIKE 'group_%')=(group_reservation IS NOT NULL));
CREATE INDEX demo_group_reservations_owner ON demo_group_reservations(owner_id);
CREATE OR REPLACE FUNCTION customer_inbox(actor uuid,token bytea,after_id uuid,amount integer,mark_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE boundary timestamptz; page jsonb;
BEGIN
  IF NOT EXISTS(SELECT FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL AND s.token_hash=token
      AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()) THEN RETURN '{"status":403}'; END IF;
  IF mark_id IS NOT NULL THEN
    IF after_id IS NOT NULL OR amount IS NOT NULL THEN RETURN '{"status":400}'; END IF;
    UPDATE public.customer_notices SET read_at=clock_timestamp()
      WHERE id=mark_id AND owner_id=actor AND read_at IS NULL;
    IF NOT FOUND AND NOT EXISTS(SELECT FROM public.customer_notices WHERE owner_id=actor AND id=mark_id)
      THEN RETURN '{"status":404}'; END IF;
    RETURN '{"status":204}';
  END IF;
  IF amount IS NULL OR amount NOT BETWEEN 1 AND 25 THEN RETURN '{"status":400}'; END IF;
  -- Observe current group status only for this authenticated owner on the latest page.
  -- This is an in-app observation, not a provider event or external notification.
  IF after_id IS NULL THEN
    INSERT INTO public.customer_notices(owner_id,group_reservation,kind)
    SELECT r.owner_id,r.id,n.kind
    FROM public.demo_group_reservations r
    LEFT JOIN public.public_group_departures d ON d.id=r.departure_id
    CROSS JOIN LATERAL (VALUES
      ('group_held',true),
      ('group_reserved',r.reserved_at IS NOT NULL),
      ('group_cancelled',r.cancelled_at IS NOT NULL),
      ('group_expired',r.cancelled_at IS NULL AND r.reserved_at IS NULL AND r.held_until<=statement_timestamp()),
      ('group_confirmed',r.cancelled_at IS NULL AND r.reserved_at IS NOT NULL AND d.state='Confirmed'),
      ('group_completed',r.cancelled_at IS NULL AND r.reserved_at IS NOT NULL AND d.state='Completed'),
      ('group_batch_cancelled',r.cancelled_at IS NULL AND (r.reserved_at IS NOT NULL OR r.held_until>statement_timestamp()) AND d.state='Cancelled')
    ) AS n(kind,applies)
    WHERE r.owner_id=actor AND n.applies
    ON CONFLICT(group_reservation,kind) DO NOTHING;
  END IF;
  IF after_id IS NOT NULL THEN
    SELECT recorded_at INTO boundary FROM public.customer_notices WHERE owner_id=actor AND id=after_id;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  END IF;
  WITH batch AS (
    SELECT id,kind,booking,group_reservation,recorded_at,imported,read_at FROM public.customer_notices
    WHERE owner_id=actor AND (after_id IS NULL OR (recorded_at,id)<(boundary,after_id))
    ORDER BY recorded_at DESC,id DESC LIMIT amount+1
  ), visible AS (SELECT * FROM batch ORDER BY recorded_at DESC,id DESC LIMIT amount)
  SELECT jsonb_build_object('unread',(SELECT count(*) FROM public.customer_notices WHERE owner_id=actor AND read_at IS NULL),
    'more',(SELECT count(*)>amount FROM batch),
    'items',coalesce(jsonb_agg(to_jsonb(v) ORDER BY recorded_at DESC,id DESC),'[]'::jsonb))
    INTO page FROM visible v;
  RETURN jsonb_build_object('status',200,'inbox',page);
END $$;
REVOKE ALL ON FUNCTION customer_inbox(uuid,bytea,uuid,integer,uuid) FROM PUBLIC;

