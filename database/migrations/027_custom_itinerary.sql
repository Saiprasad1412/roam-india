-- Private custom draft only. No provider quote, booking or live inventory.
ALTER TABLE trip_plans ADD COLUMN custom_days integer CHECK(custom_days BETWEEN 1 AND 14),
 ADD COLUMN custom_stops text[] NOT NULL DEFAULT '{}';
ALTER TABLE trip_plans ADD CONSTRAINT custom_route CHECK
(custom_days IS NULL AND cardinality(custom_stops)=0 OR
(package_slug IS NULL AND tier IS NULL AND custom_days IS NOT NULL AND cardinality(custom_stops) BETWEEN 1 AND 12));
