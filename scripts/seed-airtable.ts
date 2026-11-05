/**
 * Fills the Airtable base with made-up events, organizers and ledger entries for testing.
 *
 *   npm run seed            (refuses if Events or Organizers already has records)
 *   npm run seed -- --again (adds another copy anyway)
 *
 * Reads AIRTABLE_TOKEN and AIRTABLE_BASE_ID from `.env`. Every person uses an example.com or
 * hackclub.com address, so nobody real gets emailed.
 */

import { createAirtable } from "../src/lib/airtable.ts";
import type { EventFields, LedgerFields, OrganizerFields } from "../src/lib/data.ts";

const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID } = process.env;
if (!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID) {
  console.error("Set AIRTABLE_TOKEN and AIRTABLE_BASE_ID in .env first (see .env.example).");
  process.exit(1);
}

const airtable = createAirtable(AIRTABLE_TOKEN, AIRTABLE_BASE_ID);

const events: Partial<EventFields>[] = [
  {
    City: "New York",
    "Venue Name": "The Recurse Center",
    "Venue Address": "397 Bridge St, Brooklyn, NY 11201",
    "Venue Confirmation": "https://cdn.hackclub.com/example/venue-confirmation.pdf",
  },
  { City: "Boston", "Venue Name": "Cambridge Public Library", "Venue Address": "449 Broadway, Cambridge, MA 02138" },
  { City: "Toronto" },
  {
    City: "Chicago",
    "Venue Name": "Harold Washington Library Center",
    "Venue Address": "400 S State St, Chicago, IL 60605",
    "Venue Confirmation": "https://cdn.hackclub.com/example/venue-confirmation.pdf",
  },
  { City: "Vancouver", "Venue Name": "Vancouver Public Library", "Venue Address": "350 W Georgia St, Vancouver, BC V6B 6B1" },
];

// `events` is the index of each event above. The first four are the `?as=` preview users in session.ts
const organizers: (Partial<OrganizerFields> & { events: number[] })[] = [
  { "First Name": "Maya", "Last Name": "Chen", Email: "maya@example.com", "Phone Number": "(802) 304-0348", "Account Type": "Point of Contact", events: [0, 1] },
  { "First Name": "Jordan", "Last Name": "Rivera", "Prefered Name": "Jo", Email: "jo@example.com", "Account Type": "Organizer", events: [0] },
  { "First Name": "Samuel", "Last Name": "Okafor", "Prefered Name": "Sam", Email: "sam@example.com", "Account Type": "Volunteer", events: [0] },
  { "First Name": "Alex", "Last Name": "Kim", Email: "alex@hackclub.com", "Account Type": "HQ Staff", events: [] },
  { "First Name": "Priya", "Last Name": "Nair", Email: "priya@example.com", "Account Type": "Organizer", events: [1] },
  { "First Name": "Leo", "Last Name": "Martin", Email: "leo@example.com", "Account Type": "Point of Contact", events: [2] },
  { "First Name": "Amara", "Last Name": "Osei", Email: "amara@example.com", "Account Type": "Point of Contact", events: [3] },
  { "First Name": "Daniel", "Last Name": "Park", "Prefered Name": "Dan", Email: "dan@example.com", "Account Type": "Volunteer", events: [3] },
  { "First Name": "Chloé", "Last Name": "Tremblay", Email: "chloe@example.com", "Account Type": "Point of Contact", events: [4] },
  { "First Name": "Noah", "Last Name": "Singh", Email: "noah@example.com", "Account Type": "Organizer", events: [4] },
];

const ledger: (Partial<LedgerFields> & { event: number })[] = [
  { event: 0, Status: "Complete", Amount: 250, Trigger: "Automatic - Signup" },
  { event: 0, Status: "Complete", Amount: 60, Trigger: "Automatic - Signup" },
  { event: 0, Status: "Complete", Amount: 100, Trigger: "Automatic - Sweet Treat Bonus" },
  { event: 0, Status: "Pending", Amount: 50, Trigger: "Manual - Discretionary" },
  { event: 3, Status: "Complete", Amount: 250, Trigger: "Automatic - Signup" },
  { event: 3, Status: "Error", Amount: 40, Trigger: "Automatic - Signup" },
  { event: 3, Status: "Complete", Amount: 40, Trigger: "Manual - Correcting Error" },
];

if (!process.argv.includes("--again")) {
  const [existingEvents, existingOrganizers] = await Promise.all([airtable.list("Events"), airtable.list("Organizers")]);
  if (existingEvents.length || existingOrganizers.length) {
    console.error(
      `The base already has ${existingEvents.length} events and ${existingOrganizers.length} organizers. ` +
        "Run `npm run seed -- --again` to add the test data anyway.",
    );
    process.exit(1);
  }
}

const createdEvents = await airtable.create<EventFields>("Events", events);
const eventIds = createdEvents.map((record) => record.id);
console.log(`Created ${createdEvents.length} events`);

const createdOrganizers = await airtable.create<OrganizerFields>(
  "Organizers",
  organizers.map(({ events, ...fields }) => ({ ...fields, Event: events.map((i) => eventIds[i]) })),
);
console.log(`Created ${createdOrganizers.length} organizers`);

const createdLedger = await airtable.create<LedgerFields>(
  "Ledger",
  ledger.map(({ event, ...fields }) => ({ ...fields, Event: [eventIds[event]] })),
);
console.log(`Created ${createdLedger.length} ledger entries`);
