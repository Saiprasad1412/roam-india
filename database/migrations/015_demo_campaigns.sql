CREATE TABLE demo_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES users(id),
  demo boolean NOT NULL DEFAULT true CHECK (demo),
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 3 AND 90),
  category text NOT NULL CHECK (category IN ('Nature','Heritage','Backwaters')),
  objective text NOT NULL CHECK (objective IN ('Discovery','Trip inspiration')),
  channel text NOT NULL CHECK (channel IN ('Website','Email','Social')),
  copy_text text NOT NULL CHECK (length(trim(copy_text)) BETWEEN 3 AND 400),
  planned date CHECK (planned BETWEEN DATE '2000-01-01' AND DATE '2100-12-31'),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','ready-for-local-review','archived')),
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX demo_campaign_owner ON demo_campaigns(owner_id,updated_at DESC);
REVOKE ALL ON demo_campaigns FROM PUBLIC;
ALTER TABLE demo_campaigns ENABLE ROW LEVEL SECURITY;
-- WITH CHECK defaults to this same expression for inserts and updates.
CREATE POLICY marketing_own ON demo_campaigns USING (
  owner_id=nullif(current_setting('travel.campaign_actor',true),'')::uuid AND EXISTS (
    SELECT FROM users u JOIN sessions s ON s.user_id=u.id
    WHERE u.id=demo_campaigns.owner_id AND u.role='marketing' AND u.disabled_at IS NULL
      AND s.token_hash=decode(current_setting('travel.campaign_session',true),'hex')
      AND s.revoked_at IS NULL AND s.expires_at>statement_timestamp()
  )
);

CREATE FUNCTION guard_demo_campaign() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status='draft' AND NEW.status='draft' THEN
    NULL;
  ELSIF (OLD.status,NEW.status) IN (('draft','archived'),('draft','ready-for-local-review'),('ready-for-local-review','archived'),('archived','draft'))
    AND (to_jsonb(OLD)-'status')=(to_jsonb(NEW)-'status') THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'Disallowed campaign change';
  END IF;
  NEW.revision := OLD.revision+1;
  NEW.updated_at := clock_timestamp();
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION guard_demo_campaign() FROM PUBLIC;
CREATE TRIGGER campaign_update BEFORE UPDATE ON demo_campaigns
 FOR EACH ROW EXECUTE FUNCTION guard_demo_campaign();
