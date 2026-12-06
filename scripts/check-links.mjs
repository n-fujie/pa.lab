#!/usr/bin/env node
/**
 * Site-wide link audit for P/A Institute.
 *
 *   node scripts/check-links.mjs [--base http://localhost:3000] [--external] [--report reports/link-audit.json]
 *
 * Crawls every page listed in sitemap.xml plus every internal page linked from them, in both locales, and checks each <a>:
 *   - empty href, "#", "javascript:" and anchors with no accessible name
 *   - internal links: final HTTP status, redirect chains and loops, fragment targets, locale consistency (/ja pages stay in /ja)
 *   - with --external: every external destination, classified as
 *       ok            reached, status 200, and (where the expected title is known) the page or record matches it
 *       mismatch      reached, but the record/page belongs to a different work
 *       broken        404/410, DNS failure, soft 404, unresolved DOI
 *       unverified    access restricted (401/403/429, Cloudflare or CAPTCHA) — not counted as broken
 *     Zenodo records are matched by id, title and creator through the Zenodo API; DOIs through the doi.org handle API
 *     (the handle must point at the same Zenodo record); Amazon pages by ASIN and book title.
 *
 * HTTP 200 alone is never treated as success for a publication: the destination must match the work.
 * Exit code 1 when any internal error, broken or mismatched link, or empty link is found. Unverified links do not fail the run.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : def;
};
const BASE = opt("--base", "http://localhost:3000").replace(/\/$/, "");
const EXTERNAL = args.includes("--external");
const REPORT = opt("--report", "reports/link-audit.json");
const UA = "pa-institute-link-check/1.0 (+https://github.com/n-fujie/pa.lab)";
const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";

const catalog = JSON.parse(readFileSync("src/data/catalog/publications.json", "utf8"));
const books = JSON.parse(readFileSync("src/data/catalog/books.json", "utf8"));
const validation = JSON.parse(readFileSync("src/data/catalog/validation.json", "utf8"));

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const norm = (s) => decode(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: n }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}

async function fetchRetry(url, init = {}, tries = 3) {
  let last;
  for (let t = 0; t < tries; t++) {
    try {
      const res = await fetch(url, { ...init, signal: AbortSignal.timeout(25000) });
      if (res.status === 429 && t < tries - 1) {
        await sleep(2000 * (t + 1));
        continue;
      }
      return res;
    } catch (e) {
      last = e;
      await sleep(1000 * (t + 1));
    }
  }
  throw last;
}

/* ---------------- 1. Crawl internal pages ---------------- */

const errors = [];
const warn = [];
const anchors = []; // { page, href, text, attrs }
const pageHtml = new Map(); // path -> html (only kept for fragment checks)
const pageStatus = new Map(); // path -> { status, final, chain }

async function resolveInternal(path) {
  if (pageStatus.has(path)) return pageStatus.get(path);
  const chain = [];
  let url = BASE + path;
  let res;
  for (let hop = 0; hop < 6; hop++) {
    res = await fetchRetry(url, { redirect: "manual", headers: { "user-agent": UA } });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      const next = new URL(res.headers.get("location"), url).toString();
      chain.push(`${res.status} ${next.replace(BASE, "")}`);
      if (chain.filter((c) => c.endsWith(next.replace(BASE, ""))).length > 1) {
        const r = { status: "loop", final: next, chain };
        pageStatus.set(path, r);
        return r;
      }
      url = next;
      continue;
    }
    break;
  }
  const final = url.replace(BASE, "") || "/";
  const html = res.ok && (res.headers.get("content-type") ?? "").includes("text/html") ? await res.text() : null;
  if (!html) await res.body?.cancel?.();
  const r = { status: res.status, final, chain, html };
  pageStatus.set(path, r);
  return r;
}

function extractAnchors(page, html) {
  const found = [];
  const re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1];
    const hrefM = attrs.match(/\shref=("([^"]*)"|'([^']*)')/i);
    const href = hrefM ? decode(hrefM[2] ?? hrefM[3] ?? "") : null;
    const aria = attrs.match(/aria-label="([^"]*)"/i)?.[1];
    const text = decode(m[2]) || (aria ? decode(aria) : "");
    found.push({ page, href, text, target: attrs.match(/target="([^"]*)"/i)?.[1] ?? null, onclick: /\sonclick=/i.test(attrs) });
  }
  anchors.push(...found);
  return found;
}

const sitemap = await (await fetchRetry(`${BASE}/sitemap.xml`)).text();
const seeds = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const queue = [...new Set(["/", "/ja", ...seeds])];
const visited = new Set();
while (queue.length) {
  const batch = queue.splice(0, 16).filter((p) => !visited.has(p));
  batch.forEach((p) => visited.add(p));
  await pool(batch, 16, async (p) => {
    const r = await resolveInternal(p);
    if (r.status !== 200) return;
    pageHtml.set(r.final, r.html);
    for (const a of extractAnchors(r.final, r.html)) {
      if (!a.href || !a.href.startsWith("/") || a.href.startsWith("//")) continue;
      const path = a.href.split("#")[0].split("?")[0];
      if (path && !visited.has(path) && !queue.includes(path) && !/\.(json|png|jpe?g|webp|svg|pdf|xml|txt)$/.test(path) && !path.startsWith("/cite/")) queue.push(path);
    }
  });
}

/* ---------------- 2. Check anchors ---------------- */

const internalTargets = new Map(); // path -> [{page,text}]
const externalTargets = new Map(); // url -> [{page,text}]
for (const a of anchors) {
  const where = `${a.page} → “${a.text.slice(0, 60)}”`;
  if (a.href === null || a.href === "") errors.push({ kind: "empty-href", where });
  else if (a.href === "#") errors.push({ kind: "hash-only-href", where });
  else if (/^javascript:/i.test(a.href)) errors.push({ kind: "javascript-href", where, href: a.href });
  if (!a.text) errors.push({ kind: "no-accessible-name", where, href: a.href });
  if (a.onclick) warn.push({ kind: "inline-onclick", where });
  if (!a.href || a.href === "#" || /^javascript:/i.test(a.href)) continue;
  if (a.href.startsWith("#")) {
    const id = a.href.slice(1);
    if (id && !new RegExp(`id="${id}"`).test(pageHtml.get(a.page) ?? "")) errors.push({ kind: "missing-fragment", where, href: a.href });
    continue;
  }
  if (/^mailto:/i.test(a.href)) continue;
  if (a.href.startsWith("/")) {
    const list = internalTargets.get(a.href) ?? [];
    list.push({ page: a.page, text: a.text });
    internalTargets.set(a.href, list);
    // Locale consistency: a Japanese page links to Japanese pages, except the language switcher (text "EN").
    // English pages have no prefix (since 6 December 2026); a link to an old /en/ URL is an error everywhere.
    const isJa = (p) => /^\/ja(\/|$)/.test(p);
    const isPage = (p) => !/\.[a-z0-9]+$/i.test(p.split(/[?#]/)[0]) && !/^\/(paid|cite|export|og|papers|_next)\//.test(p);
    if (/^\/en(\/|$)/.test(a.href)) errors.push({ kind: "old-en-url", where, href: a.href });
    if (isJa(a.page) && isPage(a.href) && !isJa(a.href) && a.text !== "EN") errors.push({ kind: "locale-mismatch", where, href: a.href });
    if (!isJa(a.page) && isJa(a.href) && a.text !== "JA") errors.push({ kind: "locale-mismatch", where, href: a.href });
  } else if (/^https?:\/\//i.test(a.href)) {
    try {
      new URL(a.href);
    } catch {
      errors.push({ kind: "malformed-url", where, href: a.href });
      continue;
    }
    if (/%(?![0-9a-f]{2})/i.test(a.href)) errors.push({ kind: "bad-percent-encoding", where, href: a.href });
    const list = externalTargets.get(a.href) ?? [];
    list.push({ page: a.page, text: a.text });
    externalTargets.set(a.href, list);
  } else {
    errors.push({ kind: "unsupported-href", where, href: a.href });
  }
}

await pool([...internalTargets.keys()], 16, async (href) => {
  const [path, frag] = href.split("#");
  const r = await resolveInternal(path.split("?")[0] || "/");
  const from = internalTargets.get(href)[0];
  if (r.status === "loop") errors.push({ kind: "redirect-loop", href, from: from.page, chain: r.chain });
  else if (r.status !== 200) errors.push({ kind: `internal-${r.status}`, href, from: from.page });
  else if (r.chain.length > 2) warn.push({ kind: "long-redirect-chain", href, chain: r.chain });
  if (frag && r.html && !new RegExp(`id="${frag}"`).test(r.html)) errors.push({ kind: "missing-fragment", href, from: from.page });
});

/* ---------------- 3. External destinations ---------------- */

const external = [];
if (EXTERNAL) {
  const recordByZenodo = new Map(catalog.records.filter((r) => r.zenodoRecord).map((r) => [r.zenodoRecord.split("/").pop(), r]));
  const recordByDoi = new Map(catalog.records.filter((r) => r.doi).map((r) => [r.doi.toLowerCase(), r]));
  const recordByArchive = new Map(catalog.records.flatMap((r) => [r.philpapersRecord, r.philarchiveRecord].filter(Boolean).map((u) => [u, r])));
  const bookByAsin = new Map(books.map((b) => [b.asin, b]));

  // Zenodo: one listing of the author's records (title + creators per id); ids not in the listing are fetched one by one.
  const zenodo = new Map();
  for (let page = 1; page < 80; page++) {
    const q = encodeURIComponent('creators.name:"Naoto, Fujie"');
    const res = await fetchRetry(`https://zenodo.org/api/records?q=${q}&size=25&page=${page}&sort=newest`, { headers: { "user-agent": UA, accept: "application/json" } });
    if (!res.ok) break;
    const body = await res.json();
    const hits = body.hits?.hits ?? [];
    for (const h of hits) zenodo.set(String(h.id), { title: h.metadata.title, creators: (h.metadata.creators ?? []).map((c) => c.name), doi: h.doi });
    if (hits.length < 25) break;
    await sleep(400);
  }

  const classify = async (url) => {
    const ctx = externalTargets.get(url);
    const u = new URL(url);
    const result = { url, linkedFrom: ctx.length, example: ctx[0], state: "ok", detail: "" };
    try {
      if (u.hostname === "zenodo.org" && /^\/records\/\d+/.test(u.pathname)) {
        const id = u.pathname.split("/")[2];
        let z = zenodo.get(id);
        if (!z) {
          const res = await fetchRetry(`https://zenodo.org/api/records/${id}`, { headers: { "user-agent": UA, accept: "application/json" } });
          if (res.status === 404 || res.status === 410) return { ...result, state: "broken", detail: `Zenodo API ${res.status}` };
          if (!res.ok) return { ...result, state: "unverified", detail: `Zenodo API ${res.status}` };
          const h = await res.json();
          z = { title: h.metadata.title, creators: (h.metadata.creators ?? []).map((c) => c.name), doi: h.doi };
        }
        const rec = recordByZenodo.get(id);
        const fullTitle = rec ? `${rec.title} ${rec.subtitle ?? ""}` : null;
        if (u.pathname.includes("/files/")) return { ...result, detail: `file of record ${id}` };
        if (rec && norm(z.title) !== norm(fullTitle) && !norm(z.title).startsWith(norm(rec.title))) return { ...result, state: "mismatch", detail: `Zenodo title “${z.title}” ≠ “${fullTitle}”` };
        if (!z.creators.some((c) => c.toLowerCase() === "naoto, fujie")) return { ...result, state: "mismatch", detail: `creators ${z.creators.join("; ")}` };
        return { ...result, detail: `record ${id}: “${z.title.slice(0, 80)}” by ${z.creators.join("; ")}` };
      }
      if (u.hostname === "doi.org") {
        const doi = decodeURIComponent(u.pathname.slice(1));
        const res = await fetchRetry(`https://doi.org/api/handles/${encodeURIComponent(doi)}`, { headers: { "user-agent": UA } });
        if (res.status === 404) return { ...result, state: "broken", detail: "DOI not registered" };
        if (!res.ok) return { ...result, state: "unverified", detail: `handle API ${res.status}` };
        const body = await res.json();
        const target = body.values?.find((v) => v.type === "URL")?.data?.value;
        if (body.responseCode !== 1 || !target) return { ...result, state: "broken", detail: "DOI does not resolve" };
        const m = doi.match(/^10\.5281\/zenodo\.(\d+)$/i);
        // Zenodo DOIs resolve either to /records/<id> or to /doi/<doi>, which Zenodo redirects to the same record.
        const sameRecord = m && (target.includes(`/records/${m[1]}`) || target.includes(`/record/${m[1]}`) || target.toLowerCase().endsWith(`/doi/${doi.toLowerCase()}`));
        if (m && !sameRecord) return { ...result, state: "mismatch", detail: `resolves to ${target}` };
        const rec = recordByDoi.get(doi.toLowerCase());
        return { ...result, detail: `→ ${target}${rec ? ` (${rec.id})` : ""}` };
      }
      const isArchive = /(^|\.)phil(papers|archive)\.org$/.test(u.hostname) || u.hostname === "philpeople.org";
      const isAmazon = /amazon\./.test(u.hostname);
      const res = await fetchRetry(url, { redirect: "follow", headers: { "user-agent": isAmazon || isArchive ? BROWSER_UA : UA, accept: "text/html,*/*" } });
      const text = (res.headers.get("content-type") ?? "").includes("html") ? await res.text() : "";
      if (!text) await res.body?.cancel?.();
      const title = decode(text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
      result.status = res.status;
      result.finalUrl = res.url;
      result.pageTitle = title.slice(0, 160);
      const challenged = /just a moment|attention required|cf-chl|challenge-platform|captcha|robot check|しばらくお待ちください/i.test(title + text.slice(0, 4000));
      if (challenged || [401, 403, 429, 999].includes(res.status)) return { ...result, state: "unverified", detail: challenged ? "bot check / CAPTCHA" : `HTTP ${res.status} (access restricted)` };
      if (res.status === 404 || res.status === 410) return { ...result, state: "broken", detail: `HTTP ${res.status}` };
      if (res.status >= 500) return { ...result, state: "unverified", detail: `HTTP ${res.status} (temporary server error)` };
      if (res.status >= 400) return { ...result, state: "broken", detail: `HTTP ${res.status}` };
      if (/\b(page not found|not found|404|no longer available|does not exist)\b/i.test(title)) return { ...result, state: "broken", detail: `soft 404: “${title}”` };
      if (isArchive) {
        const rec = recordByArchive.get(url);
        if (rec && !norm(title).includes(norm(rec.title).slice(0, 40))) return { ...result, state: "mismatch", detail: `page title “${title}” vs “${rec.title}”` };
      }
      if (isAmazon) {
        const asin = u.pathname.match(/\/dp\/([A-Z0-9]{10})/)?.[1];
        const book = bookByAsin.get(asin);
        if (book) {
          const words = norm(book.title).split(" ").filter((w) => w.length > 3).slice(0, 3);
          if (!res.url.includes(asin) && !text.includes(asin)) return { ...result, state: "mismatch", detail: `ASIN ${asin} not on page` };
          if (words.length && !words.some((w) => norm(title).includes(w))) result.detail = `ASIN ${asin} present; title words not in page title`;
        }
      }
      return result;
    } catch (e) {
      return { ...result, state: /ENOTFOUND|EAI_AGAIN/.test(String(e?.cause?.code ?? e)) ? "broken" : "unverified", detail: String(e?.cause?.code ?? e?.message ?? e) };
    }
  };

  const urls = [...externalTargets.keys()];
  const byHost = (h) => urls.filter((x) => new URL(x).hostname === h);
  const archive = urls.filter((x) => /phil(papers|archive|people)\.org$/.test(new URL(x).hostname));
  const rest = urls.filter((x) => !byHost("zenodo.org").includes(x) && !byHost("doi.org").includes(x) && !archive.includes(x));
  external.push(...(await pool(byHost("zenodo.org"), 6, classify)));
  external.push(...(await pool(byHost("doi.org"), 8, classify)));
  external.push(...(await pool(rest, 4, classify)));
  // PhilPapers/PhilArchive: slow and polite, one at a time.
  for (const x of archive) {
    external.push(await classify(x));
    await sleep(500);
  }
}

/* ---------------- 4. Report ---------------- */

const count = (s) => external.filter((x) => x.state === s).length;
const archiveFlag = Object.keys(validation.archiveVerified ?? {});
const summary = {
  checkedAt: new Date().toISOString(),
  base: BASE,
  pagesCrawled: pageHtml.size,
  anchors: anchors.length,
  internalTargets: internalTargets.size,
  externalTargets: externalTargets.size,
  external: EXTERNAL ? { ok: count("ok"), unverified: count("unverified"), broken: count("broken"), mismatch: count("mismatch") } : "not checked (run with --external)",
  archiveRecordsVerifiedByTitle: archiveFlag.length,
  errors: errors.length,
  warnings: warn.length,
};
mkdirSync(dirname(REPORT), { recursive: true });
writeFileSync(REPORT, JSON.stringify({ summary, errors, warnings: warn, external }, null, 2) + "\n");

console.log(JSON.stringify(summary, null, 2));
const bad = external.filter((x) => x.state === "broken" || x.state === "mismatch");
for (const e of errors.slice(0, 40)) console.log("ERROR", JSON.stringify(e));
for (const b of bad.slice(0, 40)) console.log(b.state.toUpperCase(), b.url, b.detail, "from", b.example?.page);
const unv = external.filter((x) => x.state === "unverified");
if (unv.length) {
  const byReason = {};
  for (const u of unv) byReason[`${new URL(u.url).hostname} · ${u.detail}`] = (byReason[`${new URL(u.url).hostname} · ${u.detail}`] ?? 0) + 1;
  console.log("UNVERIFIED (not counted as broken):", byReason);
}
process.exit(errors.length || bad.length ? 1 : 0);
