# Travel Marketplace working agreement

Work only inside D:\TravelMarketplace. Keep project files, development caches, temporary files and editor profile on the D: drive. Never write project files on C: or modify unrelated projects.

The existing private tour-package-marketplace GitHub repository is preserved as a reference. This is a clean local rebuild. Do not publish or overwrite a remote repository without discussing the destination with Sai.

Use Next.js App Router + TypeScript + Tailwind CSS, Node.js, Express and PostgreSQL. Do not change stack without discussion. Start modularly, not prematurely distributed. Keep UI components, feature modules, service boundaries, migrations, and shared contracts separated.

Phase One: architecture, responsive UI and working local navigation; explicit mock/demo labels. No production auth, live reservations, real charges, real EMI, paid APIs, or live databases. Do not enter Phase Two until Sai explicitly approves.

Design one page at a time, starting with Home. Keep top navigation limited to customer-needs; make destination search the primary action. Use a modern visual system, generous whitespace, clear hierarchy, responsive layouts and accessible controls. No fake review counts, invented assurances, or misleading transaction claims. First review the Home Page with Sai before redesigning other pages.

Update docs/DECISIONS.md, docs/ROADMAP.md and docs/TESTING.md as work progresses. Verify typecheck, build, browser behavior, keyboard navigation and responsive layout before reporting success. Keep reversible commits local unless the destination for push is agreed.

Future AI features: separate provider-independent AI module for chat, recommendations and itinerary planning; document boundaries now, never connect paid APIs or real transactions during Phase One.
