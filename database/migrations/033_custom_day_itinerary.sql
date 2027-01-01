-- Optional per-day notes for a private custom trip draft. Historic drafts and fixed package snapshots remain unchanged.
ALTER TABLE trip_plans ADD COLUMN custom_itinerary jsonb;
ALTER TABLE trip_plans ADD CONSTRAINT custom_day_itinerary CHECK (
  custom_itinerary IS NULL OR
  CASE WHEN jsonb_typeof(custom_itinerary)='array' THEN
    package_slug IS NULL AND tier IS NULL AND custom_days IS NOT NULL
    AND jsonb_array_length(custom_itinerary)=custom_days
  ELSE false END
);
