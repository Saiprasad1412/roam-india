-- Optional unquoted door pickup/drop; not a confirmed provider reservation.
ALTER TABLE trip_plans ADD COLUMN start_mode text CHECK(start_mode IN('meetup','door')),
 ADD COLUMN origin_city text CHECK(origin_city IS NULL OR length(trim(origin_city)) BETWEEN 1 AND 100),
 ADD COLUMN transfer_band text CHECK(transfer_band IN('local','regional','intercity','long','unknown'));
ALTER TABLE trip_plans ADD CONSTRAINT transfer_request_shape CHECK
(coalesce(start_mode,'meetup')='meetup' AND origin_city IS NULL AND transfer_band IS NULL OR
 start_mode='door' AND package_slug IS NOT NULL AND tier IS NOT NULL AND origin_city IS NOT NULL AND transfer_band IS NOT NULL);
ALTER TABLE trip_plans ADD COLUMN custom_services text[] CHECK(custom_services IS NULL OR custom_services <@ ARRAY['stay','meals','transport','activities']::text[]);
ALTER TABLE trip_plans ADD CONSTRAINT custom_services_only CHECK(custom_services IS NULL OR package_slug IS NULL);
CREATE OR REPLACE VIEW demo_checkout WITH (security_invoker=true) AS
SELECT p.user_id,p.id AS draft,p.start_date,p.travelers,c.slug,c.title,
  CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int END AS price,c.pickup,
  encode(sha256(convert_to(CASE WHEN p.tier IS NULL THEN
    jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,c.price,c.pickup)
    ELSE jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,
      (c.tiers->p.tier->>'price')::int,c.pickup,p.tier,c.tiers->p.tier) END::text,'UTF8')),'hex') AS revision,p.tier
FROM trip_plans p JOIN public_catalog c ON c.slug=p.package_slug
WHERE c.demo AND p.start_date > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
 AND p.travelers BETWEEN 1 AND 12
 AND (p.tier IS NULL OR c.tiers ? p.tier) AND coalesce(p.start_mode,'meetup')='meetup';
