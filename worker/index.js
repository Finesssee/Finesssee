// Serves the profile header. The picture changes every day at 00:00 UTC.
//   /header.svg            today's header
//   /header.svg?page=diff  that header
const PAGES = ["notepad", "diff", "redpen", "sticky", "popups", "bsod"];
const START = 20812; // 2026-12-25 in days since 1970-01-01: the day of the first page

export function pageFor(ms) {
  const n = PAGES.length;
  return PAGES[(((Math.floor(ms / 86400000) - START) % n) + n) % n];
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect("https://github.com/Finesssee", 302);
    const page = url.searchParams.get("page") ?? pageFor(Date.now());
    if (url.pathname !== "/header.svg" || !PAGES.includes(page)) {
      return new Response("Not found", { status: 404 });
    }
    const svg = await env.ASSETS.fetch(new URL(`/${page}.svg`, url));
    if (!svg.ok) return new Response("Header missing", { status: 502 });
    return new Response(svg.body, {
      headers: {
        "content-type": "image/svg+xml",
        // GitHub's image proxy keeps a copy unless told not to.
        "cache-control": "no-cache, no-store, must-revalidate",
        "x-content-type-options": "nosniff",
        "x-page": page,
      },
    });
  },
};
