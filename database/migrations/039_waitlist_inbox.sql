-- Observe previously requested demo group seats only when the authenticated
-- customer opens the latest inbox page. The observation is historical: it is
-- never a hold, reservation, guarantee, external message or live supplier event.
ALTER TABLE customer_notices
  ADD COLUMN waitlist_id uuid REFERENCES demo_group_waitlists(id) ON DELETE CASCADE,
  DROP CONSTRAINT customer_notices_check,
  ADD CONSTRAINT customer_notices_check CHECK(num_nonnulls(booking,hold_id,group_reservation,waitlist_id)=1),
  DROP CONSTRAINT customer_notices_kind_check,
  ADD CONSTRAINT customer_notices_kind_check CHECK(kind IN (
    'booking_created','booking_cancelled','hold_created','hold_released','test_captured','test_review',
    'review_requested','exception_seen','cancel_accepted','cancel_declined',
    'group_held','group_reserved','group_cancelled','group_expired','group_confirmed','group_completed','group_batch_cancelled',
    'waitlist_available')),
  ADD CONSTRAINT customer_notices_waitlist_kind UNIQUE(waitlist_id,kind),
  ADD CONSTRAINT customer_notices_waitlist_kind_reference CHECK((kind='waitlist_available')=(waitlist_id IS NOT NULL));

CREATE OR REPLACE FUNCTION customer_inbox(actor uuid,token bytea,after_id uuid,amount integer,mark_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE boundary timestamptz; page jsonb;
BEGIN
  -- Serialize the owner's inbox observation with their waitlist/hold actions.
  PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL AND s.token_hash=token
      AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
  IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
  IF mark_id IS NOT NULL THEN
    IF after_id IS NOT NULL OR amount IS NOT NULL THEN RETURN '{"status":400}'; END IF;
    UPDATE public.customer_notices SET read_at=clock_timestamp()
      WHERE id=mark_id AND owner_id=actor AND read_at IS NULL;
    IF NOT FOUND AND NOT EXISTS(SELECT FROM public.customer_notices WHERE owner_id=actor AND id=mark_id)
      THEN RETURN '{"status":404}'; END IF;
    RETURN '{"status":204}';
  END IF;
  IF amount IS NULL OR amount NOT BETWEEN 1 AND 25 THEN RETURN '{"status":400}'; END IF;
  -- Latest page only; neither pagination nor marking read produces observations.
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

    INSERT INTO public.customer_notices(owner_id,waitlist_id,kind)
    SELECT w.owner_id,w.id,'waitlist_available'
    FROM public.demo_group_waitlists w
    JOIN public.public_group_departures d ON d.id=w.departure_id
    WHERE w.owner_id=actor AND w.removed_at IS NULL
      AND d.state='Filling up' AND d.date=to_char(w.date_snapshot,'YYYY-MM-DD')
      AND d.capacity>=w.seats AND d.remaining>=w.seats
      AND NOT EXISTS (
        SELECT 1 FROM public.demo_group_reservations g
        WHERE g.owner_id=actor AND g.departure_id=w.departure_id AND g.cancelled_at IS NULL
          AND (g.reserved_at IS NOT NULL OR g.held_until>statement_timestamp())
      )
    ON CONFLICT(waitlist_id,kind) DO NOTHING;
  END IF;
  IF after_id IS NOT NULL THEN
    SELECT recorded_at INTO boundary FROM public.customer_notices WHERE owner_id=actor AND id=after_id;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  END IF;
  WITH batch AS (
    SELECT id,kind,booking,group_reservation,waitlist_id,recorded_at,imported,read_at FROM public.customer_notices
    WHERE owner_id=actor AND (after_id IS NULL OR (recorded_at,id)<(boundary,after_id))
    ORDER BY recorded_at DESC,id DESC LIMIT amount+1
  ), visible AS (SELECT * FROM batch ORDER BY recorded_at DESC,id DESC LIMIT amount)
  SELECT jsonb_build_object('unread',(SELECT count(*) FROM public.customer_notices WHERE owner_id=actor AND read_at IS NULL),
    'more',(SELECT count(*)>amount FROM batch),
    'items',coalesce(jsonb_agg(to_jsonb(v) ORDER BY recorded_at DESC,id DESC),'[]'::jsonb))
    INTO page FROM visible v;
  RETURN jsonb_build_object('status',200,'inbox',page);
END $$;
-- CREATE OR REPLACE preserves the existing explicit runtime EXECUTE grant.
REVOKE ALL ON FUNCTION customer_inbox(uuid,bytea,uuid,integer,uuid) FROM PUBLIC;
