-- Express verifies scrypt outside the transaction. Lock and compare again before changing anything.
CREATE FUNCTION change_customer_password(actor uuid, current_token bytea, expected_hash text,
  replacement_hash text, rotated_token bytea) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE deadline timestamptz;
BEGIN
  IF expected_hash IS NULL OR replacement_hash IS NULL OR rotated_token IS NULL
    OR replacement_hash !~ '^s1:[0-9a-f]{32}:[0-9a-f]{128}$'
    OR expected_hash !~ '^s1:[0-9a-f]{32}:[0-9a-f]{128}$'
    OR split_part(expected_hash,':',2)=split_part(replacement_hash,':',2)
    OR octet_length(rotated_token)<>32 OR current_token=rotated_token THEN RETURN false; END IF;
  PERFORM 1 FROM public.users WHERE id=actor AND role='customer' AND disabled_at IS NULL
    AND google_subject IS NULL AND password_hash=expected_hash FOR UPDATE;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT expires_at INTO deadline FROM public.sessions WHERE user_id=actor AND token_hash=current_token
    AND revoked_at IS NULL FOR UPDATE;
  IF NOT FOUND OR deadline<=clock_timestamp() THEN RETURN false; END IF;

  UPDATE public.users SET password_hash=replacement_hash WHERE id=actor;
  UPDATE public.sessions SET revoked_at=clock_timestamp() WHERE user_id=actor AND revoked_at IS NULL;
  INSERT INTO public.sessions(token_hash,user_id,expires_at) VALUES(rotated_token,actor,deadline);
  INSERT INTO public.audit_events(actor_id,action) VALUES(actor,'customer_password_changed');
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION change_customer_password(uuid,bytea,text,text,bytea) FROM PUBLIC;
