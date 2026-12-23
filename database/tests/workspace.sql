-- Owner-only, single transaction on disposable travel_local. No usable password or token.
BEGIN;
DO $$
DECLARE
  fixture uuid := gen_random_uuid();
  key1 bytea := sha256(uuid_send(gen_random_uuid()));
  key2 bytea := sha256(uuid_send(gen_random_uuid()));
  key3 bytea := sha256(uuid_send(gen_random_uuid()));
BEGIN
  IF current_database() <> 'travel_local' THEN RAISE EXCEPTION 'Unexpected database'; END IF;
  INSERT INTO users(id,email,display_name,password_hash,role)
    VALUES (fixture,fixture::text||'@example.invalid','Transient fixture','unusable','partner');
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES
    (key1,fixture,now()+interval '1 hour'),(key2,fixture,now()+interval '2 hours');
  UPDATE users SET display_name='Renamed' WHERE id=fixture;
  IF EXISTS (SELECT FROM sessions WHERE user_id=fixture AND revoked_at IS NOT NULL)
    THEN RAISE EXCEPTION 'Name edit revoked a session'; END IF;
  UPDATE users SET role='ops' WHERE id=fixture;
  UPDATE users SET role='partner' WHERE id=fixture;
  IF (SELECT count(*) FROM sessions WHERE user_id=fixture AND revoked_at IS NOT NULL)<>2
    THEN RAISE EXCEPTION 'Role change did not revoke both sessions'; END IF;
  INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (key3,fixture,now()+interval '1 hour');
  UPDATE users SET disabled_at=now() WHERE id=fixture;
  UPDATE users SET disabled_at=NULL WHERE id=fixture;
  IF EXISTS (SELECT FROM sessions WHERE user_id=fixture AND revoked_at IS NULL)
    THEN RAISE EXCEPTION 'Re-enabled user retained a session'; END IF;
END $$;
ROLLBACK;
