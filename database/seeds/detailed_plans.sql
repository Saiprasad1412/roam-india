BEGIN;
WITH enriched AS (
 SELECT p.slug,jsonb_agg(day.entry||jsonb_build_object('sights',card.list) ORDER BY day.idx) AS itinerary
 FROM catalog_packages p CROSS JOIN LATERAL jsonb_array_elements(p.itinerary) WITH ORDINALITY AS day(entry,idx)
 CROSS JOIN LATERAL (SELECT jsonb_agg(jsonb_strip_nulls(jsonb_build_object('title',a.val,'description',a.val,'image_key',
 CASE WHEN a.val ILIKE '%Om Beach%' THEN 'gokarna'
 WHEN a.val ILIKE '%Murudeshwar%' AND a.val ILIKE '%Temple%' THEN 'murudeshwar'
 WHEN a.val ILIKE '%Mysore Palace%' THEN 'mysuru'
 WHEN p.slug='south-mysuru-coorg' AND a.val ILIKE '%Coffee estate%' THEN 'coorg'
 WHEN a.val ILIKE '%Warangal Fort%' THEN 'warangal'
 WHEN a.val ILIKE '%Kailasagiri%' THEN 'vizag'
 WHEN a.val ILIKE '%tea country%' THEN 'munnar'
 WHEN a.val ILIKE '%Meenakshi%' THEN 'madurai'
 WHEN a.val ILIKE '%Dhanushkodi%' THEN 'rameswaram'
 WHEN a.val ILIKE '%Charminar%' THEN 'hyderabad'
 WHEN (a.val ILIKE '%canal%' OR a.val ILIKE '%backwater%') AND p.destination='alappuzha' THEN 'kerala'
 ELSE NULL END)) ORDER BY a.idx) AS list FROM jsonb_array_elements_text(day.entry->'activities') WITH ORDINALITY AS a(val,idx)) card
 WHERE p.operator_slug='demo' AND NOT EXISTS(SELECT FROM jsonb_array_elements(p.itinerary) x WHERE x ? 'sights')
 GROUP BY p.slug
)
UPDATE catalog_packages p SET itinerary=e.itinerary FROM enriched e WHERE p.slug=e.slug;
DO $$ DECLARE name text; BEGIN FOREACH name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 UPDATE catalog_packages p SET tiers=jsonb_set(tiers,ARRAY[name,'plan_details'],
 jsonb_build_object('stay_images',CASE WHEN p.days=1 THEN '[]'::jsonb WHEN p.slug='lake-cruise' THEN '["kerala"]'::jsonb
 WHEN name='Essential' THEN '["room-example-essential"]'::jsonb WHEN name='Comfort' THEN '["room-example-comfort"]'::jsonb ELSE '["room-example-luxury"]'::jsonb END,
 'stay_facilities',CASE WHEN p.days=1 THEN '["No overnight lodging"]'::jsonb WHEN name='Essential' THEN '["Clean twin/shared room class","Basic bathroom access","No premium facility guaranteed"]'::jsonb
 WHEN name='Comfort' THEN '["Comfort twin-sharing room class","Upgraded room and private bathroom planned","Hotel availability remains unconfirmed"]'::jsonb
 ELSE '["Premium twin-sharing room class","Upgraded room and private bathroom planned","Property-specific amenities require confirmed quote"]'::jsonb END,
 'dining',CASE WHEN name='Essential' THEN (tiers->name->>'meals')||'; simple local dining as listed, no restaurant booked' WHEN name='Comfort' THEN (tiers->name->>'meals')||'; selected midrange dining allowance, no restaurant booked' ELSE (tiers->name->>'meals')||'; upgraded dining allowance, no restaurant contracted' END,
 'vehicle_features',jsonb_build_array(tiers->name->>'transport',CASE WHEN name='Essential' THEN 'Shared group timetable and fixed meetup pickup/return' ELSE 'Door-to-door pickup and return quoted separately; vehicle capacity and luggage fit require confirmation' END),
 'activity_policy',(tiers->name->>'activities')||'; exact admission or supplier arrangements must be confirmed; no unlisted activity guaranteed'))
 WHERE p.operator_slug='demo' AND p.tiers ? name AND NOT(p.tiers->name ? 'plan_details');
END LOOP; END $$;
COMMIT;
