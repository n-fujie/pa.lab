#!/usr/bin/env node
/**
 * Publish papers on this site before (or without) a DOI.
 *
 *   node scripts/papers.mjs add --pdf paper.pdf --meta meta.json
 *   node scripts/papers.mjs version <id> --pdf paper-v2.pdf [--meta meta.json] [--note "what changed"]
 *   node scripts/papers.mjs doi <id> --pending 10.xxxx/yyyy     (deposited at Crossref, not yet confirmed)
 *   node scripts/papers.mjs doi <id> --registered               (checks doi.org → this page first)
 *   node scripts/papers.mjs doi <id> --failed
 *   node scripts/papers.mjs list
 *   node scripts/papers.mjs assign-paids                        (gives new catalog works a PAID; never changes existing ones)
 *
 * meta.json: { "title", "subtitle"?, "authors": [..], "abstract", "keywords": [..],
 *              "license", "publicationDate": "YYYY-MM-DD" }
 * Nothing is filled in: a missing required field stops the script.
 * Then commit src/data/catalog/site-papers.json and public/papers/ and push to main.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const DATA = join(ROOT, "src/data/catalog/site-papers.json");
const CATALOG = join(ROOT, "src/data/catalog/publications.json");
const REGISTRY = join(ROOT, "src/data/catalog/paid-registry.json");
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://pa.platodesignlab.com").replace(/\/$/, "");
const DOI_RE = /^10\.\d{4,9}\/\S+$/;

const die = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const flag = (name) => process.argv.includes(`--${name}`);
const load = () => JSON.parse(readFileSync(DATA, "utf8"));
const save = (d) => writeFileSync(DATA, JSON.stringify(d, null, 2) + "\n");

const loadRegistry = () => (existsSync(REGISTRY) ? JSON.parse(readFileSync(REGISTRY, "utf8")) : { archiveMaxNumber: 0, ids: {} });
const loadCatalog = () => (existsSync(CATALOG) ? JSON.parse(readFileSync(CATALOG, "utf8")).records : []);
const norm = (s) => (s ?? "").toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const fullTitle = (t, sub) => (sub ? `${t}: ${sub}` : t);

/** Next PAID number: one sequence across P/A Archive, the catalog registry and site papers. Never reused. */
function nextPaidNumber(d, reg) {
  const nums = [reg.archiveMaxNumber ?? 0, (d.paidStart ?? 1) - 1];
  for (const v of Object.values(reg.ids ?? {})) nums.push(Number(v.paid.split(":")[2]));
  for (const p of d.papers) nums.push(Number(p.paid.split(":")[2]));
  return Math.max(...nums) + 1;
}

/** A catalog work (e.g. already on Zenodo) with the same title, if any. */
function sameWorkInCatalog(title, subtitle) {
  const a = norm(fullTitle(title, subtitle));
  const b = norm(title);
  return loadCatalog().find((r) => norm(fullTitle(r.title, r.subtitle)) === a || norm(r.title) === b);
}

function validateMeta(m) {
  const errs = [];
  const str = (k) => typeof m[k] === "string" && m[k].trim().length > 0;
  if (!str("title")) errs.push("title is required");
  if (!Array.isArray(m.authors) || m.authors.length === 0 || !m.authors.every((a) => typeof a === "string" && a.trim())) errs.push("authors must be a non-empty list of names");
  if (!str("abstract")) errs.push("abstract is required");
  if (!Array.isArray(m.keywords) || !m.keywords.every((k) => typeof k === "string" && k.trim())) errs.push("keywords must be a list (may be empty)");
  if (!str("license")) errs.push("license is required");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.publicationDate ?? "")) errs.push("publicationDate must be YYYY-MM-DD");
  if (m.subtitle != null && typeof m.subtitle !== "string") errs.push("subtitle must be text or null");
  return errs;
}

function readPdf(path) {
  if (!path || !existsSync(path)) die(`PDF not found: ${path}`);
  const bytes = readFileSync(path);
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") die(`${path} is not a PDF`);
  if (bytes.length > 50 * 1024 * 1024) die("PDF is over 50 MB");
  return bytes;
}

function storeVersion(id, n, pdfPath, meta, note) {
  const bytes = readPdf(pdfPath);
  const dir = join(ROOT, "public/papers", id);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `v${n}.pdf`);
  if (existsSync(file)) die(`${file} already exists; published versions are never overwritten`);
  copyFileSync(pdfPath, file);
  return {
    version: n,
    publishedAt: new Date().toISOString(),
    title: meta.title.trim(),
    subtitle: meta.subtitle?.trim() || null,
    authors: meta.authors.map((a) => a.trim()),
    abstract: meta.abstract.trim(),
    keywords: meta.keywords.map((k) => k.trim()),
    license: meta.license.trim(),
    publicationDate: meta.publicationDate,
    pdf: `/papers/${id}/v${n}.pdf`,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    bytes: bytes.length,
    note: note ?? null,
  };
}

function readMeta(path) {
  if (!path || !existsSync(path)) die(`meta file not found: ${path}`);
  const m = JSON.parse(readFileSync(path, "utf8"));
  const errs = validateMeta(m);
  if (errs.length) die(`meta.json: ${errs.join("; ")}`);
  return m;
}

function find(d, id) {
  const p = d.papers.find((x) => x.id === id);
  if (!p) die(`no site paper with id ${id}`);
  return p;
}

/** Every DOI already used by any work on the site (Zenodo catalog and site papers). */
function knownDois(d, exceptId) {
  const set = new Map();
  for (const r of JSON.parse(readFileSync(CATALOG, "utf8")).records) {
    if (r.doi) set.set(r.doi.toLowerCase(), r.id);
    if (r.conceptDoi) set.set(r.conceptDoi.toLowerCase(), r.id);
  }
  for (const p of d.papers) if (p.id !== exceptId && p.doi.value) set.set(p.doi.value.toLowerCase(), p.id);
  return set;
}

async function resolvesHere(doi, id) {
  const res = await fetch(`https://doi.org/${encodeURI(doi)}`, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const loc = res.headers.get("location") ?? "";
  const ok = res.status >= 300 && res.status < 400 && loc.startsWith(SITE) && new RegExp(`/publications/${id}/?$`).test(loc);
  return { ok, status: res.status, loc };
}

async function main() {
  const [cmd, id] = process.argv.slice(2);
  const d = load();

  if (cmd === "list") {
    for (const p of d.papers) console.log(`${p.id}  ${p.paid}  v${p.versions.length}  DOI ${p.doi.status}${p.doi.value ? ` (${p.doi.value})` : ""}  ${p.versions.at(-1).title}`);
    if (!d.papers.length) console.log("(no site papers)");
    return;
  }

  if (cmd === "add") {
    const meta = readMeta(arg("meta"));
    const year = new Date().getFullYear();
    const n = nextPaidNumber(d, loadRegistry());
    const existing = sameWorkInCatalog(meta.title, meta.subtitle);
    if (existing && !flag("allow-same-title"))
      die(`this title is already published as ${existing.id}${existing.doi ? ` with DOI ${existing.doi}` : ""}; it is not published twice (use --allow-same-title only for a genuinely different work)`);
    const paid = `PAID:${year}:${String(n).padStart(6, "0")}`;
    const newId = `paid-${year}-${String(n).padStart(6, "0")}`;
    const dupTitle = d.papers.find((p) => p.versions.at(-1).title.toLowerCase() === meta.title.trim().toLowerCase());
    if (dupTitle && !flag("allow-same-title")) die(`a site paper with this title exists (${dupTitle.id}); use "version" to publish a new version, or --allow-same-title`);
    const v = storeVersion(newId, 1, arg("pdf"), meta, null);
    d.papers.push({ id: newId, paid, doi: { status: "none", value: null, verifiedAt: null }, versions: [v] });
    save(d);
    console.log(`✓ published ${paid} at ${SITE}/en/publications/${newId} (no DOI)`);
    return;
  }

  if (cmd === "version") {
    const p = find(d, id);
    const prev = p.versions.at(-1);
    const meta = arg("meta") ? readMeta(arg("meta")) : prev;
    const v = storeVersion(p.id, p.versions.length + 1, arg("pdf"), meta, arg("note"));
    p.versions.push(v);
    save(d);
    console.log(`✓ ${p.id} v${v.version} published; v1–v${v.version - 1} kept`);
    return;
  }

  if (cmd === "doi") {
    const p = find(d, id);
    if (flag("pending")) {
      const doi = arg("pending");
      if (!DOI_RE.test(doi ?? "")) die("give the deposited DOI: --pending 10.xxxx/yyyy");
      if (p.doi.status === "pending" || p.doi.status === "registered") die(`${p.id} already has DOI ${p.doi.value} (${p.doi.status})`);
      if (p.doi.status === "failed" && p.doi.value && p.doi.value !== doi) die(`DOI ${p.doi.value} failed earlier; re-deposit that DOI rather than a new one`);
      const owner = knownDois(d, p.id).get(doi.toLowerCase());
      if (owner) die(`DOI ${doi} is already used by ${owner}`);
      const v = p.versions.at(-1);
      const twin = sameWorkInCatalog(v.title, v.subtitle);
      if (twin?.doi && !flag("allow-same-title")) die(`the same work already has DOI ${twin.doi} (${twin.id}); a second DOI is not registered`);
      p.doi = { status: "pending", value: doi, verifiedAt: null };
      save(d);
      console.log(`✓ ${p.id}: DOI ${doi} pending — not shown as a DOI until --registered succeeds`);
      return;
    }
    if (flag("registered")) {
      if (!p.doi.value || (p.doi.status !== "pending" && p.doi.status !== "failed")) die(`${p.id} has no pending DOI; run --pending first`);
      const r = await resolvesHere(p.doi.value, p.id);
      if (!r.ok) die(`https://doi.org/${p.doi.value} does not redirect to this paper yet (HTTP ${r.status} → ${r.loc || "no location"}); status left as ${p.doi.status}`);
      p.doi = { status: "registered", value: p.doi.value, verifiedAt: new Date().toISOString() };
      save(d);
      console.log(`✓ ${p.id}: DOI ${p.doi.value} registered and resolving to ${r.loc}`);
      return;
    }
    if (flag("failed")) {
      if (p.doi.status === "registered") die("a registered DOI cannot be marked failed");
      p.doi = { status: "failed", value: p.doi.value, verifiedAt: null };
      save(d);
      console.log(`✓ ${p.id}: DOI marked failed`);
      return;
    }
    die("doi needs --pending <doi>, --registered or --failed");
  }

  if (cmd === "assign-paids") {
    const reg = loadRegistry();
    let n = nextPaidNumber(d, reg);
    const year = new Date().getFullYear();
    const added = [];
    for (const r of loadCatalog()) {
      if (reg.ids[r.id]) continue;
      reg.ids[r.id] = { paid: `PAID:${year}:${String(n).padStart(6, "0")}`, source: `assigned-${new Date().toISOString().slice(0, 10)}` };
      added.push(`${r.id} → ${reg.ids[r.id].paid}`);
      n++;
    }
    writeFileSync(REGISTRY, JSON.stringify(reg, null, 1) + "\n");
    console.log(added.length ? added.join("\n") : "every catalog work already has a PAID");
    return;
  }

  die("usage: papers.mjs add | version | doi | list | assign-paids (see the header of this file)");
}

main().catch((e) => die(e.message));
