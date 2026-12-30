// Run after `opennextjs-cloudflare build`, before `opennextjs-cloudflare deploy`.
//
// Every English page is prerendered at build time. This copies those HTML files into the Worker's static
// assets (/about -> about.html), so Cloudflare serves them as files without running the Worker. On the
// Workers Free plan (10 ms CPU per request) rendering pages in the Worker failed with error 1102 once the
// isolate had rendered a few hundred pages (2026-12-18). Requests without a matching file (redirects,
// 404s, PDFs from object storage, OG images, /en/... and /ja/... redirects) still go to the Worker.
import { appendFileSync, constants, copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const from = ".next/server/app/en";
const to = ".open-next/assets";
if (!existsSync(from) || !existsSync(to)) { console.error("static-pages: run opennextjs-cloudflare build first"); process.exit(1); }

let n = 0;
// A prerendered redirect (an old slug, a renamed programme) is an empty page answering 200 when copied as a file:
// it becomes a real 301 in _redirects instead.
const moved = [];
const walk = (dir) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith(".html")) {
      const target = readFileSync(p, "utf8").match(/NEXT_REDIRECT;\w+;([^;"\\]+);30\d;/)?.[1];
      if (target) { moved.push(`/${relative(from, p).replace(/\.html$/, "")} ${target} 301`); continue; }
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

// P/A Press store: every verified file the site publishes, at the URL its record page links to.
// file-availability.json (scripts/press-store.mjs) lists which files are held with a matching SHA-256.
{
  const { createHash } = await import("node:crypto");
  const { homedir } = await import("node:os");
  const store = join(process.env.PA_PRESS_HOME || join(homedir(), "PA-Press"), "store");
  const avail = JSON.parse(readFileSync("src/data/press/file-availability.json", "utf8")).files;
  const catalog = ["pdf-store", "original-files", "rendered-pdfs"].flatMap((s) => JSON.parse(readFileSync(`src/data/catalog/${s}.json`, "utf8")).files);
  const sitePapers = JSON.parse(readFileSync("src/data/catalog/site-papers.json", "utf8")).papers;
  const targets = [
    ...catalog.filter((f) => f.source !== "site-paper").map((f) => ({ path: f.blobPath, sha256: f.sha256, to: [`en/publications/${f.id}/${f.name}`] })),
    ...sitePapers.flatMap((p) => p.versions.map((v) => ({ path: `pa-lab/papers/${p.id}/v${v.version}.pdf`, sha256: v.sha256, to: [`en/publications/${p.id}/v${v.version}.pdf`, `publications/${p.id}/v${v.version}.pdf`, ...(v.bytes > 25 * 1024 * 1024 ? [`papers/${p.id}/v${v.version}.pdf`] : [])] }))),
  ];
  const editions = existsSync("src/data/press/editions.json") ? JSON.parse(readFileSync("src/data/press/editions.json", "utf8")).works : {};
  for (const [id, e] of Object.entries(editions)) for (const f of [...e.files, ...(e.earlier ?? []).flatMap((x) => x.files)]) targets.push({ path: `press/${id}/${f.name}`, sha256: f.sha256, to: [`en/publications/${id}/${f.name}`] });
  // A replaced file's old URL leads to the current edition's file of the same format (links and citations keep working).
  const redirects = [];
  for (const [id, e] of Object.entries(editions))
    for (const old of e.replaces ?? []) {
      // A file of the catalogue, or of an earlier current edition (press/<id>/<name>).
      const o = catalog.find((f) => f.blobPath === old) ?? (old.startsWith(`press/${id}/`) ? { name: old.slice(`press/${id}/`.length) } : null);
      const ext = (o?.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();
      const now = e.files.find((f) => f.name.toLowerCase().endsWith(`.${ext}`)) ?? e.files.find((f) => /\.pdf$/i.test(f.name));
      if (o && now && o.name !== now.name) redirects.push(`/en/publications/${id}/${encodeURI(o.name)} /en/publications/${id}/${encodeURI(now.name)} 301`);
    }
  // Files over the 25 MiB asset limit keep their URL on the record; it leads to /files/<id>/<name> (workers/press-files).
  const large = JSON.parse(readFileSync("src/data/press/bucket-objects.json", "utf8")).objects;
  for (const t of targets) if (avail[t.path]?.served && avail[t.path].delivery && large[t.path]) for (const rel of t.to) redirects.push(`/${encodeURI(rel)} ${encodeURI(large[t.path].url)} 302`);
  writeFileSync(join(to, "_redirects"), redirects.join("\n") + (redirects.length ? "\n" : ""));
  if (moved.length) appendFileSync(join(to, "_redirects"), moved.join("\n") + "\n");
  let files = 0, missing = 0, bucketed = 0;
  for (const t of targets) {
    if (!avail[t.path]?.served) continue;
    if (avail[t.path].delivery === "object-storage") { bucketed++; continue; } // over 25 MiB: served by workers/press-files
    const src = join(store, t.path);
    if (!existsSync(src) || createHash("sha256").update(readFileSync(src)).digest("hex") !== t.sha256) {
      console.error(`static-pages: ✗ ${t.path} is listed as served but missing or changed in the store — run press-store.mjs verify`);
      missing++;
      continue;
    }
    for (const rel of t.to) {
      mkdirSync(dirname(join(to, rel)), { recursive: true });
      copyFileSync(src, join(to, rel), constants.COPYFILE_FICLONE); // a clone where the disk supports it: no extra space
    }
    files++;
  }
  if (missing) process.exit(1);
  console.log(`static-pages: ${files} stored files copied from the P/A Press store; ${bucketed} served from object storage; ${redirects.length} redirects from replaced files`);
}

// Reading pages (/publications/<id>/read) of the DOCX and TXT originals, then a check that every link to one resolves.
{
  const { execFileSync } = await import("node:child_process");
  execFileSync("python3", ["-I", "scripts/reading-pages.py", ".", to], { stdio: "inherit" });
  const linked = new Set();
  const scan = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) scan(p);
      else if (name.endsWith(".html")) for (const m of readFileSync(p, "utf8").matchAll(/\/publications\/[\w-]+\/read(?:-\d+)?(?=["\\])/g)) linked.add(m[0]);
    }
  };
  scan(from);
  const dead = [...linked].filter((u) => !existsSync(join(to, `${u}.html`)));
  // A work whose DOCX was replaced by a PDF has no reading page any more: its old URL leads to the current PDF.
  if (existsSync("src/data/press/editions.json"))
    for (const [id, e] of Object.entries(JSON.parse(readFileSync("src/data/press/editions.json", "utf8")).works)) {
      const pdf = e.files.find((f) => /\.pdf$/i.test(f.name));
      if (!pdf) continue;
      // One reading page per replaced original: read, read-2, read-3, …
      (e.replaces ?? []).filter((o) => /\.(docx|txt)$/i.test(o)).forEach((_, n) => {
        const page = n ? `read-${n + 1}` : "read";
        if (!existsSync(join(to, `publications/${id}/${page}.html`)))
          appendFileSync(join(to, "_redirects"), `/publications/${id}/${page} /en/publications/${id}/${encodeURI(pdf.name)} 301\n`);
      });
    }
  if (dead.length) { console.error(`static-pages: ✗ ${dead.length} links to missing reading pages: ${dead.slice(0, 5).join(", ")}`); process.exit(1); }
  console.log(`static-pages: ${linked.size} linked reading pages, all present`);
}

// Same security headers as next.config.ts for the static pages (CSP etc.). PDFs keep their own rules in the Worker.
const csp = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
// Header rules match URL paths (/about), not file names. The papers themselves (PDFs under /papers and
// /en/publications, reading pages at /publications/<id>/read) may be framed by the author's homepage; nothing else may.
const framers = "frame-ancestors 'self' https://nfujie.painstitute.io https://www.platodesignlab.com https://platodesignlab.com";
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
  Content-Security-Policy: ${framers}

/en/publications/*
  ! Content-Security-Policy
  ! X-Frame-Options
  Content-Security-Policy: ${framers}

/publications/:id/:file
  ! Content-Security-Policy
  ! X-Frame-Options
  Content-Security-Policy: ${csp.replace("frame-ancestors 'none'", framers)}
`);
console.log(`static-pages: ${n} prerendered pages copied to static assets; ${moved.length} moved pages answer 301`);
