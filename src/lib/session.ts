import type { AstroGlobal } from "astro";
import { getEvents, getOrganizers, type AccountType, type Organizer } from "./data";

/** Who can do what. Volunteers help on the day, so they never see medical information */
export const can = {
  seeMedical: (type: AccountType) => type !== "Volunteer",
  editEvent: (type: AccountType) => type !== "Volunteer",
  manageStaff: (type: AccountType) => type === "Point of Contact" || type === "HQ Staff",
  useAdmin: (type: AccountType) => type === "HQ Staff",
};

// Test organizers (from `npm run seed`) for previewing each role with `?as=…`, remembered in a
// cookie. Matched by email, because Airtable gives the seeded records new ids. `?as=` also
// takes any organizer's email, to sign in as a real record until Hack Club Auth is wired up
const previewUsers: Record<string, string> = {
  poc: "maya@example.com",
  organizer: "jo@example.com",
  volunteer: "sam@example.com",
  hq: "alex@hackclub.com",
};

/**
 * The signed-in organizer, or undefined.
 *
 * TODO: read the Hack Club Auth session (see AUTH.md) and look the user up by `HCA ID`,
 * then remove the `?as=` preview
 */
export async function getUser(Astro: AstroGlobal): Promise<Organizer | undefined> {
  const preview = Astro.url.searchParams.get("as")?.trim().toLowerCase();
  if (preview) Astro.cookies.set("preview-as", preview, { path: "/", httpOnly: true, sameSite: "lax" });
  const as = preview || Astro.cookies.get("preview-as")?.value || "poc";
  const email = previewUsers[as] ?? as;
  return (await getOrganizers()).find((organizer) => organizer.email.toLowerCase() === email);
}

/** The events a user can open in the organizer portal: their own, or every event for HQ */
export async function getUserEvents(user: Organizer) {
  const events = await getEvents();
  return can.useAdmin(user.accountType) ? events : events.filter((event) => user.eventIds.includes(event.id));
}

/**
 * Loads the signed-in user and the event in the URL for an organizer page. Returns a Response
 * instead when the page shouldn't render, which the page returns as is.
 */
export async function loadEventPage(Astro: AstroGlobal) {
  const user = await getUser(Astro);
  if (!user) return Astro.redirect("/organizers");

  const events = await getUserEvents(user);
  const event = events.find((e) => e.id === Astro.params.event);
  if (!event) return new Response("Not found", { status: 404 });

  return { user, event, events };
}
