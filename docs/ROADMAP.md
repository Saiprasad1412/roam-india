# Phase Two · functionality first

Sai authorized Phase Two on 24 December 2026 IST. Visual refinement is deferred.

| Priority | Routes or workflow | Status |
| --- | --- | --- |
| Baseline | / and /packages | Existing demo search and comparison, account link updated, regression pending |
| 1 | /register, /login, /account | Local implementation pending verification. Display name editing and sign out on account |
| 1 | Express GET /health and /ready | Liveness and migration check implemented, unverified |
| 1 | /api/auth prefix with POST register, login, profile, logout and GET me | Next proxy and Express handlers implemented, unverified |
| 2 | Catalogue and details | Planned database-backed search and comparison |
| 3 | Wishlist and simulated itinerary | Planned customer ownership checks |
| 4 | Sandbox checkout, bookings and history | Planned quote snapshots, idempotency, simulated inventory and receipts |
| 5 | Partner and admin dashboards | Planned scoped inventory, approvals, permission management and audit review |
| 6 | Operations and support dashboards | Planned fulfilment, customer cases, cancellation policies and audited transitions |
| 7 | Finance and marketing dashboards | Planned simulated refund ledger, reconciliation and consent-based campaign planning without sends |
| Later | Modular AI | Provider-independent planning, recommendations and support. No integration |

Each milestone needs permission and ownership tests, migration rehearsal, audit review, browser accessibility and regression checks. Before deployment address TLS, recovery, verification, abuse controls, retention, monitoring and backup restoration. No external reservations, charges, payment providers, messaging or paid AI.

### Next authentication milestone
Sai requested Google OAuth (Continue with Google) in addition to password authentication. Implement a separate Google identity mapping by stable provider subject, state/nonce and code-verification protection, no unsafe email-only account linking. Require correctly scoped OAuth client credentials for real sign-in. Keep secrets out of Git. No live OAuth sign-in verified yet.

## Optional Google identity
Implemented GET /api/auth/google/status, POST /api/auth/google/start and GET /api/auth/google/callback plus login and registration buttons. Pending migration 002 verification, client setup and authorized browser testing. Explicit account linking deferred.

## Priority 2 update · local catalogue
Implemented /packages and /packages/[slug] against GET /packages and GET /packages/:slug on Express. Next proxies /api/packages and child paths. Listing supports q (100 characters), region, days, inclusive budget in rupees, sort (low, high, short, long), page (1–10000), limit (1–24, default 6). Stable slug tie breaks. Database rollout and browser review pending. Home demo search remains local. Wishlist and itinerary remain future work.

## Priority 3 · wishlist and account
Implemented /wishlist, /account dashboard navigation and package list/detail save controls. GET /api/auth/wishlist lists visible saved trips newest first. POST to the same path takes a package slug and boolean saved and returns the refreshed list. Pending migration 004, restricted-role integration and browser review. Itinerary, bookings and checkout remain separate future work.

## Priority 3 · customer trip drafts
Implemented /customize for new custom plans or public packages via ?package=slug, /customize?id=UUID for editing and /trips for viewing and confirmed deletion. Account and package detail links are in place. GET /api/auth/trips lists owned drafts or reads ?id=UUID. POST accepts create with plan, or update with plan and delete at ?id=UUID. Planning only. Pending migration, database and browser validation. Sandbox booking and checkout remain deferred.

## Priority 4 · sandbox only
Implemented My trips → /checkout?draft=UUID → Create demo booking → /bookings?id=UUID. Account and My trips link to /bookings history. GET /api/auth/bookings returns history, ?id=UUID returns one record and ?draft=UUID returns an eligible preview. POST accepts create with key, draft and revision or cancel with id. Local simulated records only. Migration, restricted runtime integration and browser verification pending. No live transaction or provider work.

## Customer support · local milestone
Implemented /support, /support?id=UUID and optional /support?booking=UUID from demo history. Account links to support. GET /api/auth/support lists owned requests or returns a thread by id. POST supports create, follow, close and reopen. Local customer records only. Migration and browser verification pending. Staff workflows and external communications are outside this milestone.

## Workspace foundation
Local /workspace/login, /workspace and six scoped account views implemented. Only own account read and sign-out are available. See WORKSPACES.md for exact capabilities and deferred workflows. Pending database and browser verification. No real accounts provisioned.

## Customer partner application · local demo
Account links to /become-partner. GET /api/auth/partner-application returns the current customer’s application or an empty list. POST accepts create, edit, submit, withdraw and reopen. Draft → submitted for simulated review → withdrawn → draft. No reviewer is contacted. Administrative review, verification and activation are outside this milestone. Pending migration and browser checks.

## Admin partner review · local demo
Added the admin-only queue, detail and simulated decisions at /workspace/admin/partner-applications. Applicant status on /become-partner reflects only the matching submitted revision. See WORKSPACES.md for capability scope. Database and browser verification pending. Partner activation and operational permissions remain outside scope.

## Partner-owned demo proposals
Implemented /workspace/partner/packages and the partner-only list, detail, create, edit, submit, withdraw and reopen API. See WORKSPACES.md. Pending 011 database rollout and preview. No proposal review, catalogue publishing, activation or external action.

## Finance workspace · limited demo reporting
Implemented /workspace/finance/demo-report and GET /api/auth/workspace/finance/demo-report. See WORKSPACES.md for semantics. Migration 012, restricted fixture and browser verification pending. No real ledger, payments, revenue, payouts, refunds or taxes.

## Operations · local demo
Implemented /workspace/ops/demo-fulfilment and scoped GET/POST checklist API. See WORKSPACES.md. Pending migration 013, restricted rollback and browser verification. No real itinerary, supplier activity, inventory or reservation.

## Support workspace · migration 014
Implemented locally pending database and browser verification. Support can claim open demo cases, read the assigned thread, record local simulated responses and release. Customer status controls remain exclusive to the owner. No live helpdesk, reassignment by managers, outbound notifications or account actions.

## Marketing workspace · 015
Private demo campaign creation, editing, local readiness, archive and reopen implemented pending database and browser verification. No shared review queue, audience data, publication, scheduling, sends, tracking, promotions, spending or external services.

## Home and destinations
Implemented catalogue-backed Home previews, destination index and detail links, and exact package filtering. Removed duplicate static tours. Database and browser verification pending.

## Service discovery
Destinations links to /services with /hotels, /restaurants, /transport and /guides. Each uses the shared browser and /services/[slug] detail. Read-only demo inventory only. Owner rollback and restricted local PostgreSQL regression passed (39 tests). Interactive accessibility review remains pending.

## Test payments
Disabled Razorpay test order and verification foundation implemented. Owner fixture, independent concurrent PostgreSQL sessions, test merchant integration, browser and delivery verification pending. Live processing and fulfilment remain blocked.

## Demo departure inventory
Package details and /holds expose fictional capacity and customer history. Existing bookings and Razorpay test records remain independent. Future integration requires binding one active owned hold to the matching immutable quote and test order, atomically converting exactly once after verified capture under the departure lock. Route late or mismatched captures to reconciliation and refund review without restoring expired seats or promising fulfilment. Supplier commitments and live processing remain gated.

## Hold-bound test checkout
019 implements matching, gated test orders and atomic TEST allocation or exception review. Local PostgreSQL rollback and 47 integration tests passed; authenticated web proxy verified. Independent capture races and interactive browser checks remain pending. Review resolution, allocation cancellation, refunds and supplier integration remain unavailable.

## Test cancellation and finance review
Customer requests and finance exception handling implemented locally pending PostgreSQL and authenticated UI verification. No external refunds, settlements or supplier changes.

## Backend reliability
Local HTTP guards and regression tests implemented. Run the independent locking exercise in CAPTURE_RACE.md. Remaining risks include shared local quotas that can starve legitimate traffic, burst boundaries and process restarts, unpaginated private histories and queues, and clock skew between database and API. Distributed throttling, proxy/header verification, production TLS policy and operational monitoring remain open.

## Performance and recovery
Added a fixed loopback discovery benchmark and a synthetic-only PostgreSQL rehearsal. See TESTING.md and LOCAL_RECOVERY.md. Independent synthetic restore, permission checks and read-query plans succeeded; local benchmark 60/60 HTTP 200. No schema changes or production backup coverage.

## Customer inbox
Account links to /notifications. Customer-only GET /api/auth/notifications accepts optional after and limit (1–25, default 10). POST with action read and notice id marks one item read. Includes demo booking and hold changes, test captures, exceptions and simulated review outcomes. Database and authenticated browser verification pending.

## Customer security
/account/security supports password changes for password customers, current session details, sign out here and sign out other sessions. Google-only customers have session controls only. Password reset remains design-only with delivery disabled. Restricted local PostgreSQL and synthetic authenticated web proxy verified (51/51 tests). Interactive visual/accessibility and production readiness remain pending.

## Private review exercise
Customer /reviews and support /workspace/support/reviews implemented locally. Pending PostgreSQL and authenticated browser verification. Never promote synthetic reviews into testimonials. Real reviews require independently verified completed supplier fulfilment, production moderation, privacy and retention controls, fraud and dispute policies and separate publication approval.

## Trip planner preview
Destinations links to /planner. Local rules only, with public package details, group cost rationale and optional fictional departure filtering. Pending restricted database and interactive browser checks. AI providers and training remain disabled. See ARCHITECTURE.md for consent, evaluation and spend gates.

## After 8f3496b

Added customer test intent history at /payments from Account and individual demo booking details, plus the public /emi pre-trip savings calculator. Migration 024 and restricted-role verification remain pending locally. Checkout stays unchanged. Partner financing is outside this milestone.

## Navigation after 238a370

See [customer checkpoint](CUSTOMER_CHECKPOINT.md) for the route map, local status, browser walkthrough and launch gates. Next verify the synthetic customer journey at phone and desktop widths.


## Customer journey continuation — 31 December 2026

The 24 December customer proxy and narrow/desktop interactive checkpoint is recorded in TESTING.md and CUSTOMER_JOURNEY.md. The local uncommitted wishlist spacing fix remains intact. Fixed the observed misleading pre-login empty-state messages in demo holds and private reviews; both collection screens now recognize loading, authentication redirect, unavailable and verified results, reject stale unauthorized rows and reload on persisted history restoration. An expired review mutation redirects to sign in. Targeted web tests and incremental typecheck passed; the local preview listeners were stopped at this checkpoint, so browser regression, positive eligible-review isolation and further responsive checks remain pending. Do not treat the prototype as production-ready. Keep integrations and live transactions disabled.
