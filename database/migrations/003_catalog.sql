CREATE TABLE catalog_destinations (
  slug text PRIMARY KEY,
  region text NOT NULL CHECK (region IN ('Kerala','Andhra Pradesh','Telangana')),
  place text NOT NULL,
  aliases text NOT NULL,
  is_public boolean NOT NULL DEFAULT false
);
CREATE TABLE catalog_operators (
  slug text PRIMARY KEY,
  label text NOT NULL,
  is_public boolean NOT NULL DEFAULT false
);
CREATE TABLE catalog_packages (
  slug text PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND length(slug)<=80),
  destination text NOT NULL REFERENCES catalog_destinations,
  operator_slug text NOT NULL REFERENCES catalog_operators,
  title text NOT NULL,
  days integer NOT NULL CHECK (days BETWEEN 1 AND 365),
  price_inr integer NOT NULL CHECK (price_inr > 0),
  pickup text NOT NULL,
  inclusions text NOT NULL,
  exclusions text NOT NULL,
  stay text NOT NULL,
  meals text NOT NULL,
  transport text NOT NULL,
  guide text NOT NULL,
  position_no integer NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  is_public boolean NOT NULL DEFAULT false,
  demo boolean NOT NULL DEFAULT true CHECK (demo)
);

CREATE VIEW public_catalog WITH (security_barrier=true) AS
SELECT p.slug AS id, p.slug, p.title, p.days, p.price_inr AS price, 'INR'::text AS currency,
       p.pickup, p.inclusions AS includes, p.exclusions, p.stay, p.meals, p.transport, p.guide,
       p.demo, p.position_no, d.region, d.place, d.aliases, d.slug AS destination, o.label AS operator_name
FROM catalog_packages p
JOIN catalog_destinations d ON d.slug=p.destination
JOIN catalog_operators o ON o.slug=p.operator_slug
WHERE p.status='published' AND p.is_public AND d.is_public AND o.is_public AND p.demo;

REVOKE ALL ON catalog_packages, catalog_destinations, catalog_operators, public_catalog FROM PUBLIC;
