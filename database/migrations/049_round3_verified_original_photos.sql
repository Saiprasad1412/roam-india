-- Photo metadata only for exact current public places. Preserve every other
-- itinerary key, package price, identity, departure and owner history snapshot.
DO $photos$
DECLARE m record; original jsonb; patched jsonb; n int; d jsonb; places jsonb; sights jsonb; place jsonb;
BEGIN
 FOR m IN SELECT * FROM (VALUES
 ('old-city-2027',1,'Mecca Masjid','mecca-masjid','Mecca Masjid courtyard'),
 ('old-city-2027',1,'Salar Jung Museum','salar-jung','Salar Jung Museum exterior'),
 ('old-city-2027',2,'Golconda Fort','golconda','Golconda Fort structure'),
 ('old-city-2027',2,'Birla Mandir','birla-mandir','Birla Mandir approach at night'),
 ('old-city-2027',2,'Hussain Sagar / Tank Bund','hussain-sagar','Buddha statue on Hussain Sagar lake; area reference'),
 ('south-vizag-araku-2027',1,'RK Beach','rk-beach-day','RK Beach rocky shoreline by day'),
 ('south-vizag-araku-2027',3,'Ananthagiri coffee area','ananthagiri','Ananthagiri coffee plantation'),
 ('south-vizag-araku-2027',4,'Padmapuram Gardens','padmapuram','Padmapuram Gardens sculpture'),
 ('south-vizag-araku-2027',4,'Araku Tribal Museum','araku-tribal-museum','Araku Tribal Museum entrance'),
 ('south-vizag-araku-2027',4,'Galikonda viewpoint','galikonda','Galikonda viewpoint terrain; reference photograph'),
 ('coffee-walk',2,'Araku Tribal Museum','araku-tribal-museum','Araku Tribal Museum entrance'),
 ('south-warangal-day-2027',1,'Yadadri Sri Lakshmi Narasimha Temple','yadadri','Yadadri temple premises at night'),
 ('south-madurai-kodai',2,'Coaker''s Walk','coakers-walk','Panorama from Coaker''s Walk, Kodaikanal'),
 ('south-madurai-kodai',3,'Pillar Rocks','pillar-rocks','Pillar Rocks, Kodaikanal'),
 ('south-rameswaram-loop',1,'Pamban road bridge','pamban-bridge','Pamban road and historic rail crossings photographed in 2022; not the current rail bridge')
 ) AS v(slug,day_no,title,image_key,image_label) LOOP
   SELECT itinerary INTO STRICT original FROM catalog_packages WHERE slug=m.slug AND is_public AND status='published' AND demo AND operator_slug='demo' FOR UPDATE;
   SELECT count(*) INTO n FROM jsonb_array_elements(original) as di(day)
    CROSS JOIN LATERAL jsonb_array_elements(di.day->'places') AS pi(place) WHERE (di.day->>'day')::int=m.day_no AND pi.place->>'title'=m.title;
   IF n<>1 THEN RAISE EXCEPTION 'Expected exactly one currently published photo target % day % %',m.slug,m.day_no,m.title;END IF;
   SELECT jsonb_agg(CASE WHEN (di.day->>'day')::int=m.day_no THEN di.day||jsonb_build_object('places',
    (SELECT jsonb_agg(CASE WHEN pi.place->>'title'=m.title THEN pi.place||jsonb_build_object('image_key',m.image_key,'image_label',m.image_label) ELSE pi.place END ORDER BY pi.pos)
      FROM jsonb_array_elements(di.day->'places') WITH ORDINALITY pi(place,pos))) ||
    CASE WHEN jsonb_typeof(di.day->'sights')='array' THEN jsonb_build_object('sights',
      (SELECT coalesce(jsonb_agg(CASE WHEN si.sight->>'title'=m.title THEN si.sight||jsonb_build_object('image_key',m.image_key,'image_label',m.image_label) ELSE si.sight END ORDER BY si.pos),'[]'::jsonb)
       FROM jsonb_array_elements(di.day->'sights') WITH ORDINALITY si(sight,pos))) ELSE '{}'::jsonb END
    ELSE di.day END ORDER BY di.pos) INTO patched FROM jsonb_array_elements(original) WITH ORDINALITY di(day,pos);
   UPDATE catalog_packages SET itinerary=patched WHERE slug=m.slug;
 END LOOP;
END
$photos$;
-- Additional actual destination perspectives, not additional sightseeing stops.
DO $supplement$
DECLARE m record; original jsonb; patched jsonb; n int; extra jsonb;
BEGIN
 FOR m IN SELECT * FROM (VALUES
 ('coffee-walk',1,'Araku Valley viewpoints','araku-aerial','Araku Valley hills aerial landscape'),
 ('hill-trails',1,'Araku Valley','araku-aerial','Araku Valley hills aerial landscape'),
 ('south-rameswaram-loop',2,'Dhanushkodi viewpoint','dhanushkodi-beach','Dhanushkodi sandy coastline')
 ) AS v(slug,day_no,title,image_key,image_label) LOOP
   SELECT itinerary INTO STRICT original FROM catalog_packages WHERE slug=m.slug AND is_public AND status='published' AND demo AND operator_slug='demo' FOR UPDATE;
   SELECT count(*) INTO n FROM jsonb_array_elements(original) as di(day)
    CROSS JOIN LATERAL jsonb_array_elements(di.day->'places') AS pi(place) WHERE (di.day->>'day')::int=m.day_no AND pi.place->>'title'=m.title;
   IF n<>1 THEN RAISE EXCEPTION 'Expected exactly one currently published supplemental photo target % day % %',m.slug,m.day_no,m.title; END IF;
   extra:=jsonb_build_object('image_key',m.image_key,'image_label',m.image_label);
   SELECT jsonb_agg(CASE WHEN (di.day->>'day')::int=m.day_no THEN di.day||jsonb_build_object('places',
    (SELECT jsonb_agg(CASE WHEN pi.place->>'title'=m.title THEN pi.place||jsonb_build_object('gallery_photos',coalesce(pi.place->'gallery_photos','[]'::jsonb)||jsonb_build_array(extra)) ELSE pi.place END ORDER BY pi.pos)
      FROM jsonb_array_elements(di.day->'places') WITH ORDINALITY pi(place,pos))) ELSE di.day END ORDER BY di.pos)
    INTO patched FROM jsonb_array_elements(original) WITH ORDINALITY di(day,pos);
   UPDATE catalog_packages SET itinerary=patched WHERE slug=m.slug;
 END LOOP;
END
$supplement$;