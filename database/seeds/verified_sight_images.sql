BEGIN;
-- Map only confirmed subject/location photographs. Do not overwrite a manually chosen existing image.
WITH mapped AS (
 SELECT p.slug,jsonb_agg(day.entry||jsonb_build_object('sights',card.list) ORDER BY day.idx) AS itinerary
 FROM catalog_packages p CROSS JOIN LATERAL jsonb_array_elements(p.itinerary) WITH ORDINALITY AS day(entry,idx)
 CROSS JOIN LATERAL (SELECT jsonb_agg(CASE WHEN sight.entry ? 'image_key' THEN sight.entry ELSE
 sight.entry||jsonb_strip_nulls(jsonb_build_object('image_key',
 CASE WHEN sight.entry->>'description' ILIKE '%Borra Caves%' THEN 'borra-caves'
 WHEN sight.entry->>'description' ILIKE '%Mattupetty%' THEN 'mattupetty-dam'
 WHEN sight.entry->>'description' ILIKE '%Sri Krishna Temple%' THEN 'udupi-temple'
 WHEN sight.entry->>'description' ILIKE '%Malpe%' THEN 'malpe-beach'
 WHEN sight.entry->>'description' ILIKE '%Murudeshwar%' AND (sight.entry->>'description' ILIKE '%Shiva%' OR sight.entry->>'description' ILIKE '%temple%') THEN 'murudeshwar'
 WHEN p.slug='south-madurai-kodai' AND sight.entry->>'description' ILIKE '%lake promenade%' THEN 'kodaikanal-lake'
 WHEN sight.entry->>'description' ILIKE '%Ramanathaswamy%' THEN 'ramanathaswamy'
 ELSE NULL END,
 'image_label',CASE WHEN sight.entry->>'description' ILIKE '%Borra Caves%' THEN 'Borra Caves, Andhra Pradesh'
 WHEN sight.entry->>'description' ILIKE '%Mattupetty%' THEN 'Mattupetty Dam reservoir'
 WHEN sight.entry->>'description' ILIKE '%Sri Krishna Temple%' THEN 'Udupi Sri Krishna Temple'
 WHEN sight.entry->>'description' ILIKE '%Malpe%' THEN 'Malpe beach'
 WHEN sight.entry->>'description' ILIKE '%Murudeshwar%' AND (sight.entry->>'description' ILIKE '%Shiva%' OR sight.entry->>'description' ILIKE '%temple%') THEN 'Murudeshwar Rajagopuram'
 WHEN p.slug='south-madurai-kodai' AND sight.entry->>'description' ILIKE '%lake promenade%' THEN 'Kodaikanal Lake at sunset'
 WHEN sight.entry->>'description' ILIKE '%Ramanathaswamy%' THEN 'Ramanathaswamy Temple entrance'
 ELSE NULL END)) END ORDER BY sight.idx) AS list FROM jsonb_array_elements(day.entry->'sights') WITH ORDINALITY AS sight(entry,idx)) card
 WHERE p.operator_slug='demo' AND p.slug IN ('south-coastal-karnataka','south-vizag-araku','south-kerala-circuit','south-madurai-kodai','south-rameswaram-loop') GROUP BY p.slug
)
UPDATE catalog_packages p SET itinerary=m.itinerary FROM mapped m WHERE p.slug=m.slug;
-- Add a distinct relevant visit only in a plausible existing day, no promised boat/ticket.
UPDATE catalog_packages SET itinerary=jsonb_set(jsonb_set(itinerary,'{2,activities}',(itinerary->2->'activities')||'["Optional Periyar Lake area viewpoint if access and travel time permit; boat ticket excluded"]'::jsonb),'{2,sights}',(itinerary->2->'sights')||'[{"title":"Periyar Lake landscape","description":"Optional viewpoint if access and travel time permit; boat ticket excluded","image_key":"thekkady","image_label":"Periyar Lake landscape, Thekkady"}]'::jsonb)
WHERE slug='south-kerala-circuit' AND NOT EXISTS(SELECT FROM jsonb_array_elements(itinerary->2->'sights') x WHERE x->>'title'='Periyar Lake landscape');
-- Distinct cards for both Udupi temple and waterfront where the original plan lists them together.
UPDATE catalog_packages SET itinerary=jsonb_set(itinerary,'{2,sights}',(itinerary->2->'sights')||'[{"title":"Malpe waterfront","description":"Visit the Malpe waterfront after the temple if time and weather permit; boat activities excluded unless explicitly listed.","image_key":"malpe-beach","image_label":"Malpe beach"}]'::jsonb)
WHERE slug='south-coastal-karnataka' AND NOT EXISTS(SELECT FROM jsonb_array_elements(itinerary->2->'sights') x WHERE x->>'title'='Malpe waterfront');
DO $$ DECLARE name text; BEGIN FOREACH name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 UPDATE catalog_packages SET tiers=jsonb_set(tiers,ARRAY[name,'plan_details','stay_images'],'["stay-houseboat","kerala"]'::jsonb)
 WHERE slug='lake-cruise' AND tiers->name ? 'plan_details';
END LOOP; END $$;
COMMIT;
