BEGIN;
INSERT INTO catalog_services(slug,destination,operator_slug,kind,label,locality,summary,price,inclusions,exclusions,active,is_public)
SELECT d.slug||'-'||k.kind,d.slug,'demo',k.kind,'Demo '||d.theme||' '||k.title,d.locality,
  k.summary,k.price+d.extra,k.inclusions,k.exclusions,true,true
FROM (VALUES ('alappuzha','Reed','Canal district',0),('araku','Mist','Hillside quarter',100),
  ('hyderabad','Mosaic','Market district',200)) d(slug,theme,locality,extra)
CROSS JOIN (VALUES
  ('hotels','Rooms','A quiet double room for up to two guests.',2400,'One night and breakfast','Taxes, transfers and other meals'),
  ('restaurants','Kitchen','A vegetarian set lunch for one.',350,'Main course and dessert','Taxes and drinks'),
  ('transport','Shuttle','One local ride of up to ten kilometres for up to three passengers.',800,'Vehicle and driver','Taxes, tolls and waiting time'),
  ('guides','Walks','A two-hour introductory neighbourhood walk for up to four people.',1200,'One guided session','Taxes, entry tickets and transport')
) k(kind,title,summary,price,inclusions,exclusions)
ON CONFLICT (slug) DO NOTHING;
COMMIT;
