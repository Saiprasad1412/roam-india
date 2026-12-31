-- Fixed tier metadata; preserve historic price and tier-null booking snapshots.
ALTER TABLE catalog_packages ADD COLUMN tiers jsonb NOT NULL DEFAULT '{}';
ALTER TABLE catalog_packages ADD CONSTRAINT tier_shape CHECK (jsonb_typeof(tiers)='object');
ALTER TABLE trip_plans ADD COLUMN tier text CHECK (tier IN ('Essential','Comfort','Luxury'));
ALTER TABLE demo_bookings ADD COLUMN tier text CHECK (tier IN ('Essential','Comfort','Luxury'));
CREATE OR REPLACE VIEW public_catalog WITH (security_barrier=true) AS
SELECT p.slug AS id,p.slug,p.title,p.days,p.price_inr AS price,'INR'::text AS currency,
       p.pickup,p.inclusions AS includes,p.exclusions,p.stay,p.meals,p.transport,p.guide,
       p.demo,p.position_no,d.region,d.place,d.aliases,d.slug AS destination,o.label AS operator_name,
       CASE WHEN cardinality(p.route_stops)>0 THEN p.route_stops ELSE ARRAY[d.place] END AS route_stops,
       coalesce(p.end_city,p.pickup) AS end_city,p.itinerary,p.price_basis,p.tiers
FROM catalog_packages p JOIN catalog_destinations d ON d.slug=p.destination JOIN catalog_operators o ON o.slug=p.operator_slug
WHERE p.status='published' AND p.is_public AND d.is_public AND o.is_public AND p.demo;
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
 AND (p.tier IS NULL OR c.tiers ? p.tier);
