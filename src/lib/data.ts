/**
 * Cocoa's records, read from the Airtable base (see AIRTABLE.md). Pages only go through the
 * functions at the bottom, so the markup never sees Airtable's field names.
 */

import { AIRTABLE_BASE_ID, AIRTABLE_TOKEN } from "astro:env/server";
import { createAirtable, type AirtableRecord } from "./airtable.ts";

export type AccountType = "Volunteer" | "Organizer" | "Point of Contact" | "HQ Staff";

export interface Organizer {
  id: string;
  hcaId?: string;
  firstName: string;
  lastName: string;
  preferredName?: string;
  email: string;
  phone?: string;
  accountType: AccountType;
  eventIds: string[];
}

export interface CocoaEvent {
  id: string;
  city: string;
  venueName?: string;
  venueAddress?: string;
  /** CDN URLs */
  venuePhoto?: string;
  venueConfirmation?: string;
  logo?: string;
}

// Attend is the source of truth for attendees. Its sync API fills the Airtable Attendees table,
// and the platform only reads from Airtable, never writes back.
// TODO: the Attendees table isn't finished yet, so these fields are a guess
export interface Attendee {
  id: string;
  eventId: string;
  firstName: string;
  lastName: string;
  email: string;
  age: number;
  dietary?: string;
  medical?: string;
  /** ISO time, once they've arrived on the day */
  checkedInAt?: string;
}

export interface LedgerEntry {
  id: string;
  eventId: string;
  status: "Pending" | "Complete" | "Error";
  amount: number;
  trigger:
    | "Automatic - Signup"
    | "Automatic - Sweet Treat Bonus"
    | "Manual - Discretionary"
    | "Manual - Emergency"
    | "Manual - Correcting Error";
}

/** Where organizers scan attendees in and manage their details */
export const ATTEND_URL = "https://attend.hackclub.com/admin/";

export const EVENT_DATE =new Date("2027-01-09T09:00:00");

/** Funding is released once an event has this many signups and a confirmed venue */
export const FUNDING_SIGNUP_GOAL = 25;

export const displayName = (person: { firstName: string; lastName: string; preferredName?: string }) =>
  `${person.preferredName || person.firstName} ${person.lastName}`;

export const isVenueConfirmed = (event: CocoaEvent) => Boolean(event.venueConfirmation);

export const isFunded = (event: CocoaEvent, signups: number) =>
  signups >= FUNDING_SIGNUP_GOAL && isVenueConfirmed(event);

// Airtable ------------------------------------------------------------------------------------

/** Field names exactly as they are in Airtable, typos included */
export interface EventFields {
  City: string;
  "Venue Name": string;
  "Venue Address": string;
  "Venue Photo": string;
  "Venue Confirmation": string;
  Logo: string;
}

export interface OrganizerFields {
  "HCA ID": string;
  "First Name": string;
  "Last Name": string;
  "Prefered Name": string;
  Email: string;
  "Phone Number": string;
  "Account Type": AccountType;
  Event: string[];
}

export interface LedgerFields {
  Event: string[];
  Status: LedgerEntry["status"];
  Amount: number;
  Trigger: LedgerEntry["trigger"];
}

const airtable = createAirtable(AIRTABLE_TOKEN, AIRTABLE_BASE_ID);

const toEvent = ({ id, fields: f }: AirtableRecord<Partial<EventFields>>): CocoaEvent => ({
  id,
  city: f.City ?? "Unnamed event",
  venueName: f["Venue Name"],
  venueAddress: f["Venue Address"],
  venuePhoto: f["Venue Photo"],
  venueConfirmation: f["Venue Confirmation"],
  logo: f.Logo,
});

const toOrganizer = ({ id, fields: f }: AirtableRecord<Partial<OrganizerFields>>): Organizer => ({
  id,
  hcaId: f["HCA ID"],
  firstName: f["First Name"] ?? "",
  lastName: f["Last Name"] ?? "",
  preferredName: f["Prefered Name"],
  email: f.Email ?? "",
  phone: f["Phone Number"],
  // A blank account type gets the fewest permissions
  accountType: f["Account Type"] ?? "Volunteer",
  eventIds: f.Event ?? [],
});

const toLedgerEntry = ({ id, fields: f }: AirtableRecord<Partial<LedgerFields>>): LedgerEntry => ({
  id,
  eventId: f.Event?.[0] ?? "",
  status: f.Status ?? "Pending",
  amount: f.Amount ?? 0,
  trigger: f.Trigger ?? "Manual - Discretionary",
});

// The tables are small, so each one is read whole and filtered here. A page asks for the same
// tables several times, so reads are kept briefly and requests already in flight are shared.
const CACHE_MS = 10_000;
const cache = new Map<string, { at: number; records: Promise<unknown[]> }>();

function table<Fields, T>(name: string, map: (record: AirtableRecord<Partial<Fields>>) => T): Promise<T[]> {
  const hit = cache.get(name);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.records as Promise<T[]>;

  const records = airtable.list<Partial<Fields>>(name).then((list) => list.map(map));
  // A failed read isn't kept, so the next request tries again
  records.catch(() => cache.delete(name));
  cache.set(name, { at: Date.now(), records });
  return records;
}

const events = () => table("Events", toEvent);
const organizers = () => table("Organizers", toOrganizer);
const ledger = () => table("Ledger", toLedgerEntry);

// Mock attendees --------------------------------------------------------------------------------

// TODO: read the Attendees table once Attend syncs into it. Until then these are made up per
// event, so the counts on Overview, Funding and Admin have something to show.
const firstNames = ["Ava", "Ben", "Chloe", "Dev", "Ella", "Finn", "Grace", "Hugo", "Isla", "Jay", "Kai", "Lila", "Milo", "Nia", "Omar", "Pia", "Quinn", "Ravi", "Sofia", "Theo", "Uma", "Vik", "Wren", "Yara", "Zane"];
const lastNames = ["Adams", "Brooks", "Cruz", "Diaz", "Evans", "Fox", "Garcia", "Hill", "Ito", "Jones", "Khan", "Lopez", "Moore", "Ng", "Ortiz", "Patel", "Reyes", "Silva", "Tran", "Wu"];
const dietary = [undefined, undefined, undefined, "Vegetarian", "Halal", "No nuts", "Vegan", "Gluten free"];
const medical = [undefined, undefined, undefined, undefined, undefined, "Asthma, carries an inhaler", "Severe peanut allergy, has an EpiPen", "Type 1 diabetes"];

// Deterministic from the event's record id, so the mock looks the same on every request
function mockAttendees(eventId: string): Attendee[] {
  const seed = [...eventId].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  const count = seed % 36;
  const checkedIn = Math.floor(count / 4);
  return Array.from({ length: count }, (_, i) => {
    const n = i * 7 + seed;
    const firstName = firstNames[n % firstNames.length];
    const lastName = lastNames[(n * 3 + i) % lastNames.length];
    return {
      id: `${eventId}-att${i + 1}`,
      eventId,
      firstName,
      lastName,
      email: `${firstName}.${lastName}${i}@example.com`.toLowerCase(),
      age: 13 + (n % 6),
      dietary: dietary[n % dietary.length],
      medical: medical[(n + 3) % medical.length],
      checkedInAt: i < checkedIn ? `2027-01-09T09:${String(10 + i * 3).padStart(2, "0")}:00` : undefined,
    };
  });
}

// Accessors ------------------------------------------------------------------------------------

export async function getEvents() {
  return (await events()).toSorted((a, b) => a.city.localeCompare(b.city));
}

export async function getEvent(id: string) {
  return (await events()).find((event) => event.id === id);
}

export async function getOrganizer(id: string) {
  return (await organizers()).find((organizer) => organizer.id === id);
}

export async function getOrganizers() {
  return organizers();
}

export async function getStaff(eventId: string) {
  return (await organizers()).filter((organizer) => organizer.eventIds.includes(eventId));
}

export async function getAttendees(eventId?: string) {
  if (eventId) return mockAttendees(eventId);
  return (await events()).flatMap((event) => mockAttendees(event.id));
}

export async function getLedger(eventId: string) {
  return (await ledger()).filter((entry) => entry.eventId === eventId);
}

// Host applications ----------------------------------------------------------------------------

export interface ApplicationArea {
  place: string;
  country?: "United States" | "Canada";
}

const AREA_FIELD = "Which city or region are you organizing Cocoa in?";
const COUNTRY_FIELD = "Which country are you running Cocoa in?";
const AREAS_CACHE_MS = 60_000;
let areasCache: { at: number; areas: Promise<ApplicationArea[]> } | undefined;

/**
 * Where approved events are, for the homepage map. Applications hold personal details, so only
 * approved ones are read, only these two fields are requested from Airtable, and identical places
 * are merged.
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
