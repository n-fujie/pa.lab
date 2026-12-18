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
