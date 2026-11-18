/**
 * Where approved Cocoa events are, for the homepage map, read from the Application table of the
 * Airtable base (see AIRTABLE.md).
 */

import { AIRTABLE_BASE_ID, AIRTABLE_TOKEN } from "astro:env/server";
import { createAirtable } from "./airtable.ts";

export interface ApplicationArea {
  place: string;
  country?: "United States" | "Canada";
}

const AREA_FIELD = "Which city or region are you organizing Cocoa in?";
const COUNTRY_FIELD = "Which country are you running Cocoa in?";
const AREAS_CACHE_MS = 60_000;

const airtable = createAirtable(AIRTABLE_TOKEN, AIRTABLE_BASE_ID);
let areasCache: { at: number; areas: Promise<ApplicationArea[]> } | undefined;

/**
 * Applications hold personal details, so only approved ones are read, only these two fields are
 * requested from Airtable, and identical places are merged.
 */
export function getApplicationAreas(): Promise<ApplicationArea[]> {
  if (areasCache && Date.now() - areasCache.at < AREAS_CACHE_MS) return areasCache.areas;

  const areas = airtable
    .list<Partial<Record<typeof AREA_FIELD, string> & Record<typeof COUNTRY_FIELD, ApplicationArea["country"]>>>(
      "Application",
      { fields: [AREA_FIELD, COUNTRY_FIELD], filter: `{Status} = "Approved"` },
    )
    .then((records) => {
      const unique = new Map<string, ApplicationArea>();
      for (const { fields } of records) {
        const place = fields[AREA_FIELD]?.trim();
        if (!place) continue;
        const country = fields[COUNTRY_FIELD];
        unique.set(`${place.toLowerCase()}|${country ?? ""}`, { place, country });
      }
      return [...unique.values()];
    });
  // A failed read isn't kept, so the next request tries again
  areas.catch(() => (areasCache = undefined));
  areasCache = { at: Date.now(), areas };
  return areas;
}
