/** Switches for parts of the platform that aren't ready to launch */
export const flags = {
  // Off until launch: /admin and /organizers redirect to /coming-soon on the live site. Local
  // dev always opens the platform, so it can still be built (see src/middleware.ts)
  platformOpen: false,
  // Off until after launch, while the Attend → Airtable sync is set up (see AIRTABLE.md)
  attendeesTab: false,
  // Off while host applications are reviewed: the homepage map shows its pins, but clicking it
  // opens a "Coming soon" popup instead of letting people explore it
  eventMap: false,
};
