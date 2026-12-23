CREATE TABLE trip_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_slug text REFERENCES catalog_packages(slug) ON DELETE SET NULL,
  destination text NOT NULL CHECK (length(trim(destination)) BETWEEN 1 AND 100),
  start_date date NOT NULL,
  travelers integer NOT NULL CHECK (travelers BETWEEN 1 AND 12),
  stay text NOT NULL CHECK (stay IN ('Flexible','Hotel','Homestay','Lodge')),
  meals text NOT NULL CHECK (meals IN ('Flexible','Vegetarian','Vegan','Non-vegetarian')),
  transport text NOT NULL CHECK (transport IN ('Flexible','Shared','Private','Self-arranged')),
  notes text NOT NULL DEFAULT '' CHECK (length(notes)<=500),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trip_plans_customer ON trip_plans(user_id,updated_at DESC);
REVOKE ALL ON trip_plans FROM PUBLIC;
ALTER TABLE trip_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_plans ON trip_plans
  USING (user_id = nullif(current_setting('travel.customer_id',true),'')::uuid)
  WITH CHECK (user_id = nullif(current_setting('travel.customer_id',true),'')::uuid);
