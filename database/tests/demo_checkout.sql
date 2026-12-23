-- Run as migration owner in the disposable seeded database.
BEGIN;
DO $$
DECLARE
  customer uuid := gen_random_uuid();
  plan_id uuid;
  original text;
BEGIN
  INSERT INTO users(id,email,display_name,password_hash)
    VALUES (customer,customer::text || '@example.invalid','Sandbox test','disabled');
  INSERT INTO trip_plans(user_id,package_slug,destination,start_date,travelers,stay,meals,transport)
    VALUES (customer,'lake-cruise','Alappuzha',current_date+3,2,'Flexible','Flexible','Flexible')
    RETURNING id INTO plan_id;
  SELECT revision INTO STRICT original FROM demo_checkout WHERE draft=plan_id;
  UPDATE catalog_packages SET price_inr=price_inr+1 WHERE slug='lake-cruise';
  IF NOT EXISTS (SELECT FROM demo_checkout WHERE draft=plan_id AND revision<>original)
    THEN RAISE EXCEPTION 'Price change ignored'; END IF;
  UPDATE trip_plans SET start_date=(now() AT TIME ZONE 'Asia/Kolkata')::date WHERE id=plan_id;
  IF EXISTS (SELECT FROM demo_checkout WHERE draft=plan_id)
    THEN RAISE EXCEPTION 'Stale date accepted'; END IF;
  UPDATE trip_plans SET start_date=current_date+3 WHERE id=plan_id;
  UPDATE catalog_packages SET status='draft' WHERE slug='lake-cruise';
  IF EXISTS (SELECT FROM demo_checkout WHERE draft=plan_id)
    THEN RAISE EXCEPTION 'Unpublished package accepted'; END IF;
END $$;
ROLLBACK;
