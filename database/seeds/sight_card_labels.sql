BEGIN;
WITH updated AS (
 SELECT p.slug,jsonb_agg(day.entry||jsonb_build_object('sights',card.list) ORDER BY day.idx) AS itinerary
 FROM catalog_packages p CROSS JOIN LATERAL jsonb_array_elements(p.itinerary) WITH ORDINALITY AS day(entry,idx)
 CROSS JOIN LATERAL (SELECT jsonb_agg(
 CASE WHEN sight.entry->>'title'=sight.entry->>'description' THEN sight.entry||jsonb_build_object('title',
 CASE WHEN sight.entry->>'description' ILIKE '%Om Beach%' THEN 'Om Beach'
 WHEN sight.entry->>'description' ILIKE '%Kudle Beach%' THEN 'Kudle Beach'
 WHEN sight.entry->>'description' ILIKE '%Murudeshwar%' AND sight.entry->>'description' ILIKE '%Temple%' THEN 'Murudeshwar temple precinct'
 WHEN sight.entry->>'description' ILIKE '%Sri Krishna Temple%' THEN 'Udupi Sri Krishna Temple'
 WHEN sight.entry->>'description' ILIKE '%Malpe%' THEN 'Malpe waterfront'
 WHEN sight.entry->>'description' ILIKE '%Mysore Palace%' THEN 'Mysore Palace'
 WHEN sight.entry->>'description' ILIKE '%Namdroling%' THEN 'Namdroling Monastery'
 WHEN sight.entry->>'description' ILIKE '%Abbey Falls%' THEN 'Abbey Falls'
 WHEN sight.entry->>'description' ILIKE '%Coffee estate%' THEN 'Coffee estate walk'
 WHEN sight.entry->>'description' ILIKE '%Warangal Fort%' THEN 'Warangal Fort'
 WHEN sight.entry->>'description' ILIKE '%Kailasagiri%' THEN 'Kailasagiri viewpoint'
 WHEN sight.entry->>'description' ILIKE '%Borra Caves%' THEN 'Borra Caves'
 WHEN sight.entry->>'description' ILIKE '%Mattupetty%' THEN 'Mattupetty Dam & tea country'
 WHEN sight.entry->>'description' ILIKE '%tea country%' THEN 'Munnar tea country'
 WHEN sight.entry->>'description' ILIKE '%Kumily%' THEN 'Kumily and Thekkady'
 WHEN sight.entry->>'description' ILIKE '%Meenakshi%' THEN 'Meenakshi Amman Temple precinct'
 WHEN sight.entry->>'description' ILIKE '%Coaker%' THEN 'Coaker’s Walk & Kodaikanal Lake'
 WHEN sight.entry->>'description' ILIKE '%Dhanushkodi%' THEN 'Dhanushkodi'
 WHEN sight.entry->>'description' ILIKE '%Ramanathaswamy%' THEN 'Ramanathaswamy Temple precinct'
 WHEN sight.entry->>'description' ILIKE '%Charminar%' THEN 'Charminar & old city'
 WHEN sight.entry->>'description' ILIKE '%canal%' OR sight.entry->>'description' ILIKE '%backwater%' THEN 'Alappuzha backwaters'
 WHEN sight.entry->>'description' ILIKE '%transfer%' OR sight.entry->>'description' ILIKE '%drop%' OR sight.entry->>'description' ILIKE '%checkout%' THEN 'Travel & transfers'
 ELSE split_part(sight.entry->>'description',';',1) END)
 ELSE sight.entry END ORDER BY sight.idx) AS list
 FROM jsonb_array_elements(day.entry->'sights') WITH ORDINALITY AS sight(entry,idx)) card
 WHERE p.operator_slug='demo' AND p.slug IN ('lake-cruise','canal-stay','coffee-walk','hill-trails','old-city','food-trail','south-coastal-karnataka','south-mysuru-coorg','south-warangal-day','south-vizag-araku','south-kerala-circuit','south-madurai-kodai','south-rameswaram-loop')
 GROUP BY p.slug
)
UPDATE catalog_packages p SET itinerary=u.itinerary FROM updated u WHERE p.slug=u.slug;
COMMIT;
