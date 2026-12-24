CREATE TABLE customer_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  booking uuid REFERENCES demo_bookings ON DELETE CASCADE,
  hold_id uuid REFERENCES demo_holds ON DELETE CASCADE,
  kind text NOT NULL CHECK(kind IN ('booking_created','booking_cancelled','hold_created','hold_released',
    'test_captured','test_review','review_requested','exception_seen','cancel_accepted','cancel_declined')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  imported boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  CHECK(num_nonnulls(booking,hold_id)=1),
  UNIQUE(booking,kind),
  UNIQUE(hold_id,kind)
);
CREATE INDEX inbox_page ON customer_notices(owner_id,recorded_at DESC,id DESC);
CREATE INDEX inbox_unread ON customer_notices(owner_id) WHERE read_at IS NULL;
REVOKE ALL ON customer_notices FROM PUBLIC;
ALTER TABLE customer_notices ENABLE ROW LEVEL SECURITY;

-- Only one test intent and one decision per booking. Never project provider or staff identifiers.
CREATE VIEW notice_sources AS
  SELECT user_id AS owner_id,id AS booking,NULL::uuid AS hold_id,'booking_created' AS kind,created_at AS happened FROM demo_bookings
  UNION ALL SELECT user_id,id,NULL,'booking_cancelled',cancelled_at FROM demo_bookings WHERE cancelled_at IS NOT NULL
  UNION ALL SELECT owner_id,NULL,id,'hold_created',created_at FROM demo_holds
  UNION ALL SELECT owner_id,NULL,id,'hold_released',released FROM demo_holds WHERE released IS NOT NULL
  UNION ALL SELECT b.user_id,b.id,NULL,'test_'||i.state,NULL::timestamptz
    FROM test_intents i JOIN demo_bookings b ON b.id=i.booking
    WHERE i.mode='test' AND i.state IN ('captured','review') AND i.payment IS NOT NULL
  UNION ALL SELECT b.user_id,b.id,NULL,CASE e.action WHEN 'request' THEN 'review_requested'
      WHEN 'acknowledge' THEN 'exception_seen' WHEN 'cancel' THEN 'cancel_accepted'
      WHEN 'decline' THEN 'cancel_declined' END,e.recorded_at
    FROM test_review_events e JOIN test_intents i ON i.id=e.intent JOIN demo_bookings b ON b.id=i.booking;
REVOKE ALL ON notice_sources FROM PUBLIC;

CREATE FUNCTION record_notice() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE target uuid;
BEGIN
  IF TG_TABLE_NAME='demo_holds' THEN
    INSERT INTO public.customer_notices(owner_id,hold_id,kind)
      SELECT owner_id,hold_id,kind FROM public.notice_sources WHERE hold_id=NEW.id ON CONFLICT DO NOTHING;
    RETURN NEW;
  ELSIF TG_TABLE_NAME='demo_bookings' THEN target:=NEW.id;
  ELSIF TG_TABLE_NAME='test_intents' THEN target:=NEW.booking;
  ELSE SELECT booking INTO STRICT target FROM public.test_intents WHERE id=NEW.intent;
  END IF;
  INSERT INTO public.customer_notices(owner_id,booking,kind)
    SELECT owner_id,booking,kind FROM public.notice_sources WHERE booking=target ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION record_notice() FROM PUBLIC;
CREATE TRIGGER notify_booking AFTER INSERT OR UPDATE OF cancelled_at ON demo_bookings FOR EACH ROW EXECUTE FUNCTION record_notice();
CREATE TRIGGER notify_hold AFTER INSERT OR UPDATE OF released ON demo_holds FOR EACH ROW EXECUTE FUNCTION record_notice();
CREATE TRIGGER notify_test AFTER INSERT OR UPDATE OF state ON test_intents FOR EACH ROW EXECUTE FUNCTION record_notice();
CREATE TRIGGER notify_review AFTER INSERT ON test_review_events FOR EACH ROW EXECUTE FUNCTION record_notice();

-- Legacy capture time was never stored. Label imports explicitly and start them read.
INSERT INTO customer_notices(owner_id,booking,hold_id,kind,recorded_at,imported,read_at)
  SELECT owner_id,booking,hold_id,kind,coalesce(happened,statement_timestamp()),true,statement_timestamp()
  FROM notice_sources ON CONFLICT DO NOTHING;

CREATE FUNCTION customer_inbox(actor uuid,token bytea,after_id uuid,amount integer,mark_id uuid)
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
  IF after_id IS NOT NULL THEN
    SELECT recorded_at INTO boundary FROM public.customer_notices WHERE owner_id=actor AND id=after_id;
    IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  END IF;
  WITH batch AS (
    SELECT id,kind,booking,recorded_at,imported,read_at FROM public.customer_notices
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

CREATE FUNCTION guard_notice_read() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  IF OLD.read_at IS NOT NULL OR NEW.read_at IS NULL OR
    (to_jsonb(OLD)-'read_at') IS DISTINCT FROM (to_jsonb(NEW)-'read_at') THEN
    RAISE EXCEPTION 'Only first read is mutable';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION guard_notice_read() FROM PUBLIC;
CREATE TRIGGER guard_notice_read BEFORE UPDATE ON customer_notices
  FOR EACH ROW EXECUTE FUNCTION guard_notice_read();
