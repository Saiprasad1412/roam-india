ALTER TABLE users
  ADD COLUMN google_subject text UNIQUE CHECK (length(google_subject) BETWEEN 1 AND 255),
  ALTER COLUMN password_hash DROP NOT NULL,
  ADD CONSTRAINT one_identity CHECK (num_nonnulls(password_hash, google_subject) = 1);
