# Building the Cocoa organizer platform

How to build the platform where Cocoa's event organizers run their events, and where Hack Club HQ
oversees all of them. It is written for Claude (and other LLM coding agents) working in this repo.
Read it before writing any platform code.

The repo has no platform at the moment. A first prototype was built and then removed so the
website could ship on its own. Only the homepage map's read of Airtable was kept. This guide
records what the prototype did, the decisions behind it, and what was still missing, so the
platform can be rebuilt the same way.

## Before you start

1. **Read the other guides.** [AIRTABLE.md](AIRTABLE.md) for the base's tables and fields,
   [AUTH.md](AUTH.md) for Hack Club Auth sign-in, [CDN.md](CDN.md) for image uploads and
   [DESIGN.md](DESIGN.md) for the look. Their rules apply here too, especially:
   - **Never change the Airtable schema without approval.** Summarise the change (table, field
     name and type, options or linked table, and why) and wait for a yes before making it or
     writing code that relies on it.
   - **Don't commit** unless asked.
   - Always write **"Hack Club"**, never "Hackclub", "hack club" or "HackClub".
2. **Check the live schema** with `npm run schema` (or `npm run schema -- Events Organizers`).
   AIRTABLE.md can fall behind the base.
3. **Ask the owner** about anything this guide lists as undecided (see
   [Open questions](#open-questions)) rather than inventing an answer.

### Recovering the prototype

Commit `3cbb367` is the last one with the full prototype. Restore a file from it instead of
retyping it, then adapt it:

```sh
git show 3cbb367 --stat                       # what was there
git show 3cbb367:src/lib/session.ts           # read one file
git checkout 3cbb367 -- src/components/app    # bring a folder back into the working tree
```

| Path at `3cbb367` | What it was |
| --- | --- |
| `src/pages/organizers/index.astro` | Sends the user to their event, or "You're not on a team yet" |
| `src/pages/organizers/[event]/index.astro` | Overview |
| `src/pages/organizers/[event]/details.astro` | Event details and images form |
| `src/pages/organizers/[event]/staff.astro` | Staff table and invite popup |
| `src/pages/organizers/[event]/attendees.astro` | Attendee list (behind a flag) |
| `src/pages/organizers/[event]/funding.astro` | Funding progress and payments |
| `src/pages/admin/index.astro` | HQ's table of every event |
| `src/pages/coming-soon.astro` | Shown instead of the platform before launch |
| `src/middleware.ts` | Redirects the platform to `/coming-soon` while it's closed |
| `src/lib/data.ts` | Types, Airtable field mapping, caching, mock attendees |
| `src/lib/session.ts` | The signed-in user, `can` permissions, `loadEventPage` |
| `src/lib/airtable.ts` | The REST client, with `create` and `update` as well as `list` |
| `src/lib/flags.ts` | `platformOpen`, `attendeesTab` and `eventMap` |
| `src/layouts/AppBase.astro`, `AppLayout.astro`, `OrganizerLayout.astro` | The shell |
| `src/components/app/` | `AppCard`, `AppOutline`, `PageTitle`, `RoleBadge`, `Stat` |
| `src/styles/app.css` | The platform's tokens and component defaults |
| `scripts/seed-airtable.ts` | `npm run seed`: fills an empty base with test data |

The prototype rendered real data from Airtable but never wrote to it: forms, invites and
sign-in were still stubs (see [What was left to do](#what-was-left-to-do)).

## What the platform is for

Each Cocoa event is run by a small team in one city. The platform gives them one place to:

- see how their event is doing (signups, days to go, team size, a checklist of next steps)
- keep the event's details up to date (venue, address, venue confirmation, logo, venue photo)
- manage who is on the team
- see their attendees (synced from Attend, read-only)
- track funding: when it unlocks and what has been paid

HQ staff get an admin view of every event and can open any event's organizer pages.

## Architecture

- **Same Astro app as the website.** Every route already renders on the server (Node adapter,
  `output: "server"`), and the homepage opts back into being static with `prerender = true`.
  Platform pages render per request, so leave `prerender` off them.
- **Routes:**
  - `/organizers` picks the user's event (from `?event=` and `?tab=`, sent by the sidebar's
    event switcher, or their first event) and redirects to it. With no events, it shows a
    "You're not on a team yet" card.
  - `/organizers/[event]` Overview, then `/details`, `/staff`, `/attendees`, `/funding`.
    `[event]` is the Events record id (`rec…`).
  - `/admin` for HQ staff only. Anyone else is redirected to `/organizers`.
  - `/coming-soon` (static) while the platform is closed.
- **Every event page starts with `loadEventPage(Astro)`**, which returns `{ user, event, events }`
  or a `Response` that the page returns as is:
  ```astro
  const page = await loadEventPage(Astro);
  if (page instanceof Response) return page;
  const { user, event, events } = page;
  ```
  It redirects signed-out users and returns 404 for an event the user can't open. Don't
  let a page read the event id from the URL any other way.
- **Pages only call accessor functions in `src/lib/data.ts`** (`getEvents`, `getEvent`,
  `getStaff`, `getAttendees`, `getLedger`, `getOrganizers`…), never the Airtable client, so
  markup never sees Airtable field names.
- **Writes** should be [Astro Actions](https://docs.astro.build/en/guides/actions/), and must
  check `can` on the server again. Never trust a hidden field or a disabled input.

## Roles and permissions

`Account Type` on the Organizers table is one of four roles. A blank account type counts as
`Volunteer`, the role with the fewest permissions.

| Role | Who | Can |
| --- | --- | --- |
| Point of Contact | The lead organizer, can run more than one event | Everything for their events, including managing staff |
| Organizer | Runs the event with the POC | Edit the event, see medical information |
| Volunteer | Helps on the day | View only. **Never sees medical information** |
| HQ Staff | Hack Club HQ | Everything, on every event, plus `/admin` |

The permissions live in one object in `src/lib/session.ts`:

```ts
export const can = {
  seeMedical: (type: AccountType) => type !== "Volunteer",
  editEvent: (type: AccountType) => type !== "Volunteer",
  manageStaff: (type: AccountType) => type === "Point of Contact" || type === "HQ Staff",
  useAdmin: (type: AccountType) => type === "HQ Staff",
};
```

- **Check permissions on the server and leave restricted content out of the HTML.** Hiding a
  medical column with CSS still sends it to a volunteer's browser.
- A user's events are the ones linked in their `Event` field. HQ staff can open every event.
- A POC can't be removed from their own event from the Staff page, and nobody can remove
  themselves.

## Data

### Airtable

The base is **YSWS - Cocoa** (tables and fields in [AIRTABLE.md](AIRTABLE.md)). The platform uses:

| Table | Platform type | Used for |
| --- | --- | --- |
| Events | `CocoaEvent` | City, venue name and address, and CDN URLs for the venue photo, venue confirmation and logo |
| Organizers | `Organizer` | Names, email, phone, `Account Type`, linked `Event`s, `HCA ID` |
| Ledger | `LedgerEntry` | Status (`Pending`/`Complete`/`Error`), amount and trigger, per event |
| Attendees | `Attendee` | Not built yet: see [Attendees](#attendees) |
| Log, Notes | | Not used by the prototype. Log is meant as an audit trail of changes |

- **Field names are matched character for character**, typos included (`Prefered Name`,
  `Medical Infomation`). Keep one `…Fields` interface per table with the exact names, and map
  records to camelCase types in one place (`toEvent`, `toOrganizer`, `toLedgerEntry`).
- **The client** (`src/lib/airtable.ts`) spaces requests 220 ms apart to stay under Airtable's 5
  requests a second, waits 30 s after a 429, retries server errors, follows pagination, and
  creates or updates in batches of 10. Restore `create` and `update` from `3cbb367`; only
  `list` is in the repo now.
- **Reads are cached.** The tables are small, so each one is read whole, kept for 10 seconds,
  and requests already in flight are shared. A failed read isn't cached. An edit made in
  Airtable can take up to 10 seconds to show. Clear the relevant cache after a write.
- **Credentials** come from `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID`, declared with `envField` in
  `astro.config.mjs`, so they're read at runtime and never bundled. The map only needs
  `data.records:read` (plus `schema.bases:read` for `npm run schema`); the platform's writes
  need `data.records:write` added to the token's scopes.
- **Test data.** `npm run seed` (restore `scripts/seed-airtable.ts` and its `package.json`
  script) fills an empty base with five events, ten organizers and some ledger entries, all on
  `example.com` or `hackclub.com` addresses. Its first four organizers are the `?as=` preview
  users below.

### Attendees

**Attend (attend.hackclub.com) is the source of truth for attendees.** Its sync API is meant to
copy signups into the Airtable Attendees table, and the platform reads them from there.

- Never write attendee changes from the platform: the next sync would overwrite them. Link
  organizers to Attend (`https://attend.hackclub.com/admin/`, a sidebar tab that opens in a
  new tab) for check-in and edits.
- The Attendees table isn't finished, so the prototype's `Attendee` type (name, email, age,
  dietary, medical, `checkedInAt`) was a guess, and attendees were **mock data** generated
  deterministically from each event's id. Replace the mock with real reads once the table
  exists, and confirm the fields with `npm run schema -- Attendees`.
- The Attendees tab sat behind `flags.attendeesTab` and redirected to the Overview while off.
- `.env.example` had an `ATTEND_API_KEY` (a series key) reserved for this sync. Add it back
  when the sync is built.

### Funding

- Funding unlocks once an event has **25 signups** (`FUNDING_SIGNUP_GOAL`) **and** a venue
  confirmation (`Venue Confirmation` is set). From then on it's paid into the event's HCB
  account for every signup.
- `isVenueConfirmed(event)` and `isFunded(event, signups)` hold the rule, so the Overview,
  Funding page and admin agree.
- Payments are Ledger rows. Show the trigger without its `Automatic - ` / `Manual - ` prefix,
  and total only `Complete` entries as "paid so far".
- The event date is 9–10 January 2027 (`EVENT_DATE` was `2027-01-09T09:00:00`), used for
  "Days to go".

## Pages

**Overview** (`/organizers/[event]`): "Hi {preferred or first name}!", then three `Stat`s
(signups with a radial progress towards 25, days to go, staff count), then a "Next steps"
checklist where each item links to the page that completes it:

1. Add your venue's name and address
2. Upload your venue confirmation
3. Upload your event's logo
4. Build a team of at least 3 staff
5. Reach 25 signups to unlock funding

**Event** (`/details`): a form in two light cards. Details (city, venue name, venue address,
venue confirmation file) and Images (logo and venue photo, each previewed in the browser as soon
as a file is picked). Volunteers see it disabled with a note to ask their POC. Files go to the
Hack Club CDN ([CDN.md](CDN.md)) from the server and the returned URL is stored in Airtable.
Every CDN URL is public, so venue confirmations must not hold anything private.

**Staff** (`/staff`): a table of the event's team (name, `RoleBadge`, email, phone), sorted POC,
Organizer, Volunteer, HQ, then by name, with "(you)" by the current user. Those who can manage
staff get "Invite someone" (a popup asking for email and role, Organizer or Volunteer) and a
"Remove" button per row.

**Attendees** (`/attendees`): an info alert linking to Attend, a search box and an
Everyone / Checked in / Not here yet filter (both client-side), and a zebra table. The Medical
column is left out of the HTML entirely for volunteers.

**Funding** (`/funding`): the three milestones as daisyUI `steps`, an alert saying what's still
blocking funding, two stat cards (signups with a progress bar, venue confirmed or not with a link
to upload it), and a Payments table from the Ledger.

**Admin** (`/admin`): four stats (events, signups, venues confirmed, funded) and a table of
every event, sorted by signups: city, POC (mailto link), signup progress, venue and funding
badges, and an "Open" button into that event's organizer pages. HQ staff switch between
the admin and organizer views from the sidebar.

## Sign-in

The prototype had no real sign-in. `getUser` picked a user from `?as=poc|organizer|volunteer|hq`
or any organizer's email, remembered in an httpOnly cookie, defaulting to the POC. In dev,
the sidebar had a "Preview as" select to switch roles.

To build it, follow [AUTH.md](AUTH.md):

- Hack Club Auth over OIDC, with a library (`openid-client` or Better Auth), never by hand.
  Scopes `openid profile email` are enough.
- Match a sign-in to an Organizers record by **`HCA ID`** (the `sub`, `ident!…`). On a first
  sign-in, match by email and save the `sub` into `HCA ID`, so invites work (an invite is an
  Organizers record with an email and no `HCA ID` yet).
- Keep the client secret and tokens on the server, add `HACKCLUB_CLIENT_ID` and
  `HACKCLUB_CLIENT_SECRET` to `astro.config.mjs`'s `env.schema` and `.env.example`.
- Sign out clears the session cookie (HCA has no end-session endpoint).
- Remove the `?as=` preview from production; keep a dev-only way to view each role.

## Launch gating

- `flags.platformOpen` in `src/lib/flags.ts` decides whether the platform is live. While it's
  false, `src/middleware.ts` redirects `/admin` and `/organizers` (matched as whole path
  segments) to `/coming-soon` with a 302, so browsers don't remember it. Local dev always opens
  the platform so it can be built.
- `/coming-soon` is static and says the platform is for organizers only and isn't open yet,
  with `cocoa@hackclub.com` for questions and a button back to the website.
- Use a flag for any other unfinished tab, and redirect its URL to the Overview while off.

## Design

The platform uses the website's look ([DESIGN.md](DESIGN.md)), made a little denser.

### Kept apart from the website

The platform has its **own copies** of the shared pieces, so its styling can never reach the
homepage:

| Website | Platform copy | Difference |
| --- | --- | --- |
| `Layout` | `AppBase` | Loads `app.css` instead of `global.css`, white body, `chocolate-500` text |
| `Card` | `AppCard` | Adds `tone="light"` (white fill, `chocolate-500` text) |
| `Outline` | `AppOutline` | Same redraw-on-resize script, reads `svg[data-app-outline]`, and takes `tone` |
| `global.css` | `src/styles/app.css` | Imports `global.css` and adds the platform's tokens and defaults |

Style the platform in `app.css` and its own components, never in `global.css` or the website's
components.

`app.css` held:

```css
@import "./global.css";

@theme static {
  /* Denser, and steadier than the website's sizes */
  --text-app-title: clamp(1.75rem, calc(1rem + 1.6 * var(--page-vw)), 2.75rem);
  --text-app-heading: clamp(1.25rem, calc(0.9rem + 0.7 * var(--page-vw)), 1.75rem);
  --text-app-stat: clamp(2rem, calc(1.2rem + 1.6 * var(--page-vw)), 3rem);
}
```

followed by `@layer utilities` defaults wrapped in `:where()` (no specificity, so a class on the
element still wins): fields (`input`, `select`, `textarea`, `file-input`) get a `chocolate-700`
border and a `pastel-blue-700` one while focused; textareas a `1.25rem` radius; the file input
button the primary button's colours; `fieldset-legend` `chocolate-700` and semibold; tables
`1rem` text, a `chocolate-700` header and `pastel-yellow-500` row lines; badges semibold.

### Patterns

- **Shell.** `AppLayout` is a daisyUI `drawer`, open from `lg` up. The sidebar is
  `chocolate-500`, `w-72`, with the logo (`src/assets/cocoa_logo_1.png`), the tabs as a `menu`
  in `font-display`, and at the bottom the user's name and role, an Admin / Organizer view
  switch for HQ, and Sign out. Its right edge is a `wobblyEdge(1000, 24, 700)` turned on its side
  and fixed in place. Below `lg`, a brown top bar opens the drawer. Content sits in a
  `@container` `main`, `max-w-6xl`.
- **`OrganizerLayout`** adds the event tabs (Overview, Event, Staff, Attendees when flagged,
  Funding, Attend ↗) and, for users with more than one event, an event switcher that keeps the
  current tab. With one event, the city is shown instead.
- **Page titles** sit in an `AppCard`, through `PageTitle` (title, optional description and an
  `actions` slot for buttons).
- **Stats** are brown `AppCard`s (`Stat`), the number in `font-display text-app-stat`.
- **Tables, forms and lists** go in `<AppCard tone="light">`. White text on `chocolate-300` is
  too faint for dense content.
- **Type:** `text-app-title`, `text-app-heading`, `text-app-stat`. The website's tokens scale
  with the hero or section width, which doesn't suit a dashboard.
- **Badges:** roles use `RoleBadge` (Point of Contact `secondary`, Organizer `primary`,
  Volunteer `accent`, HQ Staff `neutral`). Yes/no states use `badge-primary` for yes and
  `badge-outline` or `badge-ghost` for no. Ledger statuses: Complete `primary`, Pending
  `accent`, Error `error`.
- **Popups** are a daisyUI `modal` on a `<dialog>` with an `AppCard tone="light"` inside a
  transparent `modal-box`, and a `modal-backdrop` form so clicking outside closes it.
- **Done checklist items** get a filled `chocolate-300` circle with a tick and struck-through
  `chocolate-300` text, plus screen-reader text "(done)" / "(to do)".
- Keyboard focus must be visible wherever hover is styled. External links say
  "(opens in a new tab)" to screen readers.

## The homepage map shares the base

The homepage map (`src/components/EventMap.astro`, `/api/map-pins.json`) reads approved host
applications from the same base, through `getApplicationAreas` in `src/lib/applications.ts`.
When you bring back `src/lib/data.ts`, either keep that function where it is or move it in, and
keep its privacy rules:

- The Application table holds applicants' personal details, so it requests **only** the two
  place fields, **only** for `Status = "Approved"`.
- Places are geocoded on the server (`src/lib/geocode.ts`) and pins are rounded to one decimal
  place (about 10 km). Only coordinates reach the browser.

## What was left to do

- **Sign-in** with Hack Club Auth (see [Sign-in](#sign-in)). Every page had a `TODO` for it.
- **Saving the Event form** with an Action, uploading files to the CDN.
- **Inviting staff**: create or link an Organizers record for the email, with the chosen role.
- **Removing staff**: unlink them from the event after a confirmation.
- **Attendees** from the Attend sync, replacing the mock.
- **Writing to the Log table** for each change (Person, Action Taken, Previous Value,
  Updated Value), if HQ wants an audit trail.
- **Theming fields** for an event's own page, once it's decided what each event can customise.

## Open questions

Ask the owner before building these:

- What can an event customise about its own page, and does each event get one?
- Can organizers edit their own profile (name, phone, dietary, medical)? Who can see those?
- Should invites send an email, and from what?
- Should HQ be able to edit the ledger from the platform, or only in Airtable?
- Which Attendees fields will Attend sync, and who can see each?

## When you're done

- Add the platform back to the Layout section of [CLAUDE.md](CLAUDE.md) and a short section to
  [DESIGN.md](DESIGN.md) pointing here.
- Update [AIRTABLE.md](AIRTABLE.md)'s "How the platform connects" for any new reads or writes.
- Add new environment variables to `.env.example` and `astro.config.mjs`.
- Run `npm run build`, and check each role's view in Chromium and Firefox at phone, tablet and
  desktop widths.
- Update this guide so it describes what exists rather than what to build.
