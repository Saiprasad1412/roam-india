INSERT INTO demo_departures(slug,departure,capacity,active,is_public,group_batch,group_price,group_cutoff)
SELECT c.slug,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+n.days,12,true,true,true,c.price,(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date+n.days-2
FROM public_catalog c CROSS JOIN (VALUES (21),(35)) n(days)
WHERE c.slug LIKE 'south-%' AND NOT EXISTS (SELECT FROM demo_departures d WHERE d.slug=c.slug AND d.group_batch AND d.departure>(statement_timestamp() AT TIME ZONE 'Asia/Kolkata')::date)
ON CONFLICT DO NOTHING;
