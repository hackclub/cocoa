# Cocoa

The website for [Cocoa](https://cocoa.hackclub.com), a Hack Club website jam. Teens get together
for a day, learn the basics of the web and leave with a personal website that's entirely their
own — at in-person events across the US and Canada.

This repo is the public site: the homepage, the organizer guide at `/docs`, and a template
organizers copy to make a page for their own city.

## Running it locally

You'll need [Node 24](https://nodejs.org) (see `.nvmrc`; Astro needs ≥ 22.23.4).

```sh
npm install
cp .env.example .env   # optional — see below
npm run dev            # http://localhost:4321
```

The site runs without any configuration. The only thing that needs credentials is the pin map on
the homepage, which stays empty until you fill in `.env`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at http://localhost:4321 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the last build |
| `npm start` | Run the built server (`dist/server/entry.mjs`) |

It's a Node service rather than a static site, because the map's pins are fetched at runtime. In
production it needs `HOST=0.0.0.0` and `PORT` in the environment. There's a `Dockerfile` if you'd
rather not think about that.

### The map

`AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID` point at a **sanitized Airtable base** that holds nothing
but the public city names of approved events — no personal data, by design, so that a bug on the
public server can't leak any. See [AIRTABLE.md](AIRTABLE.md) for how that works and what the
token should be scoped to.

## Adding your city's event page

If you're organizing a Cocoa and want a page for it:

1. Copy [`src/pages/template.astro`](src/pages/template.astro) to `src/pages/<your-city>.astro`,
   lowercase — it becomes `cocoa.hackclub.com/<your-city>`.
2. Edit the `event` config block at the top. Everything you need to fill in is marked `▶ TODO`.
   You shouldn't need to touch the markup below it.
3. Open a pull request.

The template renders at `/template` so you can see what you're starting from.

## Project layout

- `src/pages/index.astro` — the homepage, section by section, with its copy in data arrays
- `src/content/docs/` — the organizer guide, as Markdown
- `src/components/` — the hand-drawn look: `Card`, `Outline`, `WobblyImage`, `SiteWindow`,
  `EventMap`, `Footer`
- `src/lib/wobble.ts` — generates the hand-drawn outlines, lines and edges
- `src/styles/global.css` — design tokens and the daisyUI theme

[DESIGN.md](DESIGN.md) is the design guide: the palette, the type scale, how the hand-drawn
outlines work and how to keep a new section consistent with the rest. **Read it before changing
anything visual.**

## Contributing

Pull requests are welcome, especially city pages and fixes to the organizer guide. For anything
that changes how the site looks, read [DESIGN.md](DESIGN.md) first.

Questions? Ask in `#cocoa` on the [Hack Club Slack](https://hackclub.com/slack), or email
[cocoa@hackclub.com](mailto:cocoa@hackclub.com).

## License

The **source code** in this repo is MIT licensed — see [LICENSE](LICENSE).

The **contents of `src/assets/` are not**. That folder holds photographs of real people at Hack
Club events and screenshots of personal websites their authors made. Those remain the property of
their respective owners and aren't covered by the MIT grant above; please don't reuse them. The
Cocoa and Hack Club names and logos aren't covered either.
