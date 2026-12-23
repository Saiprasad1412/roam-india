-- Owner-only rollback fixture. Neither synthetic identity has a usable credential.
BEGIN;
DO $$
DECLARE
  staff uuid := gen_random_uuid();
  applicant uuid := gen_random_uuid();
  target uuid;
  fake_hash bytea := sha256(uuid_send(gen_random_uuid()));
  outcome text;
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role) VALUES
    (staff,staff::text||'@example.invalid','Fixture','unusable','admin'),
    (applicant,applicant::text||'@example.invalid','Fixture','unusable','customer');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(fake_hash,staff,now()+interval '1 hour');
  INSERT INTO partner_applications(user_id,organization,region,services,profile)
    VALUES(applicant,'Demo hills','Kerala',ARRAY['Guide'],'Fictional walking tours') RETURNING id INTO target;
  PERFORM set_config('travel.review_actor',staff::text,true);
  PERFORM set_config('travel.review_session',encode(fake_hash,'hex'),true);
  IF EXISTS(SELECT FROM submitted_profiles(target)) OR record_demo_review(target,1,'request_revisions')
    THEN RAISE EXCEPTION 'Draft exposed'; END IF;
  UPDATE partner_applications SET status='submitted' WHERE id=target;
  PERFORM set_config('travel.review_actor',applicant::text,true);
  IF EXISTS(SELECT FROM submitted_profiles(target)) OR record_demo_review(target,2,'request_revisions')
    THEN RAISE EXCEPTION 'Wrong actor accepted'; END IF;
  PERFORM set_config('travel.review_actor',staff::text,true);
  IF NOT record_demo_review(target,2,'request_revisions') THEN RAISE EXCEPTION 'First review failed'; END IF;
  IF record_demo_review(target,2,'simulated_declined') THEN RAISE EXCEPTION 'Duplicate accepted'; END IF;
  SELECT decision INTO STRICT outcome FROM submitted_profiles(target);
  IF outcome IS DISTINCT FROM 'request_revisions' THEN RAISE EXCEPTION 'Decision missing'; END IF;
  BEGIN
    DELETE FROM partner_reviews WHERE application_id=target;
    RAISE EXCEPTION 'History deleted' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  UPDATE partner_applications SET status='withdrawn' WHERE id=target;
  IF EXISTS(SELECT FROM submitted_profiles(target)) OR record_demo_review(target,3,'simulated_accepted')
    THEN RAISE EXCEPTION 'Withdrawal ignored'; END IF;
  UPDATE partner_applications SET status='draft' WHERE id=target;
  UPDATE partner_applications SET status='submitted' WHERE id=target;
  SELECT decision INTO STRICT outcome FROM submitted_profiles(target);
  IF outcome IS NOT NULL OR record_demo_review(target,2,'simulated_accepted')
    THEN RAISE EXCEPTION 'Stale decision applied'; END IF;
  IF NOT record_demo_review(target,5,'simulated_accepted') THEN RAISE EXCEPTION 'New review failed'; END IF;
  IF (SELECT count(*) FROM partner_reviews WHERE application_id=target AND actor_id=staff)<>2
    OR (SELECT count(*) FROM audit_events WHERE actor_id=staff AND action IN
      ('demo_partner_review_request_revisions','demo_partner_review_simulated_accepted'))<>2
    OR NOT EXISTS(SELECT FROM users WHERE id=applicant AND role='customer')
    THEN RAISE EXCEPTION 'History, audit or role changed unexpectedly'; END IF;
  UPDATE sessions SET revoked_at=now() WHERE user_id=staff;
  IF EXISTS(SELECT FROM submitted_profiles(target)) THEN RAISE EXCEPTION 'Revoked session accepted'; END IF;
  PERFORM set_config('travel.customer_id',applicant::text,true);
  PERFORM set_config('travel.test_application',target::text,true);
END $$;

-- Optional only when the executing owner already has SET ROLE authority.
\if :{?runtime_role}
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  target uuid := current_setting('travel.test_application')::uuid;
BEGIN
  IF NOT row_security_active('partner_reviews') OR has_column_privilege('partner_reviews','actor_id','SELECT')
    OR has_table_privilege('partner_reviews','UPDATE,DELETE')
    THEN RAISE EXCEPTION 'Unsafe test role'; END IF;
  IF (SELECT count(application_id) FROM partner_reviews WHERE application_id=target)<>1
    OR NOT EXISTS(SELECT FROM partner_reviews WHERE application_id=target AND reviewed_revision=5 AND decision='simulated_accepted')
    THEN RAISE EXCEPTION 'Incorrect customer projection'; END IF;
  PERFORM set_config('travel.customer_id',gen_random_uuid()::text,true);
  IF EXISTS(SELECT FROM partner_reviews WHERE application_id=target)
    THEN RAISE EXCEPTION 'Other customer read a review'; END IF;
END $$;
\endif
ROLLBACK;
