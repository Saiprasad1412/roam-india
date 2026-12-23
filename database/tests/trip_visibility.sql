-- Owner only, disposable seeded database. No persistent changes.
BEGIN;
DO $$
DECLARE
  customer uuid := gen_random_uuid();
  draft uuid;
BEGIN
  INSERT INTO users(id,email,display_name,password_hash)
    VALUES (customer,customer::text || '@example.invalid','Trip visibility','disabled');
  INSERT INTO trip_plans(user_id,package_slug,destination,start_date,travelers,stay,meals,transport)
    SELECT customer,slug,place,current_date+2,2,'Flexible','Flexible','Flexible'
    FROM public_catalog WHERE slug='lake-cruise' RETURNING id INTO draft;
  IF NOT FOUND THEN RAISE EXCEPTION 'Public seed required'; END IF;
  UPDATE catalog_packages SET status='draft' WHERE slug='lake-cruise';
  IF EXISTS (SELECT place FROM public_catalog WHERE slug='lake-cruise') THEN
    RAISE EXCEPTION 'Hidden trip can be attached';
  END IF;
  IF NOT EXISTS (SELECT FROM trip_plans p LEFT JOIN public_catalog c ON p.package_slug=c.slug
    WHERE p.id=draft AND c.slug IS NULL AND c.price IS NULL) THEN
    RAISE EXCEPTION 'Expected retained draft without catalogue data';
  END IF;
END $$;
ROLLBACK;
