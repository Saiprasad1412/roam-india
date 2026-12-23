-- Run as owner on the seeded disposable database.
BEGIN;
DO $$
DECLARE
  customer uuid := gen_random_uuid();
BEGIN
  INSERT INTO users(id,email,display_name,password_hash)
    VALUES (customer,customer::text || '@example.invalid','Visibility test','disabled');
  INSERT INTO customer_wishlist(user_id,package_slug)
    SELECT customer,slug FROM public_catalog WHERE slug='lake-cruise';
  IF NOT FOUND THEN RAISE EXCEPTION 'Public seed missing'; END IF;
  UPDATE catalog_packages SET status='draft' WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM customer_wishlist w JOIN public_catalog c ON c.slug=w.package_slug
             WHERE w.user_id=customer) THEN RAISE EXCEPTION 'Draft exposed'; END IF;
  INSERT INTO customer_wishlist(user_id,package_slug)
    SELECT customer,slug FROM public_catalog WHERE slug='lake-cruise';
  IF FOUND THEN RAISE EXCEPTION 'Draft save permitted'; END IF;
  DELETE FROM catalog_packages WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM customer_wishlist WHERE user_id=customer) THEN
    RAISE EXCEPTION 'Cascade failed';
  END IF;
END $$;
ROLLBACK;
