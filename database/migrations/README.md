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

## 004 · customer wishlist
On the disposable seeded travel_local database use the migration owner to run npm run migrate -w @travel/api twice. Readiness now requires 004. From the project root in psql as owner:

    \set ON_ERROR_STOP on
    \i database/tests/wishlist_visibility.sql
    GRANT SELECT, INSERT (user_id, package_slug), DELETE ON customer_wishlist TO travel_app;

Use the existing restricted runtime role name. Keep its previous public_catalog SELECT and audit INSERT permissions. Do not grant wishlist UPDATE, base catalogue access, ownership or BYPASSRLS. Use a non-superuser for runtime. The visibility script rolls back. Restore the restricted connection before starting the API or tests. With no customer context a runtime SELECT should see zero wishlist rows. The API sets travel.customer_id transaction-locally from the session after authorization. The policy supplements application checks and is not a boundary against direct access to runtime credentials.

## 005 · local planning only
On the disposable seeded travel_local database, run npm run migrate -w @travel/api twice as the existing migration owner. Readiness requires 005. In owner psql from repository root:

    \set ON_ERROR_STOP on
    \i database/tests/trip_visibility.sql
    GRANT SELECT, DELETE,
      INSERT (user_id, package_slug, destination, start_date, travelers, stay, meals, transport, notes),
      UPDATE (package_slug, destination, start_date, travelers, stay, meals, transport, notes, updated_at)
      ON trip_plans TO travel_app;

Use the actual restricted runtime role. Keep previous public_catalog SELECT, authentication and audit grants. Do not grant UPDATE on ownership or id, access to raw catalogue tables, table ownership, superuser or BYPASSRLS. The visibility test rolls back. Switch to runtime credentials before starting Express or running integration tests. The API sets travel.customer_id locally within the session transaction. Without this context the runtime role should see no plans.

## 006 · simulated booking history
Use the existing migration owner on the seeded disposable PostgreSQL 17 database. Run npm run migrate -w @travel/api twice. Readiness requires 006. In owner psql from the repository root:

    \set ON_ERROR_STOP on
    \i database/tests/demo_checkout.sql
    GRANT SELECT ON demo_checkout TO travel_app;
    GRANT SELECT,
      INSERT (user_id,request_key,draft,revision,slug,title,pickup,start_date,travelers,price),
      UPDATE (cancelled_at)
      ON demo_bookings TO travel_app;

Substitute the actual restricted runtime role. Retain its previous grants including trip_plans and public_catalog SELECT. The security-invoker view relies on trip RLS. Do not grant base catalogue access, history deletion, general update, ownership or BYPASSRLS. Outside customer context runtime should see no history or previews. The owner test rolls back its data changes. Switch back to runtime credentials for tests and Express.

## 007 · local customer support
On the disposable seeded database run npm run migrate -w @travel/api twice as the existing migration owner. Readiness requires 007. In psql from the project root as owner:

    \set ON_ERROR_STOP on
    \i database/tests/support.sql
    GRANT SELECT, INSERT (user_id,booking_id,category,subject),
      UPDATE (status,updated_at) ON support_tickets TO travel_app;
    GRANT SELECT, INSERT (user_id,ticket_id,message) ON support_messages TO travel_app;

Use the actual restricted runtime role. Keep earlier booking SELECT and audit INSERT. Do not grant table ownership, BYPASSRLS, DELETE, message UPDATE or creation of staff identities. The rollback fixture verifies the composite owner constraints and cascade as owner. Test RLS separately with the restricted role. With no transaction-local customer context both support tables should return zero rows. Switch to runtime credentials for Express and integration tests.

## 008 · session revocation
Apply as schema owner before workspace testing. No role grants, seeded accounts or changes to existing users. Run the transaction-only fixture database/tests/workspace.sql on a disposable local database. See docs/WORKSPACES.md for owner and restricted-runtime procedures.

## 009 · local partner applications
On disposable travel_local, run npm run migrate -w @travel/api twice as migration owner. Readiness requires 009. In owner psql from the repository root:

    \set ON_ERROR_STOP on
    \i database/tests/partner_application.sql
    GRANT SELECT,
      INSERT (user_id,organization,region,services,profile),
      UPDATE (organization,region,services,profile,status)
      ON partner_applications TO travel_app;

Use the existing restricted runtime role name. Keep authentication and audit permissions. No DELETE, ownership, BYPASSRLS, user role updates or applicant ownership changes. The trigger controls revisions and timestamps. The owner fixture rolls back and does not test RLS. Restore restricted credentials for integration tests and Express. With no transaction-local customer ID the runtime role should see zero applications.

## 010 · simulated partner reviews
Use the existing non-superuser schema owner of partner_applications in disposable travel_local. Run npm run migrate -w @travel/api twice. Readiness requires 010. In owner psql from the repository root:

    \set ON_ERROR_STOP on
    GRANT SELECT (application_id,reviewed_revision,decision) ON partner_reviews TO travel_app;
    GRANT EXECUTE ON FUNCTION submitted_profiles(uuid),record_demo_review(uuid,integer,text) TO travel_app;
    \i database/tests/partner_reviews.sql

Use the actual restricted runtime role name. Do not grant direct review writes, actor or timestamp reads, helper execution, role changes or BYPASSRLS. The two narrow owner functions have fixed search paths. They require transaction-local actor and session context and check a live admin session. Runtime credentials remain a trusted server boundary.

The fixture creates unusable synthetic rows only within a rollback transaction. To additionally check the exact customer projection under RLS, if the executing provisioner already has SET ROLE authority, run psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/partner_reviews.sql with the appropriate existing names. Do not grant extra memberships for testing. Restore restricted runtime credentials for integration tests. No real staff sign-in is needed.

## 011 · private partner demo proposals
Run npm run migrate -w @travel/api twice on seeded disposable travel_local as migration owner. Readiness requires 011. Apply these grants as owner to the existing restricted runtime role:

    GRANT SELECT,
      INSERT (owner_id,title,destination,region,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide),
      UPDATE (title,destination,region,days,price_inr,pickup,inclusions,exclusions,stay,meals,transport,guide,status)
      ON partner_proposals TO travel_app;

Keep existing users and sessions SELECT, audit INSERT and public_catalog SELECT. No DELETE, ownership updates, catalogue writes, BYPASSRLS or extra role privileges. The trigger controls revision and timestamp. From the repository root with an existing provisioner authorized to SET ROLE:

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/partner_proposals.sql

Substitute actual existing role names. Omit the runtime_role parameter for owner-only checks if necessary. Owner-only execution skips RLS isolation checks. Do not grant role membership to run fixtures. Synthetic partner rows, unusable password markers and random session hashes are rolled back. Restore the restricted connection before starting the app or running tests.

## 012 · simulated booking aggregate
In disposable travel_local use the same non-superuser schema owner that owns demo_bookings. Run npm run migrate -w @travel/api twice. Readiness requires 012. Apply only the following additional grant, substituting the existing runtime role:

    GRANT EXECUTE ON FUNCTION public.finance_demo_report(date,date) TO travel_app;

No table grants, role memberships or policy changes. The STABLE security-definer function pins search_path to pg_catalog and checks the verified actor, live session and finance role. Runtime credentials are a trusted server boundary. Only the API sets the transaction-local context.

From repository root, as a provisioner already authorized for SET ROLE:

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/finance_demo_report.sql

Use existing role names. The fixture requires 28 February through 2 March 2004 IST to have no existing demo rows. It rolls back all synthetic users, random session hashes and demo rows. Never grant extra memberships to run the fixture. Restore the restricted connection before running the API.

## 013 · local operations checklist
On disposable travel_local run npm run migrate -w @travel/api twice as the existing non-superuser owner of demo_bookings. Readiness requires 013. Apply only this additional grant, substituting the actual restricted runtime role:

    GRANT EXECUTE ON FUNCTION public.demo_ops_queue(), public.set_demo_ops_check(text,text,boolean) TO travel_app;

Do not grant direct checklist access, helper execution, broad booking access, ownership or BYPASSRLS. Both entry functions use fixed search paths and check transaction-local actor and session context. From project root with the existing provisioner authorized to SET ROLE:

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/ops_fulfilment.sql

Use existing names. The fixture rolls back synthetic rows with unusable credentials and random hashes. Restore restricted runtime credentials for application tests.

## 014 · local support cases
Run npm run migrate -w @travel/api twice on disposable travel_local as the existing non-superuser owner of support_tickets. Readiness requires 014. Keep 007 grants. Substitute the actual restricted role in these additions.

    GRANT SELECT (id,ticket_id,message,created_at) ON public.demo_case_responses TO travel_app;
    GRANT EXECUTE ON FUNCTION public.demo_case_queue(), public.demo_case_thread(text), public.change_demo_case(text,text,uuid,text) TO travel_app;

Customer SELECT is scoped by ticket ownership via RLS. No direct claim access, response writes, staff identity column grants, helper execution or BYPASSRLS. Run with the existing owner authorized for SET ROLE.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/support_cases.sql

The transaction rolls back synthetic identities, random session hashes, claims and messages. Restore the restricted runtime configuration for API tests.

## 015 · demo campaigns
On disposable travel_local run npm run migrate -w @travel/api twice as the existing owner. Readiness requires 015. Keep existing session and audit permissions. Substitute the restricted runtime role for travel_app.

    GRANT SELECT, INSERT (owner_id,title,category,objective,channel,copy_text,planned),
      UPDATE (title,category,objective,channel,copy_text,planned,status)
      ON public.demo_campaigns TO travel_app;

No DELETE, owner updates, trigger function grants, ownership or BYPASSRLS. With existing owner SET ROLE authorization run the rollback fixture from project root.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/demo_campaigns.sql

This tests synthetic unusable identities, session mismatch, isolation, revisions, locked copy and unchanged public_catalog. Restore the restricted runtime configuration for API regression.

## 016 · fictional services
On disposable travel_local use the existing owner configuration and run npm run migrate -w @travel/api twice. Readiness now requires 016. From the project root open psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 with existing credentials. Substitute actual role names. The original catalogue seed provides the three destinations and fictional operator.

    \i database/seeds/catalog.sql
    \i database/seeds/services.sql
    \i database/seeds/services.sql
    GRANT SELECT ON public.public_services TO travel_app;
    SELECT kind,count(*) FROM public.public_services GROUP BY kind;
    \i database/tests/service_visibility.sql

Expect three records per kind. Repeated service inserts skip existing slugs. Keep catalog_services owner-only. Grant no view writes or ownership. The visibility fixture rolls back all changes. Restore restricted runtime configuration before integration testing.

## 017 · test-only payment records
On disposable travel_local run npm run migrate -w @travel/api twice with the existing owner. Readiness now requires 017. Substitute actual restricted role names.

    GRANT EXECUTE ON FUNCTION public.test_reserve(uuid,bytea,uuid,boolean), public.test_order(uuid,text), public.test_capture(text,text,bigint,text) TO travel_app;

No direct table grants. From the project root with existing owner SET ROLE authority run

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/test_payments.sql

Restore restricted runtime configuration for regression. Keep gateway variables unset. See docs/TEST_PAYMENTS.md.

## 018 · demo departures and holds
On disposable travel_local with earlier seeds installed run npm run migrate -w @travel/api twice as owner. Readiness requires 018. From the project root use psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app with existing SET ROLE authority. Substitute existing names in both commands and grants.

    GRANT SELECT ON public.public_departures TO travel_app;
    GRANT EXECUTE ON FUNCTION public.customer_holds(uuid,bytea,text,uuid,integer,uuid) TO travel_app;
    \i database/seeds/departures.sql
    \i database/seeds/departures.sql
    \i database/tests/demo_holds.sql

Keep both tables owner-only. The seed skips packages with any upcoming departure and never edits rows. Otherwise it adds three 12-seat dates at 14, 28 and 42 days from today in India. The rollback fixture needs an unused lake-cruise date of 2099-06-12. Restore restricted runtime credentials and READ COMMITTED for API tests.

## 019 · binding and test allocation
On disposable travel_local with 003 catalogue seed and 017/018 grants installed, run npm run migrate -w @travel/api twice as the existing non-superuser owner of the booking, catalogue, hold and intent tables. Readiness now requires 019. The earlier test_payments.sql fixture is superseded by the current fixture and requires 019. Substitute the existing restricted role.

    GRANT EXECUTE ON FUNCTION public.test_binding(uuid,bytea,uuid,uuid) TO travel_app;

Keep earlier function and public_departures SELECT grants. Do not grant access to test_bindings, demo_holds, test_intents, private helper functions or writes to the view. With existing owner SET ROLE authority run from project root

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/test_payments.sql
    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/demo_holds.sql

Use clean seeded data with lake-cruise free on March 2–7 2099. Fixtures roll back and require no merchant configuration. Restore restricted runtime and READ COMMITTED for regression.

## 020 · local cancellation review
The current database/tests/test_payments.sql supersedes the 019 fixture and requires 020. On disposable travel_local with prior seeds and grants, run npm run migrate -w @travel/api twice as existing schema owner. Readiness requires 020. Add only this runtime grant with the existing role name.

    GRANT EXECUTE ON FUNCTION public.test_review(uuid,bytea,boolean,uuid,text) TO travel_app;

Do not grant ledger or summary view access. Run from the root with the existing owner authorized to SET ROLE.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/test_payments.sql

The fixture rolls back synthetic identities and test rows. Keep provider variables unset. Restore restricted runtime for regression.

## 021 · customer notifications
On disposable travel_local run npm run migrate -w @travel/api twice as the existing schema owner. Keep the 020 grants. Readiness requires 021. Substitute the actual restricted role.

    GRANT EXECUTE ON FUNCTION public.customer_inbox(uuid,bytea,uuid,integer,uuid) TO travel_app;

Do not grant direct table, source view or trigger function access. Check with the existing provisioner authorized for SET ROLE. The current payment fixture now includes 021 notice checks.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/test_payments.sql

Restore restricted runtime credentials for the API regression. Backfill uses existing local source rows and marks historical notices read. Plan a maintenance window for larger data sets because migration triggers and backfill share one transaction.

## 022 · customer password changes
On disposable travel_local run npm run migrate -w @travel/api twice as existing non-superuser owner. Keep prior grants. Readiness requires 022. Substitute actual runtime role.

    GRANT EXECUTE ON FUNCTION public.change_customer_password(uuid,bytea,text,text,bytea) TO travel_app;

Do not grant direct UPDATE of password_hash, identity columns or broad user updates. Existing session grants support the self-service sign-out actions. Use the existing provisioner with SET ROLE authority.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/customer_password.sql

The fixture uses unusable synthetic hashes, no provider credentials and rolls back. Restore restricted runtime configuration before integration tests.

## 023 · private simulated reviews
Use disposable travel_local with earlier migrations and grants. As the existing non-superuser schema owner run npm run migrate -w @travel/api twice. Readiness requires 023. Substitute the restricted runtime name.

    GRANT EXECUTE ON FUNCTION public.private_review(uuid,bytea,boolean,text,uuid,integer,integer,text,integer) TO travel_app;

No direct grants on private_reviews, private_review_decisions or review_eligible. Do not grant helper execution or ownership. Run with existing owner SET ROLE authority and a clean disposable database with no pending submissions.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/private_reviews.sql

The fixture rolls back unusable synthetic identities, the booking and all decisions. Restore restricted credentials for regression.

## 024 — customer test payment history

With the local owner connection run `npm run migrate -w @travel/api` twice to check replay. Apply the following grant as owner, substituting the restricted runtime role if different.

    GRANT EXECUTE ON FUNCTION public.customer_payment_history(uuid,bytea,uuid,integer) TO travel_app;

No new table permissions. On a disposable local database with previous grants and owner SET ROLE authority run the rollback fixture below. Use the restricted connection for application tests.

    psql -X -h 127.0.0.1 -d travel_local -U travel_owner -v ON_ERROR_STOP=1 -v runtime_role=travel_app -f database/tests/test_payments.sql

## 033 - optional private custom day itinerary
After migration, as the existing database owner grant only INSERT(custom_itinerary), UPDATE(custom_itinerary) ON trip_plans TO travel_app (substitute actual restricted runtime role); retain owner-scoped row-level policies and existing SELECT grant. No user/booking grants or role membership changes.

## 034 - group status in-app notices
Existing restricted runtime EXECUTE on customer_inbox is retained; no additional table grants. No backfill; group state is observed only by authenticated owners on inbox refresh. No external sends.

## 035 - demo group waitlist
Grant EXECUTE ON FUNCTION public.demo_group_waitlist_action(uuid,bytea,text,uuid,integer) TO travel_app (existing restricted role); no direct table permissions. Additive private interest records only; no existing seats/reservations changed. Waiting status is derived on refresh, no automatic allocation, priority or external messages.

## 036 - preserve active waitlist visibility
Only private waitlist projection ordering changes. All active entries precede bounded removed history; no new grants or inventory mutation.
