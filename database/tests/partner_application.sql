-- Run as migration owner on disposable travel_local only.
BEGIN;
DO $$
DECLARE
  fixture uuid := gen_random_uuid();
BEGIN
  INSERT INTO users(id,email,display_name,password_hash)
    VALUES (fixture,fixture::text||'@example.invalid','Demo applicant','unusable');
  INSERT INTO partner_applications(user_id,organization,region,services,profile)
    VALUES (fixture,'Fictional Hills','Kerala',ARRAY['Guide'],'Fictional hiking tours');
  BEGIN
    UPDATE partner_applications SET status='withdrawn' WHERE user_id=fixture;
    RAISE EXCEPTION 'Skipped submission' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  UPDATE partner_applications SET status='submitted' WHERE user_id=fixture;
  BEGIN
    UPDATE partner_applications SET region='Telangana' WHERE user_id=fixture;
    RAISE EXCEPTION 'Edited submitted application' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  UPDATE partner_applications SET status='withdrawn' WHERE user_id=fixture;
  UPDATE partner_applications SET status='draft' WHERE user_id=fixture;
  IF NOT EXISTS (SELECT FROM partner_applications p JOIN users u ON p.user_id=u.id
    WHERE u.id=fixture AND u.role='customer' AND p.status='draft' AND p.revision=4)
    THEN RAISE EXCEPTION 'Unexpected revision or role'; END IF;
END $$;
ROLLBACK;
