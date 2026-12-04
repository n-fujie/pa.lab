#!/usr/bin/env node
/**
 * Verification of PhilPapers / PhilArchive links (auxiliary distribution channels).
 *
 *   node scripts/verify-links.mjs init                     add every stored link as "unverified" (keeps existing results)
 *   node scripts/verify-links.mjs import <file> [<file>…]   check links against an export of the author's PhilPapers
 *                                                          works: BibTeX (.bib), RIS (.ris), a saved HTML page, or
 *                                                          JSON [{ "id": "FUJONT-2", "title": "…", "authors": ["…"] }]
 *   node scripts/verify-links.mjs status                   counts by status; lists mismatches and duplicates
 *
 * Data: src/data/catalog/external-links.json, keyed "<work id>|philpapers" or "<work id>|philarchive".
 * Status: exact | partial | corrected  → shown on the site
 *         mismatch | duplicate | unverifiable | unverified → kept here only, never shown
 * Nothing is guessed: a link is corrected only when the export has exactly one entry whose title
 * equals the work's title, and that entry is not linked from another work.
 * Pages of this site never depend on this file: a work is published whether or not its links are verified.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const FILE = join(ROOT, "src/data/catalog/external-links.json");
const CATALOG = join(ROOT, "src/data/catalog/publications.json");
export const SHOWN = new Set(["exact", "partial", "corrected"]);

const die = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};
const today = () => new Date().toISOString().slice(0, 10);
export const norm = (s) =>
  (s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’“”"'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const service = (url) => (/philarchive\.org/.test(url) ? "philarchive" : "philpapers");
export const remoteId = (url) => decodeURIComponent(url.replace(/[?#].*$/, "").replace(/\/$/, "").split("/").pop() ?? "");
const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { schema: "pa-external-links/1", links: {} });
const save = (d) => {
  d.rules =
    "PhilPapers/PhilArchive links of each work. Shown on the site only when status is exact, partial or corrected. Updated by scripts/verify-links.mjs; never edited by guess.";
  d.links = Object.fromEntries(Object.entries(d.links).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(FILE, JSON.stringify(d, null, 1) + "\n");
};

/** Parse an export into [{ id, title, authors }]. */
export function parseExport(text, name) {
  const out = [];
  if (/\.json$/i.test(name)) return JSON.parse(text).map((e) => ({ id: e.id, title: e.title, authors: e.authors ?? [] }));
  if (/\.ris$/i.test(name) || /^TY {2}- /m.test(text)) {
    for (const rec of text.split(/^ER {2}-.*$/m)) {
      const f = (tag) => [...rec.matchAll(new RegExp(`^${tag} {2}- (.*)$`, "gm"))].map((m) => m[1].trim());
      const url = [...f("UR"), ...f("L1"), ...f("L2")].find((u) => /phil(papers|archive)\.org\/(rec|archive)\//.test(u));
      const id = url ? remoteId(url) : f("ID")[0];
      const title = f("TI")[0] ?? f("T1")[0];
      if (id && title) out.push({ id, title, authors: [...f("AU"), ...f("A1")] });
    }
    return out;
  }
  if (/\.bib$/i.test(name) || /^\s*@\w+\s*\{/m.test(text)) {
    for (const m of text.matchAll(/@\w+\s*\{\s*([^,\s]+)\s*,([\s\S]*?)\n\}/g)) {
      const field = (k) => {
        const x = m[2].match(new RegExp(`\\b${k}\\s*=\\s*[{"]([\\s\\S]*?)[}"]\\s*,?\\s*\\n`, "i"));
        return x ? x[1].replace(/[{}]/g, "").replace(/\s+/g, " ").trim() : null;
      };
      const url = field("url");
      const id = url && /phil(papers|archive)\.org/.test(url) ? remoteId(url) : m[1];
      const title = field("title");
      if (title) out.push({ id, title, authors: (field("author") ?? "").split(/\s+and\s+/).filter(Boolean) });
    }
    return out;
  }
  // Saved HTML: every link to /rec/<ID> or /archive/<ID> with its visible text as the title.
  const seen = new Set();
  for (const m of text.matchAll(/<a\b[^>]*href="(?:https?:\/\/(?:www\.)?phil(?:papers|archive)\.org)?\/(?:rec|archive)\/([A-Z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g)) {
    const title = m[2].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
    if (!title || title.length < 4 || seen.has(m[1])) continue;
    seen.add(m[1]);
    out.push({ id: m[1], title, authors: [] });
  }
  return out;
}

/** Remove formatting noise of PhilPapers titles: a leading version tag ("V5 — ") and a literal "Subtitle:". */
const clean = (s) => (s ?? "").replace(/^\s*v\d+\s*[—–-]+\s*/i, "").replace(/\bsubtitle:\s*/gi, " ");
const compact = (s) => s.replace(/ /g, "");
/** Edit distance, stopping early once it exceeds max. */
function within(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (Math.min(...cur) > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/**
 * exact | partial | mismatch for one stored link and one export entry.
 * exact:   same title, ignoring case, punctuation, spacing, a version tag and a literal "Subtitle:".
 * partial: one title is the start of the other, or a spelling variant of at most 2 characters in a title of 40+ characters.
 */
export function compare(work, entry) {
  const a = norm(clean(entry.title));
  const full = norm(`${work.title} ${work.subtitle ?? ""}`);
  const main = norm(work.title);
  const authorOk = !entry.authors.length || entry.authors.some((x) => /fujie/i.test(x));
  if (!authorOk) return "mismatch";
  if ([full, main].some((t) => compact(t) === compact(a))) return "exact";
  if (a.length >= 12 && (full.startsWith(a) || a.startsWith(main))) return "partial";
  if (a.length >= 40 && [full, main].some((t) => within(compact(t), compact(a), 2))) return "partial";
  return "mismatch";
}

function init(d) {
  const recs = JSON.parse(readFileSync(CATALOG, "utf8")).records;
  let n = 0;
  for (const r of recs)
    for (const url of [r.philpapersRecord, r.philarchiveRecord].filter(Boolean)) {
      const key = `${r.id}|${service(url)}`;
      if (d.links[key]) continue;
      d.links[key] = { workId: r.id, service: service(url), url, originalUrl: url, remoteId: remoteId(url), status: "unverified", remoteTitle: null, checkedAt: null, source: null };
      n++;
    }
  return n;
}

function importExports(d, files) {
  const recs = new Map(JSON.parse(readFileSync(CATALOG, "utf8")).records.map((r) => [r.id, r]));
  const entries = files.flatMap((f) => parseExport(readFileSync(f, "utf8"), f));
  if (!entries.length) die("no PhilPapers entries found in the given file(s)");
  const byId = new Map(entries.map((e) => [e.id.toUpperCase(), e]));
  const source = files.map((f) => f.split("/").pop()).join(", ");
  const owners = new Map();
  for (const l of Object.values(d.links)) owners.set(l.remoteId.toUpperCase(), [...(owners.get(l.remoteId.toUpperCase()) ?? []), l]);
  for (const l of Object.values(d.links)) {
    const work = recs.get(l.workId);
    const e = byId.get(l.remoteId.toUpperCase());
    l.checkedAt = today();
    l.source = source;
    if (!e) {
      l.status = "unverifiable";
      l.remoteTitle = null;
      continue;
    }
    l.remoteTitle = e.title;
    l.status = compare(work, e);
  }
  // The same PhilPapers record linked from several works: only an exact title match keeps it.
  for (const [, ls] of owners) {
    if (ls.length < 2) continue;
    const exact = ls.filter((l) => l.status === "exact");
    for (const l of ls) if (!(exact.length === 1 && l === exact[0])) l.status = "duplicate";
  }
  // Correct a wrong link only when exactly one exported entry carries the work's exact title and no work links it.
  const linked = new Set(Object.values(d.links).map((l) => l.remoteId.toUpperCase()));
  for (const l of Object.values(d.links)) {
    if (l.status !== "mismatch" && l.status !== "duplicate") continue;
    const work = recs.get(l.workId);
    const hits = entries.filter((e) => compare(work, e) === "exact");
    if (hits.length === 1 && !linked.has(hits[0].id.toUpperCase())) {
      l.url = `https://${l.service}.org/rec/${hits[0].id}`;
      l.remoteId = hits[0].id;
      l.remoteTitle = hits[0].title;
      l.status = "corrected";
      linked.add(hits[0].id.toUpperCase());
    }
  }
  const unlinked = entries.filter((e) => !linked.has(e.id.toUpperCase()));
  d.lastImport = { at: today(), source, entries: entries.length, notLinkedFromSite: unlinked.map((e) => ({ id: e.id, title: e.title })) };
  return entries.length;
}

function status(d) {
  const c = {};
  for (const l of Object.values(d.links)) c[l.status] = (c[l.status] ?? 0) + 1;
  console.log(JSON.stringify(c));
  for (const l of Object.values(d.links)) if (["mismatch", "duplicate", "corrected"].includes(l.status)) console.log(`${l.status}\t${l.workId}\t${l.originalUrl}${l.url !== l.originalUrl ? ` → ${l.url}` : ""}\t${l.remoteTitle ?? ""}`);
  if (d.lastImport?.notLinkedFromSite?.length) console.log(`${d.lastImport.notLinkedFromSite.length} PhilPapers entries are not linked from any work (see lastImport)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...rest] = process.argv.slice(2);
  const d = load();
  if (cmd === "init") {
    console.log(`✓ ${init(d)} links added`);
    save(d);
  } else if (cmd === "import") {
    if (!rest.length) die("import needs at least one export file");
    init(d);
    console.log(`✓ ${importExports(d, rest.map((f) => resolve(f)))} PhilPapers entries read`);
    save(d);
    status(d);
  } else if (cmd === "status") status(d);
  else die("usage: verify-links.mjs init | import <file>… | status");
}
