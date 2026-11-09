/**
 * Turns a free-text place ("Toronto", "the Bay Area") into coordinates with OpenStreetMap's
 * Nominatim search. Its usage policy allows one request a second from an app that names itself
 * and keeps its results, so requests queue up here and every answer is kept for as long as the
 * server runs. Only the place name is sent, never anything about the person who typed it.
 */

export interface Point {
  lat: number;
  lng: number;
}

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
// Nominatim asks for a User-Agent that identifies the app, not a generic one
const USER_AGENT = "Cocoa website (https://github.com/hackclub/cocoa)";
const MIN_GAP_MS = 1100;

const countryCodes: Record<string, string> = { "United States": "us", Canada: "ca" };

// Keyed by place and country. Places that can't be found are kept as null so they aren't retried
const results = new Map<string, Point | null>();
const pending = new Map<string, Promise<Point | null>>();
let nextSlot = 0;

export const placeKey = (place: string, country?: string) =>
  `${place.trim().replace(/\s+/g, " ").toLowerCase()}|${country ?? ""}`;

/** The coordinates already found for a place, without asking Nominatim */
export function cachedPoint(place: string, country?: string): Point | null | undefined {
  return results.get(placeKey(place, country));
}

export function geocode(place: string, country?: string): Promise<Point | null> {
  const key = placeKey(place, country);
  if (results.has(key)) return Promise.resolve(results.get(key)!);
  const inFlight = pending.get(key);
  if (inFlight) return inFlight;

  const lookup = (async () => {
    // Reserve the next free slot before waiting, so concurrent lookups queue up in order
    const wait = Math.max(0, nextSlot - Date.now());
    nextSlot = Date.now() + wait + MIN_GAP_MS;
    await new Promise((resolve) => setTimeout(resolve, wait));

    const query = new URLSearchParams({
      q: place.trim(),
      format: "jsonv2",
      limit: "1",
      // Cocoa only runs in these two, which also stops "London" landing in England
      countrycodes: (country && countryCodes[country]) || "us,ca",
    });
    const response = await fetch(`${ENDPOINT}?${query}`, { headers: { "User-Agent": USER_AGENT } });
    // A failed request isn't kept, so the place is tried again next time
    if (!response.ok) throw new Error(`Nominatim search failed (${response.status})`);

    const [match] = (await response.json()) as { lat: string; lon: string }[];
    const point = match ? { lat: Number(match.lat), lng: Number(match.lon) } : null;
    results.set(key, point);
    return point;
  })();

  pending.set(key, lookup);
  lookup.finally(() => pending.delete(key)).catch(() => {});
  return lookup;
}
