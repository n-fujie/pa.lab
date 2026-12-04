#!/usr/bin/env node
/**
 * Bulk export, independent backup and restore for P/A Institute's works.
 *
 *   node scripts/export.mjs export  [--out DIR]        bundle → DIR/pa-export-<UTC time>/ (default ../pa-backups)
 *   node scripts/export.mjs verify  BUNDLE              check every file against MANIFEST.sha256
 *   node scripts/export.mjs restore BUNDLE --into REPO  put data files and PDFs back into a checkout of this site
 *
 * A bundle holds, without needing this site or any other service to read it:
 *   works.json        every work: PAID, title, authors, date, abstract, keywords, licence, DOI and
 *                     DOI state, page URL, and for papers published here every version with its SHA-256
 *   pdf/<id>/<file>   every PDF published on this site: site-paper versions and recovered deposit PDFs
 *                     (the latter are fetched from object storage once and kept in --mirror, default ../pa-backups/pdf-mirror)
 *   sources/          DOCX manuscripts kept with the papers
 *   data/*.json       the site's source data files, byte for byte
 *   MANIFEST.sha256   SHA-256 of every file in the bundle
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://pa.platodesignlab.com").replace(/\/$/, "");
const DATA_FILES = ["site-papers.json", "paid-registry.json", "publications.json", "books.json", "pdf-store.json", "crossref-queue.json"];

const die = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};
const arg = (n) => {
  const i = process.argv.indexOf(`--${n}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const json = (p) => JSON.parse(readFileSync(p, "utf8"));
const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

function works(root) {
  const cat = join(root, "src/data/catalog");
  const sp = json(join(cat, "site-papers.json")).papers;
  const reg = json(join(cat, "paid-registry.json")).ids;
  const pubs = json(join(cat, "publications.json")).records;
  const store = json(join(cat, "pdf-store.json")).files.filter((f) => f.source === "zenodo-deposit");
  const out = sp.map((p) => {
    const v = p.versions.at(-1);
    return {
      paid: p.paid,
      id: p.id,
      url: `${SITE}/en/publications/${p.id}`,
      hostedHere: true,
      title: v.title,
      subtitle: v.subtitle,
      authors: v.authors,
      publicationDate: v.publicationDate,
      abstract: v.abstract,
      keywords: v.keywords,
      license: v.license,
      peerReviewed: false,
      doi: p.doi.status === "registered" ? p.doi.value : null,
      doiState: p.doi.status,
      doiPendingOrFailedValue: p.doi.status === "pending" || p.doi.status === "failed" ? p.doi.value : null,
      currentVersion: v.version,
      versions: p.versions.map((x) => ({ ...x, file: `pdf/${p.id}/v${x.version}.pdf` })),
    };
  });
  for (const r of pubs)
    out.push({
      paid: reg[r.id]?.paid ?? null,
      id: r.id,
      url: `${SITE}/en/publications/${r.id}`,
      hostedHere: false,
      title: r.title,
      subtitle: r.subtitle,
      authors: r.authors,
      publicationDate: r.publicationDate,
      abstract: r.abstract,
      keywords: [],
      license: r.license,
      peerReviewed: r.peerReviewed,
      doi: r.doi,
      doiState: r.doi ? "registered-elsewhere" : "none",
      publicationStatus: r.publicationStatus,
      sourceRecords: [r.zenodoRecord, r.philpapersRecord, r.philarchiveRecord].filter(Boolean),
      pdfs: store.filter((f) => f.id === r.id).map((f) => ({ name: f.originalName, url: `${SITE}/en/publications/${r.id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, file: `pdf/${r.id}/${f.name}`, blobPath: f.blobPath })),
    });
  return out;
}

function writeManifest(dir) {
  const files = walk(dir).filter((f) => !f.endsWith("MANIFEST.sha256")).sort();
  const lines = files.map((f) => `${sha256(readFileSync(f))}  ${relative(dir, f)}`);
  writeFileSync(join(dir, "MANIFEST.sha256"), lines.join("\n") + "\n");
  return lines.length;
}

function verify(dir) {
  const man = join(dir, "MANIFEST.sha256");
  if (!existsSync(man)) die(`no MANIFEST.sha256 in ${dir}`);
  const bad = [];
  let n = 0;
  for (const line of readFileSync(man, "utf8").trim().split("\n")) {
    const [hash, rel] = [line.slice(0, 64), line.slice(66)];
    const f = join(dir, rel);
    n++;
    if (!existsSync(f) || sha256(readFileSync(f)) !== hash) bad.push(rel);
  }
  // PDFs must also match the SHA-256 recorded in the bibliographic data.
  for (const w of json(join(dir, "works.json")).works.filter((x) => x.hostedHere))
    for (const v of w.versions) if (sha256(readFileSync(join(dir, v.file))) !== v.sha256) bad.push(`${v.file} (≠ recorded sha256)`);
  for (const w of json(join(dir, "works.json")).works.filter((x) => x.pdfs?.length))
    for (const f of w.pdfs) if (!existsSync(join(dir, f.file)) || sha256(readFileSync(join(dir, f.file))) !== f.sha256) bad.push(`${f.file} (≠ recorded sha256)`);
  return { n, bad };
}

const [cmd, target] = process.argv.slice(2);

if (cmd === "export") {
  const outRoot = resolve(arg("out") ?? join(ROOT, "..", "pa-backups"));
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = join(outRoot, `pa-export-${stamp}`);
  mkdirSync(join(dir, "data"), { recursive: true });
  const ws = works(ROOT);
  for (const w of ws.filter((x) => x.hostedHere))
    for (const v of w.versions) {
      mkdirSync(join(dir, dirname(v.file)), { recursive: true });
      copyFileSync(join(ROOT, "public", v.pdf), join(dir, v.file));
    }
  // Recovered deposit PDFs: local mirror first, object storage otherwise; every byte checked.
  const mirror = resolve(arg("mirror") ?? join(ROOT, "..", "pa-backups", "pdf-mirror"));
  const base = json(join(ROOT, "src/data/catalog/pdf-store.json")).baseUrl;
  for (const w of ws.filter((x) => x.pdfs?.length))
    for (const f of w.pdfs) {
      const m = join(mirror, f.blobPath);
      if (!existsSync(m) || sha256(readFileSync(m)) !== f.sha256) {
        const res = await fetch(`${base}/${f.blobPath}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (!res.ok || sha256(buf) !== f.sha256) die(`${f.blobPath}: storage copy missing or damaged (HTTP ${res.status})`);
        mkdirSync(dirname(m), { recursive: true });
        writeFileSync(m, buf);
      }
      mkdirSync(join(dir, dirname(f.file)), { recursive: true });
      copyFileSync(m, join(dir, f.file));
    }
  if (existsSync(join(ROOT, "sources")))
    for (const f of walk(join(ROOT, "sources"))) {
      const to = join(dir, relative(ROOT, f));
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(f, to);
    }
  for (const f of DATA_FILES) copyFileSync(join(ROOT, "src/data/catalog", f), join(dir, "data", f));
  writeFileSync(join(dir, "works.json"), JSON.stringify({ schema: "pa-export/1", exportedAt: new Date().toISOString(), site: SITE, count: ws.length, works: ws }, null, 1) + "\n");
  writeFileSync(join(dir, "README.txt"), "P/A Institute export. works.json = bibliographic data, identifiers, versions; pdf/ = every PDF published on the site; sources/ = DOCX manuscripts; data/ = source data files; MANIFEST.sha256 = checksums (sha256sum -c MANIFEST.sha256).\n");
  const n = writeManifest(dir);
  const { bad } = verify(dir);
  if (bad.length) die(`export written but failed verification: ${bad.join(", ")}`);
  console.log(`✓ ${ws.length} works, ${walk(join(dir, "pdf")).length} PDFs, ${n} files → ${dir} (verified)`);
} else if (cmd === "verify") {
  if (!target) die("verify needs a bundle directory");
  const { n, bad } = verify(resolve(target));
  if (bad.length) die(`${bad.length} of ${n} files do not match: ${bad.slice(0, 10).join(", ")}`);
  console.log(`✓ ${n} files match MANIFEST.sha256 and recorded PDF hashes`);
} else if (cmd === "restore") {
  const dir = resolve(target ?? "");
  const into = resolve(arg("into") ?? "");
  if (!target || !arg("into")) die("restore needs BUNDLE --into REPO");
  const { bad } = verify(dir);
  if (bad.length) die(`bundle is damaged; nothing restored: ${bad.slice(0, 10).join(", ")}`);
  for (const f of DATA_FILES) if (existsSync(join(dir, "data", f))) copyFileSync(join(dir, "data", f), join(into, "src/data/catalog", f));
  if (existsSync(join(dir, "sources")))
    for (const f of walk(join(dir, "sources"))) {
      const to = join(into, relative(dir, f));
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(f, to);
    }
  let pdfs = 0;
  for (const w of json(join(dir, "works.json")).works.filter((x) => x.hostedHere))
    for (const v of w.versions) {
      mkdirSync(join(into, "public", dirname(v.pdf)), { recursive: true });
      copyFileSync(join(dir, v.file), join(into, "public", v.pdf));
      pdfs++;
    }
  const deposited = json(join(dir, "works.json")).works.flatMap((w) => w.pdfs ?? []);
  console.log(`✓ restored data files and ${pdfs} site-paper PDFs into ${into}`);
  console.log(`  ${deposited.length} deposit PDFs are in ${join(dir, "pdf")}; to move storage, upload them to the new store under the same blobPath and set baseUrl in pdf-store.json`);
} else die("usage: export.mjs export [--out DIR] | verify BUNDLE | restore BUNDLE --into REPO");
