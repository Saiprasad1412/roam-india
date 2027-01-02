-- Photo metadata only for exact current public places. Preserve every other
-- itinerary key, package price, identity, departure and owner history snapshot.
DO $photos$
DECLARE m record; original jsonb; patched jsonb; n int; d jsonb; places jsonb; sights jsonb; place jsonb;
BEGIN
 FOR m IN SELECT * FROM (VALUES
 ('coffee-walk',2,'Araku local market','araku-market','Produce baskets at an Araku weekly market, 2004; historical view, exact future market venue unconfirmed'),
 ('south-madurai-kodai',1,'Thirumalai Nayak Palace','nayak-palace','Thirumalai Nayak Palace interior arches'),
 ('south-madurai-kodai',3,'Bryant Park','bryant-park','Bryant Park, Kodaikanal on a misty day'),
 ('south-rameswaram-loop',1,'Agni Theertham','agni-theertham','Agni Theertham shore, Rameswaram'),
 ('south-rameswaram-loop',2,'Abdul Kalam Memorial','kalam-memorial','Abdul Kalam National Memorial exterior'),
 ('hyderabad-food-day',1,'Hyderabadi dinner','hyderabadi-eggplant-curry','Representative Hyderabadi-style eggplant curry; not an actual restaurant, contracted menu, or meal promise'),
 ('bhadrachalam-papikondalu',1,'Godavari waterfront','bhadrachalam-river','Godavari River at Bhadrachalam'),
 ('bhadrachalam-papikondalu',3,'Parnasala temple precinct','parnasala-temple','Parnasala Rama Temple precinct exterior'),
 ('tamil-nadu-sacred-trails',1,'Kapaleeshwarar Temple','kapaleeshwarar','Kapaleeshwarar Temple and tank, Mylapore'),
 ('tamil-nadu-sacred-trails',1,'Marina shoreline','marina-beach','Marina Beach seen from the lighthouse'),
 ('tamil-nadu-sacred-trails',2,'Kamakshi Amman Temple','kamakshi','Kamakshi Amman Temple exterior and tank'),
 ('tamil-nadu-sacred-trails',2,'Sripuram Golden Temple','sripuram-temple','Sripuram Lakshmi Narayani Golden Temple exterior detail, Vellore'),
 ('tamil-nadu-sacred-trails',6,'Agni Theertham','agni-theertham','Agni Theertham shore, Rameswaram'),
 ('tamil-nadu-sacred-trails',7,'Bhagavathy Amman Temple','bhagavathy-exact','Kanyakumari Bhagavathy Amman Temple gopuram from the approach'),
 ('tamil-nadu-temple-coast',2,'Agni Theertham','agni-theertham','Agni Theertham shore, Rameswaram'),
 ('tamil-nadu-temple-coast',4,'Bhagavathy Amman Temple','bhagavathy-exact','Kanyakumari Bhagavathy Amman Temple gopuram from the approach'),
 ('ooty-coonoor-nilgiris',1,'Ooty Lake','ooty-lake','Ooty Lake'),
 ('ooty-coonoor-nilgiris',2,'Coonoor tea estate','coonoor-tea-estate','Coonoor tea plantation landscape'),
 ('ooty-coonoor-nilgiris',2,'Lamb''s Rock / Dolphin''s Nose viewpoint','dolphins-nose','View from Dolphin''s Nose viewpoint, Coonoor'),
 ('ooty-coonoor-nilgiris',3,'Rose Garden','rose-garden','Government Rose Garden terraces, Ooty'),
 ('kodaikanal-lakes-forests',1,'Silver Cascade viewpoint','silver-cascade','Silver Cascade waterfalls, Kodaikanal'),
 ('kodaikanal-lakes-forests',2,'Bryant Park','bryant-park','Bryant Park, Kodaikanal on a misty day'),
 ('kodaikanal-lakes-forests',2,'Guna Caves exterior','guna-caves','Guna Cave exterior fenced viewing area, historical photograph'),
 ('kodaikanal-lakes-forests',3,'Kurinji Andavar Temple','kurinji-andavar','Kurinji Andavar Temple gopuram, Kodaikanal'),
 ('kerala-grand-journey',2,'Cheeyappara waterfall viewpoint','cheeyappara-waterfall','Cheeyappara waterfall cascades viewed from the roadside'),
 ('kerala-grand-journey',3,'Tea Museum','munnar-tea-museum','Munnar Tea Museum exterior in 2014; historical reference'),
 ('kerala-grand-journey',3,'Echo Point','echo-point','Echo Point reservoir shoreline, Munnar'),
 ('kerala-hills-houseboat',2,'Tea Museum','munnar-tea-museum','Munnar Tea Museum exterior in 2014; historical reference'),
 ('kerala-hills-houseboat',2,'Echo Point','echo-point','Echo Point reservoir shoreline, Munnar'),
 ('kerala-hills-houseboat',4,'Fort Kochi heritage lanes','fort-kochi-heritage','Historic shopfronts along an actual Fort Kochi heritage lane'),
 ('karnataka-grand-circuit',1,'Mahabaleshwar Temple','mahabaleshwara','Mahabaleshwara Temple tower, Gokarna'),
 ('karnataka-grand-circuit',2,'Mangrove Boardwalk / Eco Beach','honnavar-boardwalk','Mangrove roots at Sharavathi Kandla Boardwalk, Honnavar'),
 ('karnataka-grand-circuit',2,'Mookambika Temple','mookambika','Mookambika Temple exterior, Kollur'),
 ('karnataka-grand-circuit',3,'Manjunatha Temple','dharmasthala','Manjunatha Temple exterior at Dharmasthala'),
 ('karnataka-grand-circuit',4,'Kukke Subramanya Temple','kukke-subramanya','Kukke Subramanya Temple entrance and approach'),
 ('karnataka-grand-circuit',4,'Sharadamba and Vidyashankara temples','sharadamba','Sri Sharadamba Temple entrance at Sringeri, historical view'),
 ('karnataka-grand-circuit',6,'Ranganathaswamy Temple / fort precinct','srirangapatna-entrance','Sri Ranganathaswamy Temple entrance, Srirangapatna'),
 ('karnataka-vijayanagara-royal',1,'Hampi Bazaar','hampi-bazaar','Hampi Bazaar looking toward Virupaksha Temple'),
 ('karnataka-vijayanagara-royal',1,'Hemakuta Hill','hemakuta','Small Hanuman shrine on Hemakuta Hill, Hampi'),
 ('karnataka-vijayanagara-royal',2,'Royal Enclosure','royal-enclosure','Stepped tank within the Royal Enclosure, Hampi'),
 ('karnataka-vijayanagara-royal',2,'Lotus Mahal and Elephant Stables','lotus-mahal','Lotus Mahal, Hampi, viewed through the surrounding gardens'),
 ('karnataka-vijayanagara-royal',4,'Bhoga Nandeeshwara Temple','bhoga-nandeeshwara','Historic temple tank at Bhoga Nandeeshwara Temple, Nandi village'),
 ('karnataka-vijayanagara-royal',5,'Lalbagh Botanical Garden','lalbagh','Lalbagh Botanical Garden entrance, Bengaluru'),
 ('karnataka-mysuru-coffee-trails',1,'Devaraja Market','devaraja-market','Historic Devaraja Market clock tower, Mysuru; market-area landmark'),
 ('karnataka-mysuru-coffee-trails',1,'Chamundi Hills','chamundi-hills','Market stalls by Shri Chamundeshwari Temple on Chamundi Hills'),
 ('karnataka-mysuru-coffee-trails',3,'Chikmagaluru coffee estate','chikmagaluru-coffee','Shade trees and coffee plantation alongside road, Chikmagaluru'),
 ('karnataka-mysuru-coffee-trails',3,'Hirekolale Lake','hirekolale','Hirekolale Lake in late-day light'),
 ('karnataka-mysuru-coffee-trails',4,'Raja''s Seat','rajas-seat','Viewpoint at Raja''s Seat, Madikeri'),
 ('karnataka-mysuru-coffee-trails',5,'Omkareshwara Temple','omkareshwara','Omkareshwara Temple pond and precinct, Coorg'),
 ('karnataka-mysuru-coffee-trails',6,'Namdroling Monastery','namdroling','Historic Golden Temple interior, Namdroling Monastery'),
 ('andhra-krishna-godavari-ghats',1,'Undavalli Caves','undavalli-caves','Undavalli rock-cut caves; frontal view'),
 ('andhra-krishna-godavari-ghats',2,'Godavari bridge viewpoint and Pushkar Ghat','godavari-bridges','Historic and newer Godavari bridges at Rajahmundry; river viewpoint reference, not Pushkar Ghat'),
 ('andhra-krishna-godavari-ghats',2,'Sir Arthur Cotton Museum','cotton-museum','Sir Arthur Cotton Museum at Dowleswaram'),
 ('andhra-krishna-godavari-ghats',3,'Veera Venkata Satyanarayana Temple','annavaram','Satyanarayana temple complex, Annavaram'),
 ('andhra-krishna-godavari-ghats',4,'Simhachalam Temple','simhachalam','Simhachalam Temple entrance tower and hills'),
 ('andhra-krishna-godavari-ghats',4,'Submarine Museum','submarine-museum-modern','INS Kursura museum exterior beside RK Beach'),
 ('rayalaseema-sacred-shrines',1,'Uma Maheswara Temple and Nandi precinct','yaganti-temple','Ancient stone mandapas at Yaganti Uma Maheswara Temple'),
 ('rayalaseema-sacred-shrines',2,'Prahlada Varada Narasimha Temple','prahlada-varada','Prahlada Varada Narasimha Temple entrance, Lower Ahobilam'),
 ('rayalaseema-sacred-shrines',4,'Sri Venkateswara Temple precinct','tirumala-precinct','Sri Venkateswara Temple exterior and Tirumala hills')
 ) AS v(slug,day_no,title,image_key,image_label) LOOP
   SELECT itinerary INTO STRICT original FROM catalog_packages WHERE slug=m.slug AND is_public AND status='published' AND demo AND operator_slug='demo' FOR UPDATE;
   SELECT count(*) INTO n FROM jsonb_array_elements(original) as di(day)
    CROSS JOIN LATERAL jsonb_array_elements(di.day->'places') AS pi(place) WHERE (di.day->>'day')::int=m.day_no AND pi.place->>'title'=m.title AND coalesce(pi.place->>'image_key','')='';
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
 ('karnataka-grand-circuit',4,'Sharadamba and Vidyashankara temples','vidyashankara','Carved stone exterior of Vidyashankara Temple, Sringeri'),
 ('karnataka-vijayanagara-royal',2,'Lotus Mahal and Elephant Stables','elephant-stables','Elephant Stables in Hampi; complementary view of the same combined attraction')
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
