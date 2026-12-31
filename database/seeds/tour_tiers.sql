BEGIN;
WITH price_matrix(slug,e,c,l) AS (VALUES
('lake-cruise',6200,8500,13900),
('canal-stay',7900,10900,15900),
('coffee-walk',5999,8500,11900),
('hill-trails',7900,11900,16900),
('old-city',3499,5499,7999),
('food-trail',6499,8999,12499),
('south-coastal-karnataka',7999,10900,15900),
('south-mysuru-coorg',9499,12499,16999),
('south-warangal-day',3449,4599,6299),
('south-vizag-araku',5999,8499,11999),
('south-kerala-circuit',11200,15200,21900),
('south-madurai-kodai',9900,12900,17500),
('south-rameswaram-loop',9900,12300,16900))
UPDATE catalog_packages p SET price_basis='Illustrative INR per adult; twin-sharing / group travel basis; taxes and unlisted activities excluded', price_inr = matrix.e, tiers=jsonb_build_object(
 'Essential',jsonb_build_object('price',matrix.e,'pace','Scheduled group visit slots and agreed vehicle return times; shared itinerary stays on schedule.','stay',stay,'meals',meals,'transport',transport,'activities',inclusions),
 'Comfort',jsonb_build_object('price',matrix.c,'pace','Scheduled core route with modest free-time buffers; return at the agreed time to avoid missing stops.','stay',CASE WHEN days=1 THEN 'No overnight stay' ELSE 'Comfort hotel / upgraded twin-share room' END,'meals',CASE WHEN days=1 THEN 'Lunch included' ELSE 'Breakfast and one selected dinner' END,'transport','Small group AC vehicle or upgraded seats','activities',inclusions||'; selected attraction admission allowance'),
 'Luxury',jsonb_build_object('price',matrix.l,'pace','Flexible pacing within the fixed route and day duration; spend longer at selected stops with private vehicle subject to access, opening hours, driving limits and prior agreement.','stay',CASE WHEN days=1 THEN 'No overnight stay' ELSE 'Premium hotel / twin-share upgraded room' END,'meals',CASE WHEN days=1 THEN 'Lunch and refreshments' ELSE 'Breakfast and dinner daily' END,'transport','Private AC vehicle for party, subject to group size','activities',inclusions||'; selected admission allowance and private local guide')
) FROM price_matrix matrix WHERE p.slug=matrix.slug AND (p.status='published' AND p.demo AND p.operator_slug='demo');
COMMIT;
