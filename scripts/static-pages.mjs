// Run after `opennextjs-cloudflare build`, before `opennextjs-cloudflare deploy`.
//
// Every English page is prerendered at build time. This copies those HTML files into the Worker's static
// assets (/about -> about.html), so Cloudflare serves them as files without running the Worker. On the
// Workers Free plan (10 ms CPU per request) rendering pages in the Worker failed with error 1102 once the
// isolate had rendered a few hundred pages (2026-12-18). Requests without a matching file (redirects,
// 404s, PDFs from object storage, OG images, /en/... and /ja/... redirects) still go to the Worker.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const from = ".next/server/app/en";
const to = ".open-next/assets";
if (!existsSync(from) || !existsSync(to)) { console.error("static-pages: run opennextjs-cloudflare build first"); process.exit(1); }

let n = 0;
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".html")) {
      const out = join(to, relative(from, p));
      mkdirSync(dirname(out), { recursive: true });
      cpSync(p, out);
      n++;
    }
  }
};
walk(from);
cpSync(".next/server/app/en.html", join(to, "index.html"));
n++;

// Prerendered data files (force-static routes): the feed other sites read at build time, sitemap, robots.
for (const f of ["export/site-feed.json", "export/works.json", "research-data.json", "feed.xml", "sitemap.xml", "robots.txt"]) {
  const body = `.next/server/app/${f}.body`;
  if (!existsSync(body)) continue;
  mkdirSync(dirname(join(to, f)), { recursive: true });
  cpSync(body, join(to, f));
  n++;
}

// Same security headers as next.config.ts for the static pages (CSP etc.). PDFs keep their own rules in the Worker.
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
// Header rules match URL paths (/about), not file names. PDFs (/papers/...) may be framed by the homepage.
writeFileSync(join(to, "_headers"), `/*
  Content-Security-Policy: ${csp}
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  Strict-Transport-Security: max-age=63072000; includeSubDomains

/papers/*
  ! Content-Security-Policy
  ! X-Frame-Options
  Content-Security-Policy: frame-ancestors 'self' https://nfujie.painstitute.io https://www.platodesignlab.com https://platodesignlab.com
`);
console.log(`static-pages: ${n} prerendered pages copied to static assets`);
