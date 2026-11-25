# Cocoa Airtable schema

Cocoa uses **two** Airtable bases:

- **YSWS - Cocoa** — the main base, documented below. It holds applicants' and organizers'
  personal details and is for the organizer platform (not built yet, see [PLATFORM.md](PLATFORM.md)).
  **The website never reads this base.**
- **The sanitized map base** — a small base whose one `Sanitized` table holds nothing but the
  public city names, synced from the main base. This is what the website reads for the homepage
  map, and what `.env` points at (see [The sanitized map base](#the-sanitized-map-base)). It
  carries no personal data, so a bug on the public server can't leak any.

Read this before writing anything that reads from or writes to Airtable, and keep it up to date
when either base changes.

Field names are written exactly as they are in Airtable, typos included ("Prefered Name",
"Medical Infomation"), because the API matches them character for character.

## Checking and changing the schema

This file can fall behind the base. `npm run schema` prints the live schema (tables, fields,
types, select options, linked tables and formulas) from Airtable's metadata API. It only reads,
so run it whenever you need to check a field, and update this file if they differ.

`npm run schema` reads whichever base `.env` points at. Since that's the **sanitized map base**,
it prints only the `Sanitized` table. To check the main **YSWS - Cocoa** base, run it with a
token and base id scoped to that base (don't put a main-base token in the site's `.env`).

- `npm run schema -- Events Organizers` prints only those tables.
- `npm run schema -- --json` prints Airtable's full response.

The token can also change the schema, but **never create, rename, retype or delete a table,
field or select option without the owner's approval**. Write a summary of the change first:
which table, the field's name and type, its options or linked table, and why the platform needs
it. Then wait for a yes before making it or writing code that relies on it.

## How the site connects

The website reads only the **sanitized map base**, and only for the homepage map. It never
touches the main YSWS - Cocoa base. The organizer platform that will use the main base's tables
isn't built yet (see [PLATFORM.md](PLATFORM.md)).

- `src/lib/airtable.ts` is a small, read-only REST client. It spaces requests to stay under
  Airtable's 5 requests a second, gives up on a request that hangs for 10 seconds, retries server
  errors, and (for the public map path) fails fast on a 429 rather than blocking 30 seconds.
- `src/lib/places.ts` reads the `City` field of the sanitized base's `Sanitized` table and keeps
  the list for 60 seconds, serving the last good list if a refresh fails.
- `src/lib/geocode.ts` turns each city into coordinates with OpenStreetMap's Nominatim, after
  checking it looks like a place name, and only the name is sent.
- Credentials come from `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID` (see `.env.example`), declared
  in `astro.config.mjs` so Astro reads them at runtime and never bundles them.

## The sanitized map base

A separate base whose only job is to feed the homepage map without exposing any personal data. An
Airtable sync copies approved events' city names from the main base's `Application` table into it;
set up and change the sync in Airtable, not here.

| Table | Field | Type | Notes |
| --- | --- | --- | --- |
| Sanitized | City | Single line text | Primary field. One row per approved event, e.g. "Toronto". The only field the base holds |

The site's token needs `data.records:read` on this base (and `schema.bases:read` for
`npm run schema`). It needs nothing on the main base.

## Tables

| Table | Documented |
| --- | --- |
| YSWS Project Submission | No, still being built |
| YSWS Config | No, still being built |
| Events | Yes |
| Organizers | Yes |
| Attendees | No, still being built |
| Ledger | Yes |
| Notes | Yes |
| Log | Yes |
| Application | Partly: only the fields the homepage map reads (see [Application](#application)) |

## How the tables connect

- **Events** ↔ **Organizers** (an event's organizers; an organizer's events)
- **Events** ↔ **Ledger** (an event's ledger entries)
- **Organizers** ↔ **Log** (an organizer's log entries)
- **Notes** links to Organizers, Attendees, Events, Ledger, Log and to other Notes
- Every documented table has a link back to **Notes**

Most tables use an `ID` formula as their primary field, which shows the Airtable record id
(`rec…`) with `RECORD_ID()`. Events, Attendees, YSWS Config and Application use a text field instead.

## Events

One row per Cocoa event.

| Field | Type | Notes |
| --- | --- | --- |
| City | Single line text | Primary field, e.g. "New York" |
| Venue Name | Single line text | |
| Venue Address | Long text | |
| Venue Photo | URL | A link, not an attachment |
| Venue Confirmation | URL | |
| Logo | URL | |
| Organizers | Link to Organizers | |
| Ledger | Link to Ledger | |
| Cocoa HQ - Notes | Long text | Free-text notes from HQ, separate from the Notes table |
| Notes | Link to Notes | |
| Application | Link to Application | The host application the event came from |
| OLD Notes - delete | Link to Notes | Left over from a wrong link, see [Cleanup](#cleanup-left-to-do). Don't use |

## Organizers

One row per organizer, including HQ staff.

| Field | Type | Notes |
| --- | --- | --- |
| ID | Formula | Primary field, `RECORD_ID()` |
| HCA ID | Single line text | The user's Hack Club Auth `sub` (`ident!…`), used to match sign-ins to this record |
| First Name | Single line text | |
| Last Name | Single line text | |
| Prefered Name | Single line text | Spelled "Prefered" in Airtable |
| Email | Email | |
| Address | Long text | |
| Phone Number | Phone number | |
| Account Type | Single select | `Volunteer`, `Organizer`, `Point of Contact`, `HQ Staff` |
| Event | Link to Events | Can link several events (a POC can run more than one) |
| Religious and Dietary Requirements | Long text (rich text) | The API returns it as Markdown |
| Medical Infomation | Long text | Spelled "Infomation" in Airtable |
| Date of Birth | Date | |
| Log | Link to Log | |
| Notes | Link to Notes | |
| Application | Link to Application | The organizer's host application |

## Attendees

Not documented yet: the table is still being built. So far it only has `Name` (the primary
field) and `Notes` (link to Notes).

**Attend is the source of truth for attendees.** Attend's sync API copies signups into this
table, and the platform reads them from here. Don't write attendee changes to Airtable from the
platform: the next sync would overwrite them. Make them in Attend instead. The sync isn't set up
yet.

## Ledger

Money in and out, per event.

| Field | Type | Notes |
| --- | --- | --- |
| ID | Formula | Primary field, `RECORD_ID()` |
| Event | Link to Events | One record |
| Status | Single select | `Pending`, `Complete`, `Error` |
| Amount | Currency | |
| Trigger | Single select | `Automatic - Signup`, `Automatic - Sweet Treat Bonus`, `Manual - Discretionary`, `Manual - Emergency`, `Manual - Correcting Error` |
| Cocoa HQ - Notes | Long text | |
| Notes | Link to Notes | |

## Notes

Notes that can be attached to any other record.

| Field | Type | Notes |
| --- | --- | --- |
| ID | Formula | Primary field, `RECORD_ID()` |
| Name | Single line text | |
| Notes | Long text | The note itself |
| Organizer | Link to Organizers | Should hold one record, see [Cleanup](#cleanup-left-to-do) |
| OLD Organizer - delete | Link to Events | The old, wrong `Organizer` link. Don't use |
| Attendee | Link to Attendees | One record |
| Event | Link to Events | One record |
| Ledger | Link to Ledger | |
| Log | Link to Log | One record |
| Note | Link to Notes | Links a note to another note |
| From field: Note | Link to Notes | Airtable's automatic reverse side of `Note` |
| Time Created | Created time | |

## Log

An audit trail of changes.

| Field | Type | Notes |
| --- | --- | --- |
| ID | Formula | Primary field, `RECORD_ID()` |
| Person | Link to Organizers | One record |
| Action Taken | Single line text | |
| Previous Value | Single line text | |
| Updated Value | Single line text | |
| Action Taken At | Created time | |
| Notes | Link to Notes | |

## Application

One row per application to host a Cocoa event. Its primary field is an `ID` formula. It holds
applicants' personal details (names, birthday, address, phone). The website never reads this
table: the homepage map's city names reach it through the sanitized base instead (see
[The sanitized map base](#the-sanitized-map-base)). Any future reader of this table must still
**request only the fields it needs** (`list(table, { fields })` in `src/lib/airtable.ts`).
Events and Organizers both link to it through an `Application` field.

Only the fields behind the map are listed here; run `npm run schema -- Application` (with a
main-base token) for all of them.

| Field | Type | Notes |
| --- | --- | --- |
| Which city or region are you organizing Cocoa in? | Single line text | Free text. The approved rows' value is what the sync copies into the sanitized base's `City` field, which the map rounds to a pin about 10 km across (`/api/map-pins.json`, `src/lib/geocode.ts`) |
| Status | Single select | `Approved`, `Rejected`, `Pending review`, `In review`. Only `Approved` rows sync to the map |

## YSWS Project Submission

Not documented yet: the table is still being built.

## YSWS Config

Not documented yet: the table is still being built.

## Cleanup left to do

Fixed on 3 November 2026: Notes → `Organizer` linked to Events instead of Organizers, so
Organizers had no Notes link and Events had two. The API can rename and create fields but can't
delete them or change a link's settings, so these steps are left for the Airtable UI:

- **Delete `OLD Organizer - delete`** (Notes) and **`OLD Notes - delete`** (Events). They're
  the two sides of the old link and were empty.
- **Notes → `Organizer`**: turn off "Allow linking to multiple records", to match the other
  links in Notes.
