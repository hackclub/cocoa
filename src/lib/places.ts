/**
 * The city names of approved Cocoa events, for the homepage map. These come from the "Sanitized"
 * table of a dedicated Airtable base that holds nothing but these public city names, synced from
 * the main base so applicants' personal details never reach this server (see AIRTABLE.md).
 */

import { AIRTABLE_BASE_ID, AIRTABLE_TOKEN } from "astro:env/server";
import { createAirtable } from "./airtable.ts";

const TABLE = "Sanitized";
const CITY_FIELD = "City";
const PLACES_CACHE_MS = 60_000;

// Both credentials are optional, so the site runs with no `.env` at all: an organizer building
// their city's page gets the whole site, with an empty map instead of an error. A public request,
// so a 429 fails fast and we serve the cached list rather than block for 30s and keep the base's
// rate limit from Hack Club's other tools
const airtable =
  AIRTABLE_TOKEN && AIRTABLE_BASE_ID
    ? createAirtable(AIRTABLE_TOKEN, AIRTABLE_BASE_ID, { rateLimitWaitMs: 0 })
    : undefined;

if (!airtable && import.meta.env.DEV) {
  console.info("No AIRTABLE_TOKEN/AIRTABLE_BASE_ID set, so the map has no pins. That's fine for building an event page; see .env.example if you need them.");
}

// The last list that loaded, served while a refresh is in flight or after one fails, so a blip at
// Airtable doesn't empty the map. `freshAt` is when it last loaded (or last failed to).
let lastGood: string[] | undefined;
let freshAt = 0;
let inFlight: Promise<string[]> | undefined;

/** Every approved event's city, de-duplicated. Reads only the one `City` text field. */
export function getEventPlaces(): Promise<string[]> {
  // No credentials: an empty map, not an error
  if (!airtable) return Promise.resolve([]);
  if (lastGood && Date.now() - freshAt < PLACES_CACHE_MS) return Promise.resolve(lastGood);
  if (inFlight) return inFlight;

  inFlight = airtable
    .list<Partial<Record<typeof CITY_FIELD, string>>>(TABLE, { fields: [CITY_FIELD] })
    .then((records) => {
      const unique = new Map<string, string>();
      for (const { fields } of records) {
        const place = fields[CITY_FIELD]?.trim();
        if (place) unique.set(place.toLowerCase(), place);
      }
      lastGood = [...unique.values()];
      freshAt = Date.now();
      return lastGood;
    })
    .catch((error) => {
      // A failed refresh keeps serving the last good list and waits the cache window before
      // trying again; only the very first load has nothing to fall back on
      freshAt = Date.now();
      if (lastGood) return lastGood;
      throw error;
    })
    .finally(() => {
      inFlight = undefined;
    });

  return inFlight;
}
