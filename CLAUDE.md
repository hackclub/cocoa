# Cocoa

The website for Cocoa, a Hack Club website jam where teens build their first personal website at
in-person events across the US and Canada. A single-page Astro 7 site styled with Tailwind CSS v4.

## Commands

- `npm run dev`: dev server at http://localhost:4321
- `npm run build`: production build into `dist/` (there are no tests, so this is the check that
  the site compiles)
- `npm run preview`: serve the last build
- `npm start`: run the built server in production (`dist/server/entry.mjs`). It's a Node
  service, not a static site: it needs `HOST=0.0.0.0` and `PORT` in the host's environment
- `npm run seed`: fill an empty Airtable base with test data
- `npm run schema`: print the live Airtable schema (read-only)

The platform needs `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID` in `.env` (copy `.env.example`).

Use Node 24 (see `.nvmrc`). Astro needs Node ≥ 22.23.4.

## Layout

- `src/pages/index.astro`: the whole page, section by section, with its copy in data arrays in
  the frontmatter
- Every route renders on the server (Node adapter, `output: "server"`) except the homepage,
  which sets `prerender = true`
- `src/pages/organizers/[event]/*` and `src/pages/admin/`: the event platform. It has its own
  copies of the shared pieces (`AppBase`, `AppCard`, `AppOutline`, `src/styles/app.css`) so its
  styling can't reach the homepage
- `src/lib/data.ts`: the platform's data, read from Airtable through `src/lib/airtable.ts`
  (attendees are still mock); `src/lib/session.ts`:
  the signed-in user and who can do what (`can`); `src/lib/flags.ts`: switches for unfinished
  parts (the Attendees tab is off until Attend syncs into Airtable)
- `src/layouts/AppLayout.astro` / `OrganizerLayout.astro`: the platform's sidebar shell
- `src/components/`: `Card`, `Outline`, `WobblyImage`, `DrawnArrow`, `SiteWindow` (the hand-drawn look), `EventMap` (the
  hero map, with pins from `src/pages/api/map-pins.json.ts`) and `Footer`
- `src/lib/wobble.ts`: generates the hand-drawn outlines, lines and edges
- `src/styles/global.css`: design tokens (`@theme`)
- `src/assets/`: images, rendered through Astro so they're optimised

## Rules

- Read and follow the design guide below before any visual change.
- Don't commit unless asked.
- Always write "Hack Club", never "Hackclub", "hack club" or "HackClub".
- Before any Airtable or database work, read [AIRTABLE.md](AIRTABLE.md) for the base's tables
  and fields. Check the live schema with `npm run schema` when a field matters, and update
  AIRTABLE.md if they differ.
- Never change the Airtable schema (tables, fields, types, select options) without approval.
  Summarise the change and why it's needed, and wait for a yes before making it or writing code
  that depends on it.
- Before uploading, storing or deleting images, read [CDN.md](CDN.md) for the Hack Club CDN API.
- Before any login, session or user-identity work, read [AUTH.md](AUTH.md) for Hack Club Auth
  (OIDC).

@DESIGN.md
