/**
 * Extract the opening of each work's full text (first 6,000 words) from the P/A Press store, for scripts/classify.mjs.
 *
 *   node scripts/extract-text.mjs [out-dir]     default: ~/PA-Press/text
 *
 * PDF via pdftotext (first 15 pages), DOCX/DOC/RTF/ODT via macOS textutil, TXT/MD/TEX as is.
 * Existing outputs are kept. Files are read only; nothing in the store is changed.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { PRESS_HOME, STORE } from "./press-store.mjs";
import { mkdirSync } from "node:fs";
const OUT = process.argv[2] || join(PRESS_HOME, "text");
mkdirSync(OUT, { recursive: true });
const j = (p) => JSON.parse(readFileSync(p, "utf8"));
const files = new Map();
const add = (id, p) => { if (!files.has(id)) files.set(id, []); files.get(id).push(p); };
for (const f of j("src/data/catalog/pdf-store.json").files) add(f.id, f.blobPath);
for (const f of j("src/data/catalog/original-files.json").files) add(f.id, f.blobPath);
const ed = j("src/data/press/editions.json").works;
for (const [id, w] of Object.entries(ed)) for (const f of w.files ?? []) add(id, f.path ?? f.blobPath ?? `press/${id}/${f.name}`);
let ok = 0, miss = 0;
for (const [id, ps] of files) {
  if (existsSync(join(OUT, id + ".txt"))) { ok++; continue; }
  const order = ps.sort((a, b) => (/\.txt$|\.md$/.test(a) ? -1 : 0) - (/\.txt$|\.md$/.test(b) ? -1 : 0));
  let text = "";
  for (const p of order) {
    const fp = join(STORE, p);
    if (!existsSync(fp)) continue;
    let r;
    if (/\.pdf$/i.test(p)) r = spawnSync("pdftotext", ["-l", "15", "-q", fp, "-"], { encoding: "utf8", maxBuffer: 1 << 28 });
    else if (/\.(docx|doc|rtf|odt)$/i.test(p)) r = spawnSync("textutil", ["-convert", "txt", "-stdout", fp], { encoding: "utf8", maxBuffer: 1 << 28 });
    else if (/\.(txt|md|tex)$/i.test(p)) r = { stdout: readFileSync(fp, "utf8") };
    else continue;
    text = (r.stdout || "").split(/\s+/).slice(0, 6000).join(" ");
    if (text.length > 500) break;
  }
  if (text.length > 500) { writeFileSync(join(OUT, id + ".txt"), text); ok++; } else miss++;
}
console.log("works with files", files.size, "text ok", ok, "no text", miss);
