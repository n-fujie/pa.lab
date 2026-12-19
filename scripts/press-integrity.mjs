#!/usr/bin/env node
/**
 * P/A Press — manuscript integrity check. Nothing here modifies a manuscript: files are only read.
 *
 * Compares a candidate edition with the manuscripts it would replace (earlier editions, other candidates) and
 * reports what the candidate has lost: text passages, headings / chapters / table of contents, appendices,
 * figure and table captions, equations, tables, raster images, vector figures, references and empirical figures.
 * Visual content is compared from the rendered page (pdftocairo / pdfimages / pdftoppm), raster and vector apart:
 *   raster  every image of figure size is decoded and fingerprinted (difference hash), so a picture missing from the
 *           candidate is found whatever its file name, page or caption;
 *   vector  the drawing operations of every page (paths outside the font glyphs) are measured, and each figure page of
 *           the earlier manuscript is matched to the candidate's page with the same text.
 * Page count, file size, dates and image counts are reported but never decide anything.
 *
 *   node scripts/press-integrity.mjs compare --new <candidate> <earlier> [<earlier>…] [--render <dir>] [--json]
 *   node scripts/press-integrity.mjs profile <file>
 *
 * Exit status 1 when the candidate lost content. Requires poppler (pdftotext, pdftocairo, pdfimages, pdfinfo,
 * pdftoppm); DOCX/EPUB images are decoded with macOS sips.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 30, stdio: ["ignore", "pipe", "ignore"], ...opts });
const fmtOf = (p) => extname(p).slice(1).toLowerCase();

// ------------------------------------------------------------------ text features (all formats)

const norm = (s) => s.normalize("NFKC").replace(/\s+/g, " ").trim();
const isCJK = (s) => /[぀-ヿ㐀-鿿]/.test(s);
function hash32(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Overlapping word n-grams (Latin, default 8) or 2n-character grams (Japanese), hashed. */
function shingles(text, n = 8) {
  const out = [];
  const t = norm(text).toLowerCase();
  if (isCJK(t)) {
    const c = t.replace(/[\s\p{P}]/gu, "");
    for (let i = 0; i + 2 * n <= c.length; i++) out.push(hash32(c.slice(i, i + 2 * n)));
  } else {
    const w = t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    for (let i = 0; i + n <= w.length; i++) out.push(hash32(w.slice(i, i + n).join(" ")));
  }
  return out;
}
const CAPTION = /^(figure|fig\.|table|chart|diagram|exhibit|plate|図|表)(?![a-z])\s*([0-9]+(?:[.\-–][0-9]+)*[a-z]?|[A-Z][.\-–]?[0-9]+)\b[.:：\s-–—]*(.*)$/i;
/** Cross-references in running text: Figure 3, Table 2.1, Appendix C, Eq. (4), 図3, 表2. */
const MENTION = /(?<![\p{L}])(figures?|figs?\.|tables?|appendix|appendices|eqs?\.|equations?|図|表)(?:\s*\(?([0-9]+(?:\.[0-9]+)*[a-z]?)\)?|\s+([A-Z])(?![\p{L}\d]))/giu;
const refId = (kind, num) => { const k = kind.toLowerCase(); return `${/^fig|^図/.test(k) ? "figure" : /^tab|^表/.test(k) ? "table" : /^app/.test(k) ? "appendix" : "equation"}|${num.toUpperCase()}`; };
const APPENDIX = /^(appendix|appendices|annex|supplement(?:ary)?|付録|補遺|補論)\b/i;
const REFHEAD = /^(?:[\dIVX]+\.?\s+|appendix\s+\w+[.:]?\s+)?(?:[\p{L}]+\s+(?:and|&)\s+)?(references|reference list|bibliography|works cited|literature cited|literature|sources|参考文献|引用文献|文献|文献一覧)\s*$/iu;
/** A line that cannot be a heading: a reference entry, a URL, a table-of-contents entry. */
const NOT_HEADING = /\(\s*(1[5-9]|20)\d\d|https?:|doi\.org|\.{4,}|…{2,}|\s\d{1,4}$/i;
const flatten = (s) => s.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Whether a heading, caption or contents entry occurs anywhere in the text (line breaks, hyphenation and punctuation ignored). */
const occurs = (p, text) => { const k = flatten(text).replace(/ /g, ""); return k.length >= 4 && (p.flat.includes(k) || (p.running ?? []).some((r) => r.includes(k))); };
const NUMHEAD = /^((?:chapter|part|section|book|appendix)\s+[\dIVXLC]+[A-Z]?\b|(?:\d{1,2}|[IVX]{1,5})(?:\.\d{1,2})*\.?\s+\p{Lu}|第[一二三四五六七八九十百千\d]+[章部節編]|[A-Z]\.\d*\s+\p{Lu})/u;
const EQLABEL = /\((\d+(?:\.\d+)*[a-z]?)\)\s*$/;
/** Decimal results, percentages and test statistics: the figures of empirical sections. */
function numbers(text) {
  const out = new Set();
  for (const m of text.normalize("NFKC").matchAll(/(?<![\d.])(?:\d+\.\d{2,}|\d+(?:\.\d+)?\s?%|[pnNrRtFχ]\s?[<=>≤≥]\s?-?\d*\.?\d+)/g)) out.add(m[0].replace(/\s/g, ""));
  return out;
}
/** Reference entries: first surname + year. */
function refKey(line) {
  const l = norm(line);
  if (!/^(\[?\d{1,3}[\].)]?\s*)?\p{Lu}[\p{L}'’\-]+,|^\[?\d{1,3}[\].)]\s|^[\u3040-\u30ff\u3400-\u9fff]/u.test(l)) return null;
  // Surname and the year (or n.d.) of the entry's head, which survives line wrapping.
  const y = l.slice(0, 90).match(/\b(1[5-9]\d\d|20\d\d)[a-z]?\b|\bn\.\s?d\./);
  const a = l.replace(/^\[?\d+[\].)]?\s*/, "").match(/^([\p{L}'’\-]{2,})/u);
  return a && y ? `${a[1].toLowerCase()} ${y[0].replace(/\s/g, "")}` : null;
}
const headKey = (h) => flatten(norm(h).replace(/^((chapter|part|section|appendix)\s+)?([\divxlc]+[a-z]?|[a-z])(\.\d+)*[.:)]?\s+/i, ""));
const capKey = (kind, num, rest) => `${/^(table|表)/i.test(kind) ? "table" : "figure"}|${flatten(rest).split(" ").slice(0, 8).join(" ") || num}`;

/** Text-derived parts of a profile, from units = [{unit, lines: [{text, heading}]}] (a unit is a page or a section). */
function textFeatures(units) {
  const p = { headings: [], captions: [], eqLabels: new Set(), appendices: [], refs: new Set(), numbers: new Set(), unitShingles: [], all: new Set(), short: new Set(), mentions: new Map(), defs: new Set(), flat: "", tocEntries: [], words: 0, toc: false };
  const flat = [];
  let inRefs = false;
  for (const u of units) {
    for (const l of u.lines) if (l.toc) { const e = flatten(l.text.replace(/(\s*[.…·]{2,}\s*|\s+)?\d{1,4}\s*$/, "")); if (e.length >= 4) p.tocEntries.push(e); }
    u.lines = u.lines.filter((l) => !l.toc);
    if (u.toc) p.toc = true;
    const txt = u.lines.map((l) => l.text).join("\n");
    flat.push(flatten(txt));
    p.words += txt.split(/\s+/).filter(Boolean).length;
    const sh = shingles(txt);
    const sh3 = shingles(txt, 3);
    p.unitShingles.push({ unit: u.unit, sh, sh3, first: norm(u.lines.find((l) => l.text.trim().length > 25)?.text ?? u.lines[0]?.text ?? "").slice(0, 90) });
    for (const h of sh) p.all.add(h);
    for (const h of sh3) p.short.add(h);
    for (const n of numbers(txt)) p.numbers.add(n);
    for (const l of u.lines) {
      const t = norm(l.text);
      if (!t) continue;
      if (/^(contents|table of contents|目次)$/i.test(t)) p.toc = true;
      const c = t.match(CAPTION);
      if (c && t.length < 1500) { p.captions.push({ key: capKey(c[1], c[2], c[3]), label: `${c[1]} ${c[2]}`, text: t.slice(0, 100), unit: u.unit }); p.defs.add(refId(c[1], c[2])); }
      else if (!inRefs) for (const m of t.matchAll(MENTION)) {
        const num = m[2] ?? m[3];
        const id = refId(m[1], num);
        // Letters name appendices only, and only as capitals (elsewhere they are symbols). A figure, table or appendix
        // of another work is cited with its author, year, edition (R5) or page (p. 80).
        if (m[3] && (!/^[A-Z]$/.test(m[3]) || !id.startsWith("appendix|"))) continue;
        const around = t.slice(Math.max(0, m.index - 60), m.index + m[0].length + 20);
        if (/\b(1[5-9]|20)\d\d\b|\b(their|its|his|her)\b|[’']s\s|\bR\d+\b|\bpp?\.\s*\d/i.test(around)) continue;
        if (!p.mentions.has(id)) p.mentions.set(id, `${u.unit}: …${t.slice(Math.max(0, m.index - 30), m.index + 50)}…`);
      }
      const anyLabel = t.match(/\((\d+(?:\.\d+)*[a-z]?)\)\s*$/) ?? t.match(/^\((\d+(?:\.\d+)*[a-z]?)\)\s+\S/);
      if (anyLabel) p.defs.add(`equation|${anyLabel[1].toUpperCase()}`);
      const ap = l.heading && t.match(/^(?:appendix|annex|付録)\s+([A-Z0-9]+)\b/i);
      if (ap) p.defs.add(`appendix|${ap[1].toUpperCase()}`);
      const eq = t.match(EQLABEL);
      if (eq && t.length < 160 && /[=≤≥<>∑∫∂√±×·∈→]|\b(exp|log|max|min|sup|inf|lim)\b/.test(t)) { p.eqLabels.add(eq[1]); p.defs.add(`equation|${eq[1].toUpperCase()}`); }
      if (inRefs && (refKey(t) || !l.strong)) { const k = refKey(t); if (k) p.refs.add(k); continue; }
      if (l.heading) {
        if (REFHEAD.test(t)) { inRefs = true; continue; }
        inRefs = false;
        if (t.length <= 160 && !/^(contents|目次)$/i.test(t)) p.headings.push({ key: headKey(t), text: t.slice(0, 100), unit: u.unit });
        if (APPENDIX.test(t)) p.appendices.push({ key: headKey(t), text: t.slice(0, 100), unit: u.unit });
      } else if (REFHEAD.test(t)) { inRefs = true; continue; }
      if (inRefs) { const k = refKey(t); if (k) p.refs.add(k); }
    }
  }
  p.headings = p.headings.filter((h) => h.key.length >= 3);
  p.flat = flat.join(" ").replace(/ /g, "");
  return p;
}

// ------------------------------------------------------------------ image fingerprints

/** 256-bit difference hash of a grey-level raster (w×h, accessor g(x,y) → 0..255): 16 rows × 16 horizontal gradients. */
const HN = 16;
function dhash(w, h, g) {
  const cell = (cx, cy) => {
    const x0 = Math.floor((cx * w) / (HN + 1)), x1 = Math.max(x0 + 1, Math.floor(((cx + 1) * w) / (HN + 1)));
    const y0 = Math.floor((cy * h) / HN), y1 = Math.max(y0 + 1, Math.floor(((cy + 1) * h) / HN));
    let s = 0, n = 0;
    const sx = Math.max(1, Math.floor((x1 - x0) / 8)), sy = Math.max(1, Math.floor((y1 - y0) / 8));
    for (let y = y0; y < y1; y += sy) for (let x = x0; x < x1; x += sx) { s += g(x, y); n++; }
    return s / n;
  };
  let bits = "";
  for (let y = 0; y < HN; y++) { const row = []; for (let x = 0; x <= HN; x++) row.push(cell(x, y)); for (let x = 0; x < HN; x++) bits += row[x] < row[x + 1] - 2 ? "1" : "0"; }
  return BigInt("0b" + bits).toString(16).padStart(HN * HN / 4, "0");
}
const SAME_IMAGE = 50; // of 256 bits: re-encoding and rescaling stay well below, different figures well above
const hamming = (a, b) => { let x = BigInt("0x" + a) ^ BigInt("0x" + b), n = 0; while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
/** PPM (P6), PGM (P5) or PBM (P4), as written by pdfimages → {w, h, g(x, y)} grey level. */
function decodePnm(path) {
  const b = readFileSync(path);
  const head = []; let i = 0;
  while (head.length < (b[1] === 0x34 ? 3 : 4)) { while (/\s/.test(String.fromCharCode(b[i]))) i++; if (b[i] === 0x23) { while (b[i] !== 10) i++; continue; } let s = ""; while (!/\s/.test(String.fromCharCode(b[i]))) s += String.fromCharCode(b[i++]); head.push(s); }
  i++;
  const [magic, w, h] = [head[0], +head[1], +head[2]];
  if (magic === "P6") return { w, h, g: (x, y) => { const o = i + (y * w + x) * 3; return 0.299 * b[o] + 0.587 * b[o + 1] + 0.114 * b[o + 2]; } };
  if (magic === "P5") return { w, h, g: (x, y) => b[i + y * w + x] };
  const rb = Math.ceil(w / 8);
  return { w, h, g: (x, y) => ((b[i + y * rb + (x >> 3)] >> (7 - (x & 7))) & 1 ? 0 : 255) };
}
/** As rendered: the image over white, through its soft mask when it has one. */
function hashRendered(img, mask) {
  if (!mask) return dhash(img.w, img.h, img.g);
  return dhash(img.w, img.h, (x, y) => { const a = mask.g(Math.floor((x * mask.w) / img.w), Math.floor((y * mask.h) / img.h)) / 255; return a * img.g(x, y) + (1 - a) * 255; });
}
/** Any image macOS can read (PNG, JPEG, GIF, TIFF, BMP), through sips → 24/32-bit BMP. */
function hashImage(path, tmp, crop = null) {
  const out = join(tmp, `${hash32(path)}.bmp`);
  const r = spawnSync("sips", ["-s", "format", "bmp", "-Z", "256", path, "--out", out], { stdio: "ignore" });
  if (r.status !== 0 || !existsSync(out)) return null;
  const b = readFileSync(out);
  const off = b.readUInt32LE(10), w = b.readInt32LE(18), hh = b.readInt32LE(22), bpp = b.readUInt16LE(28), h = Math.abs(hh);
  const bytes = bpp / 8, stride = Math.ceil((w * bytes) / 4) * 4;
  rmSync(out);
  if (bytes < 3) return null;
  // The visible part (a:srcRect crop, in 1/100000), composited over white when there is an alpha channel.
  const [l, t, rr, bt] = (crop ?? [0, 0, 0, 0]).map((v) => v / 100000);
  const x0 = Math.round(l * w), y0 = Math.round(t * h), cw = Math.max(1, Math.round(w * (1 - l - rr))), ch = Math.max(1, Math.round(h * (1 - t - bt)));
  return dhash(cw, ch, (x, y) => {
    const xx = Math.min(w - 1, Math.max(0, x0 + x)), yy = Math.min(h - 1, Math.max(0, y0 + y));
    const row = hh > 0 ? h - 1 - yy : yy, o = off + row * stride + xx * bytes;
    const v = 0.114 * b[o] + 0.587 * b[o + 1] + 0.299 * b[o + 2], a = bytes === 4 ? b[o + 3] / 255 : 1;
    return a * v + (1 - a) * 255;
  });
}
const FIGURE_PX = (w, h) => w * h >= 150 * 150 && Math.min(w, h) >= 60;

// ------------------------------------------------------------------ PDF

function profilePdf(path, tmp) {
  const pages = +run("pdfinfo", [path]).match(/^Pages:\s+(\d+)/m)[1];
  // Lines from word coordinates, in reading order: on a page with two columns the left column precedes the right
  // one between full-width lines (headings, figures, running heads).
  const words = [], widths = new Map();
  for (const row of run("pdftotext", ["-tsv", path, "-"]).split("\n").slice(1)) {
    const c = row.split("\t");
    if (c[0] === "1") widths.set(+c[1], +c[8]);
    if (c[0] !== "5" || !c[11]) continue;
    words.push({ page: +c[1], x: +c[6], y: +c[7], w: +c[8], h: +c[9], t: c[11] });
  }
  const all = [];
  const byPage = new Map();
  for (const w of words) (byPage.get(w.page) ?? byPage.set(w.page, []).get(w.page)).push(w);
  for (const [page, ws] of [...byPage].sort((a, b) => a[0] - b[0])) {
    ws.sort((a, b) => a.y - b.y || a.x - b.x);
    const segs = [];
    for (const w of ws) {
      const mid = (widths.get(page) ?? 600) / 2;
      const s = segs.find((s) => Math.abs(s.y - w.y) < Math.max(2, w.h * 0.4) && w.x >= s.right - 1 && w.x - s.right < w.h * (s.right < mid && w.x > mid - 2 ? 0.6 : 1.2));
      if (s) { s.words.push(w); s.right = w.x + w.w; s.hs.push(w.h); } else segs.push({ y: w.y, left: w.x, right: w.x + w.w, words: [w], hs: [w.h] });
    }
    const mid = (widths.get(page) ?? 600) / 2;
    const col = (s) => (s.right <= mid + 8 ? 0 : s.left >= mid - 8 ? 1 : -1);
    const twoCol = segs.filter((s) => col(s) === 1).length >= 5;
    segs.sort((a, b) => a.y - b.y || a.left - b.left);
    const ordered = [];
    if (!twoCol) ordered.push(...segs);
    else {
      let band = [];
      const flush = () => { ordered.push(...band.filter((s) => col(s) === 0), ...band.filter((s) => col(s) === 1)); band = []; };
      for (const s of segs) { if (col(s) === -1) { flush(); ordered.push(s); } else band.push(s); }
      flush();
    }
    for (const s of ordered) all.push({ page, text: s.words.map((w) => w.t).join(" "), h: s.hs.sort((a, b) => a - b)[s.hs.length >> 1] });
  }
  const hs = all.map((l) => l.h).sort((a, b) => a - b), body = hs[hs.length >> 1] || 10;
  // Running heads and folios: the same line (digits ignored) on many pages.
  const rep = new Map();
  for (const l of all) { const k = l.text.replace(/\d+/g, "#").trim(); rep.set(k, (rep.get(k) ?? new Set()).add(l.page)); }
  const running = new Set([...rep].filter(([k, s]) => s.size >= Math.max(5, pages * 0.2) || /^#$|^page #|^# \/ #$/i.test(k)).map(([k]) => k));
  const units = Array.from({ length: pages }, (_, i) => ({ unit: i + 1, lines: [] }));
  for (const l of all) {
    if (running.has(l.text.replace(/\d+/g, "#").trim())) continue;
    const t = norm(l.text), words = t.split(" ").length;
    const heading = words <= 16 && !/[.,;]$/.test(t) && !NOT_HEADING.test(t) && (l.h >= body * 1.18 || NUMHEAD.test(t) || APPENDIX.test(t) || REFHEAD.test(t));
    units[l.page - 1]?.lines.push({ text: l.text, heading, strong: heading && l.h >= body * 1.18 });
  }
  // Table of contents: from a "Contents" line, the pages where most lines end with a page number.
  const tocLine = (t) => /(\.{3,}|…{2,}|\s|[^\d\s])\d{1,4}\s*$/.test(t);
  let inToc = false;
  for (const u of units) {
    const start = u.lines.some((l) => /^(contents|table of contents|目次)$/i.test(norm(l.text)));
    const share = u.lines.filter((l) => tocLine(norm(l.text))).length / Math.max(1, u.lines.length);
    inToc = (start || inToc) && share >= 0.4;
    if (inToc) { u.toc = true; for (const l of u.lines) if (!/^(contents|table of contents|目次)$/i.test(norm(l.text))) { l.toc = true; l.heading = false; } }
  }
  const p = textFeatures(units);
  p.running = [...running].map((r) => flatten(r).replace(/ /g, ""));
  // Raster images (pdfimages): figures are decoded and fingerprinted; small ones (equations rendered as images, icons) counted.
  const allImgs = run("pdfimages", ["-list", path]).split("\n").slice(2).map((r) => r.trim().split(/\s+/)).filter((c) => c.length > 4).map((c) => ({ page: +c[0], num: +c[1], type: c[2], w: +c[3], h: +c[4] }));
  const imgs = allImgs.filter((x) => x.type === "image");
  p.smallRasters = imgs.filter((x) => !FIGURE_PX(x.w, x.h)).length;
  p.rasterFigures = [];
  const figPages = [...new Set(imgs.filter((x) => FIGURE_PX(x.w, x.h)).map((x) => x.page))];
  for (const pg of figPages) {
    const d = mkdtempSync(join(tmp, "img-"));
    spawnSync("pdfimages", ["-f", String(pg), "-l", String(pg), "-p", path, join(d, "i")], { stdio: "ignore" });
    const files = readdirSync(d).sort().map((f) => f.match(/^i-(\d+)-(\d+)\.p[pgb]m$/)).filter(Boolean);
    const onPage = allImgs.filter((x) => x.page === pg);
    files.forEach((m, k) => {
      const kind = onPage[k]?.type;
      if (kind !== "image") return;
      try {
        const img = decodePnm(join(d, m[0]));
        if (!FIGURE_PX(img.w, img.h)) return;
        const mask = onPage[k + 1]?.type === "smask" && files[k + 1] ? decodePnm(join(d, files[k + 1][0])) : null;
        p.rasterFigures.push({ page: +m[1], w: img.w, h: img.h, hash: hashRendered(img, mask) });
      } catch {}
    });
    rmSync(d, { recursive: true, force: true });
  }
  // Vector drawing per page: paths outside the glyph definitions (cairo SVG).
  const svgPath = join(tmp, "doc.svg");
  run("pdftocairo", ["-svg", path, svgPath]);
  const svg = readFileSync(svgPath, "utf8");
  rmSync(svgPath);
  p.vectorPages = [];
  const parts = svg.split(/<page>/).slice(1);
  parts.forEach((pg, i) => {
    const body = pg.replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/<clipPath[\s\S]*?<\/clipPath>/g, "");
    let paths = 0, mass = 0;
    for (const m of body.matchAll(/<path\b[^>]*\bd="([^"]*)"/g)) { const segs = (m[1].match(/[MLCQZ]/gi) ?? []).length; if (segs > 5) { paths++; mass += segs; } }
    if (paths >= 6 || mass >= 150) p.vectorPages.push({ page: i + 1, paths, mass });
  });
  p.vectorMass = p.vectorPages.reduce((s, x) => s + x.mass, 0);
  p.tables = p.captions.filter((c) => c.key.startsWith("table")).length;
  p.equations = p.eqLabels.size;
  return { ...p, format: "pdf", pages, unitName: "page" };
}

// ------------------------------------------------------------------ DOCX / EPUB

const xmlText = (s) => s.replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&");
function unzipTo(path, tmp) { const d = mkdtempSync(join(tmp, "zip-")); spawnSync("unzip", ["-qq", "-o", path, "-d", d], { stdio: "ignore" }); return d; }
/** Groups paragraphs into units of about 400 words, so lost passages can be located. */
function chunk(paras) {
  const units = []; let cur = { unit: 1, lines: [] }, n = 0;
  for (const p of paras) { cur.lines.push(p); n += p.text.split(/\s+/).length + (isCJK(p.text) ? p.text.length / 2 : 0); if (n >= 400) { units.push(cur); cur = { unit: units.length + 1, lines: [] }; n = 0; } }
  if (cur.lines.length) units.push(cur);
  return units;
}
function rasterHashes(files, tmp) {
  const out = [];
  for (const f of files) { if (!/\.(png|jpe?g|gif|tiff?|bmp)$/i.test(f) || statSync(f).size < 2000) continue; const h = hashImage(f, tmp); if (h) out.push({ page: basename(f), hash: h }); }
  return out;
}

function profileDocx(path, tmp) {
  const d = unzipTo(path, tmp);
  const xml = readFileSync(join(d, "word/document.xml"), "utf8");
  const styles = existsSync(join(d, "word/styles.xml")) ? readFileSync(join(d, "word/styles.xml"), "utf8") : "";
  const headingStyles = new Set([...styles.matchAll(/<w:style\b[^>]*w:styleId="([^"]+)"[\s\S]*?<\/w:style>/g)].filter((m) => /<w:name w:val="(heading|title|見出し)[^"]*"|<w:outlineLvl /i.test(m[0])).map((m) => m[1]));
  const paras = [];
  let inToc = false;
  for (const m of xml.matchAll(/<w:p\b[\s\S]*?<\/w:p>/g)) {
    const text = [...m[0].replace(/<w:(?:br|tab|cr)\b[^>]*\/>/g, "<w:t> </w:t>").matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)].map((x) => xmlText(x[1])).join("");
    if (!text.trim()) continue;
    const style = m[0].match(/<w:pStyle w:val="([^"]+)"/)?.[1] ?? "";
    const heading = headingStyles.has(style) || /^(heading|title|見出し)/i.test(style) || /<w:outlineLvl /.test(m[0]) || (text.length < 120 && !NOT_HEADING.test(norm(text)) && (NUMHEAD.test(norm(text)) || REFHEAD.test(norm(text)) || APPENDIX.test(norm(text))) && !/[.,;]$/.test(text.trim()));
    if (/^(contents|table of contents|目次)$/i.test(norm(text))) { inToc = true; paras.push({ text, heading: false }); continue; }
    const tocStyle = /^(toc|contents|目次)/i.test(style);
    if (inToc && !tocStyle && heading && !/\d{1,4}\s*$/.test(text)) inToc = false;
    if (tocStyle || (inToc && /\d{1,4}\s*$/.test(text))) { paras.push({ text, heading: false, toc: true }); continue; }
    paras.push({ text, heading, strong: headingStyles.has(style) || /^(heading|title|見出し)/i.test(style) });
  }
  const p = textFeatures(chunk(paras));
  const rels = existsSync(join(d, "word/_rels/document.xml.rels")) ? readFileSync(join(d, "word/_rels/document.xml.rels"), "utf8") : "";
  const relMap = new Map([...rels.matchAll(/<Relationship\b[^>]*Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map((m) => [m[1], m[2]]));
  const used = [...xml.matchAll(/r:(?:embed|id)="([^"]+)"/g)].map((m) => relMap.get(m[1])).filter(Boolean).map((t) => join(d, "word", t));
  const media = [...new Set(used)].filter((f) => existsSync(f));
  const uses = new Map();
  for (const m of xml.matchAll(/<a:blip\b[^>]*r:embed="([^"]+)"[\s\S]*?<\/pic:blipFill>/g)) {
    const f = relMap.get(m[1]) && join(d, "word", relMap.get(m[1]));
    const c = m[0].match(/<a:srcRect\b([^>]*)\/>/)?.[1];
    const crop = c ? ["l", "t", "r", "b"].map((k) => +(c.match(new RegExp(`\\b${k}="(-?\\d+)"`))?.[1] ?? 0)) : null;
    if (f) uses.set(`${f}|${crop}`, { f, crop });
  }
  p.rasterFigures = [];
  for (const { f, crop } of uses.values()) { if (!existsSync(f) || !/\.(png|jpe?g|gif|tiff?|bmp)$/i.test(f) || statSync(f).size < 2000) continue; const h = hashImage(f, tmp, crop); if (h) p.rasterFigures.push({ page: basename(f), hash: h }); }
  p.smallRasters = 0;
  p.vectorObjects = (xml.match(/<c:chart\b|<wps:wsp\b|<wpg:wgp\b|<dgm:relIds\b|<v:shape\b(?![^>]*>\s*<v:imagedata)/g) ?? []).length + media.filter((f) => /\.(emf|wmf|svg)$/i.test(f)).length;
  p.vectorPages = []; p.vectorMass = 0;
  p.tables = (xml.match(/<w:tbl>/g) ?? []).length;
  p.equations = (xml.match(/<m:oMath[\s>]/g) ?? []).length;
  rmSync(d, { recursive: true, force: true });
  return { ...p, format: "docx", pages: null, unitName: "section" };
}

function profileEpub(path, tmp) {
  const d = unzipTo(path, tmp);
  const container = readFileSync(join(d, "META-INF/container.xml"), "utf8");
  const opfPath = join(d, container.match(/full-path="([^"]+)"/)[1]);
  const opf = readFileSync(opfPath, "utf8");
  const items = new Map([...opf.matchAll(/<item\b[^>]*>/g)].map((m) => [m[0].match(/id="([^"]+)"/)?.[1], m[0].match(/href="([^"]+)"/)?.[1]]));
  const spine = [...opf.matchAll(/<itemref\b[^>]*idref="([^"]+)"/g)].map((m) => join(dirname(opfPath), decodeURIComponent(items.get(m[1]) ?? "")));
  const paras = [], imgs = [];
  let tables = 0, equations = 0, vector = 0;
  for (const f of spine) {
    if (!existsSync(f) || statSync(f).isDirectory()) continue;
    const h = readFileSync(f, "utf8");
    if (/epub:type="(toc|landmarks)"|<nav\b/.test(h) && !/<p\b/.test(h)) continue;
    tables += (h.match(/<table\b/g) ?? []).length;
    equations += (h.match(/<(m:)?math\b/g) ?? []).length;
    vector += (h.match(/<svg\b(?![\s\S]{0,400}<image\b)/g) ?? []).length;
    for (const m of h.matchAll(/<img\b[^>]*src="([^"]+)"/g)) { const s = join(dirname(f), decodeURIComponent(m[1])); if (/\.svg$/i.test(s)) vector++; else imgs.push(s); }
    for (const m of h.matchAll(/<(h[1-6]|p|li|figcaption|caption|td|th|div)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
      const text = xmlText(m[2]); if (!text.trim()) continue;
      paras.push({ text, heading: /^h[1-6]$/.test(m[1]) || (text.length < 120 && REFHEAD.test(norm(text))), strong: /^h[1-6]$/.test(m[1]) });
    }
  }
  const p = textFeatures(chunk(paras));
  p.rasterFigures = rasterHashes([...new Set(imgs)].filter((f) => existsSync(f) && !/cover/i.test(basename(f))), tmp);
  p.smallRasters = 0; p.vectorObjects = vector; p.vectorPages = []; p.vectorMass = 0; p.tables = tables; p.equations = equations;
  rmSync(d, { recursive: true, force: true });
  return { ...p, format: "epub", pages: null, unitName: "section" };
}

export function profile(path) {
  const tmp = mkdtempSync(join(tmpdir(), "pa-integrity-"));
  try {
    const f = fmtOf(path);
    const p = f === "pdf" ? profilePdf(path, tmp) : f === "docx" ? profileDocx(path, tmp) : f === "epub" ? profileEpub(path, tmp) : null;
    if (!p) throw new Error(`unsupported format: ${path}`);
    return { file: basename(path), bytes: statSync(path).size, ...p };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

// ------------------------------------------------------------------ comparison

const near = (key, keys) => keys.has(key) || [...keys].some((k) => k.length > 8 && key.length > 8 && (k.includes(key) || key.includes(k)));
/** What `cand` lost relative to `old`. Each finding: {kind, detail, items[]}. */
export function compare(old, cand) {
  const f = [];
  const add = (kind, detail, items = []) => f.push({ kind, detail, items: items.slice(0, 12), more: Math.max(0, items.length - 12) });
  // Text: share of the earlier manuscript found in the candidate, and the passages that are not.
  const inCand = (sh) => (sh.length ? sh.filter((h) => cand.all.has(h)).length / sh.length : 1);
  const contained = inCand([...old.all]);
  // A passage counts as lost when its long word sequences are absent and its short ones too (tables and
  // multi-column text are read in a different order across formats, which breaks only the long sequences).
  const short = (sh) => (sh.length ? sh.filter((h) => cand.short.has(h)).length / sh.length : 1);
  const lost = old.unitShingles.filter((u) => u.sh.length >= 80 && inCand(u.sh) < 0.5 && short(u.sh3) < 0.85);
  if (contained < 0.97 || lost.length) add("text", `${(contained * 100).toFixed(1)}% of the earlier text is in the candidate; ${lost.length} ${old.unitName}(s) largely absent`, lost.map((u) => `${old.unitName} ${u.unit} (${(inCand(u.sh) * 100).toFixed(0)}%): ${u.first}`));
  const candHead = new Set(cand.headings.map((h) => h.key));
  const lostHead = old.headings.filter((h) => !near(h.key, candHead) && !occurs(cand, h.key) && !occurs(cand, h.text));
  if (lostHead.length) add("headings", `${lostHead.length} of ${old.headings.length} headings (chapters, sections, contents) not found`, lostHead.map((h) => `${old.unitName} ${h.unit}: ${h.text}`));
  const candApp = new Set(cand.appendices.map((a) => a.key));
  const lostApp = old.appendices.filter((a) => !near(a.key, candApp) && !occurs(cand, a.key) && !occurs(cand, a.text));
  if (lostApp.length) add("appendices", `${lostApp.length} appendix heading(s) not found`, lostApp.map((a) => a.text));
  if (old.toc && !cand.toc && old.format === cand.format) add("contents", "the earlier manuscript has a table of contents; the candidate has none");
  const candToc = new Set(cand.tocEntries);
  const lostToc = [...new Set(old.tocEntries)].filter((e) => !candToc.has(e) && !occurs(cand, e));
  if (lostToc.length) add("contents", `${lostToc.length} of ${old.tocEntries.length} table-of-contents entries not found in the candidate`, lostToc);
  const candCap = new Set(cand.captions.map((c) => c.key));
  // A caption reworded under the same label is not a loss unless the candidate has fewer figures or tables of that kind.
  const kindCount = (p, k) => new Set(p.captions.filter((c) => c.key.startsWith(k)).map((c) => c.label.toLowerCase())).size;
  const candLabels = new Set(cand.captions.map((c) => c.label.toLowerCase()));
  const lostCap = [...new Map(old.captions.map((c) => [c.key, c])).values()].filter((c) => !near(c.key, candCap) && !occurs(cand, c.key.split("|")[1]) && (!candLabels.has(c.label.toLowerCase()) || kindCount(cand, c.key.split("|")[0]) < kindCount(old, c.key.split("|")[0])));
  if (lostCap.length) add("captions", `${lostCap.length} figure/table caption(s) not found`, lostCap.map((c) => `${old.unitName} ${c.unit}: ${c.text}`));
  if (old.format === cand.format) {
    if (old.equations > 0 && cand.equations < old.equations * 0.95) add("equations", `equations ${old.equations} → ${cand.equations}`);
    if (old.smallRasters > 10 && cand.smallRasters < old.smallRasters * 0.9) add("equation-images", `small images (equations, symbols) ${old.smallRasters} → ${cand.smallRasters}`);
    if (old.tables > 0 && cand.tables < old.tables) add("tables", `tables ${old.tables} → ${cand.tables}`);
    if ((old.vectorObjects ?? 0) > 0 && (cand.vectorObjects ?? 0) < old.vectorObjects) add("vector", `vector figures (charts, drawings, SVG) ${old.vectorObjects} → ${cand.vectorObjects ?? 0}`);
  } else {
    const lostEq = [...old.eqLabels].filter((l) => !cand.eqLabels.has(l));
    if (old.eqLabels.size > 3 && lostEq.length > old.eqLabels.size * 0.05) add("equations", `${lostEq.length} numbered equation(s) not found`, lostEq.map((l) => `(${l})`));
  }
  // Raster: every figure-size picture of the earlier manuscript must have a visually matching picture in the candidate.
  // One-to-one, closest pairs first, so that two similar charts cannot both claim the same picture.
  const pairs = [];
  old.rasterFigures.forEach((a, i) => cand.rasterFigures.forEach((b, j) => { const d = hamming(a.hash, b.hash); if (d <= SAME_IMAGE) pairs.push([d, i, j]); }));
  const usedO = new Set(), usedC = new Set();
  for (const [, i, j] of pairs.sort((x, y) => x[0] - y[0])) if (!usedO.has(i) && !usedC.has(j)) { usedO.add(i); usedC.add(j); }
  const lostImg = old.rasterFigures.filter((_, i) => !usedO.has(i));
  if (lostImg.length) add("raster", `${lostImg.length} of ${old.rasterFigures.length} raster figure(s) have no visual match in the candidate`, lostImg.map((a) => `${old.unitName} ${a.page}${a.w ? ` (${a.w}×${a.h})` : ""}`));
  // Vector (PDF): each drawing page of the earlier manuscript, matched by text to the candidate's pages.
  if (old.format === "pdf" && cand.format === "pdf" && old.vectorPages.length) {
    const candPage = (u) => { let best = null, bs = 0; const s = new Set(u.sh); for (const c of cand.unitShingles) { const n = c.sh.filter((h) => s.has(h)).length / Math.max(1, s.size); if (n > bs) { bs = n; best = c.unit; } } return bs >= 0.3 ? best : null; };
    const lostVec = [];
    for (const v of old.vectorPages) {
      const u = old.unitShingles[v.page - 1];
      const at = u && u.sh.length >= 20 ? candPage(u) : null;
      const window = at ? cand.vectorPages.filter((c) => Math.abs(c.page - at) <= 1) : cand.vectorPages;
      const m = window.reduce((s, c) => s + c.mass, 0);
      if (m < v.mass * 0.5) lostVec.push(`page ${v.page} (${v.paths} paths)${at ? ` → candidate page ${at}: ${m ? "less drawing" : "no drawing"}` : ": its text was not found"}`);
    }
    if (lostVec.length) add("vector", `${lostVec.length} of ${old.vectorPages.length} vector drawing page(s) without a matching drawing (vector total ${old.vectorMass} → ${cand.vectorMass})`, lostVec);
  }
  // An entry counts as present when the candidate has it in its list, or has the surname followed by the year.
  const lostRef = [...old.refs].filter((r) => { if (cand.refs.has(r)) return false; const [a, y] = r.split(" "); return !new RegExp(`${flatten(a).replace(/ /g, "")}.{0,120}${y.replace(/\W/g, "")}`).test(cand.flat); });
  if (lostRef.length) add("references", `${lostRef.length} of ${old.refs.size} reference entries not found`, lostRef);
  const lostNum = [...old.numbers].filter((n) => !cand.numbers.has(n));
  if (lostNum.length > Math.max(5, old.numbers.size * 0.05)) add("results", `${lostNum.length} of ${old.numbers.size} reported figures (decimals, percentages, test statistics) not found`, lostNum);
  return f;
}

export const summary = (p) => `${p.file}: ${p.format.toUpperCase()}${p.pages ? ` ${p.pages} pp.` : ""}, ${p.words} words, ${p.headings.length} headings, ${p.appendices.length} appendices, ${p.captions.length} captions, ${p.equations} equations${p.smallRasters ? ` (+${p.smallRasters} small images)` : ""}, ${p.tables} tables, ${p.rasterFigures.length} raster figures, ${p.format === "pdf" ? `${p.vectorPages.length} vector drawing pages` : `${p.vectorObjects} vector objects`}, ${p.refs.size} references, ${p.numbers.size} reported figures`;

/** What the manuscript itself refers to but does not contain (figures, tables, appendices, numbered equations). */
export function dangling(p) {
  const kinds = new Set([...p.defs].map((d) => d.split("|")[0]));
  if (p.captions.length) { kinds.add("figure"); kinds.add("table"); }
  // Only kinds the manuscript numbers at all: a work with no numbered equations cannot lose one.
  const miss = [...p.mentions].filter(([id]) => !p.defs.has(id) && (kinds.has(id.split("|")[0]) || id.startsWith("appendix|")));
  // Appendices are often headed "Appendix A" in running heads only; accept any occurrence as a heading-like line.
  return miss.filter(([id]) => !(id.startsWith("appendix|") && occurs(p, `appendix ${id.split("|")[1]}`) && p.appendices.some((a) => flatten(a.text).startsWith(flatten(`appendix ${id.split("|")[1]}`)))));
}

/** Candidate against every earlier manuscript. Returns {candidate, against: [{file, findings}], dangling}. */
export function check(candPath, oldPaths, log = () => {}) {
  const cand = profile(candPath);
  log(`  candidate  ${summary(cand)}`);
  const dl = dangling(cand);
  if (dl.length) { log(`    ✗ cross-references to content the candidate does not contain: ${dl.length}`); for (const [id, at] of dl.slice(0, 12)) log(`        · ${id.replace("|", " ")} (${cand.unitName} ${at})`); }
  const against = [];
  for (const o of oldPaths) {
    const old = profile(o);
    log(`  earlier    ${summary(old)}`);
    const findings = compare(old, cand);
    against.push({ file: basename(o), findings });
    for (const x of findings) { log(`    ✗ ${x.kind}: ${x.detail}`); for (const i of x.items) log(`        · ${i}`); if (x.more) log(`        · … ${x.more} more`); }
    if (!findings.length) log(`    ✓ nothing of ${basename(o)} is missing`);
  }
  return { candidate: basename(candPath), against, dangling: dl.map(([id, at]) => `${id.replace("|", " ")} — ${at}`) };
}

/** Renders pages to PNG for visual inspection (pdftoppm, 60 dpi). */
export function render(path, pages, dir) {
  for (const p of pages) spawnSync("pdftoppm", ["-f", String(p), "-l", String(p), "-r", "60", "-png", path, join(dir, `${basename(path, ".pdf")}-${p}`)], { stdio: "ignore" });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const argv = process.argv.slice(2);
  const opt = (n) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv.splice(i, 2)[1] : undefined; };
  const cmd = argv.shift();
  if (cmd === "profile") {
    const p = profile(resolve(argv[0]));
    console.log(summary(p));
    if (argv.includes("--json")) console.log(JSON.stringify({ ...p, all: undefined, short: undefined, unitShingles: undefined, flat: undefined, running: undefined, mentions: [...p.mentions], defs: [...p.defs], refs: [...p.refs], numbers: [...p.numbers], eqLabels: [...p.eqLabels] }, null, 1));
  } else if (cmd === "compare") {
    const cand = opt("new"), rdir = opt("render");
    if (!cand || !argv.length) { console.error("compare --new <candidate> <earlier> [<earlier>…]"); process.exit(2); }
    const r = check(resolve(cand), argv.map((a) => resolve(a)), console.log);
    if (rdir && fmtOf(cand) === "pdf") {
      for (const a of r.against) for (const x of a.findings.filter((x) => x.kind === "vector" || x.kind === "raster")) for (const i of x.items) { const m = i.match(/candidate page (\d+)/); if (m) render(resolve(cand), [+m[1]], rdir); }
    }
    process.exitCode = r.against.some((a) => a.findings.length) || r.dangling.length ? 1 : 0;
  } else console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
}
