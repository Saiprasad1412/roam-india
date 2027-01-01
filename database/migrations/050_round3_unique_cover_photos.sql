-- Distinct, source-attributed cover photos from the actual attraction/gallery content.
-- Only active local demo catalogue presentation changes; no owner/inventory history touched.
DO $cover$
DECLARE r record; actual integer;
BEGIN
 FOR r IN SELECT * FROM (VALUES
   ('coffee-walk','araku-coffee'),('hill-trails','araku-aerial'),('old-city-2027','golconda'),
   ('south-warangal-day-2027','warangal'),('south-vizag-araku-2027','rushikonda-aerial'),
   ('south-madurai-kodai','madurai'),('south-rameswaram-loop','rameswaram'),('hyderabad-food-day','hyderabadi-biryani'),
   ('bhadrachalam-papikondalu','papi-godavari'),('tamil-nadu-sacred-trails','arunachaleswarar'),
   ('tamil-nadu-temple-coast','kanyakumari-coast'),('ooty-coonoor-nilgiris','ooty-train'),
   ('kodaikanal-lakes-forests','pillar-rocks'),('kerala-grand-journey','kovalam-beach'),('kerala-hills-houseboat','alappuzha-houseboats'),
   ('karnataka-grand-circuit','murudeshwar'),('karnataka-vijayanagara-royal','hampi-chariot'),
   ('karnataka-mysuru-coffee-trails','chikmagaluru-hills'),('andhra-krishna-godavari-ghats','prakasam-barrage'),('rayalaseema-sacred-shrines','lepakshi')
 ) AS choices(slug,key)
 LOOP
   UPDATE catalog_packages p SET image_key=r.key WHERE p.slug=r.slug AND p.demo AND p.operator_slug='demo' AND p.is_public AND p.status='published'
    AND EXISTS(SELECT 1 FROM jsonb_array_elements(p.itinerary) d CROSS JOIN LATERAL jsonb_array_elements(coalesce(d->'places','[]'::jsonb)) s
      WHERE s->>'image_key'=r.key OR EXISTS(SELECT 1 FROM jsonb_array_elements(coalesce(s->'gallery_photos','[]'::jsonb)) f WHERE f->>'image_key'=r.key));
   GET DIAGNOSTICS actual=ROW_COUNT;
   IF actual<>1 THEN RAISE EXCEPTION 'Disallowed/unverified cover % for %',r.key,r.slug; END IF;
 END LOOP;
 IF (SELECT count(DISTINCT image_key) FROM catalog_packages WHERE is_public AND status='published' AND demo AND operator_slug='demo')<>20
 THEN RAISE EXCEPTION 'Expected twenty distinct demo covers'; END IF;
END
$cover$;