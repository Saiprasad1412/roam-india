# Architecture and scalability

## Initial architecture
A TypeScript monorepo with a separately deployable Next.js customer-facing application and a modular Node.js API. PostgreSQL is the planned transactional database; no live database is connected in Phase One.

## Domain boundaries
Identity and access, catalog and destinations, partners and verification, packages and itinerary, pricing and quotes, booking inventory, payment and refunds, support, notification and audit.

Each module owns its validation and data access, has typed service interfaces, and avoids directly reaching into another domain's storage. Begin as a modular monolith to reduce operational overhead. Extract high-throughput domains only when observed load or ownership requires it.

## Future scale strategy
- Keep API stateless and use horizontally scalable workers. Prefer PostgreSQL constraints, transactions, indexes and migrations before distributed caching.
- Add read replicas, cache, background jobs, outbox and event processing when measured demand justifies them. Introduce queues for notifications and long-running quote work; never make an asynchronous message the sole payment ledger.
- Separate partner visibility and customer data with least-privilege authorization. Design idempotency and reconciliation for future bookings, payments and refunds.
- Use a clear quote version, immutable money ledger, audit events, structured logs and trace IDs. Establish backup and tested restore objectives before production usage.
- Use object storage/CDN for travel imagery in later phases. Start locally with optimized assets and avoid unauthorized paid dependencies.

## Phase One boundary
Existing API health route is local only. The database folder holds design and migration placeholders. The home page is the first UX iteration; no production account, provider, bookings or payments.

## AI capability roadmap (future phase)
Create a distinct AI application/service boundary when approved. It should serve the chatbot, itinerary suggestions, destination and package recommendations, comparison explanations, multilingual assistance (Telugu and English), and operator/support copilots. Keep provider selection interchangeable behind interfaces; use retrieval over verified catalog and itinerary data, with citations, consent-aware personalization and evaluation. Use typed, authorized tools to query availability and prices; AI must never invent prices, book, pay or make financial commitments without the validated business workflows and user authorization. Track model cost, latency, safety, quality, and fallback behavior. Phase One only documents these boundaries; no model calls, paid APIs, vector databases or live agent actions.
