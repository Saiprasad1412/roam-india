-- Disposable owner session. No usable login or bearer token.
BEGIN;
DO $$
DECLARE
  a uuid := gen_random_uuid();
  b uuid := gen_random_uuid();
  ha bytea := sha256(uuid_send(gen_random_uuid()));
  hb bytea := sha256(uuid_send(gen_random_uuid()));
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role)
    SELECT uid,uid::text||'@example.invalid','Fixture','unusable','partner'
    FROM unnest(ARRAY[a,b]) AS u(uid);
  INSERT INTO sessions(token_hash,user_id,expires_at)
    VALUES (ha,a,now()+interval '1 hour'),(hb,b,now()+interval '1 hour');
  PERFORM set_config('travel.proposal_actor',a::text,true);
  PERFORM set_config('travel.proposal_session',encode(ha,'hex'),true);
  PERFORM set_config('travel.test_b',b::text,true);
  PERFORM set_config('travel.test_hash_b',encode(hb,'hex'),true);
  PERFORM set_config('travel.test_catalog',(SELECT jsonb_agg(to_jsonb(c) ORDER BY slug)::text FROM public_catalog c),true);
END $$;

\if :{?runtime_role}
SET LOCAL ROLE :"runtime_role";
DO $$
BEGIN
  IF NOT row_security_active('partner_proposals') OR has_column_privilege('partner_proposals','owner_id','UPDATE')
    OR has_table_privilege('partner_proposals','DELETE') THEN RAISE EXCEPTION 'Unsafe runtime role'; END IF;
END $$;
\endif

DO $$
DECLARE
  a uuid := current_setting('travel.proposal_actor')::uuid;
  target uuid;
BEGIN
  INSERT INTO partner_proposals(owner_id,title,destination,region,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide)
    VALUES (a,'Imaginary tour','Araku','Andhra Pradesh',3,9000,'Vizag','Hike','Taxes','Hotel','Breakfast','Jeep','Local guide')
    RETURNING id INTO target;
  UPDATE partner_proposals SET title='Demo walk' WHERE id=target AND revision=1;
  UPDATE partner_proposals SET status='submitted' WHERE id=target AND revision=2;
  IF NOT EXISTS(SELECT FROM partner_proposals WHERE id=target AND revision=3 AND demo AND status='submitted')
    THEN RAISE EXCEPTION 'Submission failed'; END IF;
  BEGIN
    UPDATE partner_proposals SET title='Edited after submission' WHERE id=target;
    RAISE EXCEPTION 'Submitted edit allowed' USING ERRCODE='23514';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  UPDATE partner_proposals SET status='withdrawn' WHERE id=target;
  UPDATE partner_proposals SET status='draft' WHERE id=target;
  IF NOT EXISTS(SELECT FROM partner_proposals WHERE id=target AND revision=5 AND status='draft')
    THEN RAISE EXCEPTION 'Reopen failed'; END IF;
  IF row_security_active('partner_proposals') THEN
    PERFORM set_config('travel.proposal_session',current_setting('travel.test_hash_b'),true);
    IF EXISTS(SELECT FROM partner_proposals WHERE id=target) THEN RAISE EXCEPTION 'Wrong session allowed'; END IF;
    PERFORM set_config('travel.proposal_actor',current_setting('travel.test_b'),true);
    IF EXISTS(SELECT FROM partner_proposals WHERE id=target) THEN RAISE EXCEPTION 'Cross-owner read'; END IF;
    UPDATE partner_proposals SET status='submitted' WHERE id=target;
    IF FOUND THEN RAISE EXCEPTION 'Cross-owner mutation'; END IF;
  END IF;
  IF (SELECT jsonb_agg(to_jsonb(c) ORDER BY slug)::text FROM public_catalog c)
     IS DISTINCT FROM current_setting('travel.test_catalog') THEN RAISE EXCEPTION 'Catalogue changed'; END IF;
END $$;
ROLLBACK;
