CREATE TABLE customer_wishlist (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  package_slug text NOT NULL REFERENCES catalog_packages(slug) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, package_slug)
);
CREATE INDEX wishlist_package ON customer_wishlist(package_slug);
REVOKE ALL ON customer_wishlist FROM PUBLIC;
ALTER TABLE customer_wishlist ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_wishlist ON customer_wishlist
  USING (user_id = nullif(current_setting('travel.customer_id', true), '')::uuid)
  WITH CHECK (user_id = nullif(current_setting('travel.customer_id', true), '')::uuid);
