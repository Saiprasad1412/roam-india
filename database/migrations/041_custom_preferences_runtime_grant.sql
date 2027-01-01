-- Extend the existing owner-scoped trip plan policy to the newly added field.
-- Fresh hosted bootstrap creates runtime roles after migrations and applies the same grant there.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='travel_app') THEN
    GRANT SELECT(custom_preferences), INSERT(custom_preferences), UPDATE(custom_preferences) ON trip_plans TO travel_app;
  END IF;
END $$;
