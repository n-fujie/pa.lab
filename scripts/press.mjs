#!/usr/bin/env node
/**
 * P/A Press — publishing pipeline.
 *
 * The publishing folder on this Mac is $PA_PRESS_HOME (default ~/PA-Press):
 *   inbox/      drop a PDF here (optionally <same name>.txt in the meta.txt format of docs/PUBLISHING.md)
 *   jobs/<job>/ one folder per PDF in progress: source.pdf, text.txt, job.json, preview.html
 *   received/   the files exactly as dropped (never deleted)
 *   audits/     an independent copy of every audit record, named by the SHA-256 of the audited file
 *   archive/    finished jobs, by work id and version
 *   packets/    texts for registration with external services (nothing is sent)
 *   store/      checksum-verified copies of every published file (scripts/press-store.mjs)
 *
 *   node scripts/press.mjs init
 *   node scripts/press.mjs intake [file.pdf] [--updates <work id>]   1–3 PDF intake, metadata extraction, matching
 *   node scripts/press.mjs status [job]                              gate: what still prevents publication
 *   node scripts/press.mjs set <job> <field> <value>                 the author supplies or corrects a field
 *   node scripts/press.mjs match <job> --as new-work|edition         decide a same-title case
 *   node scripts/press.mjs audit <job> --<check> pass|fail|na[:note] … --decision approved|held|rejected --by <name> [--method-notes "…"]
 *   node scripts/press.mjs preview <job> [--no-open]                 5 preview
 *   node scripts/press.mjs approve <job> --by <name>                 6 approval, bound to the file's SHA-256
 *   node scripts/press.mjs publish <job>                             writes the work into this checkout (site-papers.json, public/papers)
 *   node scripts/press.mjs deploy --user-approved                    7 build → static pages → deploy (only after the user's explicit approval)
 *   node scripts/press.mjs verify <job> [--base <url>]               8 post-publication verification
 *   node scripts/press.mjs archive <job>                             9 archival
 *   node scripts/press.mjs edition <work id> --file <f> [--file <f>…] --title "…" [--subtitle "…"] [--date YYYY-MM-DD] [--label R7] --basis "…"
 *                              [--rights "<as printed>"] [--abstract-file <txt>]   only where they differ from the original deposit
 *                              [--against <earlier manuscript> …] [--accept "<the author's own statement of the change>"]
 *                                                                    current edition of an existing work (all formats); files are moved into the store,
 *                                                                    unchanged. Before that, every file is checked against the files it replaces and
 *                                                                    every --against manuscript (scripts/press-integrity.mjs): any lost text, heading,
 *                                                                    contents entry, appendix, caption, equation, table, raster or vector figure,
 *                                                                    reference or reported figure, or a cross-reference to content the file lacks,
 *                                                                    stops the registration. --accept only where the author's manuscript states the
 *                                                                    change, or where inspection (rendering the pages, locating the text) shows
 *                                                                    the finding is not a loss; the statement is recorded with the edition.
 *   node scripts/press.mjs edition-verify <work id> [--base <url>]   download every file of the edition from the site and compare SHA-256;
 *                                                                    only then are the replaced files removed from the store
 *   node scripts/press.mjs packet <work id>                          registration texts for PhilPapers, PhilArchive, ORCID, GitHub, Substack
 *   node scripts/press.mjs registered <work id> <service> <url>      records a registration only after the URL shows the work
 *
 * Checks: comprehensive, regression, systemCoherence, connection, references, thirdPartyRights.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync, cpSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { FORMATS, formatOf, AUDIT_CHECKS, AUDIT_LABELS, extractMetadata, gate, longQuotations, matchExisting, parseMetaTxt, referenceStats, sha256 } from "./press-lib.mjs";
import { MAX_ASSET_BYTES, PRESS_HOME, STORE } from "./press-store.mjs";
import { check as integrityCheck } from "./press-integrity.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const SITE = "https://www.painstitute.io";
const SITE_PAPERS = join(ROOT, "src/data/catalog/site-papers.json");
const CATALOG = join(ROOT, "src/data/catalog/publications.json");
const PDF_STORE = join(ROOT, "src/data/catalog/pdf-store.json");
const AUDITS = join(ROOT, "src/data/press/audits.json");
const AVAIL = join(ROOT, "src/data/press/file-availability.json");
const REGS = join(ROOT, "src/data/press/registrations.json");
const DIRS = ["inbox", "jobs", "received", "audits", "archive", "packets", "store"];

const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };
const argv = process.argv.slice(2);
const arg = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const flag = (n) => argv.includes(`--${n}`);
const readJson = (p, fallback) => (existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : fallback);
const writeJson = (p, d, indent = 2) => writeFileSync(p, JSON.stringify(d, null, indent) + "\n");
const now = () => new Date().toISOString();
const jobDir = (id) => join(PRESS_HOME, "jobs", id);
const loadJob = (id) => { if (!id || !existsSync(join(jobDir(id), "job.json"))) die(`no job ${id} (see: press.mjs status)`); return readJson(join(jobDir(id), "job.json")); };
const saveJob = (j) => writeJson(join(jobDir(j.id), "job.json"), j);

function context() {
  const sp = readJson(SITE_PAPERS, { papers: [] });
  const catalogRecords = readJson(CATALOG, { records: [] }).records;
  const publishedHashes = new Map();
  for (const p of sp.papers) for (const v of p.versions) publishedHashes.set(v.sha256, `${p.id} v${v.version}`);
  for (const f of readJson(PDF_STORE, { files: [] }).files) publishedHashes.set(f.sha256, `${f.id} (${f.originalName ?? f.name})`);
  return { sitePapers: sp.papers, catalogRecords, publishedHashes };
}

function pdfInfo(path) {
  const out = execFileSync("pdfinfo", ["-enc", "UTF-8", path], { encoding: "utf8" });
  return Object.fromEntries(out.split("\n").map((l) => l.match(/^([A-Za-z ]+):\s*(.*)$/)).filter(Boolean).map((m) => [m[1].trim(), m[2].trim()]));
}
const pdfText = (path, last) => execFileSync("pdftotext", ["-enc", "UTF-8", "-layout", ...(last ? ["-l", String(last)] : []), path, "-"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
const pdfTextRaw = (path, last) => execFileSync("pdftotext", ["-enc", "UTF-8", ...(last ? ["-l", String(last)] : []), path, "-"], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

/** Author names already in the catalogue (to recognise a by-line; never used to fill one in). */
function knownAuthors() {
  const c = context();
  return [...new Set([...c.catalogRecords.flatMap((r) => r.authors ?? []), ...c.sitePapers.flatMap((p) => p.versions.flatMap((v) => v.authors))])];
}

/** Lines of page 1 with their type size (median word height), from pdftotext -bbox-layout. */
function firstPageLayout(path) {
  const html = execFileSync("pdftotext", ["-enc", "UTF-8", "-bbox-layout", "-f", "1", "-l", "1", path, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  const dec = (s) => s.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  return [...html.matchAll(/<line[^>]*>([\s\S]*?)<\/line>/g)].map((m) => {
    const ws = [...m[1].matchAll(/<word xMin="[\d.]+" yMin="([\d.]+)" xMax="[\d.]+" yMax="([\d.]+)">([\s\S]*?)<\/word>/g)];
    const hs = ws.map((w) => Number(w[2]) - Number(w[1])).sort((a, b) => a - b);
    return { text: dec(ws.map((w) => w[3]).join(" ")), h: hs[Math.floor(hs.length / 2)] ?? 0 };
  });
}

/** Publication gate for a job as it stands now (the file is re-hashed: a changed file is a different file). */
function gateFor(j) {
  const current = sha256(readFileSync(join(jobDir(j.id), "source.pdf")));
  const why = gate({ pdfSha: current, meta: { ...j.meta, publicationDate: j.meta.publicationDate ?? today() }, match: j.match, audit: j.audit, approval: j.approval });
  if (current !== j.source.sha256) why.unshift("source.pdf changed after intake; run intake again");
  return why;
}
const today = () => new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------------ 1–3 intake, extraction, matching

function intakeOne(pdfPath, updates) {
  const bytes = readFileSync(pdfPath);
  if (bytes.subarray(0, 5).toString("latin1") !== "%PDF-") die(`${pdfPath} is not a PDF`);
  const sha = sha256(bytes);
  const id = `${today()}-${sha.slice(0, 12)}`;
  if (existsSync(jobDir(id))) { console.log(`= ${basename(pdfPath)} is already job ${id}`); return id; }
  const dir = jobDir(id);
  mkdirSync(dir, { recursive: true });
  copyFileSync(pdfPath, join(dir, "source.pdf"));
  const info = pdfInfo(pdfPath);
  const first = pdfTextRaw(pdfPath, 8);
  const full = pdfText(pdfPath);
  writeFileSync(join(dir, "text.txt"), full);
  const ex = extractMetadata(first, { Title: info.Title, Author: info.Author, layout: firstPageLayout(pdfPath), knownAuthors: knownAuthors() });
  const meta = { title: ex.title, subtitle: ex.subtitle, authors: ex.authors, abstract: ex.abstract, keywords: ex.keywords, license: null, publicationDate: null, note: null };
  const sources = Object.fromEntries(Object.entries(ex.sources).map(([k, v]) => [k, `extracted: ${v}`]));
  const lic = full.match(/\b(CC[ -]BY(?:[- ](?:SA|NC|ND)){0,2}[ -]4\.0|CC0 1\.0)\b/i);
  if (lic) { meta.license = lic[1].toUpperCase().replace(/-/g, " ").replace(/^CC BY/, "CC BY"); sources.license = "extracted: licence statement in the text"; }
  // The author's own meta.txt next to the PDF wins over extraction; each field records that it came from the author.
  const txt = pdfPath.replace(/\.pdf$/i, ".txt");
  let author = null;
  if (existsSync(txt)) {
    author = parseMetaTxt(readFileSync(txt, "utf8"));
    for (const k of ["title", "subtitle", "authors", "abstract", "keywords", "license", "publicationDate", "note"]) {
      const v = author[k];
      if (v != null && !(Array.isArray(v) && !v.length) && v !== "") { meta[k] = v; sources[k] = "author: meta.txt"; }
    }
    updates ??= author.updates;
  }
  const match = matchExisting({ sha, title: meta.title, subtitle: meta.subtitle, updates }, context());
  const job = {
    schema: "pa-press-job/1",
    id,
    state: match.kind === "duplicate" ? "duplicate" : "received",
    createdAt: now(),
    source: { name: basename(pdfPath), sha256: sha, bytes: bytes.length, pages: Number(info.Pages) || null, pdfInfo: { Title: info.Title ?? null, Author: info.Author ?? null, CreationDate: info.CreationDate ?? null, ModDate: info.ModDate ?? null } },
    extracted: ex,
    meta,
    sources,
    missing: ["title", "authors", "abstract", "license"].filter((k) => !meta[k] || (Array.isArray(meta[k]) && !meta[k].length)),
    match,
    aids: { quotations: longQuotations(full), references: referenceStats(full), words: full.split(/\s+/).filter(Boolean).length },
    audit: null,
    approval: null,
    published: null,
    verification: [],
    log: [{ at: now(), event: "intake", detail: basename(pdfPath) }],
  };
  saveJob(job);
  const rec = join(PRESS_HOME, "received", id);
  mkdirSync(rec, { recursive: true });
  const inInbox = resolve(pdfPath).startsWith(join(PRESS_HOME, "inbox"));
  for (const f of [pdfPath, existsSync(txt) ? txt : null].filter(Boolean)) (inInbox ? renameSync : copyFileSync)(f, join(rec, basename(f)));
  console.log(`✓ job ${id}  ${basename(pdfPath)}`);
  console.log(`  match: ${match.kind} — ${match.reason}`);
  if (job.missing.length) console.log(`  not found in the document (left empty, not guessed): ${job.missing.join(", ")}`);
  return id;
}

// ------------------------------------------------------------------ preview

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function preview(j) {
  const why = gateFor(j);
  const m = j.meta;
  const row = (k, v, src) => `<tr><th>${esc(k)}</th><td>${v == null || v === "" || (Array.isArray(v) && !v.length) ? '<span class="miss">not found — left empty</span>' : esc(Array.isArray(v) ? v.join("; ") : v)}${src ? `<div class="src">${esc(src)}</div>` : ""}</td></tr>`;
  const audit = j.audit
    ? AUDIT_CHECKS.map((c) => `<tr><th>${esc(AUDIT_LABELS[c])}</th><td>${esc(j.audit.checks[c]?.status)}${j.audit.checks[c]?.note ? ` — ${esc(j.audit.checks[c].note)}` : ""}</td></tr>`).join("") + `<tr><th>Method notes</th><td>${esc(j.audit.methodNotes ?? "—")}</td></tr><tr><th>Decision</th><td>${esc(j.audit.decision)} · ${esc(j.audit.decidedBy)} · ${esc(j.audit.decidedAt)}</td></tr>`
    : `<tr><td colspan="2" class="miss">No audit recorded</td></tr>`;
  const html = `<!doctype html><meta charset="utf-8"><title>Preview — ${esc(m.title)}</title>
<style>body{font:15px/1.5 Georgia,serif;max-width:900px;margin:40px auto;padding:0 20px;color:#111;background:#fff}h1{font-size:26px;margin:0}h2{font:600 12px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.06em;color:#8a7350;margin-top:32px}table{border-collapse:collapse;width:100%}th,td{text-align:left;vertical-align:top;border-top:1px solid #ddd;padding:6px 8px}th{width:240px;font:12px ui-monospace,monospace;color:#555}.miss{color:#a00}.src{font:11px ui-monospace,monospace;color:#888}.gate li{color:#a00}.ok{color:#060}code{font-size:12px}</style>
<p style="font:12px ui-monospace,monospace;color:#8a7350">P/A Press · publication preview · job ${esc(j.id)}</p>
<h1>${esc(m.title ?? "(no title)")}</h1>${m.subtitle ? `<p>${esc(m.subtitle)}</p>` : ""}
<h2>Publication gate</h2>${why.length ? `<ul class="gate">${why.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : `<p class="ok">Ready to publish: audit approved and approval bound to this file.</p>`}
<h2>Metadata (from the document unless marked as the author's)</h2><table>
${row("Title", m.title, j.sources.title)}${row("Subtitle", m.subtitle, j.sources.subtitle)}${row("Authors", m.authors, j.sources.authors)}${row("Keywords", m.keywords, j.sources.keywords)}${row("Licence", m.license, j.sources.license)}${row("Publication date", m.publicationDate ?? `${today()} (date of publication on this site, set when published)`, j.sources.publicationDate)}${row("Abstract", m.abstract, j.sources.abstract)}</table>
<h2>File</h2><table>${row("File", j.source.name)}${row("SHA-256", j.source.sha256)}${row("Size", `${(j.source.bytes / 1048576).toFixed(2)} MB${j.source.bytes > MAX_ASSET_BYTES ? " — over the web host's 25 MB limit: will be stored but not served until a large-file host is approved" : ""}`)}${row("Pages", j.source.pages)}</table>
<h2>Matching against existing works</h2><p>${esc(j.match.kind)} — ${esc(j.match.reason)}${j.match.decision ? ` (decided: ${esc(j.match.decision)})` : ""}</p>
<h2>Audit (internal; not peer review)</h2><table>${audit}</table>
<h2>Aids for the auditor</h2><p>Words: ${j.aids.words}. References section: ${j.aids.references.hasReferences ? `yes, ~${j.aids.references.entries} entries, ${j.aids.references.dois.length} DOIs` : "not found"}. Quotations of 40+ words: ${j.aids.quotations.length}.</p>
${j.aids.quotations.map((q) => `<p><code>${q.words} words</code> “${esc(q.excerpt)}…”</p>`).join("")}
<p><a href="source.pdf">Open the PDF</a></p>`;
  writeFileSync(join(jobDir(j.id), "preview.html"), html);
  return join(jobDir(j.id), "preview.html");
}

// ------------------------------------------------------------------ publish

function publish(j) {
  const why = gateFor(j);
  if (why.length) die(`job ${j.id} cannot be published:\n  - ${why.join("\n  - ")}`);
  if (j.published) die(`job ${j.id} is already published as ${j.published.id} v${j.published.version}`);
  const meta = { ...j.meta, publicationDate: j.meta.publicationDate ?? today() };
  const metaPath = join(jobDir(j.id), "meta.json");
  writeJson(metaPath, { title: meta.title, subtitle: meta.subtitle ?? null, authors: meta.authors, abstract: meta.abstract, keywords: meta.keywords ?? [], license: meta.license, publicationDate: meta.publicationDate });
  const pdf = join(jobDir(j.id), "source.pdf");
  const before = readJson(SITE_PAPERS).papers;
  const args =
    j.match.kind === "new-version"
      ? ["version", j.match.target, "--pdf", pdf, "--meta", metaPath, "--note", meta.note ?? "New version"]
      : ["add", "--pdf", pdf, "--meta", metaPath, ...(j.match.kind === "catalog-work" ? ["--allow-same-title"] : [])];
  const r = spawnSync(process.execPath, [join(ROOT, "scripts/papers.mjs"), ...args], { cwd: ROOT, encoding: "utf8" });
  process.stdout.write(r.stdout);
  if (r.status !== 0) die(`papers.mjs ${args[0]} failed:\n${r.stderr}`);
  const after = readJson(SITE_PAPERS).papers;
  const p = after.find((x) => x.versions.length !== (before.find((b) => b.id === x.id)?.versions.length ?? 0));
  const v = p.versions.at(-1);
  if (v.sha256 !== j.source.sha256) die("published file does not match the audited file — investigate before deploying");

  // The audit record goes into the site's ledger, bound to the file's SHA-256.
  const ledger = readJson(AUDITS, { schema: "pa-press-audits/1", records: [] });
  ledger.records.push({ ...j.audit, id: `audit-${j.id}`, workId: p.id, version: v.version, file: `/papers/${p.id}/v${v.version}.pdf`, approval: j.approval, editionOf: j.match.kind === "catalog-work" ? j.match.target : null });
  writeJson(AUDITS, ledger);

  // Independent copy in the press store, and its availability record.
  const rel = `pa-lab/papers/${p.id}/v${v.version}.pdf`;
  mkdirSync(join(STORE, rel, ".."), { recursive: true });
  copyFileSync(pdf, join(STORE, rel));
  const av = readJson(AVAIL);
  av.files[rel] = { kind: "site-paper", id: p.id, sha256: v.sha256, bytes: v.bytes, stored: true, served: v.bytes <= MAX_ASSET_BYTES };
  av.checkedAt = now();
  writeJson(AVAIL, av);

  j.published = { id: p.id, paid: p.paid, version: v.version, at: now(), url: `${SITE}/publications/${p.id}`, pdf: `${SITE}/papers/${p.id}/v${v.version}.pdf` };
  j.state = "published-local";
  j.log.push({ at: now(), event: "publish", detail: `${p.id} v${v.version}` });
  saveJob(j);
  console.log(`✓ ${p.paid} v${v.version} written to this checkout. Not live until it is committed and deployed (press.mjs deploy --user-approved).`);
}

// ------------------------------------------------------------------ verify

async function fetchOk(url, as = "text") {
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(30000), headers: { "user-agent": "pa-press-verify" } });
    return { status: r.status, body: r.ok ? (as === "buf" ? Buffer.from(await r.arrayBuffer()) : await r.text()) : null };
  } catch (e) {
    return { status: 0, body: null, error: String(e.message ?? e) };
  }
}

async function verify(j, base) {
  if (!j.published) die(`job ${j.id} is not published`);
  const { id, version } = j.published;
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok, detail });
  const page = await fetchOk(`${base}/publications/${id}`);
  add("work page", page.status === 200, `HTTP ${page.status}`);
  const t = (page.body ?? "").match(/<meta name="citation_title" content="([^"]*)"/)?.[1]?.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
  const want = j.meta.subtitle ? `${j.meta.title}: ${j.meta.subtitle}` : j.meta.title;
  add("citation_title", t === want || t === j.meta.title, t ?? "missing");
  add("citation_pdf_url", /<meta name="citation_pdf_url"/.test(page.body ?? ""), "");
  add("structured data", /application\/ld\+json/.test(page.body ?? ""), "");
  for (const path of [`/papers/${id}/v${version}.pdf`, `/publications/${id}/v${version}.pdf`]) {
    const pdf = await fetchOk(`${base}${path}`, "buf");
    const h = pdf.body ? sha256(pdf.body) : null;
    add(`PDF ${path}`, h === j.source.sha256, h ? `SHA-256 ${h === j.source.sha256 ? "matches" : "DIFFERS"}` : `HTTP ${pdf.status}`);
  }
  if (version > 1) for (let n = 1; n < version; n++) { const old = await fetchOk(`${base}/papers/${id}/v${n}.pdf`, "buf"); add(`earlier version v${n} still served`, old.status === 200, `HTTP ${old.status}`); }
  const bib = await fetchOk(`${base}/cite/${id}?format=bibtex`);
  add("BibTeX", bib.status === 200 && /@\w+\{/.test(bib.body ?? ""), `HTTP ${bib.status}`);
  const sm = await fetchOk(`${base}/sitemap.xml`);
  add("sitemap", (sm.body ?? "").includes(`/publications/${id}<`), `HTTP ${sm.status}`);
  const press = await fetchOk(`${base}/press/publications`);
  add("listed in P/A Press", (press.body ?? "").includes(`/publications/${id}"`), `HTTP ${press.status}`);
  const ok = checks.every((c) => c.ok);
  j.verification.push({ at: now(), base, ok, checks });
  if (ok && base === SITE) j.state = "verified";
  j.log.push({ at: now(), event: "verify", detail: `${base} ${ok ? "ok" : "FAILED"}` });
  saveJob(j);
  for (const c of checks) console.log(`${c.ok ? "✓" : "✗"} ${c.name}${c.detail ? ` — ${c.detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

// ------------------------------------------------------------------ registration texts

function packet(workId) {
  const sp = readJson(SITE_PAPERS).papers.find((p) => p.id === workId);
  const cr = readJson(CATALOG).records.find((r) => r.id === workId);
  if (!sp && !cr) die(`no work ${workId}`);
  const v = sp ? sp.versions.at(-1) : null;
  const w = v
    ? { title: v.title, subtitle: v.subtitle, authors: v.authors, abstract: v.abstract, keywords: v.keywords, date: v.publicationDate, license: v.license, paid: sp.paid, doi: sp.doi.status === "registered" ? sp.doi.value : null, pdf: `${SITE}/papers/${sp.id}/v${v.version}.pdf` }
    : { title: cr.title, subtitle: cr.subtitle, authors: cr.authors, abstract: cr.abstract, keywords: cr.keywords ?? [], date: cr.publicationDate, license: cr.license ?? null, paid: cr.paid, doi: cr.doi ?? null, pdf: null };
  const url = `${SITE}/publications/${workId}`;
  const full = w.subtitle ? `${w.title}: ${w.subtitle}` : w.title;
  const year = w.date?.slice(0, 4) ?? "n.d.";
  const cite = `${w.authors.join(", ")} (${year}). ${full}. P/A Press, P/A Institute. ${w.paid ?? ""} ${w.doi ? `https://doi.org/${w.doi}` : url}`.replace(/\s+/g, " ").trim();
  const missing = [!w.abstract && "abstract", !(w.keywords ?? []).length && "keywords", !w.date && "date", !w.license && "licence"].filter(Boolean);
  const dir = join(PRESS_HOME, "packets", workId);
  mkdirSync(dir, { recursive: true });
  const common = `Title: ${w.title}\n${w.subtitle ? `Subtitle: ${w.subtitle}\n` : ""}Authors: ${w.authors.join("; ")}\nDate: ${w.date ?? "(not recorded)"}\nPublisher: P/A Press (P/A Institute)\nIdentifier: ${w.paid ?? "(none)"}${w.doi ? `\nDOI: ${w.doi}` : ""}\nURL: ${url}\n${w.pdf ? `PDF: ${w.pdf}\n` : ""}Licence: ${w.license ?? "(not recorded)"}\nKeywords: ${(w.keywords ?? []).join("; ") || "(none recorded)"}\n\nAbstract:\n${w.abstract ?? "(no abstract recorded)"}\n`;
  writeFileSync(join(dir, "philpapers.txt"), `PhilPapers — submit a record (Pub type: manuscript / preprint; link to the online version)\n\n${common}\nCitation:\n${cite}\n`);
  writeFileSync(join(dir, "philarchive.txt"), `PhilArchive — upload the PDF of record (${w.pdf ?? "no site PDF; use the repository deposit"}) with:\n\n${common}`);
  writeJson(join(dir, "orcid-work.json"), {
    title: { title: { value: w.title }, subtitle: w.subtitle ? { value: w.subtitle } : null },
    type: "preprint",
    "publication-date": w.date ? { year: { value: w.date.slice(0, 4) }, month: { value: w.date.slice(5, 7) }, day: { value: w.date.slice(8, 10) } } : null,
    "short-description": w.abstract?.slice(0, 5000) ?? null,
    url: { value: url },
    "external-ids": { "external-id": [{ "external-id-type": "uri", "external-id-value": url, "external-id-relationship": "self" }, ...(w.doi ? [{ "external-id-type": "doi", "external-id-value": w.doi, "external-id-relationship": "self" }] : [])] },
    contributors: { contributor: w.authors.map((a) => ({ "credit-name": { value: a }, "contributor-attributes": { "contributor-role": "author" } })) },
  });
  writeFileSync(join(dir, "substack.md"), `# ${full}\n\n${w.authors.join(", ")} · ${w.date ?? ""} · P/A Press\n\n${w.abstract ?? ""}\n\nRead the paper (PDF of record, citation, versions): ${url}\n\nCite as: ${cite}\n`);
  writeFileSync(join(dir, "github-release.md"), `## ${full}\n\n- Identifier: ${w.paid ?? "—"}\n- Page: ${url}\n${w.pdf ? `- PDF of record: ${w.pdf}\n` : ""}- Licence: ${w.license ?? "—"}\n\nCite as: ${cite}\n`);
  writeFileSync(join(dir, "README.txt"), `Registration texts for ${workId}, generated ${now()} from the catalogue. Nothing has been sent.\nRegister by hand on each service, then record it only when the record is visible:\n  node scripts/press.mjs registered ${workId} <philpapers|philarchive|orcid|github|substack|google-scholar> <url>\n${missing.length ? `\nNot recorded for this work (left empty, not invented): ${missing.join(", ")}\n` : ""}`);
  console.log(`✓ ${dir}${missing.length ? `  (not recorded: ${missing.join(", ")})` : ""}`);
}

async function registered(workId, service, url) {
  if (!workId || !service || !/^https:\/\//.test(url ?? "")) die("usage: registered <work id> <service> <https url>");
  const sp = readJson(SITE_PAPERS).papers.find((p) => p.id === workId);
  const cr = readJson(CATALOG).records.find((r) => r.id === workId);
  const title = sp?.versions.at(-1).title ?? cr?.title;
  if (!title) die(`no work ${workId}`);
  const r = await fetchOk(url);
  const norm = (s) => s.toLowerCase().replace(/&[a-z#0-9]+;/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ");
  if (r.status !== 200 || !norm(r.body ?? "").includes(norm(title).trim())) die(`${url} does not show "${title}" (HTTP ${r.status}); not recorded`);
  const regs = readJson(REGS, { schema: "pa-press-registrations/1", note: "Only registrations confirmed by loading the service's own record page.", works: {} });
  regs.works[workId] = { ...(regs.works[workId] ?? {}), [service]: { url, verifiedAt: now() } };
  writeJson(REGS, regs);
  console.log(`✓ ${workId}: ${service} registration confirmed at ${url}`);
}

// ------------------------------------------------------------------ current editions of existing works

const EDITIONS = join(ROOT, "src/data/press/editions.json");

function edition(workId) {
  const rec = readJson(CATALOG).records.find((r) => r.id === workId);
  if (!rec) die(readJson(SITE_PAPERS).papers.some((p) => p.id === workId) ? `${workId} is a site paper: use intake --updates ${workId}` : `no catalogue record ${workId}`);
  const paths = argv.flatMap((a, i) => (a === "--file" ? [resolve(argv[i + 1])] : []));
  if (!paths.length) die("give the edition's files: --file <path> (one per format)");
  const title = arg("title"), basis = arg("basis");
  if (!title || !basis) die("--title (as printed on the manuscript) and --basis (how the work and the edition were identified) are required");
  const ctx = context();
  const files = [];
  for (const p of paths) {
    if (!existsSync(p)) die(`not found: ${p}`);
    const fmt = formatOf(p);
    if (!FORMATS[fmt]) die(`unsupported format: ${p}`);
    const buf = readFileSync(p);
    const h = sha256(buf);
    const dup = ctx.publishedHashes.get(h);
    if (dup) { console.log(`= ${basename(p)} is already published (${dup}); skipped`); continue; }
    files.push({ path: p, name: basename(p).replace(/\(\d+\)(?=\.[a-z0-9]+$)/i, "").replace(/\s+/g, "_"), format: fmt, bytes: buf.length, sha256: h, source: basename(p) });
  }
  if (!files.length) return console.log("nothing to register: every file is already published");
  const eds = readJson(EDITIONS, { schema: "pa-press-editions/1", works: {} });
  const prev = eds.works[workId];
  // The files the new edition replaces: every text file now published with the record (and the previous edition's).
  const av = readJson(AVAIL).files;
  const replaces = [...new Set([...(prev?.replaces ?? []), ...(prev?.files ?? []).map((f) => `press/${workId}/${f.name}`), ...Object.entries(av).filter(([path, f]) => f.id === workId && f.served && f.kind !== "edition" && f.kind !== "site-paper").map(([path]) => path)])].filter((x) => !files.some((f) => x === `press/${workId}/${f.name}`));
  // Integrity: nothing of an earlier manuscript may be lost, and nothing the file refers to may be missing from it.
  const against = [...replaces.map((x) => join(STORE, x)).filter((x) => existsSync(x) && /\.(pdf|docx|epub)$/i.test(x)), ...argv.flatMap((a, i) => (a === "--against" ? [resolve(argv[i + 1])] : []))];
  for (const a of against) if (!existsSync(a)) die(`not found: ${a}`);
  if (!against.length) die("no earlier manuscript to compare with (none stored): give the registered version or the previous edition with --against <file>");
  const accept = arg("accept") ?? null;
  const integrity = { checkedAt: now(), against: [...new Set(against.map((a) => basename(a)))], findings: [], accepted: accept };
  for (const f of files) {
    if (!/^(pdf|docx|epub)$/.test(f.format)) continue;
    const same = against.filter((a) => formatOf(a) === f.format);
    console.log(`integrity: ${f.name}`);
    const r = integrityCheck(f.path, same.length ? same : against, (l) => console.log(l));
    for (const a of r.against) for (const x of a.findings) integrity.findings.push(`${f.name} vs ${a.file}: ${x.kind} — ${x.detail}`);
    for (const d of r.dangling) integrity.findings.push(`${f.name}: refers to absent ${d}`);
  }
  if (integrity.findings.length && !accept) die(`${integrity.findings.length} integrity finding(s); nothing registered. Hold the edition, or — only where the author's manuscript states the change, or inspection shows a finding is not a loss — re-run with --accept "<that statement>"`);
  for (const f of files) {
    const dest = join(STORE, "press", workId, f.name);
    if (existsSync(dest) && sha256(readFileSync(dest)) !== f.sha256) die(`${dest} exists with different content`);
    mkdirSync(join(dest, ".."), { recursive: true });
    copyFileSync(f.path, dest);
    if (sha256(readFileSync(dest)) !== f.sha256) die(`copy of ${f.name} does not verify; nothing changed`);
    rmSync(f.path); // moved, not duplicated: the store holds the canonical copy
  }
  eds.works[workId] = {
    title,
    subtitle: arg("subtitle") ?? null,
    date: arg("date") ?? null,
    label: arg("label") ?? null,
    language: arg("language") ?? null,
    ...(arg("rights") ? { rights: arg("rights") } : {}),
    ...(arg("abstract-file") ? { abstract: readFileSync(resolve(arg("abstract-file")), "utf8").trim() } : {}),
    registeredAt: now(),
    basis,
    files: files.map(({ name, format, bytes, sha256: h, source }) => ({ name, format, bytes, sha256: h, source })),
    replaces,
    pendingRemoval: replaces,
    integrity,
  };
  writeJson(EDITIONS, eds);
  const r = spawnSync(process.execPath, [join(ROOT, "scripts/press-store.mjs"), "sync"], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) die(`press-store sync failed:\n${r.stderr}`);
  console.log(`✓ ${workId}: current edition "${title}" — ${files.map((f) => `${f.format.toUpperCase()} ${(f.bytes / 1048576).toFixed(1)} MB`).join(", ")}; replaces ${replaces.length} file(s) (kept until edition-verify passes on the live site)`);
}

async function editionVerify(workId, base) {
  const eds = readJson(EDITIONS);
  const e = eds.works[workId];
  if (!e) die(`no edition for ${workId}`);
  let ok = true;
  for (const f of e.files) {
    const url = `${base}/en/publications/${workId}/${encodeURIComponent(f.name)}`;
    const r = spawnSync("sh", ["-c", `curl -sS --retry 3 --max-time 900 -D /dev/stderr '${url}' | shasum -a 256`], { encoding: "utf8" });
    const got = r.stdout.slice(0, 64);
    const type = r.stderr.match(/content-type:\s*([^\r\n;]+)/i)?.[1] ?? "?";
    const pass = got === f.sha256;
    ok &&= pass;
    console.log(`${pass ? "✓" : "✗"} ${url} — ${type}, SHA-256 ${pass ? "matches the manuscript" : `DIFFERS (${got.slice(0, 12)}…)`}`);
  }
  const page = await fetchOk(`${base}/publications/${workId}`);
  const linked = e.files.every((f) => (page.body ?? "").includes(`/en/publications/${workId}/${f.name}`));
  console.log(`${linked ? "✓" : "✗"} work page links the current edition (HTTP ${page.status})`);
  ok &&= linked;
  if (!ok) { process.exitCode = 1; return console.log("replaced files kept: verification failed"); }
  if (base === SITE) {
    for (const p of e.pendingRemoval ?? []) if (existsSync(join(STORE, p))) rmSync(join(STORE, p));
    if ((e.pendingRemoval ?? []).length) console.log(`✓ removed ${e.pendingRemoval.length} replaced file(s) from the store`);
    e.pendingRemoval = [];
    e.verifiedAt = now();
    writeJson(EDITIONS, eds);
  }
}

// ------------------------------------------------------------------ object storage (files over 25 MiB)

const BUCKET_OBJECTS = join(ROOT, "src/data/press/bucket-objects.json");
const MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", epub: "application/epub+zip", zip: "application/zip" };
/**
 * Uploads every stored file over the static-asset limit to the R2 bucket, reads each object back and keeps it only if
 * its SHA-256 matches the store. Files no longer served (replaced) are deleted from the bucket once their record says so.
 * Then rewrites file-availability.json, so the next deploy links them. Needs R2 enabled on the Cloudflare account.
 */
function bucketSync() {
  const man = readJson(BUCKET_OBJECTS, { schema: "pa-press-bucket/1", bucket: "pa-press", objects: {} });
  const av = readJson(AVAIL);
  const wr = (args, opts = {}) => spawnSync("npx", ["wrangler", ...args], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 30, ...opts });
  let up = 0, same = 0, bad = 0, removed = 0;
  for (const [path, f] of Object.entries(av.files)) {
    if (!f.delivery || !f.stored || f.replaced) continue;
    if (man.objects[path]?.sha256 === f.sha256) { same++; continue; }
    const name = path.split("/").at(-1);
    const type = MIME[formatOf(name)] ?? "application/octet-stream";
    const put = wr(["r2", "object", "put", `${man.bucket}/${path}`, "--file", join(STORE, path), "--content-type", type, "--remote"]);
    if (put.status !== 0) { console.log(`✗ upload ${path}: ${(put.stderr || put.stdout).trim().split("\n").slice(-3).join(" ")}`); bad++; continue; }
    const get = spawnSync("sh", ["-c", `npx wrangler r2 object get '${man.bucket}/${path}' --pipe --remote | shasum -a 256`], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 20 });
    const got = get.stdout.slice(0, 64);
    if (got !== f.sha256) { console.log(`✗ ${path}: object read back with SHA-256 ${got.slice(0, 12)}…, not recorded as served`); bad++; continue; }
    man.objects[path] = { sha256: f.sha256, bytes: f.bytes, type, url: `en/publications/${f.id}/${name}`, verifiedAt: now() };
    console.log(`✓ ${path} (${(f.bytes / 1048576).toFixed(1)} MB) uploaded and read back with the same SHA-256`);
    up++;
  }
  for (const path of Object.keys(man.objects)) {
    const f = av.files[path];
    if (f && !f.replaced && f.sha256 === man.objects[path].sha256) continue;
    if (f?.replaced && readJson(EDITIONS, { works: {} }).works[f.id]?.pendingRemoval?.includes(path)) continue; // kept until edition-verify
    const del = wr(["r2", "object", "delete", `${man.bucket}/${path}`, "--remote"]);
    if (del.status === 0) { delete man.objects[path]; removed++; }
  }
  writeJson(BUCKET_OBJECTS, man);
  const r = spawnSync(process.execPath, [join(ROOT, "scripts/press-store.mjs"), "sync"], { cwd: ROOT, encoding: "utf8" });
  if (r.status !== 0) die(`press-store sync failed:\n${r.stderr}`);
  console.log(r.stdout.trim().split("\n").filter((l) => l.startsWith("availability")).join("\n"));
  console.log(`object storage: ${up} uploaded, ${same} unchanged, ${removed} removed, ${bad} failed`);
  if (bad) process.exitCode = 1;
}

// ------------------------------------------------------------------ main

async function main() {
  const [cmd, a1, a2, a3] = argv;
  if (cmd === "init") {
    for (const d of DIRS) mkdirSync(join(PRESS_HOME, d), { recursive: true });
    return console.log(`✓ ${PRESS_HOME} (${DIRS.join(", ")})`);
  }
  if (cmd === "intake") {
    for (const d of DIRS) mkdirSync(join(PRESS_HOME, d), { recursive: true });
    const files = a1 && !a1.startsWith("--") ? [resolve(a1)] : readdirSync(join(PRESS_HOME, "inbox")).filter((n) => /\.pdf$/i.test(n)).map((n) => join(PRESS_HOME, "inbox", n));
    if (!files.length) return console.log(`inbox is empty (${join(PRESS_HOME, "inbox")})`);
    for (const f of files) intakeOne(f, arg("updates"));
    return;
  }
  if (cmd === "status") {
    const ids = a1 ? [a1] : existsSync(join(PRESS_HOME, "jobs")) ? readdirSync(join(PRESS_HOME, "jobs")).filter((n) => !n.startsWith(".")) : [];
    if (!ids.length) return console.log("no jobs");
    for (const id of ids) {
      const j = loadJob(id);
      const why = j.published ? [] : gateFor(j);
      console.log(`${j.id}  ${j.state}  ${j.meta.title ?? "(no title)"}${j.published ? `  → ${j.published.id} v${j.published.version}` : ""}`);
      for (const w of why) console.log(`    - ${w}`);
    }
    return;
  }
  if (cmd === "set") {
    const j = loadJob(a1);
    const fields = ["title", "subtitle", "authors", "abstract", "keywords", "license", "publicationDate", "note"];
    if (!fields.includes(a2)) die(`field must be one of ${fields.join(", ")}`);
    if (j.published) die("already published: publish a new version instead");
    j.meta[a2] = ["authors", "keywords"].includes(a2) ? a3.split(";").map((x) => x.trim()).filter(Boolean) : a3 === "null" ? null : a3;
    j.sources[a2] = "author: press.mjs set";
    j.missing = ["title", "authors", "abstract", "license"].filter((k) => !j.meta[k] || (Array.isArray(j.meta[k]) && !j.meta[k].length));
    if (a2 === "title" || a2 === "subtitle") { j.match = matchExisting({ sha: j.source.sha256, title: j.meta.title, subtitle: j.meta.subtitle, updates: null }, context()); console.log(`  re-matched: ${j.match.kind} — ${j.match.reason}`); }
    if (j.approval) { j.approval = null; console.log("  approval withdrawn: the metadata changed after approval"); }
    j.log.push({ at: now(), event: "set", detail: a2 });
    saveJob(j);
    return console.log(`✓ ${a2} set`);
  }
  if (cmd === "match") {
    const j = loadJob(a1);
    const as = arg("as");
    if (j.match.kind !== "catalog-work") die(`nothing to decide (match: ${j.match.kind})`);
    if (!["new-work", "edition"].includes(as)) die("--as new-work|edition");
    j.match.decision = as;
    j.log.push({ at: now(), event: "match", detail: as });
    saveJob(j);
    return console.log(`✓ ${as}`);
  }
  if (cmd === "audit") {
    const j = loadJob(a1);
    const by = arg("by");
    const decision = arg("decision");
    if (!by) die("--by <who performed the audit> is required");
    if (!["approved", "held", "rejected"].includes(decision)) die("--decision approved|held|rejected");
    const checks = {};
    for (const c of AUDIT_CHECKS) {
      const v = arg(c);
      if (!v) { checks[c] = { status: "not-run", note: null }; continue; }
      const [s, ...rest] = v.split(":");
      const status = { pass: "pass", fail: "fail", na: "not-applicable" }[s];
      if (!status) die(`--${c} must be pass, fail or na (optionally :note)`);
      checks[c] = { status, note: rest.join(":").trim() || null };
    }
    const sha = sha256(readFileSync(join(jobDir(j.id), "source.pdf")));
    j.audit = { workId: null, file: j.source.name, sha256: sha, checks, methodNotes: arg("method-notes") ?? null, decision, decidedAt: now(), decidedBy: by, note: "Internal P/A Press audit. Not peer review." };
    if (j.approval && j.approval.sha256 !== sha) j.approval = null;
    j.state = decision === "approved" ? "audited" : decision;
    j.log.push({ at: now(), event: "audit", detail: decision });
    saveJob(j);
    writeJson(join(PRESS_HOME, "audits", `${sha}-${Date.now()}.json`), { job: j.id, ...j.audit });
    const why = gate({ pdfSha: sha, meta: { ...j.meta, publicationDate: j.meta.publicationDate ?? today() }, match: j.match, audit: j.audit, approval: { sha256: sha } });
    console.log(`✓ audit recorded (${decision}) for SHA-256 ${sha.slice(0, 16)}…`);
    for (const w of why) console.log(`    - ${w}`);
    return;
  }
  if (cmd === "preview") {
    const p = preview(loadJob(a1));
    if (!flag("no-open")) spawnSync("open", [p]);
    return console.log(`✓ ${p}`);
  }
  if (cmd === "approve") {
    const j = loadJob(a1);
    const by = arg("by");
    if (!by) die("--by <name of the person approving> is required");
    if (!j.audit || j.audit.decision !== "approved") die("the audit has not approved this work");
    const sha = sha256(readFileSync(join(jobDir(j.id), "source.pdf")));
    if (sha !== j.audit.sha256) die("the file changed after it was audited; audit it again");
    j.approval = { sha256: sha, approvedAt: now(), approvedBy: by };
    const why = gateFor(j);
    if (why.length) { die(`not approved — the gate is not clear:\n  - ${why.join("\n  - ")}`); }
    j.state = "approved";
    j.log.push({ at: now(), event: "approve", detail: by });
    saveJob(j);
    return console.log(`✓ approved by ${by} for SHA-256 ${sha.slice(0, 16)}…`);
  }
  if (cmd === "publish") return publish(loadJob(a1));
  if (cmd === "deploy") {
    if (!flag("user-approved")) die("production deploy needs the user's explicit approval: --user-approved");
    for (const [c, args] of [["npx", ["opennextjs-cloudflare", "build"]], [process.execPath, ["scripts/static-pages.mjs"]], ["npx", ["opennextjs-cloudflare", "deploy"]]]) {
      console.log(`$ ${basename(c)} ${args.join(" ")}`);
      const r = spawnSync(c, args, { cwd: ROOT, stdio: "inherit" });
      if (r.status !== 0) die(`${args.join(" ")} failed`);
    }
    return console.log("✓ deployed. Now: press.mjs verify <job>");
  }
  if (cmd === "verify") return verify(loadJob(a1), (arg("base") ?? SITE).replace(/\/$/, ""));
  if (cmd === "archive") {
    const j = loadJob(a1);
    if (!j.published) die("not published");
    if (j.state !== "verified" && !flag("unverified")) die("not verified on the live site yet (press.mjs verify); use --unverified only for a trial");
    const dest = join(PRESS_HOME, "archive", j.published.id, `v${j.published.version}-${j.source.sha256.slice(0, 12)}`);
    if (existsSync(dest)) die(`${dest} exists; archives are never overwritten`);
    mkdirSync(dest, { recursive: true });
    cpSync(jobDir(j.id), dest, { recursive: true });
    const copy = sha256(readFileSync(join(dest, "source.pdf")));
    if (copy !== j.source.sha256) die("archived copy does not verify; job folder kept");
    j.state = "archived";
    j.log.push({ at: now(), event: "archive", detail: dest });
    writeJson(join(dest, "job.json"), j);
    rmSync(jobDir(j.id), { recursive: true });
    return console.log(`✓ archived to ${dest}`);
  }
  if (cmd === "edition") return edition(a1);
  if (cmd === "bucket-sync") return bucketSync();
  if (cmd === "edition-verify") return editionVerify(a1, (arg("base") ?? SITE).replace(/\/$/, ""));
  if (cmd === "packet") return packet(a1);
  if (cmd === "registered") return registered(a1, a2, a3);
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
}

await main();
