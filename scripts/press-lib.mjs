/**
 * P/A Press — pure functions of the publishing pipeline (no file writes), shared by scripts/press.mjs and the tests.
 */
import { createHash } from "node:crypto";

export const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
export const norm = (s) => (s ?? "").toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
export const fullTitle = (t, sub) => (sub ? `${t}: ${sub}` : t);

export const AUDIT_CHECKS = ["comprehensive", "regression", "systemCoherence", "connection", "references", "thirdPartyRights"];
export const AUDIT_LABELS = {
  comprehensive: "総合監査 / Comprehensive audit",
  regression: "後退監査 / Regression audit",
  systemCoherence: "過去理論総合理論体系整合性監査 / Coherence with the prior theoretical system",
  connection: "接続監査 / Connection audit",
  references: "参考文献整合性監査 / Reference integrity audit",
  thirdPartyRights: "第三者著作権監査 / Third-party rights audit",
};

/** PDF Info dictionary values that are not a real title. */
const JUNK_TITLE = /^(untitled|microsoft word|document\d*|.*\.(docx?|pdf|tex|md)|\s*)$/i;

/**
 * Metadata from the text of a paper (pdftotext output of its first pages) and its PDF Info dictionary.
 * Every field records where it came from; a field that cannot be found is null and listed in `missing`.
 * Nothing is guessed: no date, author or keyword is ever supplied from outside the document.
 */
export function extractMetadata(text, info = {}) {
  const lines = text.replace(/\r/g, "").replace(/\f/g, "\n").split("\n").map((l) => l.replace(/\s+/g, " ").trim());
  const out = { title: null, subtitle: null, authors: [], abstract: null, keywords: [], date: null, sources: {}, missing: [] };

  // Title: the PDF's own Title field when it is real, else the first block of text on page 1.
  const firstBlock = [];
  for (const l of lines) {
    if (!l) { if (firstBlock.length) break; continue; }
    if (/^(abstract|keywords?|contents|table of contents)\b/i.test(l)) break;
    firstBlock.push(l);
    if (firstBlock.length >= 4) break;
  }
  const fm = info.layout ? frontMatter(info.layout, info.knownAuthors) : null;
  if (fm?.title) {
    out.title = fm.title;
    out.subtitle = fm.subtitle;
    out.sources.title = "first-page layout (largest type)";
    if (fm.subtitle) out.sources.subtitle = "first-page layout (type below the title)";
    if (fm.authors.length) { out.authors = fm.authors; out.sources.authors = "first-page layout (author line)"; }
  } else if (info.Title && !JUNK_TITLE.test(info.Title.trim())) {
    const t = info.Title.trim();
    const m = t.match(/^(.+?)[:—–]\s+(.+)$/);
    out.title = m ? m[1].trim() : t;
    out.subtitle = m ? m[2].trim() : null;
    out.sources.title = "pdf-info";
  } else if (firstBlock.length) {
    const t = firstBlock[0];
    const m = t.match(/^(.+?):\s+(.+)$/);
    out.title = m ? m[1] : t;
    out.subtitle = m ? m[2] : firstBlock[1] && !/^by\b/i.test(firstBlock[1]) && !looksLikeAuthor(firstBlock[1]) ? firstBlock[1] : null;
    out.sources.title = "first-page-text";
  }

  // Authors: the PDF Author field, else an author-looking line of the first block ("by …" or a short name line).
  if (out.authors.length) {
    // from the layout
  } else if (info.Author && info.Author.trim()) {
    out.authors = splitAuthors(info.Author);
    out.sources.authors = "pdf-info";
  } else {
    const line = firstBlock.slice(1).find((l) => /^by\s+/i.test(l) || looksLikeAuthor(l));
    if (line) { out.authors = splitAuthors(line.replace(/^by\s+/i, "")); out.sources.authors = "first-page-text"; }
  }

  // Abstract: the paragraph(s) after an "Abstract" heading, up to keywords or the first numbered section.
  const isHead = (l) => /^(abstract\b|要旨|概要|要約|アブストラクト)[\s.:：—-]*/i.test(l) && !/\.{4,}|…{2,}/.test(l) && l.length < 400;
  const ai = lines.findIndex((l, i) => isHead(l) && !/\.{4,}/.test(lines[i + 1] ?? ""));
  if (ai >= 0) {
    const first = lines[ai].replace(/^(abstract\b|要旨|概要|要約|アブストラクト)[\s.:：—-]*/i, "");
    const body = first ? [first] : [];
    for (const l of lines.slice(ai + 1)) {
      if (/^(keywords?\b|key words|index terms|キーワード)/i.test(l) || /^(1\.?|i\.)\s+[A-Z]/.test(l) || /^(introduction|はじめに|序論|1\s*\.?\s*はじめに)$/i.test(l)) break;
      if (body.length > 80) break;
      body.push(l);
    }
    const cjk = /[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/;
    const abs = body.join("\n").replace(/\n{2,}/g, "\n\n").replace(/([^\n])\n(?!\n)(.)/g, (_, a, b) => (cjk.test(a) || cjk.test(b) ? a + b : `${a} ${b}`)).trim();
    if (abs.length >= 40) { out.abstract = abs; out.sources.abstract = "abstract-section"; }
  }

  // Keywords: a "Keywords:" line (separated by ; or ,), possibly continued on the next line.
  const ki = lines.findIndex((l) => /^(keywords?|key words|index terms|キーワード)\s*[:：—-]/i.test(l));
  if (ki >= 0) {
    let k = lines[ki].replace(/^(keywords?|key words|index terms|キーワード)\s*[:：—-]\s*/i, "");
    for (let n = ki + 1; n < lines.length && n < ki + 6; n++) {
      const l = lines[n];
      if (!l || /^(1\.?|i\.)\s|^(introduction|contents|jel|msc|acm)\b/i.test(l) || /^\p{L}[\p{L} ]{0,30}[:：]\s/u.test(l)) break;
      k += (/-$/.test(k) ? "" : " ") + l;
    }
    out.keywords = k.split(/[;,·、；，]/).map((x) => x.trim().replace(/\.$/, "")).filter((x) => x && x.length < 80);
    if (out.keywords.length) out.sources.keywords = "keywords-line";
  }

  // A date printed on the first page (ISO or "3 November 2026" / "November 3, 2026"). Not the publication date.
  const months = "January|February|March|April|May|June|July|August|September|October|November|December";
  for (const l of lines.slice(0, 40)) {
    const iso = l.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
    const dmy = l.match(new RegExp(`\\b(\\d{1,2}) (${months}) (20\\d{2})\\b`));
    const mdy = l.match(new RegExp(`\\b(${months}) (\\d{1,2}),? (20\\d{2})\\b`));
    const mi = (m) => String(months.split("|").indexOf(m) + 1).padStart(2, "0");
    const d = iso ? `${iso[1]}-${iso[2]}-${iso[3]}` : dmy ? `${dmy[3]}-${mi(dmy[2])}-${dmy[1].padStart(2, "0")}` : mdy ? `${mdy[3]}-${mi(mdy[1])}-${mdy[2].padStart(2, "0")}` : null;
    if (d) { out.date = d; out.sources.date = "first-page-text (date printed on the document; not the publication date)"; break; }
  }

  for (const k of ["title", "authors", "abstract", "keywords"]) if (!out[k] || (Array.isArray(out[k]) && !out[k].length)) out.missing.push(k);
  return out;
}

const NAME = /^\p{Lu}[\p{L}'’.-]+(?:\s+\p{Lu}[\p{L}'’.-]*){1,3}$/u;
const NOT_PERSON = /\b(institute|university|universit|laborator|lab|college|school|press|research|paper|study|centre|center|department|program|programme)\b/i;
const DATE_LINE = /^(\d{1,2}\s+)?(January|February|March|April|May|June|July|August|September|October|November|December)(\s+\d{1,2},?)?\s+\d{4}$|^\d{4}$|^\d{4}-\d{2}(-\d{2})?$|^\d{4}\s*年(\s*\d{1,2}\s*月(\s*\d{1,2}\s*日)?)?$/i;

/** People named on an author line ("A B | Institute | date", "A B • Institute", "A B, C D and E F"); [] if it is not one. */
export function authorLine(l) {
  const parts = l.split(/\s*[|•·｜]\s*/).flatMap((x) => x.split(/\s*(?:,|;|\band\b|&)\s*/)).map((x) => x.trim()).filter(Boolean);
  const names = parts.filter((x) => NAME.test(x) && !NOT_PERSON.test(x) && !DATE_LINE.test(x) && !/\d/.test(x));
  const rest = parts.filter((x) => !names.includes(x) && !NOT_PERSON.test(x) && !DATE_LINE.test(x));
  return names.length && !rest.length ? names : [];
}

/**
 * Title, subtitle and authors from the first page's lines with their type size ([{ text, h }], up to "Abstract").
 * Title = the first run of lines in the largest type; anything above it is a running header. Subtitle = the lines after it
 * up to the author line (a change of type size inside the subtitle becomes " — "). Nothing is filled in if absent.
 */
export function frontMatter(lines, knownAuthors = []) {
  const ls = [];
  for (const l of lines) {
    if (/^(abstract|summary|keywords?|contents|table of contents|introduction|1\.?\s)\b|^(要旨|概要|要約|アブストラクト|目次)/i.test(l.text)) break;
    if (l.text.trim()) ls.push({ text: l.text.replace(/\s+/g, " ").trim(), h: l.h });
  }
  if (!ls.length) return null;
  const known = knownAuthors.filter((a) => a && a.length > 3);
  const max = Math.max(...ls.map((l) => l.h));
  let i = ls.findIndex((l) => l.h >= max * 0.95);
  const title = [];
  while (i < ls.length && ls[i].h >= max * 0.95) title.push(ls[i++].text);
  const sub = [];
  let authors = [];
  let prev = null;
  const knownIn = (t) => known.filter((a) => t.toLowerCase().includes(a.toLowerCase()));
  const header = ls.slice(0, Math.max(0, i - title.length));
  const sameSize = (x, y) => Math.abs(x - y) <= Math.max(0.5, y * 0.03);
  let lastText = ls.length - 1;
  while (lastText > i && DATE_LINE.test(ls[lastText].text)) lastText--;
  for (; i < ls.length; i++) {
    const l = ls[i];
    const hasSep = /[|•·｜]/.test(l.text);
    const knownHere = knownIn(l.text);
    if (knownHere.length) { authors = knownHere; break; }
    if (DATE_LINE.test(l.text)) continue;
    const continues = prev && (/[,:;\-–—(]$|\b(and|of|the|in|for|on|to|with|from|a|an)$/i.test(prev.text) || sameSize(l.h, prev.h));
    const a = authorLine(l.text);
    // A by-line: names on a separated line, or a line of names that is the last line of the title block and does not continue the subtitle.
    if (a.length && (hasSep || (i === lastText && !continues))) { authors = a; break; }
    if (hasSep) break; // a separated line of dates or affiliations ends the title block
    const glue = !sub.length ? "" : prev && !sameSize(l.h, prev.h) ? " — " : /-$/.test(prev.text) ? "" : " ";
    sub.push(glue + l.text);
    prev = l;
  }
  const joinTitle = (xs) => xs.reduce((acc, x) => (!acc ? x : /-$/.test(acc) ? acc + x : `${acc} ${x}`), "").replace(/\s+/g, " ").trim();
  if (!authors.length) authors = header.flatMap((l) => knownIn(l.text).map((k) => known.find((x) => x === k)));
  return { title: joinTitle(title) || null, subtitle: sub.join("").replace(/\s+/g, " ").trim() || null, authors: [...new Set(authors)] };
}

function looksLikeAuthor(l) {
  return /^[A-Z][a-z]+(?:[ -][A-Z][a-z.]+){1,3}(?:\s*(?:,|and|&)\s*[A-Z][a-z]+(?:[ -][A-Z][a-z.]+){1,3})*$/.test(l) && l.length < 80;
}
function splitAuthors(s) {
  return s.split(/\s*(?:;|,|\band\b|&)\s*/).map((x) => x.trim()).filter(Boolean);
}

/**
 * How a new PDF relates to what is already published.
 *   duplicate     the same file (SHA-256) is already published — refuse
 *   new-version   same title as a site paper — publish as its next version
 *   catalog-work  same title as a work deposited elsewhere — needs a decision (never published as a new work silently)
 *   new-work      nothing matches
 */
export function matchExisting({ sha, title, subtitle, updates }, { sitePapers, catalogRecords, publishedHashes }) {
  const dup = publishedHashes.get(sha);
  if (dup) return { kind: "duplicate", target: dup, reason: `the same file is already published (${dup})` };
  if (updates) {
    const p = sitePapers.find((x) => x.id === updates);
    const c = !p && catalogRecords.find((x) => x.id === updates);
    if (c) return { kind: "catalog-work", target: c.id, decision: "edition", reason: `requested as a new edition of catalog record ${c.id}` };
    if (!p) return { kind: "error", target: updates, reason: `no published work ${updates}` };
    return { kind: "new-version", target: p.id, reason: `requested as a new version of ${p.id}` };
  }
  if (!title) return { kind: "new-work", target: null, reason: "no title extracted; cannot match by title" };
  const a = norm(fullTitle(title, subtitle));
  const b = norm(title);
  const sp = sitePapers.find((p) => p.versions.some((v) => norm(fullTitle(v.title, v.subtitle)) === a || norm(v.title) === b));
  if (sp) return { kind: "new-version", target: sp.id, reason: `same title as site paper ${sp.id} (${sp.versions.length} version(s))` };
  const cr = catalogRecords.find((r) => norm(fullTitle(r.title, r.subtitle)) === a || norm(r.title) === b);
  if (cr) return { kind: "catalog-work", target: cr.id, reason: `same title as catalog record ${cr.id} (${cr.publicationDate ?? "undated"})` };
  return { kind: "new-work", target: null, reason: "no published work with this title" };
}

/**
 * The publication gate. A job may be published only when:
 *  - an audit is recorded for exactly this file (SHA-256), every check has a result and none failed,
 *  - the decision is "approved", and an approval for the same SHA-256 exists,
 *  - the metadata has every required field, and the match is not a duplicate or undecided catalog work.
 * Returns the list of reasons it may not be published (empty = may be published).
 */
export function gate({ pdfSha, meta, match, audit, approval }) {
  const why = [];
  if (!audit) why.push("no audit recorded");
  else {
    if (audit.sha256 !== pdfSha) why.push("the audit was recorded for a different file (SHA-256 differs)");
    for (const c of AUDIT_CHECKS) {
      const r = audit.checks?.[c];
      if (!r || r.status === "not-run") why.push(`audit check not run: ${c}`);
      else if (r.status === "fail") why.push(`audit check failed: ${c}`);
      else if (r.status === "not-applicable" && !r.note) why.push(`audit check ${c} marked not applicable without a reason`);
    }
    if (audit.decision !== "approved") why.push(`publication decision is "${audit.decision ?? "none"}"`);
  }
  if (!approval) why.push("not approved for publication");
  else if (approval.sha256 !== pdfSha) why.push("the approval is for a different file (SHA-256 differs)");
  for (const k of ["title", "abstract", "license"]) if (!meta?.[k] || !String(meta[k]).trim()) why.push(`metadata missing: ${k}`);
  if (!meta?.authors?.length) why.push("metadata missing: authors");
  if (!Array.isArray(meta?.keywords)) why.push("metadata: keywords must be a list");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta?.publicationDate ?? "")) why.push("metadata missing: publicationDate (YYYY-MM-DD)");
  if (!match) why.push("not matched against existing works");
  else if (match.kind === "duplicate") why.push(`duplicate: ${match.reason}`);
  else if (match.kind === "catalog-work" && !match.decision) why.push(`${match.reason}: decide whether this is a new work or an edition of it (press.mjs match <job> --as new-work|edition)`);
  else if (match.kind === "error") why.push(match.reason);
  return why;
}

/** Quotation scan for the third-party rights audit (an aid to the auditor, not the audit itself). */
export function longQuotations(text, minWords = 40) {
  const out = [];
  const re = /[“"]([^”"]{20,4000})[”"]/g;
  let m;
  while ((m = re.exec(text))) {
    const words = m[1].trim().split(/\s+/).length;
    if (words >= minWords) out.push({ words, start: m.index, excerpt: m[1].slice(0, 160) });
  }
  return out;
}

/** References section statistics for the reference integrity audit (an aid, not the audit). */
export function referenceStats(text) {
  const idx = text.search(/\n\s*(references|bibliography|works cited)\s*\n/i);
  const refs = idx >= 0 ? text.slice(idx) : "";
  const dois = [...refs.matchAll(/\b10\.\d{4,9}\/[^\s"<>]+/g)].map((m) => m[0].replace(/[.,;)]+$/, ""));
  const entries = refs.split("\n").filter((l) => /^\s*(\[\d+\]|\d+\.|[A-Z][A-Za-z'’-]+,\s+[A-Z])/.test(l)).length;
  return { hasReferences: idx >= 0, entries, dois: [...new Set(dois)] };
}

/** meta.txt (the format of docs/PUBLISHING.md): "Field: value" lines, a blank line, then the abstract. Only what the author wrote. */
export function parseMetaTxt(text) {
  const [head, ...rest] = text.replace(/\r/g, "").split(/\n\s*\n/);
  const f = {};
  for (const line of head.split("\n")) {
    const m = line.match(/^\s*([A-Za-z]+)\s*:\s*(.*)$/);
    if (m) f[m[1].toLowerCase()] = m[2].trim();
  }
  const list = (v) => (v ? v.split(";").map((x) => x.trim()).filter(Boolean) : []);
  const abstract = rest.join("\n\n").trim();
  return {
    title: f.title || null,
    subtitle: f.subtitle || null,
    authors: list(f.authors ?? f.author),
    abstract: abstract || null,
    keywords: list(f.keywords),
    license: f.license ?? f.licence ?? null,
    publicationDate: f.date ?? f.publicationdate ?? null,
    note: f.note ?? null,
    updates: f.updates || null,
  };
}

// ------------------------------------------------------------------ works, editions, formats

export const FORMATS = {
  pdf: { role: "text", label: "PDF" },
  epub: { role: "text", label: "EPUB" },
  docx: { role: "text", label: "DOCX" },
  txt: { role: "text", label: "TXT" },
  html: { role: "text", label: "HTML" },
  md: { role: "text", label: "Markdown" },
  jpg: { role: "cover", label: "Cover (JPEG)" },
  jpeg: { role: "cover", label: "Cover (JPEG)" },
  png: { role: "cover", label: "Cover (PNG)" },
  webp: { role: "cover", label: "Cover (WebP)" },
  zip: { role: "code", label: "Code / materials (ZIP)" },
  csv: { role: "data", label: "Dataset (CSV)" },
  json: { role: "data", label: "Dataset (JSON)" },
  parquet: { role: "data", label: "Dataset (Parquet)" },
};
export const formatOf = (name) => (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();

/** Version markers in a file name, removed to find files that belong to one submission ("Title_R7_FINAL(1).pdf" → "title"). */
export function stemOf(name) {
  return norm(
    name
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/\(\d+\)/g, " ")
      .replace(/[_ -](final|publication|published|kdp|interior|kindle|epub|cover|validated|complete|definitive|revised|audited|en|ja|\d{4}-\d{2}-\d{2}|v\d+(\.\d+)*|r\d+)\b/gi, " ")
  );
}

/** Language of a text by script: "ja" when Japanese characters dominate, "en" when Latin letters do; null if unclear. */
export function languageOf(text) {
  const s = (text ?? "").slice(0, 20000);
  const ja = (s.match(/[぀-ヿ一-鿿]/g) ?? []).length;
  const la = (s.match(/[A-Za-z]/g) ?? []).length;
  if (ja + la < 200) return null;
  return ja > la * 0.3 ? "ja" : "en";
}

/** Version label and date printed in a manuscript (first pages): "R7", "Version 3", "v2.1", "Edition 2", and a date. Nothing is inferred. */
export function versionOf(text, name = "") {
  const head = (text ?? "").slice(0, 6000);
  const rev = head.match(/\b(?:Version|Revision|Edition|Rev\.?)\s*([0-9]+(?:\.[0-9]+)*)\b/i) ?? head.match(/\b[Rr]([0-9]{1,3})\b/) ?? name.match(/[_ -][Rr]([0-9]{1,3})\b/) ?? name.match(/[_ -][Vv]([0-9]+(?:\.[0-9]+)*)\b/);
  const months = "January|February|March|April|May|June|July|August|September|October|November|December";
  const mi = (m) => String(months.split("|").indexOf(m) + 1).padStart(2, "0");
  let date = null;
  const iso = head.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/) ?? name.match(/(20\d{2})-(\d{2})-(\d{2})/);
  const dmy = head.match(new RegExp(`\\b(\\d{1,2}) (${months}) (20\\d{2})\\b`));
  const mdy = head.match(new RegExp(`\\b(${months}) (\\d{1,2}),? (20\\d{2})\\b`));
  const jp = head.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (iso) date = `${iso[1]}-${iso[2]}-${iso[3]}`;
  else if (dmy) date = `${dmy[3]}-${mi(dmy[2])}-${dmy[1].padStart(2, "0")}`;
  else if (mdy) date = `${mdy[3]}-${mi(mdy[1])}-${mdy[2].padStart(2, "0")}`;
  else if (jp) date = `${jp[1]}-${jp[2].padStart(2, "0")}-${jp[3].padStart(2, "0")}`;
  return { label: rev ? rev[1] : null, date };
}

const tokens = (s) => new Set(norm(s).split(" ").filter((w) => w.length > 2));
/** Overlap of title words (Jaccard), 0–1. */
export function titleSimilarity(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const w of A) if (B.has(w)) n++;
  return n / (A.size + B.size - n);
}

/**
 * Which existing work a manuscript is, using (in order of strength) the file's SHA-256, an identifier printed in it
 * (PAID, DOI, P/A page URL), the exact title, the title with a changed subtitle, and close titles by the same author
 * in the same language. Returns { kind, target, confidence, basis }:
 *   duplicate   the same file is already published (or archived) — nothing to do
 *   same-work   an existing work (confidence "certain" for identifier/title, "probable" for similar titles → held)
 *   new-work    nothing matches
 * Works: [{ id, paid, doi, conceptDoi, titles: [..], authors: [..], language }]
 */
export function identifyWork({ sha, text, title, subtitle, authors = [], language }, { works, knownHashes }) {
  const dup = knownHashes.get(sha);
  if (dup) return { kind: "duplicate", target: dup.id, confidence: "certain", basis: `same file (SHA-256) as ${dup.label}` };
  const head = (text ?? "").slice(0, 20000);
  const paid = head.match(/PAID[:\s-]*(20\d{2})[:\s-]*(\d{6})/i);
  if (paid) {
    const w = works.find((x) => x.paid === `PAID:${paid[1]}:${paid[2]}`);
    if (w) return { kind: "same-work", target: w.id, confidence: "certain", basis: `identifier ${w.paid} printed in the manuscript` };
  }
  const url = head.match(/painstitute\.io\/(?:en\/)?publications\/([a-z0-9-]+)/i);
  if (url) {
    const w = works.find((x) => x.id === url[1]);
    if (w) return { kind: "same-work", target: w.id, confidence: "certain", basis: `page URL of ${w.id} printed in the manuscript` };
  }
  for (const m of head.matchAll(/\b10\.\d{4,9}\/[^\s"<>]+/g)) {
    const d = m[0].replace(/[.,;)]+$/, "").toLowerCase();
    const w = works.find((x) => [x.doi, x.conceptDoi].filter(Boolean).some((y) => y.toLowerCase() === d));
    if (w) return { kind: "same-work", target: w.id, confidence: "certain", basis: `DOI ${d} of ${w.id} printed in the manuscript` };
  }
  if (!title) return { kind: "new-work", target: null, confidence: "none", basis: "no title or identifier found" };
  const full = norm(fullTitle(title, subtitle));
  const t = norm(title);
  const sameLang = (w) => !language || !w.language || w.language === language;
  const exact = works.filter((w) => sameLang(w) && w.titles.some((x) => norm(x) === full || norm(x) === t || norm(x).startsWith(`${t} `) && t.split(" ").length >= 3));
  if (exact.length === 1) return { kind: "same-work", target: exact[0].id, confidence: "certain", basis: `same title as ${exact[0].id}` };
  if (exact.length > 1) return { kind: "same-work", target: exact.map((w) => w.id), confidence: "ambiguous", basis: `same title as ${exact.length} works: ${exact.map((w) => w.id).join(", ")}` };
  const au = new Set(authors.map(norm));
  const close = works
    .filter((w) => sameLang(w) && (!au.size || !w.authors.length || w.authors.some((a) => au.has(norm(a)))))
    .map((w) => ({ w, s: Math.max(...w.titles.map((x) => titleSimilarity(x, fullTitle(title, subtitle))), ...w.titles.map((x) => titleSimilarity(x, title))) }))
    .filter((x) => x.s >= 0.6)
    .sort((a, b) => b.s - a.s);
  if (close.length) return { kind: "same-work", target: close[0].w.id, confidence: "probable", basis: `title close to ${close[0].w.id} (${Math.round(close[0].s * 100)}% of title words shared); confirm before replacing` };
  const other = works.find((w) => !sameLang(w) && w.titles.some((x) => norm(x) === full || norm(x) === t));
  if (other) return { kind: "new-work", target: null, confidence: "none", basis: `same title as ${other.id} in another language (a translation is a separate work; held)`, translationOf: other.id };
  return { kind: "new-work", target: null, confidence: "none", basis: "no published work matches" };
}

/**
 * Whether a manuscript is newer than the published edition of the same work. "newer" needs evidence printed in the
 * documents (a later date or a higher version label); otherwise "older", "same" or "unknown" (→ held, never replaced).
 */
export function compareEdition(candidate, current) {
  const num = (x) => (x ? x.split(".").map(Number) : null);
  const cmpNum = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) { const d = (a[i] ?? 0) - (b[i] ?? 0); if (d) return Math.sign(d); } return 0; };
  if (candidate.date && current.date && candidate.date !== current.date) return candidate.date > current.date ? "newer" : "older";
  const a = num(candidate.label), b = num(current.label);
  if (a && b) { const c = cmpNum(a, b); return c > 0 ? "newer" : c < 0 ? "older" : "same"; }
  if (candidate.date && current.date) return "same";
  return "unknown";
}
