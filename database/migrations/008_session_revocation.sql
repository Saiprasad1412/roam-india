-- An old cookie must not inherit a new role, even after a change back.
CREATE FUNCTION revoke_identity_sessions() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog AS $$
BEGIN
  UPDATE public.sessions SET revoked_at=clock_timestamp()
    WHERE user_id=NEW.id AND revoked_at IS NULL;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION revoke_identity_sessions() FROM PUBLIC;
CREATE TRIGGER invalidate_identity_sessions
AFTER UPDATE OF role, disabled_at ON users
FOR EACH ROW WHEN (OLD.role IS DISTINCT FROM NEW.role OR OLD.disabled_at IS DISTINCT FROM NEW.disabled_at)
EXECUTE FUNCTION revoke_identity_sessions();
