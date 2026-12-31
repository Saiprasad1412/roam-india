-- Additive demo itinerary metadata; old package prices, slugs, bookings and holds are untouched.
ALTER TABLE catalog_destinations DROP CONSTRAINT catalog_destinations_region_check;
ALTER TABLE catalog_destinations ADD CONSTRAINT catalog_destinations_region_check CHECK
(region IN ('Kerala','Andhra Pradesh','Telangana','Karnataka','Tamil Nadu'));
ALTER TABLE catalog_packages ADD COLUMN route_stops text[] NOT NULL DEFAULT '{}',
 ADD COLUMN end_city text,
 ADD COLUMN itinerary jsonb NOT NULL DEFAULT '[]',
 ADD COLUMN price_basis text NOT NULL DEFAULT 'Illustrative adult price; twin/shared basis';
ALTER TABLE catalog_packages ADD CONSTRAINT route_day_count CHECK
(jsonb_typeof(itinerary)='array' AND (jsonb_array_length(itinerary)=0 OR
(jsonb_array_length(itinerary)=days AND cardinality(route_stops)>0 AND end_city IS NOT NULL)));
CREATE OR REPLACE VIEW public_catalog WITH (security_barrier=true) AS
SELECT p.slug AS id,p.slug,p.title,p.days,p.price_inr AS price,'INR'::text AS currency,
       p.pickup,p.inclusions AS includes,p.exclusions,p.stay,p.meals,p.transport,p.guide,
       p.demo,p.position_no,d.region,d.place,d.aliases,d.slug AS destination,o.label AS operator_name,
       CASE WHEN cardinality(p.route_stops)>0 THEN p.route_stops ELSE ARRAY[d.place] END AS route_stops,
       coalesce(p.end_city,p.pickup) AS end_city,p.itinerary,p.price_basis
FROM catalog_packages p JOIN catalog_destinations d ON d.slug=p.destination JOIN catalog_operators o ON o.slug=p.operator_slug
WHERE p.status='published' AND p.is_public AND d.is_public AND o.is_public AND p.demo;
