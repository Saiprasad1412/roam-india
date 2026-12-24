# Local workspaces

Use /workspace/login for provisioned staff and partners. POST /api/auth/workspace/login accepts only email and password. No workspace registration, role picker or Google login exists. The customer login and registration endpoints remain customer-only. The same HttpOnly session cookie and CSRF rules apply. Signing in rotates the current browser session. POST /api/auth/logout revokes it.

GET /api/auth/workspace checks the live session and database role. The /workspace landing route uses this result to select a dashboard. Every dashboard makes its own uncached server request with the requested scope. Only the session cookie goes to loopback Express. Guest sessions receive API 401, and wrong roles receive API 403. Unknown capabilities fail closed. Customer endpoints require customer role. The admin review capability has a separate, limited projection of submitted fictional profiles. No role inherits another role's permissions.

| Page | Capabilities | Future work, unavailable today |
| --- | --- | --- |
| /workspace/admin | workspace.admin.self.read, workspace.admin.partner-applications.review | Access reviews |
| /workspace/partner | workspace.partner.self.read, workspace.partner.packages.manage-own | Separate proposal review |
| /workspace/finance | workspace.finance.self.read, workspace.finance.demo-report.read, workspace.finance.test-reviews.resolve | No further access authorized |
| /workspace/marketing | workspace.marketing.self.read, workspace.marketing.demo-campaigns.manage-own | Shared review |
| /workspace/ops | workspace.ops.self.read, workspace.ops.demo-fulfilment.check | No supplier or inventory access |
| /workspace/support | workspace.support.self.read, workspace.support.demo-cases.handle-own, workspace.support.reviews.moderate | Manager reassignment |

Each self-read capability returns only the signed-in user's display name, email, role and own capability. Admin has no bypass. The verified admin dashboard also links to /workspace/admin/partner-applications. GET /api/auth/workspace/partner-applications lists submissions or accepts ?id=UUID. POST accepts id, revision and one of request_revisions, simulated_accepted or simulated_declined. Each read and write checks the current admin role. A decision records a local simulation only. It cannot grant permissions or change the application or applicant. No staff identity is shown to applicants, and no applicant account fields are returned to admins.

## Local owner procedure

No accounts are seeded or provisioned by migration 008. No extra runtime grants are needed. Keep role writes unavailable to the API. Never run the web service as database owner. Apply 008 before enabling workspaces. A change to role or disabled state revokes all sessions in the same database transaction, including sessions issued before the change. Operators performing these changes must have session revocation privileges.

For the synthetic check, use an isolated local PostgreSQL database named travel_local. From the repository root with the owner connection configured for the migration command, run npm run migrate -w @travel/api twice. Then run:

```powershell
psql -X -h 127.0.0.1 -U travel_owner -d travel_local -v ON_ERROR_STOP=1 -f database/tests/workspace.sql
```

The fixture creates a new random partner identity with an unusable password, exercises role changes and disable/re-enable only on that new row, then rolls everything back. It does not create a usable staff login. Restore restricted runtime credentials for application and API tests. The isolated Node test uses generated values in memory only.

### Future owner CLI provisioning, separate approval required

Do not use the rollback fixture to create accounts. If Sai later authorizes a specific local test identity, the owner alone may provision a **new** address in the disposable database. Use an interactive local CLI with hidden input and the existing hashPassword helper from apps/api/src/modules/security.ts. Validate with credentials and validName, check the exact authorized role against isWorkspaceRole, and use a fresh random UUID and unique lowercase @example.invalid address. Use parameterized SQL inside one owner transaction:

```sql
INSERT INTO users(id,email,display_name,password_hash,role)
VALUES ($1,$2,$3,$4,$5) RETURNING id;
```

Abort on collision. Never upsert, elevate a customer, accept a role from a public request or put a password in arguments, history, logs or seed files. No persistent provisioning command or admin credentials ship with this milestone. Actual admin creation always requires separate approval.

## Partner package proposals
Only the verified partner workspace links to /workspace/partner/packages. GET /api/auth/workspace/partner/packages lists the current partner’s fictional proposals or reads one by ?id=UUID. POST accepts create with demo=true and fields, edit with the same plus id and revision, or submit, withdraw and reopen with id and revision. No owner, status or publication input is accepted. Neither admin nor simulated application acceptance confers access. This private workflow never changes public_catalog. No external contact, inventory or activation.

## Finance · local simulated booking report

Only finance can open /workspace/finance/demo-report and GET /api/auth/workspace/finance/demo-report. The scoped landing page links to it. No administrator override. Both from and to must be supplied as YYYY-MM-DD or both omitted for the most recent 30 IST dates. The inclusive window is 1–366 calendar days from 2000-01-01 through today. Creation timestamps use midnight in Asia/Kolkata up to but excluding midnight after the last day.

Status is current at read time, so later cancellation reclassifies a record in its creation period. Active means simulated and not cancelled. The combined hypothetical INR includes both groups using the original immutable booking totals. Counts and amounts are decimal strings to avoid rounding. No customer or record identifiers, individual records, payment activity, revenue, payout, refund, tax or ledger operations are exposed.

## Operations · demo fulfilment

Only ops can open /workspace/ops/demo-fulfilment or use /api/auth/workspace/ops/demo-fulfilment. GET returns active, non-cancelled simulations ordered by trip date (IST), including past dates if still active. The projection contains a local opaque reference, package title, date, party size, pickup city and three flags. POST accepts exactly reference, item (itinerary, transport or accommodation) and checked (boolean). Retrying the same state has no extra effect. Cancellation removes the item from the queue and prevents further changes. Checklist completion has no effect on booking status. No supplier confirmation, communication, allocation or payment occurs.
## Support case boundary
Only support can open /workspace/support/demo-cases. GET /api/auth/workspace/support/demo-cases shows unassigned and self-assigned open references, category, creation time and ownership flag. A reference query returns the current holder's thread only. POST claim takes a reference. Release and reply require the current claim UUID. Reply also takes fictional single-line text up to 600 characters. Customer closure removes the claim. Neither admin nor any other role inherits this capability.


## Marketing drafts
Only marketing can access /workspace/marketing/demo-campaigns. GET /api/auth/workspace/marketing/demo-campaigns reads owned plans with optional id. POST supports create and edit with demo=true, ready from draft, archive from draft or ready, and reopen from archived. Existing records require id and revision. Ready for local review remains private and triggers no delivery.

## Finance exception queue
Only finance can access /workspace/finance/test-reviews. The queue shows opaque intent references, test amounts and review state without customer information. Decisions only simulate local cancellation. No provider refund capability exists.

## Private demo moderation
Only support may open /workspace/support/reviews and call /api/auth/workspace/support/reviews. GET lists eligible submitted revisions only. POST accepts changes or reviewed. Customers use /api/auth/reviews with save or submit on their own eligible demo bookings. No moderation outcome publishes anything.
