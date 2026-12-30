#!/usr/bin/env node
/**
 * Files over the web host's 25 MiB asset limit, published whole (no splitting, no recompression).
 *
 *   node scripts/large-files.mjs upload    upload every such file not yet recorded, check GitHub's SHA-256 digest of it,
 *                                          record it in src/data/press/bucket-objects.json, then rewrite file-availability.json
 *
 * Each file is an asset of a GitHub release of this public repository; visitors get it from www.painstitute.io/files/…
 * (workers/press-files streams it), so the URL on the record never names the storage provider.
 */
import { spawnSync } from "node:child_process";
import { existsSync, linkSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { STORE } from "./press-store.mjs";

const ROOT = resolve(import.meta.dirname, "..");
const REPO = "n-fujie/pa.lab", TAG = "press-files-2026-12";
const OBJ = join(ROOT, "src/data/press/bucket-objects.json");
const MIME = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", epub: "application/epub+zip", zip: "application/zip" };
const gh = (a) => spawnSync("gh", a, { encoding: "utf8", maxBuffer: 1 << 28 });
if (process.argv[2] !== "upload") { console.error("usage: large-files.mjs upload"); process.exit(1); }
if (gh(["release", "view", TAG, "-R", REPO]).status !== 0) {
  const r = gh(["release", "create", TAG, "-R", REPO, "--title", "P/A Press: publication files over 25 MiB", "--notes", "Files of works published at https://www.painstitute.io/publications, served there under /files/."]);
  if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
}
const avail = JSON.parse(readFileSync(join(ROOT, "src/data/press/file-availability.json"), "utf8")).files;
const man = JSON.parse(readFileSync(OBJ, "utf8"));
man.schema = "pa-press-large-files/1"; delete man.bucket;
let bad = 0;
const digests = () => new Map(JSON.parse(gh(["api", `repos/${REPO}/releases/tags/${TAG}`]).stdout).assets.map((a) => [a.name, a]));
const todo = Object.entries(avail).filter(([p, f]) => f.delivery && f.stored && !f.replaced && man.objects[p]?.sha256 !== f.sha256).sort((a, b) => a[1].bytes - b[1].bytes);
for (const [path, f] of todo) {
  const name = path.split("/").at(-1), asset = `${f.id}--${name}`;
  let have = digests().get(asset);
  if (have?.digest !== `sha256:${f.sha256}`) {
    const dir = mkdtempSync(join(tmpdir(), "large-"));
    linkSync(join(STORE, path), join(dir, asset));
    const t = Date.now();
    const r = gh(["release", "upload", TAG, join(dir, asset), "-R", REPO, "--clobber"]);
    rmSync(dir, { recursive: true });
    if (r.status !== 0) { console.log(`✗ ${asset}: ${r.stderr.trim()}`); bad++; continue; }
    console.log(`  ${asset} ${(f.bytes / 1048576).toFixed(1)} MB in ${Math.round((Date.now() - t) / 1000)} s`);
    have = digests().get(asset);
  }
  if (have?.digest !== `sha256:${f.sha256}` || have.size !== f.bytes) { console.log(`✗ ${asset}: digest differs (${have?.digest})`); bad++; continue; }
  man.objects[path] = { sha256: f.sha256, bytes: f.bytes, type: MIME[name.split(".").at(-1).toLowerCase()] ?? "application/octet-stream", url: `/files/${f.id}/${name}`, asset: have.browser_download_url, verifiedAt: new Date().toISOString() };
  writeFileSync(OBJ, JSON.stringify(man, null, 1) + "\n");
  console.log(`✓ ${path}`);
}
if (existsSync(OBJ)) spawnSync(process.execPath, [join(ROOT, "scripts/press-store.mjs"), "sync"], { cwd: ROOT, stdio: "inherit" });
if (bad) process.exit(1);
