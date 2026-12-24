CREATE TABLE private_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking uuid NOT NULL UNIQUE REFERENCES demo_bookings,
  rating integer NOT NULL CHECK(rating BETWEEN 1 AND 5),
  body text NOT NULL CHECK(length(trim(body)) BETWEEN 10 AND 500 AND body !~ '[[:cntrl:][:digit:]@:/+_=<>]'),
  revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
  status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','submitted','changes','reviewed')),
  demo boolean NOT NULL DEFAULT true CHECK(demo)
);
CREATE TABLE private_review_decisions (
  review_id uuid NOT NULL REFERENCES private_reviews,
  submitted_revision integer NOT NULL,
  actor uuid NOT NULL REFERENCES users,
  outcome text NOT NULL CHECK(outcome IN ('changes','reviewed')),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY(review_id,submitted_revision)
);
REVOKE ALL ON private_reviews,private_review_decisions FROM PUBLIC;
ALTER TABLE private_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE private_review_decisions ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION immutable_review_decision() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
  RAISE EXCEPTION 'Review decisions are append only';
END $$;
CREATE TRIGGER immutable_decision BEFORE UPDATE OR DELETE ON private_review_decisions
  FOR EACH ROW EXECUTE FUNCTION immutable_review_decision();

-- Checklist completion qualifies only for this fictional exercise, never verified travel.
CREATE VIEW review_eligible AS SELECT b.id,b.user_id,b.title,b.start_date
  FROM demo_bookings b WHERE b.cancelled_at IS NULL AND
    (SELECT count(*) FROM demo_fulfilment_checks c WHERE c.booking_id=b.id)=3;
REVOKE ALL ON review_eligible FROM PUBLIC;

CREATE FUNCTION private_review(actor uuid,token bytea,staff boolean,op text,target uuid,
  expected integer,score integer,copy_text text,page_no integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  trip uuid;
  prior public.private_reviews;
  result jsonb;
BEGIN
  IF staff IS NULL OR NOT EXISTS (
    SELECT FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=actor AND u.role=CASE WHEN staff THEN 'support' ELSE 'customer' END
      AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL AND s.expires_at>clock_timestamp()
  ) THEN RETURN '{"status":403}'; END IF;
  IF op='list' AND page_no BETWEEN 1 AND 10000 AND target IS NULL AND expected IS NULL
    AND score IS NULL AND copy_text IS NULL THEN
    IF staff THEN
      SELECT jsonb_agg(to_jsonb(q) ORDER BY q.reference) INTO result FROM (
        SELECT r.id AS reference,r.revision,r.rating,r.body,r.status,r.demo
        FROM public.private_reviews r JOIN public.review_eligible e ON e.id=r.booking
        WHERE r.status='submitted' AND e.user_id<>actor ORDER BY r.id LIMIT 11 OFFSET (page_no-1)*10
      ) q;
    ELSE
      SELECT jsonb_agg(to_jsonb(q) ORDER BY q.date DESC,q.reference) INTO result FROM (
        SELECT e.id AS reference,e.title,to_char(e.start_date,'YYYY-MM-DD') AS date,
          coalesce(r.revision,0) AS revision,r.rating,r.body,coalesce(r.status,'new') AS status,true AS demo
        FROM public.review_eligible e LEFT JOIN public.private_reviews r ON r.booking=e.id
        WHERE e.user_id=actor ORDER BY e.start_date DESC,e.id LIMIT 11 OFFSET (page_no-1)*10
      ) q;
    END IF;
    RETURN jsonb_build_object('status',200,'items',coalesce(result,'[]'::jsonb));
  END IF;
  IF target IS NULL OR expected IS NULL OR expected NOT BETWEEN 0 AND 2147483646 OR op IS NULL OR page_no IS NOT NULL
    OR (staff AND op NOT IN ('changes','reviewed')) OR (NOT staff AND op NOT IN ('save','submit'))
    THEN RETURN '{"status":400}'; END IF;
  IF op='save' THEN
    IF score IS NULL OR score NOT BETWEEN 1 AND 5 OR copy_text IS NULL OR length(trim(copy_text)) NOT BETWEEN 10 AND 500
      OR copy_text ~ '[[:cntrl:][:digit:]@:/+_=<>]' THEN RETURN '{"status":400}'; END IF;
  ELSIF score IS NOT NULL OR copy_text IS NOT NULL THEN RETURN '{"status":400}';
  END IF;

  -- Same serialization point as operations checklist changes and customer cancellation.
  IF staff THEN
    SELECT b.id INTO trip FROM public.demo_bookings b JOIN public.private_reviews r ON r.booking=b.id
      WHERE r.id=target AND b.user_id<>actor FOR UPDATE OF b;
  ELSE
    SELECT b.id INTO trip FROM public.demo_bookings b WHERE b.id=target AND b.user_id=actor FOR UPDATE;
  END IF;
  IF trip IS NULL OR NOT EXISTS(SELECT FROM public.review_eligible WHERE id=trip)
    THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO prior FROM public.private_reviews WHERE booking=trip FOR UPDATE;
  IF op='save' AND expected=0 AND prior.id IS NULL THEN
    INSERT INTO public.private_reviews(booking,rating,body) VALUES(trip,score,trim(copy_text));
  ELSIF prior.id IS NULL THEN RETURN '{"status":409}';
  ELSIF prior.revision=expected+1 AND (
    (op='save' AND prior.status='draft' AND prior.body=trim(copy_text) AND prior.rating=score)
    OR (op='submit' AND prior.status='submitted')
    OR (staff AND prior.status=op AND EXISTS(SELECT FROM public.private_review_decisions d
      WHERE d.review_id=prior.id AND d.submitted_revision=expected AND d.actor=private_review.actor)))
    THEN RETURN '{"status":204}';
  ELSIF prior.revision<>expected THEN RETURN '{"status":409}';
  ELSIF op='save' AND prior.status IN ('draft','changes') THEN
    UPDATE public.private_reviews SET body=trim(copy_text),rating=score,status='draft',revision=revision+1 WHERE id=prior.id;
  ELSIF op='submit' AND prior.status='draft' THEN
    UPDATE public.private_reviews SET status='submitted',revision=revision+1 WHERE id=prior.id;
  ELSIF staff AND prior.status='submitted' THEN
    INSERT INTO public.private_review_decisions(review_id,submitted_revision,actor,outcome)
      VALUES(prior.id,expected,actor,op);
    UPDATE public.private_reviews SET status=op,revision=revision+1 WHERE id=prior.id;
  ELSE RETURN '{"status":409}';
  END IF;
  INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'private_review_'||op);
  RETURN '{"status":204}';
END $$;
REVOKE ALL ON FUNCTION immutable_review_decision(),private_review(uuid,bytea,boolean,text,uuid,integer,integer,text,integer) FROM PUBLIC;
