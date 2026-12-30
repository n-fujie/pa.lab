/**
 * P/A Press — the publishing division of P/A Institute.
 *
 * There is one catalog. Every list in /press is derived from the same records as /publications and /books
 * (lib/catalog.ts); P/A Press adds only what a publisher manages on top of them (src/data/press/):
 *   - division: Research Monograph / Research Paper / Technical Publication, with the basis of each assignment;
 *   - series: theory lineages, matched from titles and keywords, with the theory's formation date kept apart
 *     from any publication date (null until the author records it — never inferred);
 *   - editions: versions of site papers, and catalog records of the same work under the same title;
 *   - internal audit records bound to the SHA-256 of the audited PDF (audits.json). An internal audit is not peer review.
 */
import pressJson from "@/data/press/press.json";
import auditsJson from "@/data/press/audits.json";
import { books, bookById, catalog, fullTitle, records, selectedWorks, type Book, type CatalogRecord } from "@/lib/catalog";

export type Division = "monograph" | "paper" | "technical";
export type DivisionBasis = "author-assigned" | "book-listing" | "related-book" | "representative-work" | "title-keywords" | "default";

export const DIVISION_LABEL: Record<Division, { en: string; ja: string; path: string }> = {
  monograph: { en: "Research Monographs", ja: "研究著作", path: "monographs" },
  paper: { en: "Research Papers", ja: "研究論文", path: "papers" },
  technical: { en: "Technical Publications", ja: "技術文書・実験研究", path: "technical" },
};

export const DIVISION_BASIS_LABEL: Record<DivisionBasis, string> = {
  "author-assigned": "Assigned by the author",
  "book-listing": "Published as a book",
  "related-book": "Deposit of a work published as a book",
  "representative-work": "Representative work of a research system",
  "title-keywords": "Title names a specification, implementation, protocol, simulator, software or experiment",
  default: "Research paper (no monograph or technical designation recorded)",
};

export type Formation = { date: string; basis: string; source: string } | null;
export type Series = { id: string; title: string; pattern: string; programme: string | null; parent: string | null; formation: Formation };

type PressData = {
  profile: string;
  contact: { note: string; channels: { label: string; url: string }[] };
  series: Series[];
  classification: { technicalPattern: string; overrides: Record<string, Division> };
  files: { epub: Record<string, { name: string; sha256: string; bytes: number }> };
};
export const press = pressJson as unknown as PressData;
export const PRESS_PROFILE = press.profile;
export const series = press.series;
export const seriesById = new Map(series.map((s) => [s.id, s]));

// ---------------------------------------------------------------- audits

export type AuditCheck = "comprehensive" | "regression" | "systemCoherence" | "connection" | "references" | "thirdPartyRights";
export const AUDIT_CHECKS: { id: AuditCheck; en: string; ja: string }[] = [
  { id: "comprehensive", en: "Comprehensive audit", ja: "総合監査" },
  { id: "regression", en: "Regression audit", ja: "後退監査" },
  { id: "systemCoherence", en: "Coherence with the prior theoretical system", ja: "過去理論総合理論体系整合性監査" },
  { id: "connection", en: "Connection audit", ja: "接続監査" },
  { id: "references", en: "Reference integrity audit", ja: "参考文献整合性監査" },
  { id: "thirdPartyRights", en: "Third-party rights audit", ja: "第三者著作権監査" },
];
export type AuditStatus = "pass" | "fail" | "not-applicable" | "not-run";
export type AuditRecord = {
  id: string;
  workId: string | null;
  file: string;
  sha256: string;
  checks: Record<AuditCheck, { status: AuditStatus; note: string | null }>;
  /** Method-specific notes (RAW cut rate, limits of verification, open propositions), as the method of the work requires. */
  methodNotes: string | null;
  decision: "approved" | "rejected" | "held";
  decidedAt: string;
  decidedBy: string;
};
export const audits = (auditsJson as unknown as { records: AuditRecord[] }).records;
export const auditForSha = (sha: string) => audits.filter((a) => a.sha256 === sha).at(-1) ?? null;

// ---------------------------------------------------------------- classification

const technicalRe = new RegExp(press.classification.technicalPattern, "i");
const representativeIds = new Set(selectedWorks.flatMap((w) => w.refs.filter((r) => r.kind === "pub").map((r) => r.id)));
const representativeBookIds = new Set(selectedWorks.flatMap((w) => w.refs.filter((r) => r.kind === "book").map((r) => r.id)));
export const isRepresentative = (id: string) => representativeIds.has(id) || representativeBookIds.has(id);

export function divisionOf(r: CatalogRecord): { division: Division; basis: DivisionBasis } {
  const o = press.classification.overrides[r.id];
  if (o) return { division: o, basis: "author-assigned" };
  if (r.relatedBook) return { division: "monograph", basis: "related-book" };
  if (representativeIds.has(r.id)) return { division: "monograph", basis: "representative-work" };
  if (technicalRe.test(r.firstTitle ?? fullTitle(r)) || r.associatedSourceCode) return { division: "technical", basis: "title-keywords" };
  return { division: "paper", basis: "default" };
}

// ---------------------------------------------------------------- series

const seriesRes = series.map((s) => ({ s, re: new RegExp(s.pattern, "i") }));
const textOf = (r: { title: string; subtitle: string | null; keywords?: string[]; firstTitle?: string; sitePaper?: { keywords: string[] } }) =>
  `${fullTitle(r)} ${r.firstTitle ?? ""} ${(r.sitePaper?.keywords ?? r.keywords ?? []).join(" ")}`;
export const seriesOfText = (t: string) => seriesRes.filter(({ re }) => re.test(t)).map(({ s }) => s.id);
export const seriesOf = (r: CatalogRecord) => seriesOfText(textOf(r));
export const seriesOfBook = (b: Book) => seriesOfText(`${b.title} ${b.subtitle ?? ""} ${b.titleVariants.join(" ")}`);

// ---------------------------------------------------------------- editions

const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Records of the same work: the catalog's own duplicate-title pairs plus identical normalised full titles. */
const editionGroups = new Map<string, string[]>();
{
  const byTitle = new Map<string, string[]>();
  for (const r of records) byTitle.set(norm(r.firstTitle ?? fullTitle(r)), [...(byTitle.get(norm(r.firstTitle ?? fullTitle(r))) ?? []), r.id]);
  const union = (ids: string[]) => {
    const all = new Set(ids.flatMap((id) => editionGroups.get(id) ?? [id]));
    const g = [...all];
    for (const id of g) editionGroups.set(id, g);
  };
  for (const ids of byTitle.values()) if (ids.length > 1) union(ids);
  for (const [a, b] of catalog.duplicateTitles) union([a, b]);
}

const recordIndex = new Map(records.map((r) => [r.id, r]));
const dateOf = (r: CatalogRecord) => r.publicationDate ?? "";

/** Other records of the same work, newest first. */
export function editionsOf(id: string): CatalogRecord[] {
  return (editionGroups.get(id) ?? [])
    .filter((x) => x !== id)
    .map((x) => recordIndex.get(x)!)
    .filter(Boolean)
    .sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
}

/** True when a newer record of the same work exists: this record is a past edition (kept, never overwritten). */
export function isSuperseded(r: CatalogRecord) {
  return editionsOf(r.id).some((e) => dateOf(e) > dateOf(r));
}

// ---------------------------------------------------------------- the press record

export type PressRecord = {
  id: string;
  record: CatalogRecord;
  division: Division;
  divisionBasis: DivisionBasis;
  representative: boolean;
  series: string[];
  /** Edition number: the site paper's version; otherwise not numbered (null). */
  edition: number | null;
  editions: number;
  firstPublished: string | null;
  latestRevision: string | null;
  superseded: boolean;
  identifier: string | null;
  epub: { name: string; sha256: string; bytes: number } | null;
  peerReview: string;
  audit: AuditRecord | null;
};

export function pressRecord(r: CatalogRecord): PressRecord {
  const { division, basis } = divisionOf(r);
  const v = r.sitePaper?.versions;
  const latestSha = v?.at(-1)?.sha256 ?? r.hostedPdfs?.[0]?.sha256 ?? null;
  return {
    id: r.id,
    record: r,
    division,
    divisionBasis: basis,
    representative: isRepresentative(r.id),
    series: seriesOf(r),
    edition: v ? v.length : null,
    editions: v ? v.length : 1 + editionsOf(r.id).length,
    firstPublished: v ? v[0].publishedAt.slice(0, 10) : r.publicationDate,
    latestRevision: v && v.length > 1 ? v.at(-1)!.publishedAt.slice(0, 10) : null,
    superseded: isSuperseded(r),
    identifier: r.paid,
    epub: press.files.epub[r.id] ?? null,
    peerReview: r.peerReviewed ? "Peer reviewed" : "Not peer reviewed (preprint or repository deposit). Internal audits are not peer review.",
    audit: latestSha ? auditForSha(latestSha) : null,
  };
}

export const pressRecords: PressRecord[] = records.map(pressRecord);
export const pressById = new Map(pressRecords.map((p) => [p.id, p]));

/** Current works only (past editions are listed in the Archive). */
export const currentWorks = pressRecords.filter((p) => !p.superseded);
export const pastEditions = pressRecords.filter((p) => p.superseded);
export const byDivision = (d: Division) => currentWorks.filter((p) => p.division === d);

/** Books (published monographs), each with its series and the catalog deposits of the same work. */
export const monographBooks = books.map((b) => ({
  book: b,
  representative: representativeBookIds.has(b.id),
  series: seriesOfBook(b),
  deposits: pressRecords.filter((p) => p.record.relatedBook === b.id).map((p) => p.id),
}));
export { bookById };

/** A series with its works; the first and latest publication dates are computed and kept apart from the formation date. */
export function seriesSummary(s: Series) {
  const works = currentWorks.filter((p) => p.series.includes(s.id));
  const bookList = monographBooks.filter((b) => b.series.includes(s.id));
  const dates = [...works.map((p) => p.record.publicationDate), ...bookList.map((b) => b.book.date)].filter((d): d is string => Boolean(d)).sort();
  return {
    series: s,
    works,
    books: bookList,
    firstPublication: dates[0] ?? null,
    latestPublication: dates.at(-1) ?? null,
    children: series.filter((c) => c.parent === s.id),
  };
}

/** Works related to a work: same series (most recent first), excluding itself and its own editions. */
export function relatedWorks(p: PressRecord, limit = 8): PressRecord[] {
  const own = new Set([p.id, ...editionsOf(p.id).map((e) => e.id)]);
  return currentWorks
    .filter((q) => !own.has(q.id) && q.series.some((s) => p.series.includes(s)))
    .sort((a, b) => Number(b.representative) - Number(a.representative) || (b.record.publicationDate ?? "").localeCompare(a.record.publicationDate ?? ""))
    .slice(0, limit);
}

/** Text for external registration (PhilPapers, PhilArchive, ORCID, Substack): taken from the record, never invented. */
export function registrationPacket(p: PressRecord, citation: string, url: string) {
  const r = p.record;
  const kw = r.sitePaper?.keywords ?? r.keywords ?? [];
  const intro = r.abstract ? r.abstract.split(/(?<=\.)\s+/).slice(0, 2).join(" ") : null;
  return {
    title: r.title,
    subtitle: r.subtitle,
    authors: r.authors,
    abstract: r.abstract,
    keywords: kw,
    publicationDate: r.publicationDate,
    identifier: r.paid,
    url,
    citation,
    introduction: intro,
    missing: [!r.abstract && "abstract", !kw.length && "keywords", !r.publicationDate && "publication date"].filter(Boolean) as string[],
  };
}
