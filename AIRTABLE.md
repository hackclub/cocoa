# Cocoa Airtable schema

The website reads one Airtable base: the **sanitized map base**. Its single `Sanitized` table
holds nothing but the public city names of approved events, which the homepage map turns into
pins. It carries no personal data, so a bug on the public server can't leak any.

Cocoa's main base, **YSWS - Cocoa**, holds applicants' and organizers' personal details. **The
website never reads it.** Its schema is documented with the organizer platform, in that
platform's own repository. Never put a main-base token in this site's `.env`.

Read this before writing anything that reads from Airtable, and keep it up to date when the
sanitized base changes.

## Checking and changing the schema

This file can fall behind the base. `npm run schema` prints the live schema (tables, fields,
types, select options, linked tables and formulas) of whichever base `.env` points at, from
Airtable's metadata API. It only reads, so run it whenever you need to check a field, and update
this file if they differ. For the sanitized map base it prints only the `Sanitized` table.

- `npm run schema -- --json` prints Airtable's full response.

**Never create, rename, retype or delete a table, field or select option without the owner's
approval.** Write a summary of the change first: which table, the field's name and type, its
options or linked table, and why it's needed. Then wait for a yes before making it or writing
code that relies on it.

## How the site connects

The website reads the sanitized map base only, and only for the homepage map.

- `src/lib/airtable.ts` is a small, read-only REST client. It spaces requests to stay under
  Airtable's 5 requests a second, gives up on a request that hangs for 10 seconds, retries server
  errors, and (for the public map path) fails fast on a 429 rather than blocking 30 seconds.
- `src/lib/places.ts` reads the `City` field of the `Sanitized` table and keeps the list for 60
  seconds, serving the last good list if a refresh fails.
- `src/lib/geocode.ts` turns each city into coordinates with OpenStreetMap's Nominatim, after
  checking it looks like a place name, and only the name is sent.
- Credentials come from `AIRTABLE_TOKEN` and `AIRTABLE_BASE_ID` (see `.env.example`), declared
  in `astro.config.mjs` so Astro reads them at runtime and never bundles them.

## The sanitized map base

A separate base whose only job is to feed the homepage map without exposing any personal data. An
Airtable sync copies approved events' city names into it from the main base; set up and change
the sync in Airtable, not here.

| Table | Field | Type | Notes |
| --- | --- | --- | --- |
| Sanitized | City | Single line text | Primary field. One row per approved event, e.g. "Toronto". The only field the base holds |

- The city is the applicant's own free-text answer, which is why `src/lib/geocode.ts` checks it
  looks like a place name before sending it anywhere, and why `/api/map-pins.json` rounds each
  pin to about 10 km.
- Only applications that have been approved sync across.

The site's token needs `data.records:read` on this base (and `schema.bases:read` for
`npm run schema`). It needs nothing on the main base.
