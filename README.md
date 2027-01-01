# Roam India

Roam India is a South India travel-planning marketplace demonstration. It supports curated multi-stop packages with Essential, Comfort and Luxury tiers; fictional shared group departures; modular custom trips; public destination and service guides; private accounts, trip drafts, wishlists, travel collections and planning circles; and role-specific staff and partner workspaces.

All prices and inventory are illustrative. No actual tour, payment, refund, supplier booking or external notification is created by this preview. Telugu interface support is a partial, manually translated preview; published catalogue, provider details and some record text remain in English.

## Local development

1. Install the project's existing dependencies with `npm ci` in the repository. No separate paid services are required for local review.
2. Use a dedicated, loopback-only PostgreSQL database named `travel_local` with separate owner and restricted runtime roles. The database may use a non-default loopback port. See [database migration guidance](database/migrations/README.md). Do not reset an existing database or reseed over user records.
3. Copy the sample environment file locally and supply the actual runtime database URL and exact web origin. Never commit credentials, exported databases or provider secrets. Original database records should not be uploaded to a hosted demo.
4. Apply numbered migrations with the database owner, then run the runtime API and web separately. Default local API port is 4000 and web port is 3000; the API must bind only to loopback.

```sh
npm run migrate --workspace @travel/api
npm run dev:api
npm run dev:web
```

Use the owner connection only for migrations; the runtime process must use restricted credentials. Confirm `GET /ready` returns HTTP 200 rather than treating process startup or a basic health response as database readiness.

## Local review builds

The existing review can keep running while a separate production candidate is built with `TRAVEL_BUILD_DIR`. Set an explicit `TRAVEL_LOCAL_API_PORT=4001` or `4002` only for isolated local review; hosted mode always uses its own co-located port 4000 API. Match the API's `WEB_ORIGIN` to the exact review browser origin and port for secure authenticated actions. Do not reuse a hosted service or another project's database. Starting a second candidate never requires a database reset.

## Verification

```sh
npm run typecheck
npm test
npm run build
```

The standard API suite intentionally skips database-mutating integration fixtures unless explicitly enabled. Restricted database regression scripts under `database/tests` use synthetic local records and rollback transactions. Do not run these against hosted or real customer databases. Browser QA should use disposable synthetic accounts in an isolated origin and clean only their exact records.

## Structure

- `apps/web`: Next.js App Router, TypeScript, Tailwind CSS and responsive customer/staff interfaces.
- `apps/api`: Express TypeScript API with customer sessions, scoped roles, catalogue, planning and demo booking logic.
- `contracts`: shared typed response and request contracts.
- `database`: checksummed additive PostgreSQL migrations, demo seeds and restricted rollback tests.
- `docs`: feature decisions, pricing/photo attribution, setup and [review checklist](docs/IMPROVEMENT_CHECKLIST.md).

Hosted deployment and live supplier/payment/authentication configuration require separate review. Demo credentials, local test accounts and original database records must never be published.
