import { defineMiddleware } from "astro:middleware";
import { flags } from "./lib/flags";

// The platform's routes, matched as whole path segments so /administer or /organizersx don't count
const platform = /^\/(admin|organizers)(\/|$)/;

export const onRequest = defineMiddleware(({ url, redirect }, next) => {
  if (!flags.platformOpen && !import.meta.env.DEV && platform.test(url.pathname)) {
    // 302, so browsers don't remember it and the platform opens as soon as the flag is on
    return redirect("/coming-soon", 302);
  }
  return next();
});
