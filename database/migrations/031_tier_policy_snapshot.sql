ALTER TABLE demo_bookings ADD COLUMN tier_snapshot jsonb CHECK(tier_snapshot IS NULL OR jsonb_typeof(tier_snapshot)='object');
CREATE OR REPLACE VIEW demo_checkout WITH (security_invoker=true) AS
SELECT p.user_id,p.id AS draft,p.start_date,p.travelers,c.slug,c.title,
  CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int END AS price,c.pickup,
  encode(sha256(convert_to(CASE WHEN p.tier IS NULL THEN
    jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,c.price,c.pickup)
    ELSE jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,
      (c.tiers->p.tier->>'price')::int,c.pickup,p.tier,c.tiers->p.tier) END::text,'UTF8')),'hex') AS revision,p.tier,c.tiers->p.tier AS tier_snapshot
FROM trip_plans p JOIN public_catalog c ON c.slug=p.package_slug
WHERE c.demo AND p.start_date > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
 AND p.travelers BETWEEN 1 AND 12
 AND (p.tier IS NULL OR c.tiers ? p.tier) AND coalesce(p.start_mode,'meetup')='meetup';
