BEGIN;
DO $$
BEGIN
  IF current_database()<>'travel_local' OR (SELECT count(*) FROM public_services)<>12 THEN
    RAISE EXCEPTION 'Expected disposable seeded travel_local';
  END IF;
  UPDATE catalog_services SET active=false WHERE slug='araku-hotels';
  UPDATE catalog_services SET is_public=false WHERE slug='araku-guides';
  IF (SELECT count(*) FROM public_services WHERE destination='araku')<>2 THEN
    RAISE EXCEPTION 'Hidden service exposed';
  END IF;
  UPDATE catalog_destinations SET is_public=false WHERE slug='araku';
  IF EXISTS(SELECT FROM public_services WHERE destination='araku') THEN
    RAISE EXCEPTION 'Private destination exposed';
  END IF;
  UPDATE catalog_operators SET is_public=false WHERE slug='demo';
  IF EXISTS(SELECT FROM public_services) THEN RAISE EXCEPTION 'Private operator exposed'; END IF;
END $$;
ROLLBACK;
