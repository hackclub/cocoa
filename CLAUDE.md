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
- `npm run schema`: print the live Airtable schema (read-only)

The homepage map needs `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID` in `.env` (copy `.env.example`).
These point at a **sanitized map base** that holds only public city names, not the main
"YSWS - Cocoa" base with applicants' details (see [AIRTABLE.md](AIRTABLE.md)).

Use Node 24 (see `.nvmrc`). Astro needs Node ≥ 22.23.4.

## Layout

- `src/pages/index.astro`: the whole page, section by section, with its copy in data arrays in
  the frontmatter
- Every route renders on the server (Node adapter, `output: "server"`) except the homepage,
  which sets `prerender = true`. The only server route is `src/pages/api/map-pins.json.ts`
- `src/middleware.ts`: closes Astro's on-demand `/_image` endpoint in production (nothing uses it;
  the pages are prerendered). Leaving it open lets anyone make the server re-encode images
- `src/lib/places.ts`: the cities with an approved event, for the map, read from the sanitized
  base through `src/lib/airtable.ts` (read-only) and geocoded by `src/lib/geocode.ts`
- `src/lib/flags.ts`: switches for unfinished parts (currently empty — the event map has
  launched, so its "Coming soon" switch was removed)
- There is no organizer platform yet. [PLATFORM.md](PLATFORM.md) explains how to build it,
  including how to restore the removed prototype from git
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
- Before any work on the organizer platform or admin, read [PLATFORM.md](PLATFORM.md).

@DESIGN.md
