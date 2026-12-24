CREATE TABLE test_review_events (
  intent uuid NOT NULL REFERENCES test_intents(id),
  stage text NOT NULL CHECK(stage IN ('request','exception','decision')),
  action text NOT NULL,
  actor uuid NOT NULL REFERENCES users(id),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  prior_allocation timestamptz,
  PRIMARY KEY(intent,stage),
  CHECK ((stage='request' AND action='request') OR (stage='exception' AND action='acknowledge')
    OR (stage='decision' AND action IN ('cancel','decline')))
);
REVOKE ALL ON test_review_events FROM PUBLIC;

-- Append-only ledger. Runtime has no direct table privileges.
CREATE FUNCTION immutable_test_review() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Test review history is append only';
END $$;
CREATE TRIGGER immutable_review BEFORE UPDATE OR DELETE ON test_review_events
  FOR EACH ROW EXECUTE FUNCTION immutable_test_review();

CREATE VIEW test_review_summary AS
SELECT i.id,i.booking,i.state,i.amount,i.expires,
  r.recorded_at AS requested,e.recorded_at AS acknowledged,d.action AS decision,
  b.cancelled_at IS NOT NULL AS cancelled,h.test_allocated_at IS NOT NULL AS allocated
FROM test_intents i JOIN demo_bookings b ON b.id=i.booking
LEFT JOIN test_bindings x ON x.booking=i.booking
LEFT JOIN demo_holds h ON h.id=x.hold_id
LEFT JOIN test_review_events r ON r.intent=i.id AND r.stage='request'
LEFT JOIN test_review_events e ON e.intent=i.id AND e.stage='exception'
LEFT JOIN test_review_events d ON d.intent=i.id AND d.stage='decision'
WHERE i.mode='test' AND i.state IN ('captured','review') AND i.payment IS NOT NULL
  AND i.order_id IS NOT NULL AND i.amount=b.total*100;
REVOKE ALL ON test_review_summary FROM PUBLIC;

-- Customer target is a booking. Finance sees only internal test intent references.
CREATE FUNCTION test_review(actor_id uuid,token bytea,staff boolean,target uuid,op text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  b public.demo_bookings;
  item public.test_review_summary;
  allocation timestamptz;
  seat uuid;
  result jsonb;
BEGIN
  IF staff IS NULL OR op IS NULL OR NOT EXISTS (
    SELECT FROM public.users u JOIN public.sessions s ON s.user_id=u.id
    WHERE u.id=actor_id AND u.role=CASE WHEN staff THEN 'finance' ELSE 'customer' END
      AND u.disabled_at IS NULL AND s.token_hash=token AND s.revoked_at IS NULL
      AND s.expires_at>clock_timestamp()
  ) THEN RETURN '{"status":403}'; END IF;
  IF staff AND op='queue' AND target IS NULL THEN
    SELECT jsonb_agg(to_jsonb(q) ORDER BY q.reference) INTO result FROM (
      SELECT id AS reference,state,amount::float8 AS paise,requested,acknowledged,decision,cancelled,allocated
      FROM public.test_review_summary WHERE (state='review' AND acknowledged IS NULL)
        OR (requested IS NOT NULL AND decision IS NULL)
    ) q;
    RETURN jsonb_build_object('status',200,'items',coalesce(result,'[]'::jsonb));
  END IF;
  IF target IS NULL OR (staff AND op NOT IN ('acknowledge','cancel','decline'))
     OR (NOT staff AND op NOT IN ('request','status')) THEN RETURN '{"status":400}'; END IF;
  SELECT z.* INTO b FROM public.demo_bookings z JOIN public.test_intents i ON i.booking=z.id
    WHERE (staff AND i.id=target) OR (NOT staff AND z.id=target AND z.user_id=actor_id)
    FOR UPDATE OF z;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  SELECT * INTO item FROM public.test_review_summary WHERE booking=b.id;
  IF NOT FOUND THEN RETURN '{"status":404}'; END IF;
  IF op='request' AND item.requested IS NULL THEN
    INSERT INTO public.test_review_events(intent,stage,action,actor) VALUES(item.id,'request',op,actor_id);
  ELSIF op='acknowledge' THEN
    IF item.state<>'review' THEN RETURN '{"status":409}'; END IF;
    INSERT INTO public.test_review_events(intent,stage,action,actor)
      VALUES(item.id,'exception',op,actor_id) ON CONFLICT DO NOTHING;
  ELSIF op IN ('cancel','decline') THEN
    IF item.requested IS NULL OR (item.decision IS NOT NULL AND item.decision<>op)
      THEN RETURN '{"status":409}'; END IF;
    IF item.decision IS NULL THEN
      IF op='cancel' THEN
        -- Same booking -> departure -> hold order as test allocation. No change to the payment.
        SELECT h.id,h.test_allocated_at INTO seat,allocation FROM public.test_bindings x
          JOIN public.demo_holds h ON h.id=x.hold_id JOIN public.demo_departures d ON d.id=h.departure_id
          WHERE x.booking=b.id AND h.owner_id=b.user_id AND h.test_allocated_at IS NOT NULL
          FOR UPDATE OF d;
        IF allocation IS NOT NULL THEN
          UPDATE public.demo_holds SET test_allocated_at=NULL,released=clock_timestamp()
            WHERE id=seat AND test_allocated_at=allocation AND released IS NULL;
          IF NOT FOUND THEN RAISE EXCEPTION 'Allocation conflict'; END IF;
        END IF;
        UPDATE public.demo_bookings SET cancelled_at=clock_timestamp() WHERE id=b.id AND cancelled_at IS NULL;
      END IF;
      INSERT INTO public.test_review_events(intent,stage,action,actor,prior_allocation)
        VALUES(item.id,'decision',op,actor_id,allocation);
    END IF;
  END IF;
  IF staff THEN RETURN '{"status":200,"items":[]}'; END IF;
  SELECT jsonb_build_object('requested',requested,'decision',decision,'acknowledged',acknowledged,
    'allocated',allocated,'cancelled',cancelled) INTO result FROM public.test_review_summary WHERE id=item.id;
  RETURN jsonb_build_object('status',200,'items',jsonb_build_array(result));
END $$;
REVOKE ALL ON FUNCTION immutable_test_review(),test_review(uuid,bytea,boolean,uuid,text) FROM PUBLIC;
