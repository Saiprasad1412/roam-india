-- Solo demo advance and next-batch interest. Additive; existing balances and multiseat records are not rewritten.
ALTER TABLE demo_group_reservations ADD COLUMN advance_paid integer CHECK(advance_paid>0),
 ADD CONSTRAINT demo_group_advance_recorded CHECK(advance_paid IS NULL OR (reserved_at IS NOT NULL AND advance_paid<=price::bigint*seats));
ALTER TABLE demo_group_waitlists ADD COLUMN next_route boolean NOT NULL DEFAULT false,
 ADD COLUMN observed_departure uuid REFERENCES demo_departures(id) ON DELETE SET NULL;
DROP INDEX group_waitlist_one_active;
CREATE UNIQUE INDEX group_waitlist_one_active ON demo_group_waitlists(owner_id,departure_id) WHERE removed_at IS NULL AND NOT next_route;
CREATE UNIQUE INDEX group_interest_one_active ON demo_group_waitlists(owner_id,slug) WHERE removed_at IS NULL AND next_route;

CREATE OR REPLACE FUNCTION demo_group_action(actor uuid,token bytea,op text,target uuid,qty integer,nonce uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE d public.demo_departures; g public.demo_group_reservations; projection public.public_group_departures; chosen uuid; result jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor AND u.role='customer'
  AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op='hold' AND target IS NOT NULL AND qty=1 AND nonce IS NOT NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE owner_id=actor AND request_key=nonce;
  IF FOUND THEN
   IF g.departure_id<>target OR g.seats<>qty THEN RETURN '{"status":409}'; END IF;
   chosen:=g.id;
  ELSE
   SELECT * INTO d FROM public.demo_departures WHERE id=target AND group_batch AND active AND is_public FOR UPDATE;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   -- Owner row lock above serializes distinct nonce retries. Departure lock serializes all customers.
   SELECT * INTO g FROM public.demo_group_reservations WHERE owner_id=actor AND departure_id=target AND cancelled_at IS NULL
     AND (reserved_at IS NOT NULL OR held_until>clock_timestamp()) ORDER BY reserved_at DESC NULLS LAST,created_at DESC LIMIT 1;
   IF FOUND THEN chosen:=g.id;
   ELSE
    SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
    IF NOT FOUND OR projection.state<>'Filling up' OR projection.remaining<1 THEN RETURN '{"status":409}'; END IF;
    INSERT INTO public.demo_group_reservations(departure_id,owner_id,request_key,seats,price,held_until)
     VALUES(d.id,actor,nonce,1,projection.price,least(clock_timestamp()+interval '10 minutes',coalesce(d.group_cutoff,d.departure-2)::timestamp AT TIME ZONE 'Asia/Kolkata'))
     RETURNING id INTO chosen;
   END IF;
  END IF;
 ELSIF op IN('pay_success','pay_failure','cancel','reserve') AND target IS NOT NULL AND qty IS NULL AND nonce IS NULL THEN
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO d FROM public.demo_departures WHERE id=g.departure_id FOR UPDATE;
  SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
  SELECT * INTO g FROM public.demo_group_reservations WHERE id=target AND owner_id=actor FOR UPDATE;
  chosen:=g.id;
  IF op='reserve' THEN
   -- Compatibility for an already-recorded legacy reservation only; cannot skip checkout.
   IF g.reserved_at IS NULL THEN RETURN '{"status":409}'; END IF;
  ELSIF op='pay_success' THEN
   IF g.cancelled_at IS NOT NULL THEN RETURN '{"status":409}'; END IF;
   IF g.reserved_at IS NULL THEN
    IF g.held_until<=clock_timestamp() OR projection.state IS DISTINCT FROM 'Filling up' THEN RETURN '{"status":409}'; END IF;
    UPDATE public.demo_group_reservations SET reserved_at=clock_timestamp(),
      advance_paid=least(g.price::bigint*g.seats,CASE WHEN g.price::bigint*g.seats<=7000 THEN 1000 ELSE 2000 END)::int WHERE id=g.id;
   END IF;
  ELSIF op='pay_failure' THEN
   IF g.reserved_at IS NOT NULL THEN RETURN '{"status":409}'; END IF;
   UPDATE public.demo_group_reservations SET cancelled_at=coalesce(cancelled_at,clock_timestamp()) WHERE id=g.id;
  ELSIF op='cancel' AND g.cancelled_at IS NULL THEN
   IF g.reserved_at IS NOT NULL AND projection.state IN ('Confirmed','Completed') THEN RETURN '{"status":409}'; END IF;
   UPDATE public.demo_group_reservations SET cancelled_at=clock_timestamp() WHERE id=g.id;
  END IF;
 ELSIF op='history' AND target IS NULL AND qty IS NULL AND nonce IS NULL THEN chosen:=NULL;
 ELSE RETURN '{"status":400}'; END IF;
 SELECT coalesce(jsonb_agg(jsonb_build_object('id',rec.id,'slug',p.slug,'title',c.title,'date',p.date,'deadline',p.confirmation_deadline,
 'seats',rec.seats,'price',rec.price,'total',rec.price::bigint*rec.seats,'advance_due',least(rec.price::bigint*rec.seats,CASE WHEN rec.price::bigint*rec.seats<=7000 THEN 1000 ELSE 2000 END),
 'advance_paid',rec.advance_paid,'balance',CASE WHEN rec.advance_paid IS NOT NULL THEN rec.price::bigint*rec.seats-rec.advance_paid ELSE NULL END,
 'held_until',rec.held_until,'state',p.state,'reservation',CASE WHEN rec.cancelled_at IS NOT NULL THEN 'Cancelled' WHEN p.state='Cancelled' THEN 'Batch cancelled'
 WHEN rec.reserved_at IS NOT NULL THEN 'Reserved' WHEN rec.held_until>clock_timestamp() THEN 'Held' ELSE 'Expired' END)
 ORDER BY rec.created_at DESC),'[]'::jsonb) INTO result
 FROM public.demo_group_reservations rec JOIN public.public_group_departures p ON p.id=rec.departure_id JOIN public.public_catalog c ON c.slug=p.slug
 WHERE rec.owner_id=actor AND (chosen IS NULL OR rec.id=chosen);
 RETURN jsonb_build_object('status',200,'items',result);
END $$;
REVOKE ALL ON FUNCTION demo_group_action(uuid,bytea,text,uuid,integer,uuid) FROM PUBLIC;

-- Observe available later batches. Store the actual observed departure and a single inbox notice.
CREATE FUNCTION observe_next_solo_batch(route_slug text, only_owner uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 WITH candidates AS (
  SELECT w.id,w.owner_id,(SELECT p.id FROM public.public_group_departures p
   WHERE p.slug=w.slug AND p.date>to_char(w.date_snapshot,'YYYY-MM-DD')
   AND p.state='Filling up' AND p.remaining>=1 ORDER BY p.date,p.id LIMIT 1) AS available
  FROM public.demo_group_waitlists w WHERE w.next_route AND w.removed_at IS NULL AND w.observed_departure IS NULL
   AND (route_slug IS NULL OR w.slug=route_slug) AND (only_owner IS NULL OR w.owner_id=only_owner)
 ), observed AS (
   UPDATE public.demo_group_waitlists w SET observed_departure=c.available FROM candidates c
   WHERE w.id=c.id AND c.available IS NOT NULL AND w.observed_departure IS NULL AND w.removed_at IS NULL
   RETURNING w.id,w.owner_id
 )
 INSERT INTO public.customer_notices(owner_id,waitlist_id,kind)
 SELECT owner_id,id,'waitlist_available' FROM observed ON CONFLICT(waitlist_id,kind) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION observe_next_solo_batch(text,uuid) FROM PUBLIC;
CREATE FUNCTION next_solo_batch_event() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE route_slug text;
BEGIN
 IF TG_TABLE_NAME='demo_departures' THEN route_slug:=NEW.slug;
 ELSE SELECT slug INTO route_slug FROM public.demo_departures WHERE id=NEW.departure_id; END IF;
 IF route_slug IS NOT NULL THEN PERFORM public.observe_next_solo_batch(route_slug,NULL); END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION next_solo_batch_event() FROM PUBLIC;
CREATE TRIGGER next_solo_batch_departs AFTER INSERT OR UPDATE ON demo_departures FOR EACH ROW EXECUTE FUNCTION next_solo_batch_event();
CREATE TRIGGER next_solo_batch_released AFTER UPDATE OF cancelled_at,held_until ON demo_group_reservations FOR EACH ROW EXECUTE FUNCTION next_solo_batch_event();

CREATE OR REPLACE FUNCTION demo_group_waitlist_action(actor uuid,token bytea,op text,target uuid,qty integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE existing public.demo_group_waitlists; projection public.public_group_departures; d public.demo_departures; package_title text; result jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor AND u.role='customer' AND u.disabled_at IS NULL
  AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp() FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op IN('join','next') AND target IS NOT NULL AND qty=1 THEN
  SELECT * INTO d FROM public.demo_departures WHERE id=target AND group_batch FOR UPDATE;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO existing FROM public.demo_group_waitlists WHERE owner_id=actor AND removed_at IS NULL
    AND ((op='next' AND next_route AND slug=d.slug) OR (op='join' AND NOT next_route AND departure_id=target)) FOR UPDATE;
  IF NOT FOUND THEN
   SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
   IF NOT FOUND OR projection.state NOT IN ('Filling up','Confirmed') OR projection.remaining<>0
     OR (op='join' AND projection.state<>'Filling up')
     OR EXISTS(SELECT 1 FROM public.demo_group_reservations WHERE owner_id=actor AND departure_id=target AND cancelled_at IS NULL AND (reserved_at IS NOT NULL OR held_until>statement_timestamp()))
     THEN RETURN '{"status":409}'; END IF;
   IF (SELECT count(*) FROM public.demo_group_waitlists WHERE owner_id=actor AND removed_at IS NULL)>=25 THEN RETURN '{"status":409}'; END IF;
   SELECT title INTO package_title FROM public.public_catalog WHERE slug=d.slug;
   IF NOT FOUND THEN RETURN '{"status":409}'; END IF;
   INSERT INTO public.demo_group_waitlists(departure_id,owner_id,slug,title,date_snapshot,seats,next_route)
    VALUES(d.id,actor,d.slug,package_title,d.departure,1,op='next');
   INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_group_waitlist_joined');
  ELSIF existing.seats<>qty THEN RETURN '{"status":409}'; END IF;
 ELSIF op='remove' AND target IS NOT NULL AND qty IS NULL THEN
  SELECT * INTO existing FROM public.demo_group_waitlists WHERE id=target AND owner_id=actor FOR UPDATE;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  IF existing.removed_at IS NULL THEN UPDATE public.demo_group_waitlists SET removed_at=clock_timestamp() WHERE id=target AND owner_id=actor;
   INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_group_waitlist_removed'); END IF;
 ELSIF op='history' AND target IS NULL AND qty IS NULL THEN NULL;
 ELSE RETURN '{"status":400}'; END IF;
 PERFORM public.observe_next_solo_batch(NULL,actor);
 SELECT coalesce(jsonb_agg(to_jsonb(x)-'active' ORDER BY x.active DESC,x.created_at DESC,x.id),'[]'::jsonb) INTO result
 FROM (
 SELECT w.id,w.departure_id,w.slug,w.title,to_char(w.date_snapshot,'YYYY-MM-DD') AS date,w.seats,w.next_route,w.observed_departure,
  CASE WHEN w.removed_at IS NOT NULL THEN 'Removed'
       WHEN w.next_route THEN CASE WHEN w.observed_departure IS NOT NULL THEN 'Seats available' ELSE 'Waiting' END
       WHEN p.id IS NULL THEN 'Closed' WHEN p.date<>to_char(w.date_snapshot,'YYYY-MM-DD') THEN 'Date changed'
       WHEN p.state<>'Filling up' OR p.capacity<w.seats THEN 'Closed'
       WHEN EXISTS(SELECT 1 FROM public.demo_group_reservations g WHERE g.owner_id=actor AND g.departure_id=w.departure_id AND g.cancelled_at IS NULL AND (g.reserved_at IS NOT NULL OR g.held_until>statement_timestamp())) THEN 'Already held/reserved'
       WHEN p.remaining>=w.seats THEN 'Seats available' ELSE 'Waiting' END AS status,
  CASE WHEN NOT w.next_route AND p.state='Filling up' AND p.date=to_char(w.date_snapshot,'YYYY-MM-DD') THEN p.remaining ELSE NULL END AS remaining,
  w.created_at,(w.removed_at IS NULL) AS active
 FROM public.demo_group_waitlists w LEFT JOIN public.public_group_departures p ON p.id=w.departure_id
 WHERE w.owner_id=actor ORDER BY (w.removed_at IS NULL) DESC,w.created_at DESC,w.id LIMIT 100
 ) x;
 RETURN jsonb_build_object('status',200,'items',result);
END $$;
REVOKE ALL ON FUNCTION demo_group_waitlist_action(uuid,bytea,text,uuid,integer) FROM PUBLIC;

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
    PERFORM public.observe_next_solo_batch(NULL,actor);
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
    WHERE w.owner_id=actor AND w.removed_at IS NULL AND NOT w.next_route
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

