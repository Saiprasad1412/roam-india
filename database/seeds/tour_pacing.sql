-- Backfill policy only where absent; preserve admin edits and historical snapshots.
UPDATE catalog_packages SET tiers=jsonb_set(tiers,'{Essential,pace}',to_jsonb('Scheduled group visit slots and agreed vehicle return times; shared itinerary stays on schedule.'::text))
WHERE tiers ? 'Essential' AND NOT (tiers->'Essential' ? 'pace');
UPDATE catalog_packages SET tiers=jsonb_set(tiers,'{Comfort,pace}',to_jsonb('Scheduled core route with modest free-time buffers; return at the agreed time to avoid missing stops.'::text))
WHERE tiers ? 'Comfort' AND NOT (tiers->'Comfort' ? 'pace');
UPDATE catalog_packages SET tiers=jsonb_set(tiers,'{Luxury,pace}',to_jsonb('Flexible pacing within the fixed route and day duration; spend longer at selected stops with private vehicle subject to access, opening hours, driving limits and prior agreement.'::text))
WHERE tiers ? 'Luxury' AND NOT (tiers->'Luxury' ? 'pace');
