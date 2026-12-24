INSERT INTO demo_departures(slug,departure,capacity,active,is_public)
SELECT c.slug,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+n.days,12,true,true
FROM public_catalog c CROSS JOIN (VALUES (14),(28),(42)) n(days)
WHERE c.demo AND NOT EXISTS (SELECT FROM demo_departures d WHERE d.slug=c.slug
  AND d.departure>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date)
ON CONFLICT DO NOTHING;
