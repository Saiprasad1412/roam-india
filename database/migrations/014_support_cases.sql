CREATE TABLE demo_case_claims (
  ticket_id uuid PRIMARY KEY REFERENCES support_tickets(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id),
  claim uuid NOT NULL DEFAULT gen_random_uuid()
);
CREATE TABLE demo_case_responses (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id),
  message text NOT NULL CHECK (length(trim(message)) BETWEEN 1 AND 600),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX demo_case_history ON demo_case_responses(ticket_id,created_at);
CREATE UNIQUE INDEX demo_case_reference ON support_tickets
  ((left(encode(sha256(uuid_send(id)),'hex'),24)));
REVOKE ALL ON demo_case_claims,demo_case_responses FROM PUBLIC;
ALTER TABLE demo_case_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_case_responses ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_case_responses ON demo_case_responses FOR SELECT USING (
  EXISTS (SELECT FROM support_tickets t WHERE t.id=ticket_id
    AND t.user_id=nullif(current_setting('travel.customer_id',true),'')::uuid)
);

CREATE FUNCTION clear_closed_claim() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
  DELETE FROM public.demo_case_claims WHERE ticket_id=NEW.id;
  RETURN NEW;
END $$;
CREATE TRIGGER clear_closed_claim AFTER UPDATE OF status ON support_tickets
  FOR EACH ROW WHEN (NEW.status='closed') EXECUTE FUNCTION clear_closed_claim();

CREATE FUNCTION demo_case_actor() RETURNS uuid
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT u.id FROM public.users u JOIN public.sessions s ON s.user_id=u.id
  WHERE u.id=nullif(current_setting('travel.case_actor',true),'')::uuid
    AND s.token_hash=decode(current_setting('travel.case_session',true),'hex')
    AND u.role='support' AND u.disabled_at IS NULL AND s.revoked_at IS NULL
    AND s.expires_at>statement_timestamp()
    AND coalesce(current_setting('travel.customer_id',true),'')=''
$$;

-- Suppress older free text that may contain contact or identity details.
CREATE FUNCTION demo_case_text(v text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog AS $$
  SELECT CASE WHEN v ~ '[[:digit:]@:/+_=<>]' OR v ~* '[a-z][.][a-z]|\m(bank|passport|aadhaar|aadhar|password|pin|otp|cvv|ifsc|iban|upi|pan)\M'
    THEN '[Private text withheld]' ELSE v END
$$;

CREATE FUNCTION demo_case_queue()
RETURNS TABLE(reference text,category text,created_at timestamptz,mine boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT left(encode(sha256(uuid_send(t.id)),'hex'),24),t.category,t.created_at,c.actor_id IS NOT NULL
  FROM public.support_tickets t LEFT JOIN public.demo_case_claims c ON c.ticket_id=t.id
  WHERE t.status='open' AND public.demo_case_actor() IS NOT NULL
    AND (c.actor_id IS NULL OR c.actor_id=public.demo_case_actor())
  ORDER BY t.created_at,t.id
$$;

CREATE FUNCTION demo_case_thread(target text)
RETURNS TABLE(claim uuid,subject text,messages jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT c.claim,public.demo_case_text(t.subject),
    (SELECT coalesce(jsonb_agg(jsonb_build_object('message',public.demo_case_text(m.message),
       'simulated',m.simulated,'created_at',m.created_at)
       ORDER BY m.created_at,m.simulated,m.id),'[]'::jsonb)
     FROM (
       SELECT id,message,created_at,false AS simulated FROM public.support_messages WHERE ticket_id=t.id
       UNION ALL
       SELECT id,message,created_at,true FROM public.demo_case_responses
       WHERE ticket_id=t.id AND actor_id=c.actor_id
     ) m)
  FROM public.support_tickets t JOIN public.demo_case_claims c ON c.ticket_id=t.id
  WHERE t.status='open' AND c.actor_id=public.demo_case_actor()
    AND left(encode(sha256(uuid_send(t.id)),'hex'),24)=target
$$;

CREATE FUNCTION change_demo_case(target text, operation text, expected uuid, reply text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  actor uuid := public.demo_case_actor();
  ticket uuid;
  holder uuid;
  version uuid;
BEGIN
  IF actor IS NULL THEN RETURN false; END IF;
  -- All claim changes and customer close/reopen serialize on the same ticket.
  SELECT t.id INTO ticket FROM public.support_tickets t
    WHERE left(encode(sha256(uuid_send(t.id)),'hex'),24)=target AND t.status='open'
    FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT actor_id,claim INTO holder,version FROM public.demo_case_claims WHERE ticket_id=ticket;
  IF operation='claim' AND expected IS NULL AND reply IS NULL THEN
    IF holder IS NOT NULL THEN RETURN holder=actor; END IF;
    INSERT INTO public.demo_case_claims(ticket_id,actor_id) VALUES(ticket,actor);
  ELSIF operation='release' AND expected IS NOT NULL AND reply IS NULL THEN
    IF holder IS NULL THEN RETURN true; END IF;
    IF holder<>actor OR expected<>version THEN RETURN false; END IF;
    DELETE FROM public.demo_case_claims WHERE ticket_id=ticket AND actor_id=actor;
  ELSIF operation='reply' AND holder=actor AND expected=version AND reply IS NOT NULL
    AND length(trim(reply)) BETWEEN 1 AND 600 AND public.demo_case_text(reply)=reply
    AND reply !~ '[[:cntrl:]]' THEN
    INSERT INTO public.demo_case_responses(ticket_id,actor_id,message) VALUES(ticket,actor,trim(reply));
  ELSE
    RETURN false;
  END IF;
  INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_case_'||operation);
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION clear_closed_claim(),demo_case_actor(),demo_case_text(text),demo_case_queue(),
  demo_case_thread(text),change_demo_case(text,text,uuid,text) FROM PUBLIC;
