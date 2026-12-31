BEGIN;
DO $$ DECLARE tier_name text; BEGIN FOREACH tier_name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 -- Separate correlated subqueries avoid modifying unrelated tour records.
 UPDATE catalog_packages p SET tiers=jsonb_set(jsonb_set(tiers,ARRAY[tier_name,'plan_details','day_meals'],
 (SELECT jsonb_agg(CASE
 WHEN p.slug='lake-cruise' THEN CASE WHEN d=1 THEN CASE WHEN tier_name='Luxury' THEN 'Lunch and dinner onboard' ELSE 'Lunch onboard' END ELSE CASE WHEN tier_name='Essential' THEN 'Meals at own cost on departure day' ELSE 'Breakfast onboard before disembarkation' END END
 WHEN p.days=1 THEN (p.tiers->tier_name->>'meals')
 WHEN tier_name='Essential' AND p.slug='old-city' THEN 'Meals at own cost'
 WHEN tier_name='Essential' AND p.slug='food-trail' THEN CASE WHEN d=1 THEN 'Listed tasting walk; other meals at own cost' WHEN d=p.days THEN 'Breakfast before checkout' ELSE 'Breakfast and listed food tastings' END
 WHEN tier_name='Essential' AND p.slug='hill-trails' THEN CASE WHEN d=1 THEN 'Dinner after arrival' WHEN d=p.days THEN 'Breakfast before checkout' ELSE 'Breakfast and dinner' END
 WHEN tier_name='Essential' THEN CASE WHEN d=1 THEN 'Meals at own cost on arrival unless listed' ELSE 'Breakfast; other meals at own cost' END
 WHEN tier_name='Comfort' THEN CASE WHEN d=1 THEN 'One included selected dinner after arrival' ELSE 'Breakfast; other meals at own cost' END
 ELSE CASE WHEN d=1 THEN 'Dinner after arrival' WHEN d=p.days THEN 'Breakfast before checkout' ELSE 'Breakfast and dinner; lunch at own cost' END END ORDER BY d) FROM generate_series(1,p.days) d)),
 ARRAY[tier_name,'plan_details','day_schedule'],
 (SELECT jsonb_agg(CASE WHEN tier_name='Essential' THEN CASE WHEN p.days=1 THEN 'Tentative 07:00 meetup; guided morning/afternoon slots; agreed vehicle return and evening drop.' WHEN d=1 THEN 'Tentative morning meetup and travel, then afternoon stops if travel time allows. Confirm the vehicle return time.' WHEN d=p.days THEN 'Tentative 08:30 checkout, listed stops and road return; leave onward travel buffer.' ELSE 'Tentative 08:30 departure, morning and afternoon visit slots, return to vehicle by agreed 17:30 target.' END
 WHEN tier_name='Comfort' THEN 'Illustrative preferred morning start; modest 30–60 minute flexible buffer where road time and opening hours permit; agree evening return with driver.'
 ELSE 'Private-tier day pacing: agree the morning departure, extend preferred stops within the fixed route/day, opening hours and driving/rest limits. No unlimited waiting promised.' END ORDER BY d) FROM generate_series(1,p.days) d))
 WHERE p.operator_slug='demo' AND p.tiers->tier_name ? 'plan_details' AND NOT(p.tiers->tier_name->'plan_details'?'day_meals');
END LOOP; END $$;
COMMIT;
