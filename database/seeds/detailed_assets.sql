BEGIN;
DO $$ DECLARE name text; asset text; BEGIN FOREACH name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 asset:=lower(name);
 UPDATE catalog_packages SET tiers=jsonb_set(tiers,ARRAY[name,'plan_details','stay_images'],
  CASE WHEN slug='lake-cruise' THEN '["kerala"]'::jsonb ELSE to_jsonb(ARRAY['room-example-'||asset]) END)
 WHERE operator_slug='demo' AND days>1 AND tiers->name->'plan_details'->'stay_images' IN ('["stay-essential-room"]','["stay-comfort-room"]','["stay-luxury-room"]','["stay-houseboat"]');
END LOOP; END $$;
-- Houseboat tiers are cabin categories, not unrelated hotel room promises.
UPDATE catalog_packages SET tiers=jsonb_set(jsonb_set(jsonb_set(jsonb_set(tiers,'{Comfort,stay}',to_jsonb('Upgraded twin-share cabin on shared houseboat'::text)),'{Luxury,stay}',to_jsonb('Premium twin-share houseboat cabin; vessel privacy by quote'::text)),'{Comfort,meals}',to_jsonb('Breakfast and lunch on houseboat'::text)),'{Luxury,meals}',to_jsonb('Breakfast, lunch and dinner on houseboat'::text))
WHERE slug='lake-cruise' AND operator_slug='demo';
DO $$ DECLARE name text; BEGIN FOREACH name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 UPDATE catalog_packages SET tiers=jsonb_set(jsonb_set(tiers,ARRAY[name,'plan_details','stay_facilities'],jsonb_build_array(tiers->name->>'stay','Cabin facilities require property confirmation','Representative houseboat exterior only; no actual cabin booked')),ARRAY[name,'plan_details','dining'],to_jsonb((tiers->name->>'meals')||'; illustrative houseboat meal plan, no vessel contracted'))
 WHERE slug='lake-cruise';
END LOOP; END $$;
-- Named entry/activity allowances are illustrative and never supplier-confirmed tickets.
WITH policy(slug,comfort,luxury) AS (VALUES
 ('lake-cruise','Houseboat route, upgraded cabin and breakfast/lunch','Premium houseboat cabin and the listed meal plan; private vessel and activities by prior quote'),
 ('canal-stay','Homestay, guided canoe route and stated meals','Premium stay, private guide for village canal excursion where licensed/available; extra boat tickets outside listed ride excluded'),
 ('coffee-walk','Coffee estate walk; selected coffee museum admission allowance','Private local guide for coffee estate walk and coffee museum admission allowance; optional unlisted activities excluded'),
 ('hill-trails','Guided listed trails and coffee area visit; local nature entry allowance','Private local hiking guide and listed access allowance subject to mandatory trail permits/weather'),
 ('old-city','Charminar precinct walk and Chowmahalla Palace entry allowance','Private local heritage guide and Chowmahalla Palace entry allowance; other admissions optional'),
 ('food-trail','Listed guided food tastings and shared local sightseeing upgraded to private car','Private guide, upgraded food tasting allowance and selected local sightseeing as listed'),
 ('south-coastal-karnataka','Listed temple and beach stops; Murudeshwar viewpoint admission allowance when accessible','Private local guide and Murudeshwar viewpoint allowance; optional Malpe boat rides excluded'),
 ('south-mysuru-coorg','Mysuru Palace and Abbey Falls admission allowances, listed route','Private local guide and Mysuru Palace, Abbey Falls and coffee estate admission allowance'),
 ('south-warangal-day','Warangal Fort admission allowance; temple visits subject to rules','Private local heritage guide and Warangal Fort admission allowance; temple access subject to rules'),
 ('south-vizag-araku','Borra Caves admission allowance and listed viewpoints','Private local guide, Borra Caves and coffee museum admission allowances; optional ropeway excluded'),
 ('south-kerala-circuit','Tea museum and spice garden admission allowance; boat ride optional','Private local guide, tea museum and spice garden admission allowance; optional boat costs separate'),
 ('south-madurai-kodai','Coaker’s Walk and Bryant Park admission allowances; boat optional','Private guide, Coaker’s Walk and Bryant Park admission allowance; optional boat costs separate'),
 ('south-rameswaram-loop','Listed temple precincts and Dhanushkodi visit subject to access/weather','Private local guide and listed temple/coastal route; special rituals, optional transport or paid admissions excluded'))
UPDATE catalog_packages p SET tiers=jsonb_set(jsonb_set(tiers,'{Comfort,activities}',to_jsonb(x.comfort)),'{Luxury,activities}',to_jsonb(x.luxury))
FROM policy x WHERE p.slug=x.slug AND p.operator_slug='demo';
DO $$ DECLARE name text; BEGIN FOREACH name IN ARRAY ARRAY['Comfort','Luxury'] LOOP
 UPDATE catalog_packages SET tiers=jsonb_set(tiers,ARRAY[name,'plan_details','activity_policy'],to_jsonb((tiers->name->>'activities')||'; allowances are illustrative rather than issued tickets. Access, opening hours and transport subject to confirmation.'))
 WHERE operator_slug='demo' AND tiers->name ? 'plan_details' AND slug IN ('lake-cruise','canal-stay','coffee-walk','hill-trails','old-city','food-trail','south-coastal-karnataka','south-mysuru-coorg','south-warangal-day','south-vizag-araku','south-kerala-circuit','south-madurai-kodai','south-rameswaram-loop');
END LOOP; END $$;
COMMIT;
