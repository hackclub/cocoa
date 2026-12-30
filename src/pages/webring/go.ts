import type { APIRoute } from "astro";
import members from "./_members.js";

// The widget's buttons need to see who's asking, so this can't be prerendered
export const prerender = false;

export const GET: APIRoute = ({ url, request }) => {
  const n = members.length;
  if (n === 0) return Response.redirect(new URL("/webring", url), 302);

  // Which member did they come from? Browsers send at least the site's origin
  const referrer = request.headers.get("referer") ?? "";
  const from = URL.canParse(referrer) ? new URL(referrer).hostname : "";
  const i = members.findIndex((m) => new URL(m.url).hostname === from);

  const action = url.searchParams.get("action");
  let target = Math.floor(Math.random() * n);
  if (i !== -1 && action === "next") target = (i + 1) % n;
  else if (i !== -1 && action === "previous") target = (i - 1 + n) % n;
  // Random should never send you back where you were
  else if (i !== -1 && n > 1) target = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;

  return new Response(null, {
    status: 302,
    headers: { Location: members[target].url, "Cache-Control": "no-store" },
  });
};
