# Customer journey checkpoint · 24 December 2026

Baseline 238a370. The independent verification entry at the end of the payment history section in TESTING.md supersedes the earlier stale API result. It records 24 migrations with 024 replayed, the restricted payment rollback fixture, 56/56 PostgreSQL API tests and 2/2 savings tests. The updated proxy denied anonymous history, returned empty results for a synthetic customer and rejected an invalid page. This audit adds navigation only, with no schema change. This map describes implemented paths, not end-to-end browser certification.

| Intent | Route and handoff | Boundary |
| --- | --- | --- |
| Discover | / search → /packages. /#guide explains the flow. /destinations → /destinations/[slug] → /packages or /services with destination filter | Published demo catalogue |
| Compare | /packages → /packages/[slug] → wishlist, customize or departure holds | Comparison stays on listing |
| Browse services | /services, /hotels, /restaurants, /transport, /guides → /services/[slug] → same destination packages | Fictional unit prices, no service checkout |
| Plan | /planner → package detail or /emi | Local rules only. Savings splits example totals without credit or collection |
| Sign in | /login ↔ /register → validated customer return or /account. /account#profile and /account/security manage profile, password and sessions | Customer password flow. Reset delivery disabled. Google gated |
| Save and customize | /wishlist → package. /customize?package=slug or blank /customize → /trips → /customize?id=UUID | Private drafts. Custom trips without a package have no fixed price |
| Hold | Package departure → /holds | Expiring synthetic capacity only |
| Simulate | Eligible package draft → /checkout?draft=UUID → /bookings → /bookings?id=UUID | Explicit demo action. Checkout has no standalone shortcut. No supplier confirmation |
| Inspect | Booking detail → /payments?booking=UUID or account → /payments | Private test history. Matching hold required for gated test order, independent of demo checkout. Cancellation does not imply refund |
| Follow up | /notifications → booking or holds. /support accepts booking or id query. /reviews lists eligible simulated fulfilments | In-app only, private moderation, no public testimonials or external agent |
| Apply | /become-partner | Fictional application only, no role grant |

Staff routes remain separate under /workspace/login and /workspace with scoped admin, partner, finance, ops, support and marketing tools. Customer links grant no staff permissions.

## Next checkpoint

Use a clean browser and synthetic account. At phone and desktop widths tab through the menu, open with Enter or Space, dismiss with Escape and check focus returns. Check the home guide anchor, destination filters, comparison, login → registration → original package, wishlist, draft editing, holds and explicit simulated checkout. Inspect booking history, notices, support, review eligibility and savings. Repeat private deep links signed out and as a different customer. Confirm no leakage and record browser results before visual polish.

Keep live use blocked pending contracted supply and availability reconciliation, merchant onboarding and KYC, approved HTTPS origin, private secrets, verified callbacks and webhooks, late capture handling, refunds, disputes, consumer and privacy review, operational monitoring, security tests and recovery drills. Razorpay remains test-only and disabled. Google needs its own client and redirect verification. Recovery needs secure single-use delivery and abuse controls. External messaging, partner credit and AI each need separate scope, consent, provider review and cost controls. No production readiness implied.
