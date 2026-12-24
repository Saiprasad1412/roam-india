CREATE TABLE catalog_services (
  slug text PRIMARY KEY CHECK (length(slug)<=80 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  destination text NOT NULL REFERENCES catalog_destinations,
  operator_slug text NOT NULL REFERENCES catalog_operators,
  kind text NOT NULL CHECK (kind IN ('hotels','restaurants','transport','guides')),
  label text NOT NULL,
  locality text NOT NULL,
  summary text NOT NULL,
  price integer NOT NULL CHECK (price>0),
  inclusions text NOT NULL,
  exclusions text NOT NULL,
  demo boolean NOT NULL DEFAULT true CHECK (demo),
  active boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT false
);

CREATE VIEW public_services WITH (security_barrier=true) AS
SELECT s.slug,s.destination,d.place,d.region,s.kind,s.label,s.locality,s.summary,s.price,
  'INR'::text AS currency,
  CASE s.kind WHEN 'hotels' THEN 'room per night' WHEN 'restaurants' THEN 'meal per person'
    WHEN 'transport' THEN 'transfer per vehicle' WHEN 'guides' THEN 'guide per session' END AS unit,
  s.inclusions,s.exclusions,s.demo,o.label AS provider
FROM catalog_services s
JOIN catalog_destinations d ON d.slug=s.destination
JOIN catalog_operators o ON o.slug=s.operator_slug
WHERE s.demo AND s.active AND s.is_public AND d.is_public AND o.is_public;

REVOKE ALL ON catalog_services,public_services FROM PUBLIC;
