# Cocoa

The website for Cocoa, a Hack Club website jam where teens build their first personal website at
in-person events across the US and Canada. A single-page Astro 7 site styled with Tailwind CSS v4.

## Commands

- `npm run dev`: dev server at http://localhost:4321
- `npm run build`: production build into `dist/` (there are no tests, so this is the check that
  the site compiles)
- `npm run preview`: serve the last build

Use Node 24 (see `.nvmrc`). Astro needs Node ≥ 22.23.4.

## Layout

- `src/pages/index.astro`: the whole page, section by section, with its copy in data arrays in
  the frontmatter
- `src/components/`: `Card`, `Outline`, `WobblyImage` (the hand-drawn look) and `Footer`
- `src/lib/wobble.ts`: generates the hand-drawn outlines, lines and edges
- `src/styles/global.css`: design tokens (`@theme`)
- `src/assets/`: images, rendered through Astro so they're optimised

## Rules

- Read and follow the design guide below before any visual change.
- Don't commit unless asked.
- Always write "Hack Club", never "Hackclub", "hack club" or "HackClub".

@DESIGN.md
