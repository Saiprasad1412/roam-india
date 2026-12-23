BEGIN;
INSERT INTO catalog_destinations (slug,region,place,aliases,is_public) VALUES
 ('alappuzha','Kerala','Alappuzha','Alleppey',true),
 ('araku','Andhra Pradesh','Araku Valley','Vizag Visakhapatnam',true),
 ('hyderabad','Telangana','Hyderabad','Charminar',true)
ON CONFLICT DO NOTHING;
INSERT INTO catalog_operators (slug,label,is_public)
VALUES ('demo','Fictional demo operator',true) ON CONFLICT DO NOTHING;

INSERT INTO catalog_packages
(slug,destination,operator_slug,title,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,position_no,status,is_public,demo)
VALUES
 ('lake-cruise','alappuzha','demo','Alappuzha by boat',2,8500,'Alappuzha',
  'a houseboat stay and lunch','Travel to pickup, taxes and unlisted services','Houseboat','Lunch','Boat only','Excluded',1,'published',true,true),
 ('canal-stay','alappuzha','demo','Village canals of Alappuzha',3,11500,'Kochi',
  'a homestay and guided canoe ride','Travel to pickup, taxes and unlisted services','Homestay','Breakfast','Shared van and canoe','Canoe ride',2,'published',true,true),
 ('coffee-walk','araku','demo','Vizag to Araku Valley',3,9800,'Visakhapatnam',
  'hotel stays and a coffee estate walk','Travel to pickup, taxes and unlisted services','Hotel','Breakfast','Shared coach','Estate walk',3,'published',true,true),
 ('hill-trails','araku','demo','Araku Valley trails',4,14500,'Visakhapatnam',
  'a lodge stay and guided hikes from Vizag','Travel to pickup, taxes and unlisted services','Lodge','Breakfast and dinner','Shared jeep','Hikes',4,'published',true,true),
 ('old-city','hyderabad','demo','Old Hyderabad',2,5600,'Hyderabad',
  'a hotel stay and Charminar walk','Travel to pickup, taxes and unlisted services','Hotel','Excluded','Excluded','Charminar walk',5,'published',true,true),
 ('food-trail','hyderabad','demo','Hyderabad food trail',3,8900,'Hyderabad',
  'hotel stays and a tasting tour near Charminar','Travel to pickup, taxes and unlisted services','Hotel','Breakfast and tastings','Shared cab','Food walk',6,'published',true,true)
ON CONFLICT DO NOTHING;
COMMIT;
