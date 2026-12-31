# Testing record

## Foundation — 2026-12-24 IST
- Dependency installation completed (142 packages at initial install). Node v20.18.0; npm 11.2.0; Next.js 15.5.31.
- TypeScript check: web and API passed.
- Initial build failed because Tailwind 4.3.5 uses an ESM-only magic-string package not compatible with the installed Node runtime. Pinned Tailwind CSS and its PostCSS plugin to 4.1.18; frontend and API production builds passed after retry.
- Home is a foundation placeholder; visual redesign, viewport testing and interaction checks remain pending. No live database, auth, payments or booking connected.

## Home draft — 2026-12-24
- Inspected the root App Router page and matched both fragment links to section IDs. Ran the authored search logic in isolated JavaScript with TypeScript syntax removed. Blank returned six examples. Padded Kerala, uppercase Andhra Pradesh, Telangana, Araku, Hyderabad and Alleppey returned two each. Mumbai returned zero.
- npm run typecheck and npm run build could not start. All resolved npm and Node commands were outside the permitted D workspace. No workspace browser executable was found. No runtime or visual pass claimed.
- Pending with a permitted toolchain: run both npm checks and npm run dev:web. Open / at 390, 768, 1280 and 1920 px. Check artwork crop, legibility, spacing and horizontal overflow. Tab through navigation, toggle mobile menu and dismiss with Escape. Check account dialog focus return. Submit Kerala with Enter, edit to Mumbai, recover with Show all, select each destination and verify results focus. Test both section links and Tour packages.

## Parent verification — 2026-12-24 IST
- TypeScript check and production build both passed (web / API). Home static route 4.78 kB, first-load JS 108 kB as reported by Next.js.
- Local browser at http://127.0.0.1:3100/ rendered the homepage. Desktop screenshot inspected; Kerala query submitted by Enter displayed the two expected demos and result-heading focus. Browser viewport checks at 390, 768, 1280 and 1920 CSS pixels showed no horizontal overflow; mobile menu opened and Escape closed it at 390. Browser restored to default viewport. Full accessibility audit, all interactions and device-specific testing remain pending.
- Sai requested quick development previews for incremental design edits; use dev server with hot reload, typecheck periodically and production build at meaningful review milestones.

- Home photo pass — inspected the three local source images. Browser rendering, interaction checks, typecheck and production build were not run for this pass. During dev review use the viewport and keyboard checklist above. Also check the houseboat, ridge and Charminar crops, block a photo locally to check fallback, and verify focus after closing the account preview.

## Home polish 2 — 2026-12-24 IST
- Typecheck passed for web and API after polish. Development preview now runs on http://127.0.0.1:3100/ with hot reload; production build intentionally not repeated per Sai's feedback.
- Verified the photo hero and three destination cards render from local optimized WebP. Replaced photos after visual feedback; credits and licenses appear in footer and docs/IMAGE_CREDITS.md. Hero and Kerala card use distinct images.
- At 390, 768, 1280 and 1920 CSS pixels no horizontal overflow; hero photo loaded at each size. Araku card selected Andhra Pradesh and displayed both expected demo tours with heading focus. Desktop preview restored. First dev warning was caused by Grammarly injecting body attributes; no application runtime failure observed.
- User review remains pending. No other page or Phase Two begun.

- Araku feedback pass: replaced the field photo with an authentic misty sunrise near Araku, verified the updated card render in the live dev preview. Updated source and license credit. No change to search logic; no production build repeated.

## Tour packages · Phase One
Prior Home check reported by Sai: Grammarly injected hydration attributes in Edge. Clean in-app preview had no console errors and Araku search passed. This predates the listing changes.

Ran isolated catalogue logic with TypeScript annotations removed. Six unique IDs, two Araku matches, one Kochi pickup, zero two-day Kerala trips within ₹8,000 and four tours within ₹10,000. Inspected both price and duration sort directions.

Pending for this milestone: typecheck, build and browser verification. Start at / and follow Tour packages, then try Araku and each destination through inline results. Check query reload, filter reset, no matches, disclosures, selecting two across filters, third-choice limit, differences, Escape and focus return, removal and keyboard reachability at 390, 768, 1280 and 1920 px. Check console and overflow.

## Tour packages live verification — 2026-12-24 IST
- Web and API TypeScript checks passed. Actual dev route /packages loaded via Home navigation; Home Araku search carried its query into the listing, two results appeared and clean in-app console returned no warnings/errors.
- Selecting both Araku tours opened comparison with ₹4,700 per-person difference, duration, pickup, stay, meals, transport and guide. Escape closed the native dialog and returned focus. Budget ₹8,000 with Araku showed empty state; clear filters returned six while retaining selections; remove controls cleared the tray.
- At 390, 768, 1280 and 1920 CSS px, page and comparison dialog had no horizontal overflow. Desktop view restored. No production build repeated per Sai's preference. Sai approved the direction but requested more UI refinement.

## Phase Two local accounts
Isolated JavaScript checks of validation, role and limiter functions passed after removing TypeScript annotations. Checked email normalization, invalid email, blank name, short password, role injection, anonymous/customer/admin decisions and 12 accepted attempts out of 13. Git whitespace check passed.

Node/npm resolved outside the permitted drive. No workspace Node executable, PostgreSQL commands or known workspace server executable found. No server provisioned or contacted. Typecheck, Node tests, migrations, dev browser, integration and production build unverified.

- Run npm run typecheck and npm test -w @travel/api with a workspace toolchain. Tests cover password salts and verification, policy, unauthorized requests and CSRF.
- Follow database/migrations/README.md with a disposable database. Set RUN_DB_TESTS=1 for npm test -w @travel/api to exercise registration, profile, logout replay, incorrect password and login. This leaves a random test customer and audit history. Remove the flag afterward.
- Verify readiness with and without PostgreSQL. Follow Home and Packages account links. Register, edit name, reload, sign out, try Back and sign in again. Inspect cookie flags, no-store and no tokens in JSON or logs. As owner in a disposable database expire a session and change a customer role to partner separately to check 401 and 403. Inspect events and reject profile role injection. Check Home search, comparison, keyboard access and mobile layout.

### Parent verification (24 Dec 2026 IST)
- Official PostgreSQL 17.12 archive SHA-256 verified; installed portable binaries and initialized an isolated D: cluster with SCRAM, loopback only on port 55432.
- Numbered migration executed twice, restricted application role granted, TypeScript checks on both workspaces passed after test type fix.
- Node suite with RUN_DB_TESTS=1: 4 passed, 0 failed, 0 skipped; registration, stored profile update, session revocation, wrong password and subsequent login checked against PostgreSQL.
- Website-to-API/browser verification still pending after session reconnect. No live bookings/payments.

## Google sign-in
Parent reported PostgreSQL 17.12, repeat migration 001, restricted runtime and four passing tests on 5bfbbf6. For this change both workspaces passed typecheck. API tests with credentials and database disabled passed eight cases and skipped one PostgreSQL integration case. Coverage includes disabled HTTP routes, password checks, claims, PKCE, state binding, replay, expiration, cancellation, role and simulated unique collision. No real Google signature exchange, database migration 002, grant, browser, keyboard, responsive or production build verification. See GOOGLE_SIGN_IN.md for pending checks.

### Parent verification
- Next dev page requests /, /packages, /register, /login and /account returned HTTP 200; same-origin API registration 204, authenticated customer profile 200, persisted profile edit 204, logout 204, subsequent auth 401.
- Migration 002 applied twice against real PostgreSQL 17.12; restricted runtime grant applied; TypeScript both workspaces passed; all 9 tests pass with RUN_DB_TESTS=1 (includes PostgreSQL password auth and mocked Google security cases).
- Sai deferred OAuth client credentials. Real Google sign-in deliberately disabled until client setup. No external tokens or paid services.

## Catalogue 003
Both workspaces passed npm run typecheck. npm test -w @travel/api passed 10 tests including validation, bound SQL parameters, invalid HTTP queries, unsupported writes, malformed slug, unavailable database, password and mocked Google regression coverage. Two PostgreSQL tests skipped with database settings disabled. No migration, seed, real authentication, live catalogue SQL, build or browser check performed here.

Parent integration: follow database/migrations/README.md for 003 on a disposable instance, including owner visibility assertions. With restricted runtime credentials and RUN_DB_TESTS=1 run npm test -w @travel/api. Verify six results, known and unknown slugs, injection-like search, ordering, filters, paging and grants. Auth integration leaves a disposable user. Clear the flag afterward.
Browser: open Home, search Araku, follow the package link. Select one item, change filters, select another and compare. Check budget, duration, sort, empty and reset. Stop the API and retry after restart. Visit /packages/lake-cruise and an unknown slug. Check keyboard focus, mobile widths and photo crops. No booking or save control is available.

### Parent catalogue verification
- 003 migration run twice, seed run twice (first: 3 destinations, 1 fictional operator, 6 packages; repeat: zero duplicates). Restricted runtime SELECT granted only on public_catalog. Transaction rollback visibility assertions passed for draft/private package, private destination and private operator.
- Full API suite RUN_DB_TESTS=1: all 12 passed, zero skipped. Web proxy six items; Araku returned INR 9,800 and 14,500; under INR 8,000 returned zero; known detail returns pickup Visakhapatnam, missing API detail 404. Home, listing, detail and login HTTP 200; Google disabled.
- In clean browser, budget filter removed all results without losing selected package; clear budget and select second opened comparison with INR 4,700 difference and itemized inclusions; View details navigated to correct database-backed package. No live bookings/payments.

## Wishlist 004
Parent verified the preceding 80b3ef7 catalogue with 12 database-enabled tests, owner rollback visibility and browser comparison/details. This milestone passed npm run typecheck for both workspaces and npm test -w @travel/api with 12 passes and three database skips. Offline coverage includes malformed intent, owner-field rejection, noncustomer policy, unauthenticated reads/writes, wrong Origin and missing custom header. Existing auth, mocked Google and catalogue tests ran with credentials disabled.

Pending on a disposable database: follow database/migrations/README.md for 004 including the owner rollback script for hidden and deleted packages. Run npm test -w @travel/api with RUN_DB_TESTS=1 under the restricted role. The wishlist test creates two synthetic customers and exercises isolation, duplicate saves and removes, missing slug, ownership override rejection, logout, stale cookie and relogin. Test accounts and audit history remain. Clear the flag after testing. Separately change a signed-in test customer to partner as owner, verify GET and POST return 403, then restore. Check audit events occur once per actual change.

Browser checks pending: from /packages sign in from a guest save link, confirm return without automatic save, save on details, revisit the card, filter and compare. Open /account, edit profile, follow My wishlist, open a saved detail and remove the last item. Verify empty state, sign-out, second user, retry after outage, keyboard focus, mobile layout and rejection of external returnTo values. Production build not run.

### Parent wishlist verification
- Migration 004 applied twice; restricted runtime SELECT, INSERT columns and DELETE granted; owner rollback visibility assertions passed.
- Full real PostgreSQL suite RUN_DB_TESTS=1: 15 passed, no failures/skips, including two-customer isolation, duplicate operations and persistent wishlist after re-login.
- Actual web proxy verified save coffee-walk, sign out, sign in, retained saved item, removal to empty list; wishlist, account, package list and detail pages returned HTTP 200. No live booking or payment.

## Trip planning 005
Parent reported 15 passing database-enabled tests and browser wishlist proxy verification for 9b4738f. For 005, npm run typecheck passed for both workspaces. npm test -w @travel/api passed 15 offline tests, skipping four database suites. Coverage includes India midnight, invalid calendar dates, traveler bounds, preferences, notes, forged estimates and owner fields, guest reads/writes, CSRF and prior offline regressions.

Pending: follow database/migrations/README.md for 005 including owner rollback visibility. Run npm test -w @travel/api with RUN_DB_TESTS=1 and restricted runtime credentials on a disposable seeded database. Expect synthetic customers and audit history. Verify customer B cannot list/read/edit/delete A's draft, missing package rejection, server estimate for two and three travelers, custom no-price behavior, persistence after login and permanent deletion. Clear the flag after testing. Check a live role downgrade returns 403.

Browser and production build not verified. Start from a package detail as guest, sign in and confirm return, save a draft, inspect My trips estimate and exclusions, edit preferences and switch to custom. Test a standalone custom plan via Account. Cancel deletion then confirm. Verify empty/error states, logout, keyboard focus, responsive layout and safe local return URLs.

### Parent trip planning verification
- 005 migration applied twice, restricted runtime grants applied, owner-only rollback visibility assertions passed. Full real PostgreSQL suite RUN_DB_TESTS=1: all 19 tests pass, none skipped; ownership, server estimates, update/delete, validation and sign-in persistence verified.
- Website proxy verified synthetic Araku trip: two travelers INR 19,600, changed to three INR 29,400, persisted across logout/login, then disposable draft removed. Customize, My Trips, account and detail page HTTP 200. Draft estimate only; no live bookings/payments.

## 006 · demo checkout
Parent verified the prior ba24d8a planning milestone with 19 PostgreSQL-enabled tests, repeat migration 005 and proxy estimates. For 006 both workspace typechecks passed. npm test -w @travel/api passed 17 offline tests, skipping five database suites. Coverage includes strict request shapes, rejected price/status/ownership inputs, unauthorized and CSRF checks and existing offline regressions.

Pending parent checks: follow database/migrations/README.md for 006 including owner rollback tests of price revision, stale date and unpublished package. Run npm test -w @travel/api under restricted credentials with RUN_DB_TESTS=1 on disposable seeded data. Clear flag afterward. Synthetic users, audit events and simulated history remain. The booking suite covers ₹17,000 preview, stale review rejection, ₹25,500 snapshot, simultaneous retries, conflicts, A/B isolation, draft detachment/deletion, replay and repeated cancellation. Inspect one audit event per actual transition.

Preview from My trips as guest and customer. Review a future public package draft, change it in another tab and verify stale rejection. Reload, create, check the detail and history after login, dismiss then confirm cancellation. Check simulation labels, keyboard, mobile layout, network failure recovery, safe return paths and role downgrade. No PostgreSQL execution, browser or production build verification in this pass.

### Parent sandbox booking verification
- 006 migration ran twice, restricted runtime grants applied, owner rollback checks for price revision, stale date and private catalog passed.
- Full real PostgreSQL API suite RUN_DB_TESTS=1: all 22 passed, zero failed/skipped, including simulated checkout lifecycle, idempotent create/cancel, customer isolation and price snapshot.
- Actual website proxy verified synthetic draft review INR 19,600, simulated record created, same request retried with identical record ID, simulated cancellation persisted. /checkout, /bookings, /trips and /account HTTP 200. No live booking, payment, real inventory or provider calls.

## Support 007
Parent reported 22 PostgreSQL-enabled tests and proxy verification on 923d2c6. Both workspace typechecks passed here. API suite passed 19 offline cases with six database suites skipped. Includes invalid and oversized input, role policy, staff/status injection, guest requests, CSRF and preceding offline regressions.

Pending on disposable PostgreSQL: follow 007 migration and grant instructions including owner rollback checks. Run npm test -w @travel/api with RUN_DB_TESTS=1 under the restricted runtime role. Clear the flag afterward. The support suite leaves synthetic accounts, a draft, simulated booking, ticket and audit entries. It checks missing and cross-owner booking references, list/detail isolation, unauthorized follow-up and transitions, repeated closure, blocked follow-up while closed, reopening and persisted order after login. Verify wrong role on a live session and audit counts separately.

Browser and production build not verified. Check Account and booking detail entry points, sign-in return, reference removal, keyboard navigation, mobile layout, empty and retry states, follow-up, close and reopen. Confirm no outbound delivery.

### Parent support verification
- 007 migration applied twice, restricted runtime grants applied, owner rollback test enforced booking and message ownership and cascade behavior.
- Full real PostgreSQL API suite RUN_DB_TESTS=1: all 25 passed, zero skipped or failed, including ticket isolation, thread persistence and status lifecycle.
- Actual local web proxy verified synthetic request creation, second message, closure and reopen. /support, /account and /bookings returned HTTP 200. No person notified or external message sent.

## Workspace milestone 008
Parent verified 25 PostgreSQL tests on a156e20. Workspace tests exercise all 36 role pairs, invalid roles, real Express login and logout with in-memory synthetic query results, password checks, CSRF, rejected role input, expired and disabled responses, customer versus staff separation and cross-scope denial. The mock does not prove database trigger behavior. No real privileged identities were created.

Pending: follow WORKSPACES.md for the owner-only rollback test, then use the restricted runtime with RUN_DB_TESTS=1 on the disposable seeded database. The registration test checks a synthetic customer cannot use workspace login, discovery or admin scope. Clear the flag afterward. Check /workspace guest redirect, denied customer access, mobile layout and keyboard navigation. A real provisioned workspace browser login needs separately authorized credentials. No build or browser verification in this pass.

Final offline run: both workspace typechecks passed. API tests passed 21 cases with six database suites skipped. Git whitespace check passed. Migrations 001 through 007 unchanged.

### Parent workspace verification
- Migration 008 applied twice; owner rollback fixture proved role changes and disabled-state changes revoke all prior sessions, while display name edit does not. No usable privileged account created.
- TypeScript both workspaces passed. Full suite with local PostgreSQL enabled: all 27 passed, zero fails/skips; includes six-scope exclusive policy and isolated synthetic HTTP staff check, with customer APIs and database workflows regressed.
- Actual website proxy verified newly registered fictional customer refused admin scope and staff login (403), workspace login page HTTP 200. Staff identity usage intentionally synthetic-only; full actual staff sign-in and department features remain pending separate provisioning/workflows.

## 009 · partner application
Parent reported 27 passing PostgreSQL regression tests for 9dbe094. Both workspace typechecks passed for this milestone. Offline API tests passed 24 cases with seven database suites skipped. Checks include malformed fields, sensitive patterns, service category bounds, role/status/owner injection, transition policy, guest access, CSRF and earlier regression cases.

Pending: follow 009 owner migration and rollback guidance, then use restricted runtime credentials on disposable seeded data. Run npm test -w @travel/api with RUN_DB_TESTS=1. Clear the flag afterward. The integration suite leaves synthetic customers, application records and audit entries. Verify isolation, duplicate create, stale edits, repeated submission and withdrawal, persistence after sign-in, reopening and workspace denial. Inspect audit counts. No database execution, production build or browser verification in this pass.

Browser: open the application from Account and via a guest deep link. Check login return, invalid service selection, keyboard focus, mobile layout, draft edit, reload, submission, withdrawal and reopening. Check that no workspace role is granted and no external request is sent.

### Parent partner onboarding verification
- 009 migration applied twice; restricted runtime grants and owner rollback transition/role tests passed. Both workspace TypeScript checks passed; all 31 tests passed with local PostgreSQL enabled, zero skipped or failed.
- Actual website proxy verified fictional application saved as draft, submitted, withdrawn, reopened, and staff workspace stayed forbidden (403). /become-partner HTTP 200. No real partner activated, no privilege elevation or external message.

## Partner review 010
Parent reported 31 database-enabled tests on fc8569f. Both workspaces passed typecheck. The offline API suite passed 24 tests and skipped seven database suites. Synthetic HTTP coverage includes guest and non-admin denial, admin scope, CSRF, invalid decision and forged fields, queue and detail response allowlists, stale and duplicate rejection. Mocked outcomes do not verify SQL.

Pending: follow 010 owner rollout and rollback instructions. Check draft and withdrawal exclusion, stale and duplicate rejection, history immutability, audit counts, revocation and unchanged customer role. Optional runtime-role rollback checks current versus previous decisions and other-customer denial. Run npm test -w @travel/api under restricted disposable database credentials with RUN_DB_TESTS=1 and clear afterward. This covers customer denial and null current decision without an admin login. No live database, browser, keyboard, mobile or production build verification here. Use only synthetic fixtures for the review flow.

### Parent admin review verification
- 010 migration applied twice; only decision projection and two narrow function execution grants. Owner rollback fixture and existing provisioner SET LOCAL ROLE travel_app assertions passed: current revision only, no foreign customer projection or actor column access, no write privilege, stale/duplicate/role/expiry restrictions.
- All 31 API tests passed with local PostgreSQL enabled, no skips or failures; admin HTTP decision pathway tested with synthetic identities only. Actual customer read/write attempts at admin review endpoint returned 403; guest page redirected to workspace login. No real privileged account created, operator activated, outreach or payment.

## 011 · demo package proposals
Parent reported migration 010, restricted rollback verification and 31 database-enabled regression tests on 9b29e62. This pass: both workspace typechecks passed, 25 offline tests passed and seven PostgreSQL suites skipped. Synthetic HTTP coverage includes two partner identities, guest and role denial, CSRF, field limits and control injection, ownership, stale edits, repeated submit, withdrawal, reopening and audit actions. Mocked queries do not verify SQL or RLS.

Pending: follow 011 rollout and restricted rollback instructions. Verify submitted content is locked, wrong session and second partner denied, original public catalogue unchanged. Run npm test -w @travel/api with RUN_DB_TESTS=1 on disposable seeded data with restricted credentials, then clear the flag. No production build, real database or browser checks here. Use synthetic data only for future keyboard, mobile, load/error and list/detail review. Do not provision an actual partner account for testing.

### Parent proposal verification
- 011 migration applied twice; restricted grants applied; rollout fixture passed as existing provisioner with SET LOCAL ROLE travel_app. Two synthetic partner identities were isolated with valid session context, transition and read checks, no catalogue changes; all rolled back.
- Full suite with real PostgreSQL enabled: 32 tests passed, zero failed/skipped. Actual website proxy rejects regular customer access with 403; guest protected page redirects to login; public catalogue still exactly six demo packages. No usable partner account or publication.

## 012 · finance simulation
Parent verified 32 PostgreSQL regression cases and partner ownership on 3efb8a7. Both workspaces passed typecheck here. API tests passed 27 offline cases and skipped seven PostgreSQL suites. Coverage includes synthetic finance login, denied guest/customer/admin/partner requests, role matrix, expired session, rejected writes, response allowlist, IST midnight, malformed and excessive ranges, exact large integer handling, empty totals and inconsistent aggregate rejection.

Pending: run 012 rollout and restricted rollback test per database/migrations/README.md. Check absent, wrong-role and mismatched context denial, no raw booking visibility, exact IST boundaries, late cancellation, empty interval and excessive span. Run npm test -w @travel/api with RUN_DB_TESTS=1 under restricted runtime credentials on disposable data. Clear afterward. Browser layout, keyboard, loading, retry and filter review need a synthetic preview. No production build, live database or browser verification here. Do not provision a real finance user.

### Parent finance report verification
- 012 migration applied twice; narrow finance report function execution granted. Existing provisioner rollback-only fixture with SET LOCAL ROLE travel_app verified finance-only aggregate, exact counts and hypothetical totals, date boundaries and zero period. No usable staff identity or actual transaction.
- Full actual PostgreSQL integration enabled: all 34 tests pass with no failures/skips; synthetic finance HTTP permission and reconciliation tests passed. Actual web proxy rejects customer report access (403), guest protected page redirects to login (200). No actual finances, revenue, payments or refund activity.

## 013 · operations
Parent reported 34 PostgreSQL-enabled regression passes and restricted finance fixture on d65f4e6. Both workspace typechecks passed here. API tests passed 28 offline cases with seven database suites skipped. Synthetic ops login, field validation, CSRF, role isolation, response allowlist, explicit boolean updates, reversal, cancellation rejection and logout covered. Mock results cannot verify SQL locking or grants.

Pending: run migration and restricted rollback per 013 instructions. Verify raw-table denial, wrong actor and hash, minimal fields, initially unchecked state, duplicate audit suppression, reversals, unchanged booking snapshot and rejection after synthetic cancellation. Use RUN_DB_TESTS=1 with restricted runtime on disposable data for npm test -w @travel/api then clear the flag. Browser, keyboard, mobile, live database and production build checks were not run. Use synthetic previews only.

### Parent operations verification
- 013 migration applied twice; execute-only grants applied. Existing provisioner rollback fixture with SET LOCAL ROLE travel_app verified opaque references, default unchecked, toggle and retry, cancelled queue removal and mutation denial, restricted roles and unchanged booking records.
- Full API suite with real PostgreSQL enabled: all 35 tests passed, none skipped/failed. Actual website customer GET/POST denied 403; protected guest page returned login. No supplier contact or confirmed fulfilment.

## Support cases · 014
Both workspace typechecks passed. The API suite passed 29 tests with 7 database tests skipped. Synthetic HTTP coverage includes guest, customer, admin and CSRF denial, allowlisted queue and thread fields, changing agent identity, stale claim, closed case and input rejection. The mocked database does not validate PostgreSQL locking or RLS.

Pending owner verification per database/migrations/README.md including the restricted rollback fixture and full database suite. In disposable testing, race two claim attempts and confirm exactly one owner. Check /workspace/support/demo-cases through the proxy, keyboard and narrow viewport, then check /support for chronological tagged replies before and after close and reopen. Verify no other customer's ticket shows them. No live database, production build or browser check ran for this change.

### Parent support workspace verification
- 014 migration applied twice; narrow customer response SELECT and three function execution grants. Existing provisioner rollback fixture with SET LOCAL ROLE travel_app passed two-agent assignment isolation, claim/release, stale and closed claim rejection, owner-only customer message projection and audit checks. No usable staff account created.
- Full regression suite with local PostgreSQL enabled: all 36 tests pass, zero failed/skipped; actual website customer staff queue and claim attempts 403, guest protected route redirects to login, customer support page HTTP 200. Local simulated responses only; no external person contacted.

## Demo campaigns · 015
Both workspace typechecks passed. API tests passed 30 with 7 database tests skipped. Mocked HTTP tests exercised guest, role and CSRF denial, two synthetic owner identities, stale edits, repeated transitions and audit actions. Parser checks include forbidden fields, send and publish actions, dates and copy bounds.

Pending disposable PostgreSQL verification per database/migrations/README.md and full regression under restricted credentials. Check /workspace/marketing/demo-campaigns through the web proxy including keyboard, narrow screen, empty and error states, date persistence, stale tabs and archive/reopen. Verify no external delivery requests. No production build, live browser or PostgreSQL run here.

### Parent marketing verification
- 015 migration applied twice; limited runtime grants and existing provisioner rollback fixture SET LOCAL ROLE travel_app pass, including two marketing fixtures, owned draft transitions, no public catalogue mutation.
- Full regression suite with actual local PostgreSQL enabled: all 37 tests pass, no failures/skips. Website proxy denies customer read/write 403 and guest page redirects to local workspace login. No campaign publication, schedule, outreach, targeting, tracking, spending or actual staff account.

## Home and destinations
Web and API typechecks passed. API suite passed 30 tests with 7 database tests skipped. Local HTTP tests exercised invalid slugs, pagination, query controls, unsupported writes and unavailable database behavior.

Pending on disposable seeded PostgreSQL, run database/tests/catalog_visibility.sql as owner with ON_ERROR_STOP, then the existing restricted runtime suite with RUN_DB_TESTS=1. Check destination counts, minimum prices, pagination, unknown slug and exact filters against the public package list. In the browser verify Home search for Araku, blank and unmatched input, card to destination to filtered packages, clearing filters, mobile menu, keyboard, missing destination HTTP 404, and API outage with retry. No database, production build or browser checks ran here.

### Parent discovery verification
- Existing owner visibility fixture extended; rollback passed destination aggregation after hiding a package, destination and operator. Local runtime regression all 37 tests passed, zero skips/fails. Both TypeScript checks passed.
- Web proxy returned Araku minimum INR 9,800 and two demos; exact destination filter returns two, missing destination 404; home, destination list, Araku and packages route HTTP 200.
- Browser Home search Araku handed off to two real database-backed results. Home card displayed correct counts and min price, linked to detail and exact destination filter, removal restored all six. Footer updated to accurate local support and simulated-booking wording. No live bookings/payments.

## Service discovery · 016
Workspace typechecks passed. API regression with database configuration disabled passed 31 tests with 8 skipped. Local HTTP checks on the existing port 3100 preview verified the Destinations link, initial unavailable state, mixed budget rejection (400) and malformed detail (404). A later check returned 12 services, expected demo labels on all category pages, filtered Araku hotels at INR 2500, the Araku hotel detail and a missing slug 404. No preview restart or production build.

I did not apply migrations or seeds. Follow database/migrations/README.md on disposable PostgreSQL and run npm test -w @travel/api with RUN_DB_TESTS=1 and the restricted runtime connection. Pending checks include owner rollback, restricted grants, full database suite and interactive browser testing. Verify keyboard and mobile filters, pagination, empty results, retry, detail links and category-specific price units.

Independent local verification (2026-12-24): migration 016 repeated successfully; seed inserted 12 rows on first run and 0 on second; restricted view-only SELECT grant and owner rollback visibility fixture passed. Full RUN_DB_TESTS=1 API suite passed 39/39, zero skipped; all five web listings returned HTTP 200 and four category endpoints returned exactly 3 records with correct unit. Filtered Araku hotel, details and unknown slug also verified. Interactive keyboard/mobile service audit and production build remain pending; existing home preview was left available.

## Razorpay foundation
Workspace typechecks passed. Offline API suite passed 35 with 8 database skips. Injected fetch and reservation doubles cover controlled interleaving, ownership denial, signature and raw-body checks, mismatch, authorization, timeout and blocked configuration. Fresh isolated Express returned disabled and rejected webhook and missing CSRF. Existing preview returned 404 on both config paths and was left running. No production build, merchant access, Checkout script load, PostgreSQL migration or browser verification. Run the 017 rollback fixture and restricted regression separately. Also race two real database sessions, cancel before capture and test expired and reordered webhook deliveries before any sandbox pilot.

Independent local verification 2026-12-24: migration 017 applied and repeat succeeded. Granted only three EXECUTE functions to existing restricted runtime. Migration owner lacked SET ROLE; existing local provisioner ran the synthetic rollback fixture successfully, with no added memberships. Restricted PostgreSQL regression 43/43 passed, none skipped. Restarted only the local API explicitly with RAZORPAY_MODE=disabled; readiness, GET /auth/payment-config and web proxy both verified disabled/test, Home returned HTTP 200. No merchant API calls or external script, payment or real reservation. Real concurrent DB sessions and late/reordered webhook cases, actual merchant sandbox end-to-end and browser/accessibility review remain pending before activation.

## Demo holds · 018
Workspace typechecks passed. Offline API suite passed 37 tests with 9 database skips. Covered malformed and injected input, unauthenticated requests, CSRF and invalid departure queries. Existing preview returned 200 for /packages/lake-cruise and /holds with the new headings. New API paths returned 404 both directly and through the preview. The running server was left untouched. No production build or provider access.

Pending disposable PostgreSQL and browser verification. Follow database/migrations/README.md for rollback checks including expired consumption, ownership, grants and full capacity. Use the restricted runtime and RUN_DB_TESTS=1 with npm test -w @travel/api on a clean disposable seeded database. The new HTTP race creates two synthetic customers and concurrently requests all 12 seats on one empty lake-cruise departure. Expect one success and one conflict, no cross-owner access, idempotent replay and release, then 12 seats again. This integration test leaves synthetic account and released history rows. The owner SQL fixture rolls back separately. After planned server reload verify guest login return, refresh, expiry, release and keyboard/mobile use.

Independent local verification 2026-12-24: migration 018 repeated successfully; seed inserted 18 future fictional departures then 0 on repeat; restricted view and function grants only. Existing provisioner rollback fixture passed for expiry, public visibility, ownership and idempotence. Full RUN_DB_TESTS=1 with provider configuration absent passed 46/46, zero skipped, including simultaneous HTTP requests by two customers against the same 12-seat departure, conflict, replay, release and restored capacity. Restarted only API with RAZORPAY_MODE=disabled; web proxy returned 3 demo departures with 12 seats, package detail and /holds HTTP 200, unauthenticated hold history 401, payment configuration disabled. Browser keyboard/mobile review and linking hold to a real booking or payment remain pending.

## 019 test allocations
Both workspace typechecks passed. Offline suite passed 38 with 9 database skips. Injected tests covered missing binding, rejected client hold override and signed late callback reaching review. Existing preview returned 200 for /bookings and /holds, 401 for anonymous binding lookup and disabled payment configuration. No merchant access, production build or preview restart.

Pending owner checks per database/migrations/README.md. The restricted rollback fixture covers identity, date and seat mismatch, duplicate binding, order gating, amount, capture replay, blocked allocation release and cancellation, persistent consumption, expiry followed by another holder, release, cancellation, withdrawal and expired intent. Run the restricted database suite with RUN_DB_TESTS=1 and gateway variables unset. Race release and cancellation against synthetic capture in independent sessions. Verify exactly one outcome, either persistent allocation with blocked changes or review with no allocation. Check authenticated selection, stale state and refresh in browser. No SQL or authenticated UI verification ran here.

Independent local verification 2026-12-24: migration 019 applied and repeated; only test_binding EXECUTE added to existing restricted grants. Existing provisioner ran payment and hold SQL fixtures in rollback transactions; verified exact owner/date/seats, immutable binding, unbound-order rejection, fake timely capture, idempotency, blocked release/cancellation, late capture review for expired/released/cancelled/withdrawn/expired-intent cases and restored/reallocated capacity. Full restricted API suite with RUN_DB_TESTS=1 and gateway variables absent: 47/47 passed, none skipped. Restarted API explicitly disabled. Live local web proxy synthetic customer registered, held matching demo seats, created quote and demo booking, listed and linked the hold, verified persistence and disabled payments; then released hold, cancelled demo booking and logged out. No provider call or charge. Independent capture-vs-release/cancellation race tests, authenticated browser UX, real merchant sandbox, review resolution, refunds and live inventory remain pending.

## 020
Both workspace typechecks passed. Offline regression passed 39 tests with 9 database skips. Mocked tests checked role separation, tampering, unsupported refund actions and SQL parameters. The running preview returned 200 for /bookings and redirected anonymous access to the finance page (307). Both new API paths returned 404 on that existing preview. No preview restart, production build, provider call or database run.

Pending owner fixture per migrations README covers cross-account denial, session mismatch, idempotency, allocation retention and restoration, exception acknowledgment, conflicting decisions, payment preservation and immutable audit. After planned reload and grants run restricted regression with RUN_DB_TESTS=1. Verify authenticated booking and finance states including retry and simultaneous competing decisions. No real merchant configuration is needed.

Independent local verification 2026-12-24: Codex ran from VS Code integrated terminal. Corrected six generated SQL dollar-quote delimiters. Migration 020 applied and repeated; only test_review EXECUTE added to existing restricted runtime. Existing provisioner rollback fixture confirmed finance-only queue, ownership, request idempotency, explicit simulated cancellation/release, no payment modification, decline/replay and append-only ledger. Full restricted API suite 48/48, zero skipped. Restarted API with RAZORPAY_MODE=disabled; customer and finance review proxy denied anonymous requests (401), bookings page HTTP 200, payment disabled. Authenticated interactive finance UX, provider sandbox, actual refunds, verified supply and production readiness remain pending.

## API hardening and contention
Both workspace typechecks passed. API run with database and provider configuration disabled passed 40 tests with 9 database skips. Isolated loopback Express tests cover security headers on success and failure, malformed and oversized input, duplicate cookies, invalid origins, payment query rejection, trip query compatibility, webhook throttling and independent auth access. Injected tests exercise malformed signed callbacks, post-lock expiry and cross-role customer/finance denials.

Existing port 3100 preview returned 200 for payment configuration and 401 for anonymous account access with no-store but without the new nosniff header. It was not restarted. Recheck after planned reload. No production build, provider requests, browser or database verification. Run the normal restricted PostgreSQL regression separately. CAPTURE_RACE.md describes a dedicated disposable database and four independent lock barriers. Scripts are unexecuted and do not constitute race evidence.

Independent local verification 2026-12-24: Codex ran from VS Code integrated terminal. Full restricted PostgreSQL regression 49/49 passed, zero skipped, with payments config absent. In a separate scratch travel_race database restored from schema-only dump and fictional role/catalogue seed, verified four independent-session overlaps using a transaction lock barrier: capture-first blocked release; release-first led to review; capture-first cancellation rejected P0190; cancel-first led to review. race_check.sql confirmed all four final invariants. Dropped only the scratch database after confirming 1 synthetic account and 4 synthetic intents; travel_local remained separate. Restarted API explicitly payment-disabled, health and homepage HTTP 200, nosniff and cache-control verified on API and nosniff on web proxy. No merchant, actual money, production build or production security certification.

## Low-load local discovery benchmark

From D:\TravelMarketplace with the existing Express preview running, use Node 20 or later.

    node scripts/benchmark.mjs --self-test
    node scripts/benchmark.mjs 5 1

Arguments are rounds (1–12) and concurrency (1–2). Default 5 and 1. Each round visits five fixed anonymous GET routes on 127.0.0.1:4000. No login, credentials, customer paths, alternate hosts or redirect following. Maximum 60 attempts, no retries, 250 ms pause per worker, three-second deadline per attempt and 256 KiB body limit. Space repeated runs to avoid shared throttling. Output is JSON lines per path and overall. Nearest-rank p50 and p95 include all attempts including errors, from dispatch to body completion or failure. Always inspect status counts before interpreting timings. There is no warm-up exclusion.

Local smoke run with 2 rounds at concurrency 1 returned ten HTTP 200 responses, aggregate p50 20.33 ms and p95 194.19 ms. One round at concurrency 2 returned five HTTP 200 responses, p50 27.24 ms and p95 148.61 ms. With these sample sizes p95 is the maximum. The runs only verify the harness. They do not measure capacity or establish a baseline SLA.

The offline recovery generator ran twice with identical inputs. PostgreSQL creation, dump, restore, ACL checks and actual EXPLAIN results remain unverified. Follow [the isolated drill](LOCAL_RECOVERY.md).

Independent verification 2026-12-24: benchmark self-test and 60 read-only loopback requests (12 rounds, max two concurrent, 250 ms pacing) all HTTP 200, aggregate p50 13.70 ms, p95 65.26 ms. Individual p95: health 96.04 ms, package search 339.38 ms, destinations 24.67 ms, hotel discovery 52.87 ms, departures 294.15 ms. Tiny fixture and laptop scheduling, not production throughput. Created distinct travel_drill_source and travel_drill_restore using 20 checked-in migrations and synthetic seeds only, no live data or account export. Custom pg_dump archive 128681 bytes restored in 2.54 seconds; both verifications matched all 20 checksums, 7 roles, 3 destinations, 6 packages, 12 services, 18 departures, privilege protections, RLS, trigger and routine checks. Scratch read-only query executions 1.890/0.762/0.660/0.461/7.582 ms respectively; tiny fixture sequential scans are not evidence for new indexes. Revalidated synthetic-only databases and removed both; archive retained locally in ignored .tmp/recovery/synthetic-source.dump, SHA256 CE5E6B9D65F7AE0FC3172118E64C53F802156DE9FE38A79F21117649DBCB05ED. No production backup, customer export, payment or deployment. Last functional suite 49/49 plus four capture races was unchanged by this scripts/docs-only milestone.

## 021 customer inbox
Both typechecks passed. Offline API suite passed 41 tests with nine database skips. Covered request bounds, control-field rejection, guest, CSRF and synthetic finance denial. Generated the 21-migration recovery SQL under .tmp/recovery/v021. The running preview returned 200 with the Notifications heading but 404 on /api/auth/notifications. No restart or production build.

After 021 and grants, use the owner rollback test in database/migrations/README.md and run npm test -w @travel/api with RUN_DB_TESTS=1 under the restricted runtime. Added database assertions cover order, pagination, unread counts, cross-customer cursor and read rejection, replay, stable first-read time, redaction and test payment, cancellation and hold events. Check historical rows start read, refresh and keyboard navigation, plus account links after planned preview reload. Database tests, browser interaction and recovery restore were not run here.

Independent local verification 2026-12-24: Codex ran in VS Code integrated terminal. Migration 021 applied and repeated, narrow customer_inbox EXECUTE grant only. Existing local provisioner rollback fixtures verified booking/hold/captured/review/cancellation notices, replay deduplication and preserved payment records. Full restricted PostgreSQL suite passed 50/50 (zero skipped); customer isolation, cursor and idempotent mark-read passed. Restarted only API with payments disabled; notifications page HTTP 200, anonymous API denied 401. Web proxy synthetic account verified empty inbox, new hold notice/unread count, repeated mark-as-read and release notice, released hold/logged out. No email/SMS/push, real booking or external delivery. 21-migration recovery manifest regenerated by Codex; fresh 21-migration restore rehearsal and interactive browser/accessibility still pending.

## 022 customer account security
Both workspace typechecks passed. Offline API suite passed 42 tests with 9 database skips. Synthetic coverage includes malformed and reused passwords, wrong current password, Google-only refusal, guest and origin rejection and workspace-role denial. Offline recovery inputs generated for 22 migrations. The running preview returned 200 with the account security heading and 404 for the new API path. No restart or production build.

Pending owner migration and rollback checks per database/migrations/README.md. The SQL fixture exercises missing column privilege, cross-owner, Google-only, stale hash, expired session, collision rollback, rotation and replay. On a disposable database only run npm test -w @travel/api with restricted runtime credentials, RUN_DB_TESTS=1 and external integrations disabled. Synthetic HTTP tests race two changes, check only one succeeds, old sessions fail, expiry is preserved and only the replacement password works. Verify settings in two independent browser sessions with disposable customers after planned reload. Check keyboard access, password-manager behavior, session counts and sign-out. Do not test against actual accounts.

Independent local verification 2026-12-24: Codex ran from VS Code integrated terminal. Migration 022 applied and repeated; narrowly granted change_customer_password EXECUTE to the existing restricted app role. Provisioner rollback fixture passed cross-owner, expiry, collision rollback, audit and replay checks. Full PostgreSQL restricted runtime regression passed 51/51, zero skipped; concurrent password changes allow only one success. Restarted local API with payments disabled. Website settings page HTTP 200 and anonymous API 401. Synthetic web proxy verified independent sessions, wrong-password rejection, atomic rotation, old credentials and cookies denied, expiry preserved, other-session revocation and logout. No actual account credentials or external delivery. Password reset design-only; interactive visual/accessibility and real production readiness remain pending.

## 023 private reviews
Typechecks passed. Offline API suite passed 43 tests with nine database skips. Synthetic HTTP tests cover anonymous access, support versus customer separation, admin denial, origin checks and scoped list calls. Parser tests cover bounds, spoofed owners, unsupported actions and private text. Generated offline recovery inputs for 23 migrations. The existing preview returned 200 and the customer heading for /reviews and redirected anonymous support navigation (307). Both new API paths returned 404 on that preview. No preview restart or build.

Pending owner rollback per database/migrations/README.md, restricted database regression and authenticated browser checks. The fixture checks incomplete checklist, wrong role and session, ownership, duplicate and stale requests, queue projection, resubmission, immutable decisions, cancellation and unchanged public catalogue. Check mobile and keyboard editing, private draft visibility, refresh after simultaneous moderation, and checklist reversal. No provider or external communication is required.

Independent local verification 2026-12-24: Codex ran from VS Code integrated terminal. Migration 023 applied and repeated; narrow EXECUTE for private_review granted to existing restricted app role. Synthetic rollback fixture passed incomplete-checklist, owner isolation, draft and submit replay, staff-only decisions, revision conflicts, append-only history, cancellation eligibility and unchanged public catalog. Restricted local PostgreSQL API test suite passed 52/52, zero skipped. Restarted local API with payments disabled; review page 200, anonymous review APIs 401, support page redirected 307. Synthetic customer web proxy verified empty review list, staff route denied 403, nonexistent booking rejected 404, logout. No real or public review created. Authenticated full browser interaction and production review eligibility remain pending.

## Local trip planner
Workspace typechecks passed. Offline API regression passed 45 tests with 10 database skips. Tests cover exact group budget, one rupee below budget, exact duration, destination mismatch, calendar validation at the IST boundary, duplicate and ineligible ranker IDs, invalid query keys and rate limiting. Existing preview returned 200 for /destinations and /planner with the link and rules label. Its API proxy returned 404 for /api/planner. No preview restart, build or database run here.

On the disposable seeded database run database/tests/catalog_visibility.sql as owner with ON_ERROR_STOP. It rolls back the private package, destination, operator and draft checks. Use the restricted runtime with RUN_DB_TESTS=1 for npm test -w @travel/api. Ensure the departure seed includes an upcoming coffee-walk date with two demo seats within the next year. After planned reload, open Destinations → Plan by budget and trip length. With Araku Valley, 3 days and 2 travellers, INR 19600 should match coffee-walk and 19599 should return no results. Repeat with a seeded departure and an absent date. Check package links, keyboard focus, mobile widths, retry and the no-live-availability wording.

Independent local verification 2026-12-24: Codex in VS Code integrated terminal. Catalog visibility rollback fixture passed; restricted PostgreSQL suite passed 55/55, zero skipped. No schema change (23 migrations). Local API restarted with payments disabled. Web proxy planner page and exact group budget search verified: two travellers, three days, Araku, INR 19600 returned Vizag to Araku Valley at INR 9800 each, total INR 19600; INR 1 returned empty, zero travellers rejected 400. Browser interacted with destination and budget fields, submitted search, and displayed the matching result and exclusions. Date blank, so seats not checked. No actual AI, provider calls, bookings, or charges. Browser showed a Next development issue badge with Grammarly enabled; cause not inspected during preview. Live model integration and production checks remain pending.

## Payment history and savings after 8f3496b

- npm run typecheck passed for web and API. npm test -w @travel/api ran offline with 46 passing, 10 skipped and zero failures. Checks include guest and finance denial, session-derived parameters, filter validation, lookahead and field allowlisting.
- .\node_modules\.bin\tsx.cmd --test apps/web/savings.test.ts passed both tests, including 1–36 months, remainder allocation, maximum total, integer formatting and invalid inputs. node scripts/recovery-inputs.mjs generated v024 for 24 migrations without a database.
- Existing localhost preview on 3100 returned 200 and expected headings for /emi and /payments. Both the running API on 4000 and proxy on 3100 returned 404 for the new history endpoint. A fresh offline Express guest test returned 401. No preview restart or production build.
- Pending owner verification per database/migrations/README.md including migration replay, restricted test_payments.sql rollback (other customer, mismatched token, finance, captured cancellation, review and amount), recovery drill and full PG suite. With updated processes verify guest redirect, empty history, booking filter and clear, paging beyond ten records and no sensitive fields. Check mobile and keyboard flow and split ₹100.01 over three months into ₹33.34, ₹33.34 and ₹33.33. No signed-in browser check, external gateway or real transactions.

Independent local verification 2026-12-24: Codex in VS Code integrated terminal. Migration 024 applied and repeated; narrow customer_payment_history EXECUTE grant to existing app role. Restricted payment rollback fixture passed owner-only projection, cancellation state, test amounts and existing booking/hold/capture regressions. Full restricted PostgreSQL API suite passed 56/56, zero skipped; savings arithmetic separately passed 2/2 including rounding, maximum and invalid inputs. Local API restarted with payments disabled; /payments and /emi HTTP 200, anonymous history 401. Synthetic web proxy authenticated customer had empty history and unknown booking filter returned empty, invalid page rejected 400, logout. No real payments, refunds, lending offer or collection; interactive browser review remains pending.

## Customer navigation audit after 238a370

Workspace typechecks passed. Offline API passed 46 with 10 skipped. Run .\node_modules\.bin\tsx.cmd --test apps/web/navigation.test.ts apps/web/savings.test.ts for the three passing web tests. Run node scripts/customer-smoke.mjs against the existing 127.0.0.1:3100 preview. All 28 anonymous HTML shells returned 200 with main content. Home navigation, disclosure attributes, guide anchor and disabled reset copy passed. Separately checked rendered Araku destination → filtered services and hotel → filtered packages links. No scripts executed by the smoke client. Signed-in interactions, responsive keyboard review and fresh PostgreSQL regression remain pending. See CUSTOMER_CHECKPOINT.md.

Independent local verification 2026-12-24: Codex in VS Code integrated terminal. No schema changes (24 migrations). Restricted PostgreSQL API regression passed 56/56, zero skipped. Navigation redirect allowlist and savings tests passed 3/3. Customer route smoke script independently passed all 28 anonymous HTML routes, home navigation and guide anchor, disabled password reset label, including destination and service detail. No active payment or external integration. Authenticated interactive browser journey and responsive keyboard certification remain pending. See CUSTOMER_CHECKPOINT.md for route map and next step.
## Synthetic customer proxy journey - 2026-12-24

Local verification at 6993d91: `node --check scripts/customer-journey.mjs` produced no errors; the default invocation made no requests. The loopback payment config reported disabled, test mode. With local web, API and PostgreSQL services running, `node scripts/customer-journey.mjs --create-synthetic-fixtures` passed: two synthetic customers, wishlist and priced draft, demo hold, simulated booking and replay, payment history without an order, notifications, support, cross-customer isolation, cancellation, release and sign-out. Fixture records were retained. This is a proxy/API test, not a browser certification; interactive signed-in and responsive keyboard review remain pending.

## Partial interactive customer walkthrough - 2026-12-24

- Edge InPrivate, loopback services, test payments disabled; synthetic accounts and fictional data only.
- Desktop: keyboard focus, guide anchor, Kerala search, duration filter, clear and comparison worked.
- Registration returned to the package; wishlist, draft edit, hold, no-charge checkout and local support were exercised.
- The demo booking was cancelled and the hold released; notifications reflected both.
- Marking a notice read reduced unread count; no test payment record was shown.
- Savings split INR 10,000 over three months as 3,333.34, 3,333.33 and 3,333.33.
- After cancellation, private reviews showed no eligible demo booking.
- Signed-out booking detail redirected to login with returnTo and no displayed booking data.
- A second synthetic account saw "Record unavailable" for that deep link, without the first account's details.
- Narrow window (~386 screen pixels): Enter opened Menu, Tab reached a link, and Escape restored Menu focus.
- Narrow menu How it works navigated to and focused the guide. Both accounts signed out; fixtures remain.
- A second active demo booking without operations checks was ineligible for reviews; it was cancelled after testing.
- Signed-out support detail redirected to login with returnTo; a second customer saw "Support or the requested record is unavailable" without the owner's message.
- In the narrow window, Space opened and closed Menu while its focus remained visible.
- Partial evidence only: eligible reviews require all three operations checks; other private links and broader responsive flows remain to be tested.
- Narrow window: Kerala search showed 2 packages, 2-day duration reduced it to 1, and Clear restored 6 with search focus. Two-card comparison fit, and Escape returned focus to Compare.
- Signed-out draft edit deep link showed only a loading scaffold then redirected to login with returnTo. A second customer saw "The draft, package or planning service is unavailable" without the owner's draft fields. Both accounts signed out.
- Narrow window: tabbed from email through password to Sign in and used Enter. In My trips, keyboard focus reached Edit draft; Enter opened it. Draft fields stacked, and Tab reached Save draft with visible focus and scrolling. No values changed; signed out.
- Narrow window: keyboard navigation from account reached Wishlist with visible focus and Enter opened it. Alpha's saved Alappuzha card and Remove control were keyboard-focusable; neither was activated. After sign-out, /wishlist showed a sign-in prompt and no saved card. Signing in as beta via the prompt returned to /wishlist, which showed no saved trips. Both accounts signed out.
- Observation: on the signed-out narrow wishlist, "Sign in to save trips" and "Browse packages" appeared adjacent without visible separation. Review spacing and keyboard targets; not yet fixed.
- Follow-up: on the signed-out narrow wishlist, Tab reached the sign-in and Browse packages links as separate visible focus stops. Enter on Browse packages opened /packages. The visual spacing issue remains.
- Notification isolation: beta's /notifications showed 0 unread and no notifications, while alpha had local booking and hold notices. After beta signed out, direct /notifications showed only a loading scaffold before redirecting to login with returnTo; no notice content appeared.
- Desktop holds isolation: alpha's /holds showed its released Alappuzha hold. After sign-out, /holds showed an updating scaffold and briefly "No demo holds yet" before redirecting to login with returnTo; no alpha hold appeared. Beta signed in at that returnTo and saw "No demo holds yet" with no alpha hold. Both accounts signed out.
- Narrow window (~386 picture px, not device emulation): on Trip savings planner, entering 10000 and tabbing to Months to save showed visible focus. Down changed 3 to 4, updating the four goals to INR 2,500 each. Tab scrolled to Browse demo packages with visible focus; Enter opened /packages. No booking or charge was made.
- Narrow window (~386 picture px, not device emulation): on Trip planner, selected Alappuzha with the keyboard, tabbed through the optional date and picker, days, travellers, budget and Find matching tours with visible focus. For 2 days, 2 travellers, INR 20,000 and no date, Enter focused the results heading, partly below the viewport; after scrolling, Alappuzha by boat showed INR 8,500 x 2 = INR 17,000 within budget and noted dates and seats were not checked. Tab focused its link; Enter opened the package.
- Desktop test payment history: signed-out access to `/payments?booking=e05f737a-ee13-4e58-b0ff-3ac9ae244585` showed only a loading scaffold before redirecting to login with `returnTo`. Beta signed in at that return and saw "No test payment records found." Alpha also had no records, so this is not a positive cross-customer isolation test. Beta signed out.
- Narrow window (~386 picture px, not device emulation): keyboard focus reached Demo bookings on the account page; Enter opened history. Tab reached View demo record; Enter opened the cancelled booking details. Tab and Enter on Create local support request opened a form with that booking reference. Category, subject, message and Save local request were reachable with visible focus; the form was not submitted. Tab and Enter opened the existing demo request; its message was visible and the follow-up and Close request controls were focusable without activation. Alpha signed out.
- Edge InPrivate responsive emulation (390 x 844 CSS px, desktop browser; not a physical device): on signed-out login, Shift+Tab focused Menu, Enter opened it, Tab focused Destinations, and Escape closed it and restored Menu focus. Keyboard activation of Tour packages opened `/packages`; searching Kerala returned 2 packages, changing Duration to 2 days with Down returned 1, and keyboard Clear filters restored 6 and focused search. Tab reached the Alappuzha by boat title and Enter opened its detail; Tab reached Customize this trip, the demo seats field and Hold demo seats with visible focus, without creating a hold. Enter on Customize while signed out redirected through login with the package-specific `returnTo`; synthetic alpha signed in with keyboard and returned to the prefilled customization form. At this width the fields stacked; Tab reached Stay and then Save draft, without changing values or saving. Alpha signed out. Network throttling was switched from the prior 3G setting to No throttling during the walkthrough, then restored along with the original 1670 x 1022 viewport. This is partial responsive evidence, not a full keyboard or device certification.
- Wishlist spacing follow-up: the guest SignIn link is now wrapped in a block in `Wishlist.tsx`, separating it from Browse packages. In Edge InPrivate at 390 x 844 responsive emulation, the links appeared on separate lines; Tab visibly focused each and Enter on Browse opened `/packages`. At 1670 x 1022 the signed-out links were also separate. The web workspace typecheck completed without errors. `git diff --check` reported only LF-to-CRLF warnings for the edited files.
- Review-route follow-up: signed-out direct `/reviews` showed an updating scaffold and briefly "No eligible demo bookings here", then redirected to login with `returnTo=/reviews`; no review content appeared. Synthetic beta signed in at that return and saw no eligible demo bookings, then signed out. This is not a positive cross-customer review isolation test: alpha also had no eligible booking. Edge throttling was temporarily set to No throttling and restored to the prior 3G setting.
- Fresh follow-up checks: the existing navigation and savings unit tests passed 3/3 with zero failures or skips. `git diff --check` reported only LF-to-CRLF warnings for `Wishlist.tsx` and `docs/TESTING.md`.

## Collection-state continuation — 31 December 2026

Before edits, the existing local Git checkpoint was 6993d91 with uncommitted wishlist spacing and customer journey evidence. Those changes were preserved. The web listener at 127.0.0.1:3100 and API at 127.0.0.1:4000 refused local connections; no service or data was restarted or modified while the unrelated Android build was running.

Fixed guest empty-state flicker and stale unauthorized collection state in demo holds and private reviews; both now distinguish loading, redirecting, unavailable and successful list results. A 401 during a review mutation clears rows and routes to the correct sign-in; 403 clears rows and displays an unavailable error. Persisted history restore triggers a clean reload. No database or external integration changes.

From the repository root, `node node_modules/tsx/dist/cli.mjs --test apps/web/collection.test.ts apps/web/navigation.test.ts apps/web/savings.test.ts` passed all 6 tests (0 failures, 0 skips), including denied, malformed and successful list response cases. `npm run typecheck --workspace @travel/web` passed. `git diff --check` reported only LF-to-CRLF warnings. These tests validate the shared response classifier and existing navigation/savings; actual redirect timing, back/forward cache and the changed rendered screens still require browser regression against the loopback preview. No fresh PostgreSQL suite, production build, browser/device test, payment, commit or push was performed in this continuation.
