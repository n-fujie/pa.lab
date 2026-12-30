#!/usr/bin/env node
/**
 * P/A Press file store — Data Immortalism.
 *
 * Every file the site publishes (deposit PDFs, original DOCX/TXT files, reading PDFs, site-paper versions) is
 * kept, by its catalog path, in a store on this Mac and checked against the SHA-256 recorded in the catalog.
 * The site serves files from its own domain (Cloudflare static assets, copied in by scripts/static-pages.mjs),
 * so no single storage company holds the only public copy. Vercel Blob, which held them before, has refused
 * every request since 2026-12-05.
 *
 *   node scripts/press-store.mjs sync      collect verified copies into the store; write file-availability.json
 *   node scripts/press-store.mjs verify    re-hash every file in the store against the catalog (exit 1 on mismatch)
 *   node scripts/press-store.mjs status    counts only
 *
 * Store: $PA_PRESS_HOME/store (default ~/PA-Press/store). Sources searched, read-only: the store itself, the
 * export bundles and PDF mirror in ../pa-backups, ../pa-archive/.migration-local/zenodo-files, and the author's
 * homepage (nfujie.painstitute.io/papers) for PDFs the catalog records as published there.
 * A file whose hash does not match is never stored or published. Nothing is fabricated or re-rendered.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
export const PRESS_HOME = process.env.PA_PRESS_HOME || join(homedir(), "PA-Press");
export const STORE = join(PRESS_HOME, "store");
const AVAIL = join(ROOT, "src/data/press/file-availability.json");
const HOMEPAGE = "https://nfujie.painstitute.io/papers";
/** Cloudflare Workers static assets: largest file it will serve. */
export const MAX_ASSET_BYTES = 25 * 1024 * 1024;
const BUCKET = join(ROOT, "src/data/press/bucket-objects.json"); // files over the limit: scripts/large-files.mjs

const json = (p) => JSON.parse(readFileSync(join(ROOT, p), "utf8"));
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

/** Every stored file the catalog publishes, with the path it is served at. */
export function catalogFiles() {
  const out = [];
  for (const [store, kind] of [["pdf-store", "deposit-pdf"], ["original-files", "original"], ["rendered-pdfs", "rendering"]]) {
    for (const f of json(`src/data/catalog/${store}.json`).files) {
      if (f.source === "site-paper") continue; // site papers live in public/papers (git) — see below
      out.push({ kind: f.source === "homepage" ? "homepage-pdf" : kind, id: f.id, name: f.name, path: f.blobPath, bytes: f.bytes, sha256: f.sha256, served: `en/publications/${f.id}/${f.name}` });
    }
  }
  // Current editions registered with press.mjs edition: served from the work's own directory; the files they replace are not served.
  const eds = existsSync(join(ROOT, "src/data/press/editions.json")) ? json("src/data/press/editions.json").works : {};
  const replaced = new Set(Object.values(eds).flatMap((e) => e.replaces ?? []));
  for (const f of out) if (replaced.has(f.path)) f.replaced = true;
  // Editions replaced since 30 December 2026 stay published under "earlier" (their URLs are cited).
  for (const [id, e] of Object.entries(eds))
    for (const f of [...e.files, ...(e.earlier ?? []).flatMap((x) => x.files)]) out.push({ kind: "edition", id, name: f.name, path: `press/${id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, served: `en/publications/${id}/${f.name}` });
  for (const p of json("src/data/catalog/site-papers.json").papers)
    for (const v of p.versions) out.push({ kind: "site-paper", id: p.id, name: `v${v.version}.pdf`, path: `pa-lab/papers/${p.id}/v${v.version}.pdf`, bytes: v.bytes, sha256: v.sha256, served: `papers/${p.id}/v${v.version}.pdf`, repoCopy: join(ROOT, "public", v.pdf) });
  return out;
}

function sizeIndex(roots) {
  const idx = new Map();
  const walk = (d) => {
    let names;
    try { names = readdirSync(d); } catch { return; }
    for (const n of names) {
      if (n.startsWith(".") && n !== ".migration-local") continue;
      if (/^(dev-login\.txt|\.env.*|.*credentials?\.json)$/i.test(n)) continue; // never read credential files
      const p = join(d, n);
      let s;
      try { s = statSync(p); } catch { continue; }
      if (s.isDirectory()) walk(p);
      else idx.set(s.size, [...(idx.get(s.size) ?? []), p]);
    }
  };
  roots.forEach(walk);
  return idx;
}

const storePath = (f) => join(STORE, f.path);
const verified = (p, f) => existsSync(p) && statSync(p).size === f.bytes && sha256(readFileSync(p)) === f.sha256;

async function sync() {
  mkdirSync(STORE, { recursive: true });
  const files = catalogFiles();
  const idx = sizeIndex([join(ROOT, "../pa-backups"), join(ROOT, "../pa-archive/.migration-local/zenodo-files")]);
  const result = { stored: 0, alreadyStored: 0, fromHomepage: 0, missing: [] };
  for (const f of files) {
    if (f.replaced) continue; // superseded by a current edition: not restored into the store
    const dest = storePath(f);
    if (verified(dest, f)) { result.alreadyStored++; continue; }
    let src = f.repoCopy && verified(f.repoCopy, f) ? f.repoCopy : (idx.get(f.bytes) ?? []).find((p) => verified(p, f));
    if (!src && f.kind === "homepage-pdf") {
      // The PDF as published on the author's homepage; kept only if it matches the recorded hash.
      const name = json("src/data/catalog/pdf-store.json").files.find((x) => x.blobPath === f.path)?.originalName;
      const res = name ? await fetch(`${HOMEPAGE}/${name}`).catch(() => null) : null;
      if (res?.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (sha256(buf) === f.sha256) {
          mkdirSync(dirname(dest), { recursive: true });
          writeFileSync(dest, buf);
          result.fromHomepage++;
          continue;
        }
      }
    }
    if (!src) { result.missing.push(f.path); continue; }
    mkdirSync(dirname(dest), { recursive: true });
    copyFileSync(src, dest);
    result.stored++;
  }
  writeAvailability(files);
  console.log(`store: ${STORE}`);
  console.log(`stored ${result.stored}, from homepage ${result.fromHomepage}, already stored ${result.alreadyStored}, missing ${result.missing.length}`);
  const byKind = {};
  for (const p of result.missing) { const f = files.find((x) => x.path === p); byKind[f.kind] = (byKind[f.kind] ?? 0) + 1; }
  if (result.missing.length) console.log("missing by kind:", byKind);
}

/** Which files can be published: verified in the store and small enough for the web host. */
function writeAvailability(files) {
  const avail = { schema: "pa-press-file-availability/1", checkedAt: new Date().toISOString(), maxAssetBytes: MAX_ASSET_BYTES, files: {} };
  // Files over the static-asset limit are served from object storage once press.mjs bucket-sync has uploaded them
  // and read them back with the same SHA-256 (src/data/press/bucket-objects.json).
  const bucket = existsSync(BUCKET) ? JSON.parse(readFileSync(BUCKET, "utf8")).objects : {};
  for (const f of files) {
    const ok = verified(storePath(f), f);
    const large = f.bytes > MAX_ASSET_BYTES;
    const inBucket = bucket[f.path]?.sha256 === f.sha256;
    avail.files[f.path] = { kind: f.kind, id: f.id, sha256: f.sha256, bytes: f.bytes, stored: ok, served: ok && !f.replaced && (!large || inBucket), ...(large ? { delivery: "object-storage" } : {}), ...(f.replaced ? { replaced: true } : {}) };
  }
  mkdirSync(dirname(AVAIL), { recursive: true });
  writeFileSync(AVAIL, JSON.stringify(avail, null, 1) + "\n");
  const v = Object.values(avail.files);
  console.log(`availability: ${v.filter((x) => x.served).length} served (${v.filter((x) => x.served && x.delivery).length} from object storage), ${v.filter((x) => x.stored && !x.served && !x.replaced).length} stored but over ${MAX_ASSET_BYTES / 1048576} MB and not yet in object storage, ${v.filter((x) => !x.stored).length} not held`);
}

function verify() {
  let bad = 0, ok = 0, absent = 0;
  for (const f of catalogFiles().filter((x) => !x.replaced)) {
    const p = storePath(f);
    if (!existsSync(p)) { absent++; continue; }
    if (verified(p, f)) ok++;
    else { bad++; console.error(`✗ hash mismatch: ${f.path}`); }
  }
  console.log(`verify: ${ok} ok, ${bad} mismatched, ${absent} not held`);
  if (bad) process.exit(1);
}

function status() {
  const a = JSON.parse(readFileSync(AVAIL, "utf8"));
  const v = Object.values(a.files);
  const by = (k) => Object.entries(v.reduce((m, x) => ({ ...m, [x[k]]: (m[x[k]] ?? 0) + 1 }), {}));
  console.log(`checked ${a.checkedAt}: ${v.length} files; served ${v.filter((x) => x.served).length}`);
  for (const kind of new Set(v.map((x) => x.kind))) {
    const k = v.filter((x) => x.kind === kind);
    console.log(`  ${kind}: ${k.filter((x) => x.served).length}/${k.length} served, ${k.filter((x) => !x.stored).length} not held`);
  }
  void by;
}

const cmd = process.argv[2];
if (import.meta.url === `file://${process.argv[1]}`) {
  if (cmd === "sync") await sync();
  else if (cmd === "verify") verify();
  else if (cmd === "status") status();
  else { console.error("usage: press-store.mjs sync|verify|status"); process.exit(1); }
}
