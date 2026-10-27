# Cocoa design guide

How Cocoa looks, how it's built, and how to work on it. Read this before changing anything visual
on the site. It records the decisions behind the current design, so new sections match the ones
already there.

Cocoa is a Hack Club website jam: teens build their first personal website at in-person events
across the US and Canada. The look is **cosy and hand-made**: chocolate browns, soft pastels, a
bubbly display font and outlines that look drawn by hand.

## Working on a design

New sections usually arrive as a screenshot of a Figma frame. When implementing one:

- **The checkered background is a placeholder.** Ignore it and use plain white (`bg-white`, set on
  `<body>`). Coloured blocks that are part of the design, like the footer, keep their colour.
- **Figma frames are 1920px wide.** Measure positions and sizes against 1920 and convert them to
  proportions (see [Sizing](#sizing-and-responsiveness)), never fixed pixels.
- **Make it responsive across the full range:** small phones (~320px), tablets, laptops, 1920
  desktops and 2560px+ monitors (the owner works on a 27" 1440p screen). Check at least 500,
  ~900, 1920 and 2560 wide.
- **Check Chromium and Firefox.** The owner browses in Firefox. Anything involving SVG filters,
  masks or clipping must be checked in both, because they have rendered differently here before.
- **Keep the design's copy word for word**, but list any typos or inconsistencies you spot (for
  example "orgainzing") in your reply so the owner can decide. Fix obvious typos in labels only
  when you say so.
- **Ask when something is missing** rather than inventing it: photos that aren't in `src/assets`,
  link URLs, or content the design implies but doesn't give. Placeholders are fine if the owner
  agrees; mark them with a `TODO` comment.
- **Don't commit** unless asked. The owner commits their own work.
- Always write **"Hack Club"**, never "Hackclub", "hack club" or "HackClub".

## Stack

- [Astro](https://astro.build) 7 with a single page, [src/pages/index.astro](src/pages/index.astro).
- Tailwind CSS v4, configured in CSS in [src/styles/global.css](src/styles/global.css) (`@theme`).
  There is no `tailwind.config` file.
- Node 24 (pinned in `.nvmrc` and `.node-version`; Astro needs ≥ 22.23.4).
- Images go in `src/assets` and are rendered with Astro's `<Image>` (or `WobblyImage`, below) so
  they're optimised.

## Colour

Use the theme tokens, never raw hex values.

| Token | Hex | Used for |
| --- | --- | --- |
| `chocolate-300` | `#b88e80` | Card fills, secondary text on white (the hero date line) |
| `chocolate-500` | `#7a5547` | Default text colour, the footer background, the hero arrow |
| `chocolate-700` | `#5c3d31` | Every outline, the arrows, hover text on white |
| `pastel-blue-300` / `500` / `700` | `#c4dfe4` / `#a3b8bd` / `#819598` | Primary button fill / hover / border, link hover colour on dark backgrounds |
| `pastel-yellow-300` | `#fdf3c1` | Headings on the brown footer |
| `pastel-yellow-700` | `#c4b66a` | The sparkle icon in the hero |
| `pastel-pink-*` | `#f0a5b8` … | Available, not used yet |

- Text on brown fills (cards, footer) is **white**. Use `text-white/85` or `/75` for quieter text.
- The page background is white.

## Typography

Fonts load from Google Fonts in [src/layouts/Layout.astro](src/layouts/Layout.astro).

- **Cherry Bomb One** (`font-display`): headings, card titles, the nav. Never for body text.
- **Fredoka** (`font-sans`, the default): everything else.
  - Regular (400): body copy and answers.
  - Medium (`font-medium`, 500): the hero date line, footer links.
  - Semibold (`font-semibold`, 600): the email form and buttons, FAQ questions, footer credits.

Use the type tokens instead of picking sizes:

| Token | Use |
| --- | --- |
| `text-nav`, `text-hero`, `text-hero-sub`, `text-cta` | The hero only (sized to the viewport) |
| `text-section-title` | Large section titles |
| `text-card-heading` | Prominent card headings: event names, the FAQ title, past-events heading |
| `text-card-title` | Normal card titles ("Step 1", "What's Cocoa?") |
| `text-card-body` | Body copy inside cards |

## Sizing and responsiveness

- **The page stops widening at 1920px.** Each section's wrapper uses
  `mx-auto max-w-page px-gutter`. Beyond 1920 the 1920 layout is shown centred with white space
  either side. That's intentional and fixes layouts breaking on large monitors.
- **Use `--page-vw` instead of `vw`** for anything that should scale with the page width. It acts
  like `1vw` but stops at 1920px. Raw `vw` keeps growing and breaks the layout on wide screens.
  For example: `lg:w-[min(calc(27*var(--page-vw)),55vh)]`.
- **Sections below the hero are `@container`s** and size their contents in `cqw` (percentages
  of the section's width), usually as `clamp(min, Ncqw, max)` so they never get too small or
  too big. This keeps the Figma proportions at every width. Convert Figma measurements with
  `size ÷ 1728 × 100` (1728 = 1920 minus the gutters) to get `cqw`.
- **Breakpoints:**
  - Mobile: one column, content capped at `max-w-md`–`max-w-2xl` and centred.
  - `md` (768px): grids may go to 2–3 columns.
  - `lg` (1024px): the desktop layout from Figma.
- **Vertical spacing between blocks** uses `vh` (`py-[6vh]`, `gap-[4vh]`) on mobile, and `cqw`
  from `lg` up.
- **Decorative arrows are hidden below `lg`** (`hidden lg:block`).
- **Interleaved layouts** (the zigzag steps) keep a sensible order in the source for mobile and
  rearrange on desktop with `lg:col-start-*` and `lg:grid-flow-row-dense`.

## The hand-drawn look

The signature of the design is the **wobbly outline**: a thick `chocolate-700` line whose edges
have broad lumps plus small rounded scallops, and whose thickness varies slightly, like a marker
drawing. Anything with an outline should use it, not a CSS border.

It's plain generated geometry from [src/lib/wobble.ts](src/lib/wobble.ts). **Don't use SVG
filters (`feTurbulence` / `feDisplacementMap`) for it.** Firefox and Chrome render them with very
different strength, which is why this code exists.

| Need | Use |
| --- | --- |
| A box with an outline and brown fill (cards, headings) | `<Card>` ([Card.astro](src/components/Card.astro)): padding, white text, outline included |
| An outline behind custom content (form, FAQ row) | `<Outline class="[rx:…] [stroke-width:…]" />` inside a `relative isolate` parent ([Outline.astro](src/components/Outline.astro)) |
| A photo or map with a rounded wobbly frame | `<WobblyImage src alt radius strokeWidth seed />` ([WobblyImage.astro](src/components/WobblyImage.astro)) |
| An arrow or other drawn line | `wobblyLine(cubic(...) or polyline(...), strokeWidth, seed)` rendered as `<path fill="currentColor">` |
| A wavy top edge on a coloured block | `wobblyEdge(width, height, seed)`, as on the footer |

Notes:

- **`Outline` redraws itself in the browser** (a small script with a `ResizeObserver`), so it
  fits whatever size its parent becomes. It reads `rx` and `stroke-width` from its own classes.
- **`WobblyImage`, arrows and edges are generated at build time.** Give each a **unique `seed`**:
  it picks the wobble and, for images, the clip path id. Use a block of numbers per section
  (100s for the hero, 300s for steps, 500s for events…).
- **Typical sizes:** card outlines `clamp(5px,0.6cqw,10px)` thick with a `clamp(1rem,1.7cqw,2rem)`
  radius. Photo frames 6px thick with a radius of about 30 (in the image's own pixels). Arrows
  5–7 units thick.
- **`<details>` hides everything except its `<summary>` while closed**, including an outline
  placed inside it. Put the `Outline` on a wrapper around the `<details>` (see the FAQ).
- **Some photos already have their frames drawn in** (`image_1.png`, `image_2.png`): use those
  with a plain `<Image>`. Plain rectangular photos (the event photos) get `WobblyImage`.

## Components and patterns

- **Section headings** sit in their own `Card`, as in "Here's how you can get involved!",
  "Frequently Asked Questions" and the past-events heading.
- **Primary button:** pill, `bg-pastel-blue-300`, `border-[0.12em] border-pastel-blue-700`,
  `text-chocolate-700`, `hover:bg-pastel-blue-500`.
- **Secondary button on brown:** pill with a white border, filled white on hover.
- **Link hover:**
  - Text on brown turns `pastel-blue-300`. List links also slide `translate-x-1`.
  - Inline credit links draw an underline in from the left.
  - Link cards tilt and grow slightly (`hover:-rotate-1 hover:scale-[1.02]`).
- **Keyboard focus** must be visible wherever hover is styled (`focus-visible:` variants).
- **Expandable content** uses native `<details>`/`<summary>`, with no JavaScript. Separate column
  stacks keep opening one item from shifting the other column.
- **Copy in data arrays** (`steps`, `events`, `faqColumns`, `linkGroups`) in the page frontmatter,
  so editing content doesn't mean touching markup. FAQ answers are trusted HTML strings
  (`set:html`) so they can hold links.
- **Section ids** match the nav and footer links: `#about`, `#get-involved`, `#past-events`,
  `#faq`, plus `#map` and `#email` in the hero.

## Accessibility

- Every image needs real alt text that describes the photo. `WobblyImage` turns it into an
  `aria-label` on the SVG.
- Decorative SVGs (arrows, edges, icons) get `aria-hidden="true"`.
- Keep text contrast readable: white on brown, `chocolate-500` or darker on white. Don't use
  `chocolate-300` text on brown.

## Code style

- Match the surrounding code: Tailwind classes inline, short comments that explain *why* (not
  *what*), the same naming.
- Add new design values as `@theme` tokens in `global.css` rather than repeating arbitrary
  values. Watch for name clashes between namespaces: `--spacing-page` once overrode `max-w-page`,
  which is why the gutter is `--spacing-gutter`.

## Checking your work

There's no test suite, so check visually. One way, from the repo root:

```sh
npm run build && npx astro preview --port 4329
# Chromium (Edge on this machine):
msedge --headless --hide-scrollbars --window-size=1920,1080 --screenshot=out.png http://localhost:4329/
# Firefox (Developer Edition here), with a throwaway profile:
firefox -headless -no-remote -profile <tmp-dir> -screenshot out.png -window-size 1920,1080 http://localhost:4329/
```

- **The hero is a full viewport tall**, so headless screenshots never reach the sections below
  it. Copy `dist/index.html` to a test page that hides the other sections with CSS. Don't cut
  them out of the HTML: the `Outline` script is inlined next to its first use, in the hero.
- **Delete test pages from `dist/`** and stop the preview server when you're done.
