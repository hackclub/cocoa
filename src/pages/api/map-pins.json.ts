import type { APIRoute } from "astro";
import { getEventPlaces } from "../../lib/places";
import { cachedPoint, geocode, type Point } from "../../lib/geocode";

// The pins on the homepage map: one per city with an approved Cocoa event. Only coordinates leave
// the server, rounded so a pin never points closer than the town, never the city name itself.

// How long a request waits for new places before answering with what's found so far. Lookups
// carry on afterwards, and the page asks again while `pending` is above zero
const WAIT_MS = 2500;

export const GET: APIRoute = async () => {
  let places;
  try {
    places = await getEventPlaces();
  } catch (error) {
    console.error("Map pins: couldn't read places", error);
    return Response.json({ pins: [], pending: 0 }, { status: 503 });
  }

  const unknown = places.filter((place) => cachedPoint(place) === undefined);
  if (unknown.length) {
    const lookups = unknown.map((place) =>
      geocode(place).catch((error) => console.error("Map pins: lookup failed", error)),
    );
    await Promise.race([Promise.all(lookups), new Promise((resolve) => setTimeout(resolve, WAIT_MS))]);
  }

  // Rounded to 1 decimal place (about 10 km), so a pin never points closer than the town even if
  // someone typed an address, and merged, so two spellings of one city make one pin
  const pins = new Map<string, Point>();
  let pending = 0;
  for (const place of places) {
    const point = cachedPoint(place);
    if (point === undefined) pending++;
    // Re-check the coordinates here too, so one bad value can never reach the map
    if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const pin = { lat: Math.round(point.lat * 10) / 10, lng: Math.round(point.lng * 10) / 10 };
    pins.set(`${pin.lat},${pin.lng}`, pin);
  }

  return Response.json(
    { pins: [...pins.values()], pending },
    { headers: { "Cache-Control": pending ? "no-store" : "public, max-age=60" } },
  );
};
