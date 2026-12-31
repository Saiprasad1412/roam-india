-- Enforce the user's revised policy on new/updated requests; historical requests remain intact.
ALTER TABLE trip_plans ADD CONSTRAINT door_only_private_tiers CHECK(start_mode IS DISTINCT FROM 'door' OR tier IN('Comfort','Luxury')) NOT VALID;
ALTER TABLE trip_plans ADD CONSTRAINT private_tiers_require_door CHECK(tier NOT IN('Comfort','Luxury') OR coalesce(start_mode,'meetup')='door' AND origin_city IS NOT NULL AND transfer_band IS NOT NULL) NOT VALID;
