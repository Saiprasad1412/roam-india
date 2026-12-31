BEGIN;
-- Common sightseeing is tier-neutral. Apply only to the thirteen named fictional catalogue entries.
CREATE TEMP TABLE roam_activity_corrections(old text PRIMARY KEY, new text) ON COMMIT DROP;
INSERT INTO roam_activity_corrections VALUES
('Meet and travel by shared coach','Road journey from Visakhapatnam towards Araku Valley'),
('Shared coach back to Vizag; onward travel buffer','Road return to Visakhapatnam with onward travel buffer'),
('Shared coach back to Vizag','Road return to Visakhapatnam'),
('Meet in Kochi; shared transfer to village homestay','Journey from Kochi to the village homestay'),
('Meet in Kochi','Journey from Kochi'),
('Shared road return; Kochi drop','Road return to Kochi'),
('Shared road return','Road return'),
('Meet in Vizag and transfer towards Araku','Road journey from Visakhapatnam towards Araku'),
('Meet at Alappuzha; board the demo houseboat itinerary','Board the planned houseboat itinerary in Alappuzha'),
('Meet at Alappuzha','Board the houseboat in Alappuzha'),
('Disembark at Alappuzha meetup/drop point','Disembark in Alappuzha'),
('Independent arrival at hotel; meet guide in old city','Hotel check-in and meet the guide in the old city'),
('Independent arrival at hotel','Hotel check-in'),
('Self-arranged visit to Chowmahalla Palace or local markets','Visit Chowmahalla Palace or local markets; access subject to tier activity policy'),
('Independent transfer to departure; tickets and meals excluded','Complete Hyderabad route; admissions and meals follow selected tier policy'),
('Independent transfer to departure','Complete Hyderabad route'),
('Shared cab to selected market area','Road transfer to selected market area'),
('Meet in Hyderabad, hotel check-in','Hyderabad hotel check-in'),
('Hill road to Borra Caves; walk at your own pace','Hill road to Borra Caves; visit subject to opening hours and tier pacing'),
('Evening return; meal and entry tickets at own cost','Evening return; meal and entry allowances follow selected tier policy'),
('Breakfast at own expense unless included by stay policy','Breakfast according to the selected tier meal plan');
WITH scoped AS (SELECT slug,itinerary FROM catalog_packages WHERE operator_slug='demo' AND slug IN
('lake-cruise','canal-stay','coffee-walk','hill-trails','old-city','food-trail','south-coastal-karnataka','south-mysuru-coorg','south-warangal-day','south-vizag-araku','south-kerala-circuit','south-madurai-kodai','south-rameswaram-loop')),
updated AS (
 SELECT p.slug,jsonb_agg(
 day.val||jsonb_build_object(
 'activities',(SELECT jsonb_agg(COALESCE(c.new,a.val) ORDER BY a.idx) FROM jsonb_array_elements_text(day.val->'activities') WITH ORDINALITY a(val,idx) LEFT JOIN roam_activity_corrections c ON c.old=a.val),
 'sights',COALESCE((SELECT jsonb_agg(s.val||jsonb_build_object(
 'title',COALESCE(t.new,CASE WHEN d.new IS NOT NULL AND (s.val->>'title') ~* '(shared|independent|self-arranged|meet at|meet in|meet and)' THEN split_part(d.new,';',1) ELSE s.val->>'title' END),
 'description',COALESCE(d.new,s.val->>'description')) ORDER BY s.idx)
 FROM jsonb_array_elements(COALESCE(day.val->'sights','[]')) WITH ORDINALITY s(val,idx)
 LEFT JOIN roam_activity_corrections t ON t.old=s.val->>'title'
 LEFT JOIN roam_activity_corrections d ON d.old=s.val->>'description'),'[]'))
 ORDER BY day.idx) AS itinerary
 FROM scoped p CROSS JOIN LATERAL jsonb_array_elements(p.itinerary) WITH ORDINALITY day(val,idx) GROUP BY p.slug)
UPDATE catalog_packages p SET itinerary=u.itinerary FROM updated u WHERE p.slug=u.slug;
-- Tier-specific logistics are part of the actual offer snapshot (no existing booking rows are changed).
DO $$ DECLARE tier_name text; BEGIN FOREACH tier_name IN ARRAY ARRAY['Essential','Comfort','Luxury'] LOOP
 UPDATE catalog_packages p SET tiers=jsonb_set(tiers,ARRAY[tier_name,'plan_details','day_logistics'],
 (SELECT jsonb_agg(
 CASE WHEN p.slug='lake-cruise' THEN
    CASE WHEN tier_name='Essential' THEN CASE WHEN d=1 THEN 'Fixed common Alappuzha meetup; scheduled shared houseboat cruise.' ELSE 'Disembark at common Alappuzha return point; onward transport self-arranged.' END
    ELSE CASE WHEN d=1 THEN 'Door pickup to Alappuzha by '||(CASE WHEN tier_name='Luxury' THEN 'premium private vehicle' ELSE 'private AC car' END)||' subject to separate origin-based quote; board the shared houseboat as listed. Pickup time not confirmed.'
    ELSE 'Disembark in Alappuzha; door return by '||(CASE WHEN tier_name='Luxury' THEN 'premium private vehicle' ELSE 'private AC car' END)||' subject to separate confirmed origin/return quote. Vessel privacy is not guaranteed.' END END
 WHEN tier_name='Essential' THEN
 CASE WHEN p.days=1 THEN 'Fixed common meetup in '||p.pickup||'; scheduled shared coach/tempo or group vehicle to the listed sights; return to the common '||p.end_city||' point.'
 WHEN d=1 THEN 'Fixed common meetup in '||p.pickup||'; scheduled shared coach/tempo or group vehicle along the listed route.'
 WHEN d=p.days THEN 'Scheduled shared vehicle along the fixed route; return to the common '||p.end_city||' point. Onward transport self-arranged.'
 ELSE 'Shared group road transport on the fixed route, with agreed vehicle return slots.' END
 ELSE
 CASE WHEN p.days=1 THEN 'Door pickup and return by '||(CASE WHEN tier_name='Luxury' THEN 'premium private vehicle' ELSE 'private AC car' END)||'; route starts in '||p.pickup||' and ends in '||p.end_city||'. Origin, transfer price and pickup/return timing require a separate quote.'
 WHEN d=1 THEN 'Door pickup by '||(CASE WHEN tier_name='Luxury' THEN 'premium private vehicle' ELSE 'private AC car' END)||' to the published route start in '||p.pickup||'; origin, transfer price and pickup timing require a separate quote.'
 WHEN d=p.days THEN 'Private road transfer to '||p.end_city||' on the listed route; door return by '||(CASE WHEN tier_name='Luxury' THEN 'premium private vehicle' ELSE 'private AC car' END)||' subject to confirmed origin/return quotation and timing.'
 ELSE (CASE WHEN tier_name='Luxury' THEN 'Premium private vehicle' ELSE 'Private AC car' END)||' sized for party and luggage on the curated route; pacing follows the selected tier, road and venue limits.' END END ORDER BY d)
 FROM generate_series(1,p.days) d))
 WHERE p.operator_slug='demo' AND p.tiers->tier_name ? 'plan_details' AND p.slug IN
('lake-cruise','canal-stay','coffee-walk','hill-trails','old-city','food-trail','south-coastal-karnataka','south-mysuru-coorg','south-warangal-day','south-vizag-araku','south-kerala-circuit','south-madurai-kodai','south-rameswaram-loop');
END LOOP; END $$;
COMMIT;