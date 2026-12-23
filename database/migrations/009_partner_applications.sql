CREATE TABLE partner_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  organization text NOT NULL CHECK (length(trim(organization)) BETWEEN 2 AND 80),
  region text NOT NULL CHECK (length(trim(region)) BETWEEN 2 AND 60),
  services text[] NOT NULL CHECK (
    cardinality(services) BETWEEN 1 AND 5 AND array_ndims(services)=1 AND
    services <@ ARRAY['Tour packages','Hotel','Transport','Guide','Restaurant']::text[]),
  profile text NOT NULL CHECK (length(trim(profile)) BETWEEN 10 AND 400),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','withdrawn')),
  revision integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
REVOKE ALL ON partner_applications FROM PUBLIC;
ALTER TABLE partner_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_application ON partner_applications
  USING (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid)
  WITH CHECK (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid);

CREATE FUNCTION validate_partner_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.status='draft' AND NEW.status='draft' THEN
    NULL;
  ELSIF (OLD.status,NEW.status) IN (('draft','submitted'),('submitted','withdrawn'),('withdrawn','draft'))
    AND (OLD.organization,OLD.region,OLD.services,OLD.profile) =
        (NEW.organization,NEW.region,NEW.services,NEW.profile) THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'Invalid application transition';
  END IF;
  NEW.updated_at := clock_timestamp();
  NEW.revision := OLD.revision+1;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION validate_partner_change() FROM PUBLIC;
CREATE TRIGGER partner_transition BEFORE UPDATE ON partner_applications
  FOR EACH ROW EXECUTE FUNCTION validate_partner_change();
