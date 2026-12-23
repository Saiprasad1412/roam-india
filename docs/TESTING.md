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
