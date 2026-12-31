# Decisions
- 2026-12-23: Sai requested a clean start in a separate D: drive workspace. Preserve the older GitHub project and do not overwrite it. Continue with Next.js + TypeScript, Tailwind CSS, Node.js and PostgreSQL. Review one page at a time; Home first.

- 2026-12-24: Future AI chatbot, AI-assisted trip planning, recommendations, and comparison tools will be designed as a separate modular service boundary. Phase One remains UI and planning only; no paid AI APIs.

- 2026-12-24: Home uses provisional Roam India branding, original inline SVG scenery and local destination-only search. A blank query shows all examples. Account preview is informational.

- Home photo pass uses local WebPs with the original illustration on load failure. Search sits separately from the houseboat image to preserve contrast. Edit provisional copy in apps/web/src/lib/brand.ts and palette in apps/web/src/app/globals.css. See IMAGE_CREDITS.md.

- 2026-12-24: Sai deferred final naming and requested more polish and stronger Araku photography. Provisional branding is centralized, with updated real photographs and image license records. Prefer dev-server previews rather than production builds after each small edit.

- Sai preferred a more characteristic Araku landscape over ordinary fields; selected a golden misty Eastern Ghats sunrise taken near Araku, with photographer credit and CC BY-SA 4.0 license retained.

## Tour packages · Phase One
The header opens /packages. Home retains inline results and links to the same query. Listing filters and sort update the URL. Two selections persist across filters in page memory only. Demo totals cover one person before taxes and travel to pickup. Disclosures and a native comparison dialog keep the flow on one page.

## 24 December 2026 IST · Phase Two
Sai authorized incremental functionality-first development, superseding the Phase One gate. Local PostgreSQL and customer identity first. Keep Next App Router, TypeScript, Tailwind, Node/Express and PostgreSQL. No external transactions or messaging. See ROADMAP.md for status and database/migrations/README.md for setup.

## Google identity
Use official google-auth-library, authorization code with S256, five-minute single-use browser-bound state, nonce and customer-only sessions. Migration 002 permits exactly one authentication method per user. No linking by email or provider token storage. See GOOGLE_SIGN_IN.md.

## Local catalogue
003 uses whole integer INR per person, stable slugs identical to earlier comparison IDs, a fictional operator and demo-only rows. Runtime SELECT is limited to a security-barrier view requiring a published public package and public destination and operator. Owner seed and grants are separate. Home retains its local demo preview. Listing and detail use Express without mock fallback. Compare selections are in-memory snapshots during filtering, not persisted across navigation.

## Persistent customer wishlist
004 stores one row per customer and catalogue slug. The server uses the locked active session and current customer role. Explicit user predicates and transaction-local row security isolate customers. Adds and listing use public_catalog. Unpublished items stay stored but invisible and return on republication. Deleted packages and users cascade. Removal only touches the signed-in customer and does not reveal package existence. Duplicate requests preserve saved_at. Only actual changes append wishlist_added or wishlist_removed audit actions.

Save controls share a server-confirmed snapshot. Guests return to a narrowly allowed local package or wishlist URL after password sign-in and must choose Save explicitly. Sign-in never implies saving. The dashboard links to the existing profile editor, wishlist and package browser.

## Customer planning · 005
Drafts belong to the locked session customer, with explicit owner predicates and transaction-local row security. Creation, changes and confirmed permanent deletion log action and actor only. No uploads or identity documents. Optional notes are plain text up to 500 characters. Dates are calendar days validated after today in IST (UTC+05:30) at save time. Travelers range from 1 to 12.

A package draft uses the public catalogue place. Current whole INR per-person demo price multiplied by travelers is recalculated when read. Preferences are unpriced. No taxes, pickup travel, extras, quote, reservation, inventory check or charge. Custom plans have no estimate. Unpublication hides linked catalogue information and estimate while preserving the draft destination. Editing such a draft saves it as custom. Package deletion detaches the draft.

## 006 · Simulated / no reservation / no charge
Only an owned future package draft with 1–12 travelers and a currently published public fictional package qualifies. Review uses IST dates. A revision covers draft identity and update time, date, group size and catalogue terms. Creation repeats the eligibility and revision checks inside INSERT SELECT. PostgreSQL derives the total from whole INR per person times travelers. Taxes, travel to pickup, preference changes and extras are excluded. No quote, inventory, payment or operator workflow.

The browser retains a random request key in tab session storage per review while an outcome is uncertain. An explicit later creation after a successful response uses a new key. The locked customer row serializes writes. The unique customer/key pair replays the same draft and revision even after draft deletion or cancellation. Mismatches return 409. The snapshot survives draft and package changes. Cancellation is terminal and repeatable without extra audit events. Only the actor and transition are audited. Ownership uses the active customer session, explicit predicates and transaction-local RLS. No payment or identity data is collected by checkout.

## Local support · 007
The locked customer session supplies ownership. Row security and composite foreign keys constrain messages and optional simulated booking links. The original message and follow-ups are customer-only, append-only and ordered by generated sequence. Closure and reopening are idempotent. Closed threads reject follow-ups. Transactions audit the actor and action without content. No staff responses, uploads, notifications or external delivery.

Use fictional text only. Limits are 100 subject and 800 message characters. The API rejects unexpected fields, control characters and some common sensitive patterns. Pattern checks cannot detect every sensitive detail. Text is stored locally in plain form.

## Workspace boundaries
Separate provisioned password sign-in, one shared revocable browser session, live role checks and explicit self-read capabilities. No administrator bypass. The 008 trigger revokes sessions on role or disabled-state changes. Role capability matrix and synthetic-only verification are in WORKSPACES.md. No provisioning or customer data actions in the UI.

## 009 · simulated onboarding
One private application per customer. Only fictional organization, operating region, one to five distinct service categories and a short profile are collected. Plain text validation rejects numbers, contact syntax and common sensitive labels. It cannot establish whether text is fictional. No outreach, uploads, verification, agreement, role changes or partner workspace access.

The locked customer session supplies ownership alongside RLS. Draft edits and status transitions require the current application ID and revision. Repeat submit or withdraw against the same resulting state returns the unchanged record without a duplicate audit event. Stale edits or transitions return 409. The database trigger prevents editing submitted or withdrawn details. Audit records contain actor and action only.

## 010 · simulated partner review
Only the explicit admin review capability can see the submitted fictional profile projection. The shared server checks its locked live session and CSRF for writes. Database functions verify transaction-local session and actor context. They never expose account fields. Application text is customer-entered and must stay fictional. No direct review writes are granted. One immutable decision per submitted revision is recorded with the actor and time, alongside a content-free audit event. The function locks the submission and rejects stale and duplicate decisions. The customer policy exposes only their matching currently submitted revision. Withdrawal removes that view and resubmission starts without a decision. Historical foreign keys restrict hard deletion of referenced records. No actual acceptance, verification, outreach, contract or role change occurs.

## 011 · partner package drafts
Proposal records are private and demo-only. There is no publication path or inventory link. The API locks the session and partner identity, checks the exact capability, and sets transaction-local actor and session hash for RLS. Both ownership and current partner role are verified. Content edits require a matching draft revision. Only draft → submitted → withdrawn → draft transitions are supported. Immediate submit and withdrawal retries are no-ops without repeated audit events. Audit logs contain actor and action only.

Text fields accept bounded descriptive text without digits, contact syntax or common sensitive labels. Validation cannot establish whether a name is fictional. Use synthetic examples only. Prices are whole INR per person, not quotes.

## 012 · finance demo report
Only the finance capability can read the single-row simulation aggregate. No record-level output, customer fields, mutation endpoint or payment workflow. Count by creation date in IST and current simulated status. Include cancelled records in the combined hypothetical amount, using the original whole-INR snapshots. Later cancellation changes the breakdown for the original creation period. SQL and API validate the range. The API checks count and amount identities using exact integer arithmetic and rejects inconsistent results.

## 013 · private simulated operations
The ops-only queue uses a separate checklist table and an indexed 24-character reference derived from the random booking UUID. No underlying identifiers, identity, money or contact fields are returned. Missing checks default to false. The write function locks the still-active booking to serialize with cancellation and other checklist writes. Only actual checklist changes audit the ops actor, task and direction. Cancellation hides the simulation and freezes its checklist. No booking or customer state is modified by operations.

## Local demo case handling
Support claims serialize with customer status changes on the ticket row. Release and customer close invalidate the claim UUID. Reopening starts unassigned. Each agent sees only their own responses while holding a claim. The owning customer sees all simulated replies interleaved with their messages, including after closure. No booking fields, user profiles, contact channels or external deliveries are part of this workflow. Audit actions contain no message text. Only fictional text is permitted. Pattern checks and masking of suspect older text cannot reliably detect all personal information in prose.

## Private marketing drafts
Marketing uses a fixed demo category, objective and channel vocabulary. Optional calendar dates are planning notes only. Ready stays private. Archive replaces destructive deletion and reopening restores editability. The live marketing session and owner constrain RLS. A revision guards edits, and only applied actions produce actor/action audit entries. Use fictional text only. Pattern checks cannot detect every personal detail or promotional phrase.

## Public destination browsing
Home submits a native GET to /packages?q= so search and comparison share the catalogue. GET /api/destinations and /api/destinations/[slug] aggregate only public_catalog. Each visible destination has at least one published demo package. Prices are whole INR per person. Exact destination filtering uses the stable slug independently of region and free text. Destination photography is keyed by verified slug. Unmapped destinations omit the photo. No migration or grant changes.

## Service inventory
Migration 016 uses the existing public destination and operator flags plus active, public and demo checks. Only the public_services view is readable by the runtime. Whole INR prices have a category-specific unit. Budget requires one category and mixed results use category and slug order. Listings use fictional labels without provider photographs, contact, live rates or booking actions.

## Test-only provider boundary
Sai authorized a test-only exception to the earlier mock-only boundary. Isolate intent state from simulated bookings and finance. One intent per immutable booking, no automatic reissue after uncertain creation. See TEST_PAYMENTS.md.

## Demo holds
Ownership and request UUID uniquely identify an attempt. Replaying an identical request returns the same hold without renewal. The function validates the customer session, serializes per customer and then locks the selected departure. A separate statement counts unreleased, unexpired seats after locking under READ COMMITTED. Other isolation levels fail closed. Release only reduces consumption. Counts and expiry have no runtime edit path. The ten-minute window ends earlier at midnight IST on departure day. Availability is a snapshot, checked again on create. No cleanup or external calls occur inside the transaction.

## Test allocation boundary
Use immutable one-to-one links and the original booking snapshot for pricing. Customer operations take session and user locks first. Conversion locks booking, intent, departure, hold and then the public catalogue source rows. Capacity creation serializes on that same departure. Release only locks the hold after authentication and never waits on a booking. Allocation changes the existing seat claim in place. Cancellation serializes on the booking and fails closed after allocation. No network request occurs inside these transactions.

## 020 review policy
Serialize test review changes on the booking with the same departure-before-hold ordering as allocation. Keep exception acknowledgment independent of customer cancellation. Permit one final simulated decision per intent. No refund state is inferred from cancellation or acknowledgment.

## Local API hardening
Express sets no-store, nosniff, no-referrer, framing denial and restrictive API-only CSP. It rejects ambiguous session or OAuth binding cookies, malformed query escapes, URL bytes above 4096 and more than 32 query components. Auth writes require object JSON, the existing exact Origin and custom header. Trip updates retain their validated id query. Session validation checks expiry again after the row lock. Test callbacks still verify raw signatures before acting on events. Signed malformed payment IDs are rejected before provider reads.

Separate per-process fixed-minute limits cover discovery (300), test webhooks (60), authenticated customer checkout (30) and the existing password and Google start quotas (12 each). No trust in forwarded IPs. Service destination options fail closed beyond 500 distinct choices pending a paginated selector.

## Discovery plan review

No index migration. Static review of the public SQL and existing keys found no measured need for an additional index. database/tests/discovery_plans.sql runs representative EXPLAIN (ANALYZE, BUFFERS) queries on the synthetic restore only. Compare actual and estimated rows, rows removed, sort memory, temp I/O, buffer reads and correlated subplan loops. Record the database version and repeat after warming. Do not force index scans.

- Public package filtering uses literal substring matching over a concatenated expression. An ordinary title B-tree will not accelerate that expression. The exact count also requires processing the filtered set. Destination summaries aggregate the visible catalogue.
- Service browsing orders by kind and slug and separately reads distinct destinations. Twelve rows do not justify a composite filter index. Check rows removed and sorting at representative scale first.
- Departure lookup already has a unique slug/date key and a partial demo_consumption index on departure_id and expires for unreleased holds. Test allocation changes the expiry predicate. Inspect correlated loop counts before considering any replacement. This drill deliberately has no hold data, so it cannot measure that cost.

Small-table scans can be appropriate. Literal-value plans omit some optional predicates and may differ from parameterized runtime plans. No measured plan or production speedup is claimed.

## Local customer inbox
Source changes and notices commit together. Unique booking or hold identity plus event kind prevents duplicates under the existing one-intent, one-decision model. Only the first read timestamp can be changed. Source deletion cascades. No event payload, provider identifier, staff identity or contact field is returned. Only an owner-scoped booking reference is exposed for navigation.

Existing events import as read to avoid a false unread backlog. Legacy payment capture times were never stored, so their ordering uses import time and the UI labels all imports historical. Hold expiry is computed dynamically with no background notification. Unread count spans all pages. Pages use descending recorded time and UUID with a customer-scoped cursor. Refresh retrieves new events. No external delivery or browser push.

## Password and session settings
GET /api/auth/security exposes current session start and expiry, password capability and the count of other active sessions. POST accepts exactly currentPassword and newPassword or the single action revokeOthers. Existing logout signs out here. Customer role, live session, exact origin, JSON and custom request header are required. Eight structurally valid change attempts per minute share one local process quota. This can cause contention and is not a distributed abuse control.

Express checks the current password using scrypt and derives a separately salted replacement after releasing the authentication locks. The SQL function locks the account then session, rechecks customer role, enabled status, expected encoded password, token, expiry and absence of Google identity. It replaces the hash, revokes all old sessions, creates a new opaque session with the original deadline and audits the action in one transaction. Only a committed success sets the HttpOnly SameSite cookie. Stale unauthorized requests no longer clear a potentially newer cookie. A lost response may require signing in again. Revoking other sessions affects existing sessions only.

The API runtime remains a trusted boundary. It already has access to stored hashes and session issuance. The SQL comparison guards stale writes and does not prove knowledge of plaintext independently of Express. Protect runtime access, disable sensitive SQL parameter and request body logging, and review grants before any deployment.

### Future recovery design only
No reset endpoint, token generation, public reset link, delivery or mail/SMS service exists. Before enabling recovery require a verified channel, approved delivery and abuse controls. Return uniform responses for existing and unknown accounts. Bind a short-lived random single-use challenge to a customer, purpose and credential version, persist only a digest, limit attempts and invalidate older challenges. Deliver privately only to a verified channel. Never return challenges through the request API, logs, analytics or support tooling. Atomically consume and revoke all sessions on successful reset, require fresh login and audit only non-sensitive events. Google-only accounts remain provider-managed until a separately verified linking or recovery design is approved.

## Private simulated reviews
All three operations planning checks on an uncancelled owned demo booking qualify a customer for this exercise. This does not establish actual travel, even when the departure date has passed. Removing a check or cancelling hides the record and blocks further mutations while ineligible. Writes lock the booking and recheck eligibility. One draft per booking, with a revision increment on each change. A repeated identical action on the immediately prior revision is harmless. Conflicting edits and stale decisions are rejected.

Only submitted text and demo rating reach support with an opaque review reference and revision. Staff may return for changes or mark reviewed privately. Append-only decisions preserve actor, timestamp, outcome and submitted revision without copying free text. Prior draft versions are not archived. Validation reduces obvious contact and identifier entry but cannot detect all personal information. Use fictional text only. No public projection or aggregate rating exists.

## Trip planner boundary
The /planner preview is a deterministic catalogue search. No model, training, third-party API, stored profile or booking action is involved. Anonymous GET /api/planner accepts only exact days (1–30), travelers (1–12), whole INR group budget (1–999999999), optional destination slug and optional ISO date from tomorrow through 365 days ahead in India. A process-wide quota allows 30 requests per minute. Request URLs contain preferences. Avoid logging them.

The public_catalog projection gates every candidate. A date additionally requires a public_departures row with enough fictional seats at query time. Blank dates skip seat checks. The inclusive cap is floor(group budget / travellers). Totals use the listed integer price multiplied by party size. Exclusions remain separate. No alternative is substituted for an empty result. The planner reads at most 24 qualifying packages, ranks by price then slug and returns up to three. The destination picker loads the first 24 public destinations. No new grants or migration.

TripRanker receives copies of structured preferences and candidate fields. Only returned IDs in the eligible set are accepted and duplicates are ignored. Response facts and links come from catalogue records. The local rules label must change before any future model is enabled.

## Customer test history and trip savings

GET /api/auth/payments uses a locked customer session and a fixed-search-path projection that checks ownership and live session again. Optional booking UUID and page 1–10000 select ten records plus one internal lookahead. Unknown and unowned references both give empty lists. Sort by booking creation then UUID because test intents lack a creation timestamp. Concurrent inserts may shift pages. The current test intent state, closed checkout flag and demo booking cancellation are independent. A capture remains historical after cancellation. No refund inference, provider references or finance notes. INR amounts travel as decimal strings of integer paise.

The /emi route only divides a hypothetical amount in the browser. It stores nothing and has no checkout connection. Before considering partner finance, require separate scope approval, partner due diligence and contracts, specialist review of applicable obligations and disclosures, explicit consent and data minimization, secure integration and independent testing, verified cost and repayment terms, and procedures for disputes, cancellation, refunds and reconciliation. No eligibility assessment or lending is implemented.

## Customer discovery after 238a370

Group account links by intent. Keep checkout contextual to a draft. Password login and registration preserve one allowlisted customer destination with strict query shapes. Reject external, duplicate, staff and malformed targets to /account. Forgot password is an informational disclosure only. No reset form, token or delivery.


## Customer collection state hardening

Private demo holds and reviews must not imply a successful empty result until the API returns a successful collection. Loading, sign-in redirect, unavailability and successful results are separate client states. Expired authentication clears the current collection before navigation; authorization denial clears it and reports unavailability. The customer review editor follows the same sign-in redirect on an expired mutation instead of presenting it as a retryable edit. On a persisted browser history restore, these screens clear their client collection and reload from the API. This is a client-side usability and stale-data mitigation, not an access-control or browser-cache guarantee: server role, ownership and no-store checks remain the boundary. No schema, grants, live accounts or provider changes.
