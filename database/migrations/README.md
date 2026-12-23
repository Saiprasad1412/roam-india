# Local PostgreSQL only

Use a fresh loopback PostgreSQL instance with SCRAM and data, temp and logs inside D:\TravelMarketplace\.tmp. No service is installed. Use workspace Node/npm with TEMP, TMP, npm_config_cache and caches under this checkout, NEXT_TELEMETRY_DISABLED=1.

In psql as local provisioner:

```sql
CREATE ROLE travel_owner LOGIN;
CREATE ROLE travel_app LOGIN;
\password travel_owner
\password travel_app
CREATE DATABASE travel_local OWNER travel_owner;
\connect travel_local
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
```

Copy apps/api/.env.example to apps/api/.env. Set DATABASE_URL to postgresql://travel_owner:<encoded-password>@127.0.0.1:5432/travel_local using a percent-encoded password. Never commit credentials. Run npm run migrate -w @travel/api twice from root. Numbered migrations run transactionally under an advisory lock and record checksums. Add new files for changes. As owner in travel_local grant:

```sql
GRANT USAGE ON SCHEMA public TO travel_app;
GRANT SELECT ON schema_versions, users, sessions TO travel_app;
GRANT INSERT (id,email,display_name,password_hash,google_subject), UPDATE (display_name) ON users TO travel_app;
GRANT INSERT (token_hash,user_id,expires_at), UPDATE (revoked_at) ON sessions TO travel_app;
GRANT INSERT (actor_id,action) ON audit_events TO travel_app;
```

Switch DATABASE_URL to travel_app credentials. Set WEB_ORIGIN=http://127.0.0.1:3000 and PORT=4000. Run npm run dev:api and npm run dev -w @travel/web -- --hostname 127.0.0.1 separately. Check http://127.0.0.1:4000/ready and visit http://127.0.0.1:3000. Use test credentials only. No application accounts are seeded.

Existing installations must apply 002 and the incremental grant in docs/GOOGLE_SIGN_IN.md. Use its port 3100 instructions for Google.

## 003 · local demo catalogue
Use the migration owner in the existing disposable travel_local database. Run npm run migrate -w @travel/api twice. Then from the repository root in psql as the owner:

    \set ON_ERROR_STOP on
    \i database/seeds/catalog.sql
    \i database/seeds/catalog.sql
    \i database/tests/catalog_visibility.sql
    GRANT SELECT ON public_catalog TO travel_app;

Use the actual restricted role name. Grant no base catalogue table access or write privileges. The owner-run seed ignores existing slugs, including drafts, and never republishes changes. The owner-only visibility checks roll back. Restore the runtime connection before starting Express or running integration tests. Readiness requires migration 003. An unseeded catalogue returns no packages.
