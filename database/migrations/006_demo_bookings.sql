-- Caller privileges preserve trip RLS. Only eligible current draft revisions are selectable.
CREATE VIEW demo_checkout WITH (security_invoker=true) AS
SELECT p.user_id,p.id AS draft,p.start_date,p.travelers,c.slug,c.title,c.price,c.pickup,
  encode(sha256(convert_to(jsonb_build_array(p.id,extract(epoch FROM p.updated_at),
    p.start_date,p.travelers,c.slug,c.title,c.price,c.pickup)::text,'UTF8')),'hex') AS revision
FROM trip_plans p JOIN public_catalog c ON c.slug=p.package_slug
WHERE c.demo AND p.start_date > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
  AND p.travelers BETWEEN 1 AND 12;

-- Historical snapshot deliberately survives deletion of the draft or catalogue row.
CREATE TABLE demo_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_key uuid NOT NULL,
  draft uuid NOT NULL,
  revision text NOT NULL CHECK (length(revision)=64),
  slug text NOT NULL,
  title text NOT NULL,
  pickup text NOT NULL,
  start_date date NOT NULL,
  travelers integer NOT NULL CHECK (travelers BETWEEN 1 AND 12),
  price integer NOT NULL CHECK (price>0),
  total bigint GENERATED ALWAYS AS (price::bigint * travelers) STORED,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency='INR'),
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  status text GENERATED ALWAYS AS
    (CASE WHEN cancelled_at IS NULL THEN 'simulated' ELSE 'simulated_cancelled' END) STORED,
  UNIQUE(user_id,request_key)
);
REVOKE ALL ON demo_checkout,demo_bookings FROM PUBLIC;
ALTER TABLE demo_bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_demo_history ON demo_bookings FOR SELECT
  USING (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid);
CREATE POLICY own_demo_create ON demo_bookings FOR INSERT
  WITH CHECK (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid AND cancelled_at IS NULL);
CREATE POLICY own_demo_cancel ON demo_bookings FOR UPDATE
  USING (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid AND cancelled_at IS NULL)
  WITH CHECK (user_id=nullif(current_setting('travel.customer_id',true),'')::uuid AND cancelled_at IS NOT NULL);
