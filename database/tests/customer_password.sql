-- Disposable synthetic identities only. No usable password, bearer token or Google access.
BEGIN;
DO $$
DECLARE
  a uuid:=gen_random_uuid();
  g uuid:=gen_random_uuid();
  session_a bytea:=sha256(uuid_send(gen_random_uuid()));
  session_g bytea:=sha256(uuid_send(gen_random_uuid()));
  expired bytea:=sha256(uuid_send(gen_random_uuid()));
BEGIN
  IF current_database()<>'travel_local' THEN RAISE EXCEPTION 'Expected travel_local'; END IF;
  INSERT INTO users(id,email,display_name,password_hash)
    VALUES(a,a::text||'@example.invalid','Fixture','s1:'||repeat('a',32)||':'||repeat('b',128));
  INSERT INTO users(id,email,display_name,google_subject)
    VALUES(g,g::text||'@example.invalid','Fixture',g::text);
  INSERT INTO sessions(token_hash,user_id,created_at,expires_at) VALUES
    (session_a,a,now(),now()+interval '1 hour'),
    (sha256(uuid_send(gen_random_uuid())),a,now(),now()+interval '2 hours'),
    (expired,a,now()-interval '2 hours',now()-interval '1 hour'),
    (session_g,g,now(),now()+interval '1 hour');
  PERFORM set_config('travel.fixture_a',a::text,true);
  PERFORM set_config('travel.fixture_g',g::text,true);
  PERFORM set_config('travel.fixture_sa',encode(session_a,'hex'),true);
  PERFORM set_config('travel.fixture_sg',encode(session_g,'hex'),true);
  PERFORM set_config('travel.fixture_expired',encode(expired,'hex'),true);
END $$;
SET LOCAL ROLE :"runtime_role";
DO $$
DECLARE
  a uuid:=current_setting('travel.fixture_a')::uuid;
  g uuid:=current_setting('travel.fixture_g')::uuid;
  sa bytea:=decode(current_setting('travel.fixture_sa'),'hex');
  sg bytea:=decode(current_setting('travel.fixture_sg'),'hex');
  expired bytea:=decode(current_setting('travel.fixture_expired'),'hex');
  rotated bytea:=sha256(uuid_send(gen_random_uuid()));
  previous text:='s1:'||repeat('a',32)||':'||repeat('b',128);
  replacement text:='s1:'||repeat('c',32)||':'||repeat('d',128);
BEGIN
  IF has_column_privilege('users','password_hash','UPDATE') THEN RAISE EXCEPTION 'Direct mutation grant'; END IF;
  IF change_customer_password(g,sg,previous,replacement,rotated)
    OR change_customer_password(a,sg,previous,replacement,rotated)
    OR change_customer_password(a,expired,previous,replacement,rotated)
    OR change_customer_password(a,sa,replacement,previous,rotated)
    OR change_customer_password(a,sa,previous,'invalid',rotated)
    THEN RAISE EXCEPTION 'Invalid change accepted'; END IF;
  -- Force token collision after update and verify subtransaction rollback.
  BEGIN
    PERFORM change_customer_password(a,sa,previous,replacement,sg);
    RAISE EXCEPTION 'Expected collision';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  IF NOT change_customer_password(a,sa,previous,replacement,rotated) THEN RAISE EXCEPTION 'Valid change denied'; END IF;
  IF change_customer_password(a,sa,replacement,previous,sha256(uuid_send(gen_random_uuid())))
    OR change_customer_password(a,rotated,previous,replacement,sha256(uuid_send(gen_random_uuid())))
    THEN RAISE EXCEPTION 'Replay'; END IF;
  IF (SELECT count(*) FROM sessions WHERE user_id=a AND revoked_at IS NULL)<>1
    OR NOT EXISTS(SELECT FROM sessions WHERE token_hash=rotated AND user_id=a AND expires_at=now()+interval '1 hour')
    OR NOT EXISTS(SELECT FROM sessions WHERE token_hash=sg AND user_id=g AND revoked_at IS NULL)
    OR NOT EXISTS(SELECT FROM users WHERE id=g AND password_hash IS NULL)
    THEN RAISE EXCEPTION 'Session or identity mismatch'; END IF;
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT count(*) FROM audit_events WHERE actor_id=current_setting('travel.fixture_a')::uuid
    AND action='customer_password_changed')<>1 THEN RAISE EXCEPTION 'Audit mismatch'; END IF;
END $$;
ROLLBACK;
