\set ON_ERROR_STOP on
BEGIN;
DO $$
BEGIN
  IF current_database()<>'travel_drill_restore' THEN RAISE EXCEPTION 'Expected scratch restore'; END IF;
END $$;
SET LOCAL statement_timeout='5s';
ANALYZE catalog_packages, catalog_destinations, catalog_operators, catalog_services, demo_departures, demo_holds;
SET LOCAL ROLE :"runtime_role";

-- Representative bound values for the public listing SQL.
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
WITH filtered AS (
  SELECT * FROM public_catalog WHERE NOT EXISTS (
    SELECT FROM unnest(ARRAY['Araku']) w(term)
    WHERE strpos(lower(concat_ws(' ',region,place,aliases,title,pickup)),lower(w.term))=0
  )
), slice AS (
  SELECT * FROM filtered ORDER BY price,slug LIMIT 6 OFFSET 0
)
SELECT (SELECT count(*) FROM filtered),jsonb_agg(to_jsonb(slice)-'aliases'-'position_no' ORDER BY price,slug) FROM slice;

EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT destination,region,place,count(*),min(price) FROM public_catalog
GROUP BY destination,region,place ORDER BY min(position_no),destination LIMIT 13;

EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT * FROM public_services WHERE kind='hotels' AND destination='araku' ORDER BY kind,slug LIMIT 7;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT DISTINCT destination,place FROM public_services ORDER BY place,destination LIMIT 501;
EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, SUMMARY ON)
SELECT id,slug,date,remaining,demo FROM public_departures WHERE slug='lake-cruise' ORDER BY date LIMIT 60;
ROLLBACK;
