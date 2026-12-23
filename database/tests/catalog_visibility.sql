-- Owner-only visibility assertions on a disposable seeded database.
BEGIN;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM public_catalog WHERE slug='lake-cruise') THEN
    RAISE EXCEPTION 'Seed required';
  END IF;
  UPDATE catalog_packages SET status='draft' WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM public_catalog WHERE slug='lake-cruise') THEN
    RAISE EXCEPTION 'Draft exposed';
  END IF;
  UPDATE catalog_packages SET status='published',is_public=false WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM public_catalog WHERE slug='lake-cruise') THEN
    RAISE EXCEPTION 'Private package exposed';
  END IF;
  UPDATE catalog_destinations SET is_public=false WHERE slug='araku';
  IF EXISTS (SELECT FROM public_catalog WHERE destination='araku') THEN
    RAISE EXCEPTION 'Private destination exposed';
  END IF;
  UPDATE catalog_operators SET is_public=false WHERE slug='demo';
  IF EXISTS (SELECT FROM public_catalog WHERE slug='old-city') THEN
    RAISE EXCEPTION 'Private operator exposed';
  END IF;
END $$;
ROLLBACK;
