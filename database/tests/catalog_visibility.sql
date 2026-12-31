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
  IF NOT EXISTS (SELECT destination FROM public_catalog WHERE destination='alappuzha'
    GROUP BY destination HAVING count(*)=1 AND min(price)=(SELECT price_inr FROM catalog_packages WHERE slug='canal-stay')) THEN
    RAISE EXCEPTION 'Draft affected destination summary';
  END IF;
  UPDATE catalog_packages SET status='published',is_public=false WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM public_catalog WHERE slug='lake-cruise') THEN
    RAISE EXCEPTION 'Private package exposed';
  END IF;
  -- Planner exact-day and inclusive per-person cap. A hidden bargain must not reappear.
  UPDATE catalog_packages SET is_public=false,price_inr=1 WHERE slug='coffee-walk';
  IF EXISTS(SELECT FROM public_catalog WHERE destination='araku' AND demo AND currency='INR'
    AND days=3 AND price<=9800) OR EXISTS(SELECT FROM public_departures WHERE slug='coffee-walk')
    THEN RAISE EXCEPTION 'Planner exposed a private package'; END IF;
  UPDATE catalog_packages SET is_public=true,price_inr=9800 WHERE slug='coffee-walk';
  UPDATE catalog_destinations SET is_public=false WHERE slug='araku';
  IF EXISTS (SELECT FROM public_catalog WHERE destination='araku') THEN
    RAISE EXCEPTION 'Private destination exposed';
  END IF;
  UPDATE catalog_operators SET is_public=false WHERE slug='demo';
  IF EXISTS (SELECT FROM public_catalog WHERE slug='old-city') THEN
    RAISE EXCEPTION 'Private operator exposed';
  END IF;
  IF EXISTS (SELECT destination FROM public_catalog GROUP BY destination) THEN
    RAISE EXCEPTION 'Expected empty demo destination index';
  END IF;
END $$;
ROLLBACK;
