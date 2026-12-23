CREATE TABLE partner_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id),
  demo boolean NOT NULL DEFAULT true CHECK (demo),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 90),
  destination text NOT NULL CHECK (length(trim(destination)) BETWEEN 2 AND 60),
  region text NOT NULL CHECK (length(trim(region)) BETWEEN 2 AND 60),
  days integer NOT NULL CHECK (days BETWEEN 1 AND 30),
  price_inr integer NOT NULL CHECK (price_inr BETWEEN 1 AND 1000000),
  pickup text NOT NULL CHECK (length(trim(pickup)) BETWEEN 2 AND 60),
  inclusions text NOT NULL CHECK (length(trim(inclusions)) BETWEEN 3 AND 250),
  exclusions text NOT NULL CHECK (length(trim(exclusions)) BETWEEN 3 AND 250),
  stay text NOT NULL CHECK (length(trim(stay)) BETWEEN 2 AND 80),
  meals text NOT NULL CHECK (length(trim(meals)) BETWEEN 2 AND 80),
  transport text NOT NULL CHECK (length(trim(transport)) BETWEEN 2 AND 80),
  guide text NOT NULL CHECK (length(trim(guide)) BETWEEN 2 AND 80),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','withdrawn')),
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX partner_proposal_owner ON partner_proposals(owner_id,updated_at DESC);
REVOKE ALL ON partner_proposals FROM PUBLIC;
ALTER TABLE partner_proposals ENABLE ROW LEVEL SECURITY;
-- WITH CHECK defaults to this same expression for inserts and updates.
CREATE POLICY partner_own ON partner_proposals USING (
  owner_id=nullif(current_setting('travel.proposal_actor',true),'')::uuid AND EXISTS (
    SELECT FROM users u JOIN sessions s ON s.user_id=u.id
    WHERE u.id=partner_proposals.owner_id AND u.role='partner' AND u.disabled_at IS NULL
      AND s.token_hash=decode(current_setting('travel.proposal_session',true),'hex')
      AND s.revoked_at IS NULL AND s.expires_at>statement_timestamp()
  )
);

CREATE FUNCTION guard_partner_proposal() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status='draft' AND NEW.status='draft' THEN
    NULL;
  ELSIF (OLD.status,NEW.status) IN (('draft','submitted'),('submitted','withdrawn'),('withdrawn','draft'))
    AND (to_jsonb(OLD)-'status')=(to_jsonb(NEW)-'status') THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'Disallowed proposal change';
  END IF;
  NEW.revision := OLD.revision+1;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION guard_partner_proposal() FROM PUBLIC;
CREATE TRIGGER proposal_update BEFORE UPDATE ON partner_proposals
 FOR EACH ROW EXECUTE FUNCTION guard_partner_proposal();
