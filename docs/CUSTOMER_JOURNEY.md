# Synthetic customer proxy journey

`scripts/customer-journey.mjs` exercises the local web proxy and API. It is not an interactive browser or responsive keyboard certification.

## Before running
- Use an isolated, disposable local environment only. Verify that the web listener at `127.0.0.1:3100`, API and PostgreSQL point to the intended test project and data.
- Keep payments disabled in test mode and external integrations off. A loopback URL alone does not prove the backing data or integrations are isolated.
- Publish the demo `lake-cruise` package in INR and a future demo departure with at least two available seats. Use fictional data only.

## Run
- `node --check scripts/customer-journey.mjs` checks syntax without making requests.
- `node scripts/customer-journey.mjs` makes no requests. The only mutating invocation is `node scripts/customer-journey.mjs --create-synthetic-fixtures`.
- Run the opt-in command from the repository root only after verifying the environment above. Do not use it against live or shared data.

## Effects and limits
The opt-in run creates two random `example.invalid` customers and exercises wishlist, draft, demo hold, simulated booking and replay, payment history, notifications, support and cross-customer isolation. It does not place a payment order.

Cleanup attempts cancellation, hold release and sign-out, but fixture records remain. An interrupted run may leave partial state; inspect the local test environment and logs before retrying.

Each opt-in run creates more fixtures. See `TESTING.md` for recorded results and `CUSTOMER_CHECKPOINT.md` for the separate interactive walkthrough.