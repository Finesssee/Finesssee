// Serves the profile header. The picture changes every day at 5am in Vietnam (22:00 UTC).
//   /header.svg            today's header
//   /header.svg?page=diff  that header
//   /stars/linear-cli.svg  that repo's live star count, drawn to look like README text
//                          (?theme=dark for GitHub's dark mode)
const PAGES = ["notepad", "diff", "redpen", "sticky", "popups", "bsod"];
const START = 20812; // 2026-12-25 in days since 1970-01-01: the day of the first page
const DAY_STARTS_EARLY = 2 * 3600000; // 5am in Vietnam is 22:00 UTC, two hours before the UTC day

// GitHub's copy of the header, which it keeps for up to an hour. The address comes from the
// header's URL in README.md, so if that changes, copy the new one from the profile page.
const GITHUB_COPY =
  "https://camo.githubusercontent.com/558834a9bf60db8a346f96e6d2672ecaeefd960fd4adc46286ebbdd976bbfb2e/68747470733a2f2f70726f66696c652e6e6573737a657272612e78797a2f6865616465722e737667";

// The number is what shows if the live count can't be read.
const REPOS = {
  "win-codexbar": ["nesszer/Win-CodexBar", "1.2k"],
  proxypilot: ["Finesssee/ProxyPilot", "260"],
  "linear-cli": ["nesszer/linear-cli", "140"],
};

async function starCount([repo, fallback]) {
  try {
    const res = await fetch(`https://img.shields.io/github/stars/${repo}.json`, {
      cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": 3600, "300-599": 0 } },
      signal: AbortSignal.timeout(3000),
    });
    const { value } = await res.json();
    if (/^\d+(\.\d+)?[kM]?$/.test(value)) return value;
  } catch {}
  return fallback;
}

// GitHub shows a README at 14px on a profile page (16px on a repo page).
const SIZE = 14;
// Character widths at 16px, so the picture is exactly as wide as the words.
const WIDTHS = { ".": 4.4, " ": 4.4, 1: 7.6, k: 8.6, M: 13.8, s: 8.2, t: 5.7, a: 8.8, r: 5.8 };

export function starsSvg(count, dark) {
  const label = `${count} stars`;
  const width = Math.ceil([...label].reduce((sum, c) => sum + (WIDTHS[c] ?? 9.8), 0) * (SIZE / 16));
  // No letter here hangs below the line, so the picture's bottom edge is the text's baseline.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="12" role="img" aria-label="${label}"><text y="12" textLength="${width}" font-size="${SIZE}" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif" fill="${dark ? "#f0f6fc" : "#1f2328"}">${label}</text></svg>`;
}

export function pageFor(ms) {
  const n = PAGES.length;
  return PAGES[(((Math.floor((ms + DAY_STARTS_EARLY) / 86400000) - START) % n) + n) % n];
}

export default {
  // Runs when the page changes: drops GitHub's copy so the new header shows right away.
  async scheduled() {
    const res = await fetch(GITHUB_COPY, { method: "PURGE" });
    if (!res.ok) throw new Error(`GitHub kept its old copy: ${res.status}`);
  },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect("https://github.com/Finesssee", 302);
    const repo = url.pathname.match(/^\/stars\/([a-z-]+)\.svg$/)?.[1];
    if (repo && Object.hasOwn(REPOS, repo)) {
      const count = await starCount(REPOS[repo]);
      return new Response(starsSvg(count, url.searchParams.get("theme") === "dark"), {
        headers: {
          "content-type": "image/svg+xml",
          "cache-control": "max-age=3600",
          "x-content-type-options": "nosniff",
        },
      });
    }
    const page = url.searchParams.get("page") ?? pageFor(Date.now());
    if (url.pathname !== "/header.svg" || !PAGES.includes(page)) {
      return new Response("Not found", { status: 404 });
    }
    const svg = await env.ASSETS.fetch(new URL(`/${page}.svg`, url));
    if (!svg.ok) return new Response("Header missing", { status: 502 });
    return new Response(svg.body, {
      headers: {
        "content-type": "image/svg+xml",
        // Browsers must not keep yesterday's header.
        "cache-control": "no-cache, no-store, must-revalidate",
        "x-content-type-options": "nosniff",
        "x-page": page,
      },
    });
  },
};
