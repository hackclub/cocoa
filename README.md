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

Organizing a Cocoa? Here's how to get a page for it on the site. You don't need to understand the
rest of the codebase — the template is built to be copied.

1. **Copy the whole [`src/pages/template/`](src/pages/template/) folder** and rename the copy
   after your city, lowercase, keeping the `index.astro` inside it:

   ```sh
   cp -r src/pages/template src/pages/toronto
   ```

   That becomes `cocoa.hackclub.com/toronto`. Copy the folder rather than just the file — the
   imports inside reach up two levels, so an `index.astro` anywhere else won't find them.

2. **Fill in the `event` block** at the top of your new `index.astro`. Everything you need to
   change is marked `▶ TODO`: your city, the date and times, the venue and its Google Maps link,
   a one-line welcome, your schedule, and any FAQs specific to your event. You shouldn't need to
   touch the markup underneath — it's already styled to match the rest of Cocoa.

3. **Swap the venue photo.** Just above the `event` block is a placeholder import. Drop your own
   photo into `src/assets` (4:3, around 1200px wide) and point the import at it. If you don't
   have one yet, there are plenty from past events at
   [photos.hackclub.com](https://photos.hackclub.com).

4. **Have a look.** Run `npm run dev` and open `http://localhost:4321/toronto`.

5. **Open a pull request.** Someone will review it and get it live.

One thing not to change: the sign-up link is shared across every event page and set once in
`src/lib/site.ts`, so leave it out of your copy.

Curious what you're starting from? The template renders as-is at `/template`.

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
