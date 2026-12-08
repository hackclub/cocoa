# Cocoa

The main site for [Cocoa](https://cocoa.hackclub.com), a beginner-friendly website jam by Hack Club.

This repo is the public site: the homepage, and a template to help you create your event's page

## Running it locally

You'll need [Node 24](https://nodejs.org) (Astro needs ≥ 22.23.4).

```sh
npm install
npm run dev    # Dev server runs at http://localhost:4321
```

The site will run fine with no configuration needed, but you'll notice that the map will be empty! This is because the 

| Command | What it does |
| --- | --- |
| `npm install` | Install any required packages and dependencies, (You'll need to run this command the first time you run the dev server, otherwise it will fail)  |
| `npm run dev` | Dev server at http://localhost:4321 |

## Adding your city's event page

If you're organizing a Cocoa and want a page for it:

1. Copy [`src/pages/template.astro`](src/pages/template.astro) to `src/pages/<your-city>.astro`,
   lowercase — it becomes `cocoa.hackclub.com/<your-city>`.`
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
