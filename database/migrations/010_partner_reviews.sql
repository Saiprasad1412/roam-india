CREATE TABLE partner_reviews (
  application_id uuid NOT NULL REFERENCES partner_applications(id),
  reviewed_revision integer NOT NULL CHECK (reviewed_revision > 0),
  actor_id uuid NOT NULL REFERENCES users(id),
  decision text NOT NULL CHECK (decision IN ('request_revisions','simulated_accepted','simulated_declined')),
  reviewed_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (application_id, reviewed_revision)
);
REVOKE ALL ON partner_reviews FROM PUBLIC;
ALTER TABLE partner_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_current_review ON partner_reviews FOR SELECT USING (
  EXISTS (SELECT FROM partner_applications a
    WHERE a.user_id=nullif(current_setting('travel.customer_id',true),'')::uuid
      AND a.id=application_id AND a.status='submitted' AND a.revision=reviewed_revision)
);

CREATE FUNCTION prevent_review_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Review history is immutable';
END $$;
CREATE TRIGGER immutable_review BEFORE UPDATE OR DELETE ON partner_reviews
  FOR EACH ROW EXECUTE FUNCTION prevent_review_change();

-- Owner-only helper. No admin SELECT policy on the underlying application rows.
CREATE FUNCTION review_actor() RETURNS uuid
LANGUAGE sql STABLE SET search_path=pg_catalog AS $$
  SELECT u.id FROM public.users u JOIN public.sessions s ON s.user_id=u.id
  WHERE u.id=nullif(current_setting('travel.review_actor',true),'')::uuid
    AND s.token_hash=decode(current_setting('travel.review_session',true),'hex')
    AND u.role='admin' AND u.disabled_at IS NULL AND s.revoked_at IS NULL
    AND s.expires_at>statement_timestamp()
    AND coalesce(current_setting('travel.customer_id',true),'')=''
$$;

CREATE FUNCTION submitted_profiles(target uuid)
RETURNS TABLE(id uuid,revision integer,organization text,region text,services text[],profile text,decision text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
  SELECT a.id,a.revision,a.organization,a.region,a.services,a.profile,r.decision
  FROM public.partner_applications a
  LEFT JOIN public.partner_reviews r ON r.application_id=a.id AND r.reviewed_revision=a.revision
  WHERE public.review_actor() IS NOT NULL AND a.status='submitted'
    AND (target IS NULL OR target=a.id)
  ORDER BY r.decision IS NOT NULL,a.updated_at,a.id
$$;

CREATE FUNCTION record_demo_review(target uuid, expected integer, choice text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
  actor uuid := public.review_actor();
BEGIN
  IF actor IS NULL THEN RETURN false; END IF;
  PERFORM 1 FROM public.partner_applications
    WHERE id=target AND revision=expected AND status='submitted' FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.partner_reviews(application_id,reviewed_revision,actor_id,decision)
    VALUES(target,expected,actor,choice) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'demo_partner_review_'||choice);
  RETURN true;
END $$;

REVOKE ALL ON FUNCTION prevent_review_change(),review_actor(),submitted_profiles(uuid),
  record_demo_review(uuid,integer,text) FROM PUBLIC;
