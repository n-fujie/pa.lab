#!/usr/bin/env node
/**
 * Unified recovery ledger of every research work of Naoto Fujie, across:
 *   P/A Institute (catalog + papers of this site), the old Zenodo deposits (file index with checksums),
 *   PhilPapers / PhilArchive (verified links), the personal homepage (paper list + its own PDFs) and P/A Archive (PAID).
 *
 *   node scripts/ledger.mjs            write src/data/catalog/ledger.json and print the summary
 *   node scripts/ledger.mjs --check    exit 1 if the committed ledger is out of date
 *
 * Matching never relies on a title alone where it could be wrong:
 *   - a homepage / PhilPapers entry joins a work through a verified PhilPapers link, or through a title that
 *     equals exactly one work's title (author and year must agree); several candidates → left unmatched;
 *   - a file belongs to the deposit (version) that listed it, identified by checksum, never to "the work" in general;
 *   - deposits with the same title are versions of one work, ordered by date; each keeps its own files.
 * Nothing is created: a file is "available" only if P/A storage holds it with a matching checksum.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const read = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const OUT = join(ROOT, "src/data/catalog/ledger.json");

export const norm = (s) =>
  (s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/^\s*v\d+\s*[—–-]+\s*/, "")
    .replace(/\bsubtitle:\s*/g, " ")
    .replace(/[‘’“”"'`]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "");
const year = (d) => (d ? String(d).slice(0, 4) : null);
const SHOWN = new Set(["exact", "partial", "corrected"]);
/** Book editions whose PDF exists but is not published on P/A until the author decides (possible conflict with the KDP edition). */
const HELD = new Set([]);
/** Where files were searched before a work was judged unrecoverable (see the summary in the ledger). */
export const SEARCHED = [
  "the original Zenodo deposits: 733 records, 750 files, each checked against the MD5/SHA-256 the repository published",
  "the author's Mac: home folder, Desktop, Documents, Downloads and all project folders (3,350 PDF/DOCX/DOC/TXT/MD/TEX/RTF/ODT/Pages files, by MD5)",
  "iCloud Drive and the app containers in ~/Library (mail and app attachments; 138 PDF/DOCX/ZIP files, by size and MD5)",
  "the full Git history of 73 local and GitHub repositories (11,888 document blobs in every commit, by size and MD5)",
  "P/A storage, existing backups (pa-backups) and the static files of the personal homepage",
];

export function buildLedger() {
  const catalog = read("src/data/catalog/publications.json").records;
  const sitePapers = read("src/data/catalog/site-papers.json").papers;
  const store = read("src/data/catalog/pdf-store.json");
  const ext = read("src/data/catalog/external-links.json").links;
  const paids = read("src/data/catalog/paid-registry.json").ids;
  const zfiles = read("data-sources/zenodo-files-index-2026-12-04.json").files;
  const home = read("data-sources/homepage-papers-2026-12-05.json");
  const homePdfs = read("data-sources/homepage-pdfs-2026-12-05.json").files;
  const editions = existsSync(join(ROOT, "src/data/press/editions.json")) ? read("src/data/press/editions.json").works : {};
  const original = existsSync(join(ROOT, "src/data/catalog/original-files.json")) ? read("src/data/catalog/original-files.json").files : [];

  const storeBySha = new Map(store.files.map((f) => [f.sha256, f]));
  const originalBySha = new Map(original.map((f) => [f.sha256, f]));
  const zByRecord = new Map();
  for (const f of zfiles) zByRecord.set(`zenodo-${f.recordId}`, [...(zByRecord.get(`zenodo-${f.recordId}`) ?? []), f]);
  const ppOf = new Map(); // work id → verified PhilPapers / PhilArchive ids
  for (const l of Object.values(ext)) if (SHOWN.has(l.status)) ppOf.set(l.workId, [...(ppOf.get(l.workId) ?? []), { service: l.service, id: l.remoteId, url: l.url, match: l.status }]);
  const workOfPP = new Map(Object.values(ext).filter((l) => SHOWN.has(l.status)).map((l) => [l.remoteId.toUpperCase(), l.workId]));

  // 1. Versions: one per catalog record / site paper, with its files.
  const versions = [];
  for (const p of sitePapers)
    for (const v of p.versions)
      versions.push({
        key: `site:${p.id}`, recordId: p.id, paid: p.paid, title: v.title, subtitle: v.subtitle ?? null, date: v.publicationDate, version: `v${v.version}`, legacyDoi: null,
        files: [{ name: `v${v.version}.pdf`, format: "pdf", bytes: v.bytes, sha256: v.sha256, origin: "published on P/A Institute", state: "available", url: `https://www.painstitute.io/en/publications/${p.id}/v${v.version}.pdf` }],
      });
  for (const r of catalog) {
    const files = (zByRecord.get(r.id) ?? []).map((f) => {
      const fmt = f.key.split(".").pop().toLowerCase();
      const s = storeBySha.get(f.sha256);
      const o = originalBySha.get(f.sha256);
      const state = s || o ? "available" : f.state === "verified" ? "recovered" : "lost";
      return {
        name: f.key, format: fmt, bytes: f.size, md5: f.md5, sha256: f.sha256 ?? null, origin: "original repository deposit",
        state, url: s ? `https://www.painstitute.io/en/publications/${s.id}/${s.name}` : o ? `https://www.painstitute.io/en/publications/${o.id}/${o.name}` : null,
      };
    });
    // Files the author published on PhilArchive, held and served here (source "philarchive").
    for (const f of [...store.files, ...original])
      if (f.id === r.id && f.source === "philarchive" && !files.some((x) => x.sha256 === f.sha256))
        files.push({ name: f.name, format: f.format ?? "pdf", bytes: f.bytes, md5: f.md5 ?? null, sha256: f.sha256, origin: "published on PhilArchive", state: "available", url: `https://www.painstitute.io/en/publications/${f.id}/${f.name}` });
    versions.push({ key: r.id, recordId: r.id, paid: paids[r.id]?.paid ?? null, title: r.title, subtitle: r.subtitle ?? null, date: r.publicationDate, version: null, legacyDoi: r.doi ?? null, files });
  }

  // 2. Works: versions with the same full title (or same main title) are one work.
  const works = new Map();
  const keyOf = (v) => norm(`${v.title} ${v.subtitle ?? ""}`);
  for (const v of versions) {
    const k = v.key.startsWith("site:") ? v.key : keyOf(v);
    if (!works.has(k)) works.set(k, { key: k, versions: [], homepage: [], philpapers: [], titleKeys: new Set() });
    const w = works.get(k);
    w.versions.push(v);
    w.titleKeys.add(keyOf(v));
    w.titleKeys.add(norm(v.title));
  }
  const workByRecord = new Map();
  for (const w of works.values()) for (const v of w.versions) workByRecord.set(v.recordId, w);
  const byTitle = new Map();
  for (const w of works.values()) for (const t of w.titleKeys) byTitle.set(t, [...new Set([...(byTitle.get(t) ?? []), w])]);
  for (const w of works.values()) for (const v of w.versions) for (const l of ppOf.get(v.recordId) ?? []) if (!w.philpapers.some((x) => x.id === l.id)) w.philpapers.push(l);

  // 3. Homepage entries (the author's PhilPapers list): the same PDF file (SHA-256), a verified PhilPapers link,
  //    the same DOI, else one unambiguous title with agreeing year.
  const homePdfByName = new Map(homePdfs.map((f) => [`papers/${f.name}`, f]));
  const storedPdfBySha = new Map(store.files.map((f) => [f.sha256, f]));
  /** Two works proved identical (same file): keep one. */
  const merge = (into, from) => {
    if (into === from) return into;
    into.versions.push(...from.versions);
    into.homepage.push(...from.homepage);
    for (const p of from.philpapers) if (!into.philpapers.some((x) => x.id === p.id)) into.philpapers.push(p);
    for (const t of from.titleKeys) into.titleKeys.add(t);
    for (const v of from.versions) workByRecord.set(v.recordId, into);
    for (const [t, ws] of byTitle) byTitle.set(t, [...new Set(ws.map((x) => (x === from ? into : x)))]);
    works.delete(from.key);
    return into;
  };
  const homeOnly = [];
  for (const h of home) {
    const pp = (h.philpapersHref ?? "").split("/").pop().toUpperCase() || null;
    const hp = h.pdf && homePdfByName.get(h.pdf);
    const sameFile = hp && storedPdfBySha.get(hp.sha256) ? workByRecord.get(storedPdfBySha.get(hp.sha256).id) : null;
    let w = pp && workOfPP.get(pp) ? workByRecord.get(workOfPP.get(pp)) : null;
    let method = w ? "verified PhilPapers link" : null;
    if (sameFile) [w, method] = [w ? merge(w, sameFile) : sameFile, w && w !== sameFile ? "verified PhilPapers link and the same PDF file (SHA-256): records merged" : w ? "verified PhilPapers link and the same PDF file (SHA-256)" : "the same PDF file (SHA-256)"];
    const byDoi = h.doi && catalog.find((r) => r.doi && r.doi.toLowerCase() === h.doi.toLowerCase());
    if (!w && byDoi) [w, method] = [workByRecord.get(byDoi.id), "same DOI"];
    if (!w) {
      const cands = (byTitle.get(norm(h.title)) ?? []).filter((c) => !h.year || c.versions.some((v) => year(v.date) === h.year));
      if (cands.length === 1) [w, method] = [cands[0], "same title, author and year"];
      else if (cands.length > 1) method = `ambiguous: ${cands.length} works with this title`;
    }
    const entry = { slug: h.slug, title: h.title, philpapersId: pp, homepagePdf: h.pdf ?? null, match: method ?? "no work with this title" };
    if (w) {
      w.homepage.push(entry);
      if (pp && !w.philpapers.some((x) => x.id === pp)) w.philpapers.push({ service: "philpapers", id: pp, url: `https://philpapers.org/rec/${pp}`, match: "listed on the author's PhilPapers page" });
    } else homeOnly.push(entry);
  }

  // 4. PDFs published only on the homepage (by checksum).

  /** A homepage PDF held in P/A storage is served from there; otherwise it exists only on the homepage. */
  const where = (hp) => {
    const s = storedPdfBySha.get(hp.sha256);
    return s ? { state: "available", url: `https://www.painstitute.io/en/publications/${s.id}/${s.name}` } : { state: "homepage-only", url: `https://www.platodesignlab.com/papers/${hp.name}` };
  };
  // 5. Status of each work.
  const out = [];
  const statusOf = (files) =>
    files.some((f) => (f.state === "available" || f.state === "homepage-only") && f.format === "pdf") ? "pdf"
      : files.some((f) => f.state === "available") ? "original-file"
      : files.some((f) => f.state === "recovered") ? "recovered-not-published"
      : files.some((f) => f.state === "lost") ? "lost"
      : "no-file-known";
  for (const w of works.values()) {
    w.versions.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    const latest = w.versions.at(-1);
    const files = w.versions.flatMap((v) => v.files.map((f) => ({ ...f, version: v.recordId })));
    for (const h of w.homepage) {
      const hp = h.homepagePdf && homePdfByName.get(h.homepagePdf);
      if (hp && !files.some((f) => f.sha256 === hp.sha256))
        files.push({ name: hp.name, format: "pdf", bytes: hp.bytes, sha256: hp.sha256, origin: "published on the personal homepage", ...where(hp), version: null });
    }
    // Current editions registered by P/A Press (src/data/press/editions.json) are files of the work too.
    for (const v of w.versions)
      for (const f of editions[v.recordId]?.files ?? [])
        if (!files.some((x) => x.sha256 === f.sha256))
          files.push({ name: f.name, format: f.format, bytes: f.bytes, sha256: f.sha256, origin: "current edition registered by P/A Press", state: "available", url: `https://www.painstitute.io/en/publications/${v.recordId}/${f.name}`, version: v.recordId });
    out.push({
      id: latest.paid ?? latest.recordId, title: latest.title, subtitle: latest.subtitle, authors: ["Fujie, Naoto"],
      firstDate: w.versions[0].date ?? null, latestDate: latest.date ?? null,
      records: w.versions.map((v) => ({ id: v.recordId, paid: v.paid, date: v.date, version: v.version, legacyDoi: v.legacyDoi, page: `https://www.painstitute.io/publications/${v.recordId}` })),
      philpapers: w.philpapers, homepage: w.homepage.map(({ slug, match }) => ({ slug, match })),
      files, status: w.versions.some((v) => HELD.has(v.recordId)) && statusOf(files) !== "pdf" ? "held" : statusOf(files),
    });
  }
  for (const h of homeOnly) {
    const hp = h.homepagePdf && homePdfByName.get(h.homepagePdf);
    out.push({
      id: `homepage:${h.slug}`, title: h.title, subtitle: null, authors: ["Fujie, Naoto"], firstDate: null, latestDate: null, records: [],
      philpapers: h.philpapersId ? [{ service: "philpapers", id: h.philpapersId, url: `https://philpapers.org/rec/${h.philpapersId}`, match: "listed on the author's PhilPapers page" }] : [],
      homepage: [{ slug: h.slug, match: h.match }],
      files: hp ? [{ name: hp.name, format: "pdf", bytes: hp.bytes, sha256: hp.sha256, origin: "published on the personal homepage", ...where(hp), version: null }] : [],
      status: hp ? "pdf" : "no-file-known",
    });
  }
  out.sort((a, b) => (b.latestDate ?? "").localeCompare(a.latestDate ?? "") || a.title.localeCompare(b.title));

  const count = (f) => out.filter(f).length;
  const summary = {
    sources: { piCatalogRecords: catalog.length, piSitePapers: sitePapers.length, zenodoDeposits: catalog.filter((r) => r.id.startsWith("zenodo-")).length, zenodoFiles: zfiles.length, homepageEntries: home.length, homepagePdfs: homePdfs.length, verifiedPhilPapersLinks: Object.values(ext).filter((l) => SHOWN.has(l.status)).length },
    entriesBeforeDedup: catalog.length + sitePapers.length + home.length,
    works: out.length,
    byStatus: Object.fromEntries(["pdf", "original-file", "recovered-not-published", "held", "lost", "no-file-known"].map((s) => [s, count((w) => w.status === s)])),
    searched: SEARCHED,
    homepageMatched: home.length - homeOnly.length,
    homepageUnmatched: homeOnly.length,
  };
  return { schema: "pa-recovery-ledger/1", rules: "Generated by scripts/ledger.mjs from the files in data-sources/ and src/data/catalog/. Never edited by hand.", summary, works: out };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ledger = buildLedger();
  const text = JSON.stringify(ledger, null, 1) + "\n";
  if (process.argv.includes("--check")) {
    const ok = existsSync(OUT) && readFileSync(OUT, "utf8") === text;
    console.log(ok ? "✓ ledger is up to date" : "✗ ledger is out of date: run node scripts/ledger.mjs");
    process.exit(ok ? 0 : 1);
  }
  writeFileSync(OUT, text);
  console.log(JSON.stringify(ledger.summary, null, 1));
}
