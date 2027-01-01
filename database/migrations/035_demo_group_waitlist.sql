-- Demo interest list only: it never holds inventory, reserves a seat or charges a customer.
CREATE TABLE demo_group_waitlists(
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 departure_id uuid NOT NULL REFERENCES demo_departures(id),
 owner_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 slug text NOT NULL CHECK(length(slug) BETWEEN 1 AND 80),
 title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200),
 date_snapshot date NOT NULL,
 seats integer NOT NULL CHECK(seats BETWEEN 1 AND 12),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 removed_at timestamptz
);
CREATE UNIQUE INDEX group_waitlist_one_active ON demo_group_waitlists(owner_id,departure_id) WHERE removed_at IS NULL;
CREATE INDEX group_waitlist_owner_history ON demo_group_waitlists(owner_id,created_at DESC,id DESC);
REVOKE ALL ON demo_group_waitlists FROM PUBLIC;
ALTER TABLE demo_group_waitlists ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION demo_group_waitlist_action(actor uuid,token bytea,op text,target uuid,qty integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE existing public.demo_group_waitlists; projection public.public_group_departures; d public.demo_departures; package_title text; result jsonb;
BEGIN
 IF current_setting('transaction_isolation')<>'read committed' THEN RAISE EXCEPTION 'Require read committed'; END IF;
 PERFORM 1 FROM public.users u JOIN public.sessions s ON s.user_id=u.id WHERE u.id=actor
 AND u.role='customer' AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
 FOR UPDATE OF u,s;
 IF NOT FOUND THEN RETURN '{"status":403}'; END IF;
 IF op='join' AND target IS NOT NULL AND qty BETWEEN 1 AND 12 THEN
  SELECT * INTO existing FROM public.demo_group_waitlists WHERE owner_id=actor AND departure_id=target AND removed_at IS NULL FOR UPDATE;
  IF FOUND THEN
   IF existing.seats<>qty THEN RETURN '{"status":409}'; END IF;
  ELSE
   SELECT * INTO d FROM public.demo_departures WHERE id=target AND group_batch FOR UPDATE;
   IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
   SELECT * INTO projection FROM public.public_group_departures WHERE id=d.id;
   IF NOT FOUND OR projection.state<>'Filling up' OR qty>projection.capacity OR projection.remaining>=qty
     OR EXISTS(SELECT 1 FROM public.demo_group_reservations WHERE owner_id=actor AND departure_id=target AND cancelled_at IS NULL AND (reserved_at IS NOT NULL OR held_until>statement_timestamp()))
     THEN RETURN '{"status":409}'; END IF;
   IF (SELECT count(*) FROM public.demo_group_waitlists WHERE owner_id=actor AND removed_at IS NULL)>=25 THEN RETURN '{"status":409}'; END IF;
   SELECT title INTO package_title FROM public.public_catalog WHERE slug=d.slug;
   IF NOT FOUND THEN RETURN '{"status":409}'; END IF;
   INSERT INTO public.demo_group_waitlists(departure_id,owner_id,slug,title,date_snapshot,seats)
    VALUES(d.id,actor,d.slug,package_title,d.departure,qty);
   INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_group_waitlist_joined');
  END IF;
 ELSIF op='remove' AND target IS NOT NULL AND qty IS NULL THEN
  SELECT * INTO existing FROM public.demo_group_waitlists WHERE id=target AND owner_id=actor FOR UPDATE;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  IF existing.removed_at IS NULL THEN
   UPDATE public.demo_group_waitlists SET removed_at=clock_timestamp() WHERE id=target AND owner_id=actor;
   INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_group_waitlist_removed');
  END IF;
 ELSIF op='history' AND target IS NULL AND qty IS NULL THEN NULL;
 ELSE RETURN '{"status":400}'; END IF;

 SELECT coalesce(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC,x.id),'[]'::jsonb) INTO result
 FROM (
  SELECT w.id,w.departure_id,w.slug,w.title,to_char(w.date_snapshot,'YYYY-MM-DD') AS date,w.seats,
    CASE WHEN w.removed_at IS NOT NULL THEN 'Removed'
         WHEN p.id IS NULL THEN 'Closed'
         WHEN p.date<>to_char(w.date_snapshot,'YYYY-MM-DD') THEN 'Date changed'
         WHEN p.state<>'Filling up' OR p.capacity<w.seats THEN 'Closed'
         WHEN EXISTS(SELECT 1 FROM public.demo_group_reservations g WHERE g.owner_id=actor AND g.departure_id=w.departure_id AND g.cancelled_at IS NULL AND (g.reserved_at IS NOT NULL OR g.held_until>statement_timestamp())) THEN 'Already held/reserved'
         WHEN p.remaining>=w.seats THEN 'Seats available'
         ELSE 'Waiting' END AS status,
    CASE WHEN p.state='Filling up' AND p.date=to_char(w.date_snapshot,'YYYY-MM-DD') THEN p.remaining ELSE NULL END AS remaining,
    w.created_at
   FROM public.demo_group_waitlists w LEFT JOIN public.public_group_departures p ON p.id=w.departure_id
   WHERE w.owner_id=actor ORDER BY w.created_at DESC,w.id LIMIT 100
 ) x;
 RETURN jsonb_build_object('status',200,'items',result);
END $$;
REVOKE ALL ON FUNCTION demo_group_waitlist_action(uuid,bytea,text,uuid,integer) FROM PUBLIC;
