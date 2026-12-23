# Travel Marketplace
Fresh Phase One workspace. A modular travel marketplace with customer and operator experiences. This is a local prototype, not a live booking service.

## Development
`npm install` from this root, then `npm run dev:web` (port 3000) or `npm run dev:api` (port 4000). Check `npm run typecheck` and `npm run build`.

## Structure
- `apps/web`: Next.js App Router, TypeScript, Tailwind CSS
- `apps/api`: Node.js/Express API (health check only)
- `database`: PostgreSQL migration and seed plans, no live connection
- `docs`: decisions, roadmap and testing records

Phase Two must be explicitly approved before production integrations.
