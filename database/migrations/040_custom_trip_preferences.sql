-- Private custom planning preferences; no changes to old drafts or fixed-package bookings.
ALTER TABLE trip_plans ADD COLUMN custom_preferences jsonb;
ALTER TABLE trip_plans ADD CONSTRAINT custom_preferences_scope CHECK (
  custom_preferences IS NULL OR
  (jsonb_typeof(custom_preferences)='object' AND package_slug IS NULL AND tier IS NULL AND custom_days IS NOT NULL)
);
