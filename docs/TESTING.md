# Testing record

## Foundation — 2026-12-24 IST
- Dependency installation completed (142 packages at initial install). Node v20.18.0; npm 11.2.0; Next.js 15.5.31.
- TypeScript check: web and API passed.
- Initial build failed because Tailwind 4.3.5 uses an ESM-only magic-string package not compatible with the installed Node runtime. Pinned Tailwind CSS and its PostCSS plugin to 4.1.18; frontend and API production builds passed after retry.
- Home is a foundation placeholder; visual redesign, viewport testing and interaction checks remain pending. No live database, auth, payments or booking connected.
