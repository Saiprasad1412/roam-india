-- Fixed packages: Essential includes daily breakfast/lunch/dinner. Private tiers
-- offer a separate per-traveller daily illustrative meal allowance. Existing
-- trip drafts retain null (legacy meal choice) and booking snapshots stay intact.
ALTER TABLE trip_plans ADD COLUMN meal_option text CHECK(meal_option IN ('included','self-arranged'));
ALTER TABLE trip_plans ADD CONSTRAINT package_meal_option CHECK(meal_option IS NULL OR
 (package_slug IS NOT NULL AND tier IS NOT NULL AND (tier IN ('Comfort','Luxury') OR tier='Essential' AND meal_option='included')));
DO $$ BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='travel_app') THEN
  GRANT SELECT(meal_option), INSERT(meal_option), UPDATE(meal_option) ON trip_plans TO travel_app;
 END IF;
END $$;

CREATE FUNCTION package_meal_allowance(tier_name text,day_count integer) RETURNS integer
 LANGUAGE sql IMMUTABLE STRICT AS $$
 SELECT CASE WHEN tier_name='Comfort' THEN 600*day_count WHEN tier_name='Luxury' THEN 900*day_count ELSE 0 END
$$;

-- Present the same reviewed meal policy for seed and subsequently edited public
-- packages; do not fabricate provider availability or rewrite historical offers.
CREATE FUNCTION package_tier_meals(offers jsonb,day_count integer) RETURNS jsonb
 LANGUAGE sql IMMUTABLE STRICT AS $$
 SELECT coalesce(jsonb_object_agg(name,offer || jsonb_build_object(
   'meal_price', package_meal_allowance(name,day_count),
   'meals', CASE WHEN name='Essential' THEN 'Breakfast, lunch and dinner daily included in planning estimate'
    ELSE 'Self-arranged meals at base estimate; optional breakfast, lunch and dinner daily meal allowance' END
 ) || CASE WHEN jsonb_typeof(offer->'plan_details')='object' THEN jsonb_build_object('plan_details',
   offer->'plan_details' || jsonb_build_object(
    'dining',CASE WHEN name='Essential' THEN 'Operator-planned breakfast, lunch and dinner each trip day; menus and providers not confirmed'
      ELSE 'Optional daily breakfast, lunch and dinner allowance; self-arranged meals excluded at base estimate; menus and providers not confirmed' END,
    'day_meals',(SELECT jsonb_agg(CASE WHEN name='Essential' THEN 'Breakfast, lunch and dinner included in planning estimate' ELSE 'Self-arranged, or breakfast, lunch and dinner with meal option' END ORDER BY d) FROM generate_series(1,day_count) d)
   )) ELSE '{}'::jsonb END), '{}'::jsonb)
 FROM jsonb_each(offers) AS t(name,offer)
$$;

CREATE OR REPLACE VIEW public_catalog WITH (security_barrier=true) AS
SELECT p.slug AS id,p.slug,p.title,p.days,p.price_inr AS price,'INR'::text AS currency,
       p.pickup,p.inclusions AS includes,p.exclusions,p.stay,
       CASE WHEN p.tiers ? 'Essential' THEN 'Breakfast, lunch and dinner daily included in Essential planning estimate' ELSE p.meals END AS meals,
       p.transport,p.guide,p.demo,p.position_no,d.region,d.place,d.aliases,d.slug AS destination,o.label AS operator_name,
       CASE WHEN cardinality(p.route_stops)>0 THEN p.route_stops ELSE ARRAY[d.place] END AS route_stops,
       coalesce(p.end_city,p.pickup) AS end_city,p.itinerary,p.price_basis,package_tier_meals(p.tiers,p.days) AS tiers,p.image_key,
       jsonb_build_object('min',LEAST(p.price_inr,(SELECT min((offer->>'price')::int) FROM jsonb_each(p.tiers) t(name,offer) WHERE jsonb_typeof(offer->'price')='number')),
        'max',GREATEST(p.price_inr,(SELECT max((offer->>'price')::int+package_meal_allowance(name,p.days)) FROM jsonb_each(p.tiers) t(name,offer) WHERE jsonb_typeof(offer->'price')='number'))) AS price_range
FROM catalog_packages p JOIN catalog_destinations d ON d.slug=p.destination JOIN catalog_operators o ON o.slug=p.operator_slug
WHERE p.status='published' AND p.is_public AND d.is_public AND o.is_public AND p.demo;

-- Preserve legacy booking amounts and reject a previously reviewed revision when
-- current meal terms changed; new snapshots include the selected meal policy.
CREATE OR REPLACE VIEW demo_checkout WITH (security_invoker=true) AS
SELECT p.user_id,p.id AS draft,p.start_date,p.travelers,c.slug,c.title,
  CASE WHEN p.tier IS NULL THEN c.price ELSE (c.tiers->p.tier->>'price')::int+CASE WHEN p.meal_option='included' THEN package_meal_allowance(p.tier,c.days) ELSE 0 END END AS price,c.pickup,
  encode(sha256(convert_to(CASE WHEN p.tier IS NULL THEN
    jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,c.price,c.pickup)
    ELSE jsonb_build_array(p.id,extract(epoch FROM p.updated_at),p.start_date,p.travelers,c.slug,c.title,
      (c.tiers->p.tier->>'price')::int+CASE WHEN p.meal_option='included' THEN package_meal_allowance(p.tier,c.days) ELSE 0 END,c.pickup,p.tier,c.tiers->p.tier,p.meal_option) END::text,'UTF8')),'hex') AS revision,p.tier,
  CASE WHEN p.tier IS NULL THEN NULL ELSE c.tiers->p.tier || CASE WHEN p.meal_option IS NULL THEN '{}'::jsonb ELSE jsonb_build_object('meal_option',p.meal_option) END END AS tier_snapshot
FROM trip_plans p JOIN public_catalog c ON c.slug=p.package_slug
WHERE c.demo AND p.start_date > (statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date
 AND p.travelers BETWEEN 1 AND 12
 AND (p.tier IS NULL OR c.tiers ? p.tier) AND coalesce(p.start_mode,'meetup')='meetup';