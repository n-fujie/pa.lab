import catalogJson from "@/data/catalog/publications.json";
import booksJson from "@/data/catalog/books.json";
import selectedJson from "@/data/catalog/selected-works.json";
import validationJson from "@/data/catalog/validation.json";
import paidRegistryJson from "@/data/catalog/paid-registry.json";
import externalLinksJson from "@/data/catalog/external-links.json";
import philarchiveFullTextJson from "@/data/catalog/philarchive-fulltext.json";
import liveDoisJson from "@/data/catalog/live-dois.json";
import { currentVersion, publicDoi, sitePapers, versionPdfPath, type DoiStatus, type SitePaper } from "@/lib/site-papers";
import { site } from "@/lib/site";
import { depositedPdfs, editions, homepageCopies, OBJECT_STORE_ONLINE, originalFiles, renderedPdfs, servedPdfPath } from "@/lib/pdf-store";

export type ProgrammeId =
  | "transhumanism-posthumanism"
  | "embodied-intelligence"
  | "operational-shape-realism"
  | "operational-nihilism"
  | "alien-realism"
  | "xenoscience"
  | "transcendental-dissolution"
  | "marxian-political-economy"
  | "ethics-intelligence";

export type CatalogFile = { name: string; size: number | null; url: string };

/** One publication record. Unknown values are null; nothing is filled in. */
export type CatalogRecord = {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  publicationDate: string | null;
  programmes: ProgrammeId[];
  programmeBasis: "title-keywords" | "author-assigned";
  /** Keywords as given on the work's PhilArchive record (only for records registered from PhilArchive). */
  keywords?: string[];
  /** Title of the first deposit, where the current edition carries another. */
  firstTitle?: string;
  abstract: string | null;
  publicationType: "repository-deposit" | "philpapers-record" | "site-preprint";
  repositoryResourceType: string | null;
  publicationStatus: string;
  peerReviewed: false | null;
  doi: string | null;
  conceptDoi: string | null;
  zenodoRecord: string | null;
  philpapersRecord: string | null;
  philarchiveRecord: string | null;
  pdf: string | null;
  files: CatalogFile[];
  associatedDataset: string | null;
  associatedSourceCode: string | null;
  versionRelationship: string | null;
  relatedBook: string | null;
  license: string | null;
  /** Licence of the original deposit, where the current edition prints other terms (license is then null: no licence is claimed for the edition). */
  depositLicense?: string | null;
  authorship: "orcid-claimed" | "zenodo-creator-name" | "author-site";
  sources: string[];
  /** Permanent internal identifier (PAID:YYYY:NNNNNN); see paid-registry.json and site-papers.json. */
  paid: string | null;
  /** Present only for papers published on this site (see lib/site-papers.ts). */
  sitePaper?: { paid: string; keywords: string[]; doiStatus: DoiStatus; versions: SitePaper["versions"] };
  /** PDFs published on this site for a work first deposited elsewhere (see lib/pdf-store.ts). */
  hostedPdfs?: { name: string; originalName: string; bytes: number; sha256: string; source: string }[];
  /** Files of the original deposit that are not PDFs (DOCX, TXT), recovered and served unchanged. */
  originalFiles?: { name: string; originalName: string; format: string; bytes: number; sha256: string; source?: "philarchive" | "press-edition" | "earlier-edition" }[];
  /** Reading PDFs laid out from those originals (content unchanged), labelled as renderings. */
  renderedPdfs?: { name: string; source: string; bytes: number; sha256: string }[];
  /** The same PDF as served by the author's homepage, linked while object storage is offline. */
  homepagePdfs?: { name: string; url: string; bytes: number; sha256: string }[];
};

export type Book = {
  id: string;
  title: string;
  subtitle: string | null;
  asin: string;
  amazonUrl: string;
  year: string | null;
  date: string | null;
  titleVariants: string[];
  publisher: string;
  isbn: string | null;
  formats: string[] | null;
  sources: string[];
};

export type SuppliedIdCheck = { id: number; title: string; creators: string[]; doi: string; publicationDate: string; authorshipVerified: boolean; latestInSearch: boolean };

type Catalog = {
  schema: string;
  generatedAt: string;
  sources: Record<string, Record<string, unknown>>;
  suppliedIdCheck: SuppliedIdCheck[];
  duplicateTitles: [string, string][];
  records: CatalogRecord[];
};

export const catalog = catalogJson as unknown as Catalog;
/** A paper published on this site, in the shape of a catalog record. */
export function sitePaperRecord(p: SitePaper): CatalogRecord {
  const v = currentVersion(p);
  return {
    id: p.id,
    title: v.title,
    subtitle: v.subtitle,
    authors: v.authors,
    publicationDate: v.publicationDate,
    programmes: [],
    programmeBasis: "title-keywords",
    abstract: v.abstract,
    publicationType: "site-preprint",
    repositoryResourceType: null,
    publicationStatus: "Published on P/A Institute — preprint, not peer reviewed",
    peerReviewed: false,
    doi: publicDoi(p),
    conceptDoi: null,
    zenodoRecord: null,
    philpapersRecord: (externalLinksJson as unknown as { links: Record<string, { url: string }> }).links[`${p.id}|philpapers`]?.url ?? null,
    philarchiveRecord: null,
    pdf: `${site.url}${versionPdfPath(p.id, v.version)}`,
    files: p.versions.map((x) => ({ name: `Version ${x.version} (${x.publishedAt.slice(0, 10)}).pdf`, size: x.bytes, url: `${site.url}${versionPdfPath(p.id, x.version)}` })),
    associatedDataset: null,
    associatedSourceCode: null,
    versionRelationship: p.versions.length > 1 ? `Version ${v.version} of ${p.versions.length}; earlier versions are kept` : null,
    relatedBook: null,
    license: v.license,
    authorship: "author-site",
    sources: ["site-papers"],
    paid: p.paid,
    ...(originalFiles.get(p.id)?.length ? { originalFiles: originalFiles.get(p.id)!.map(({ name, originalName, format, bytes, sha256, source }) => ({ name, originalName, format, bytes, sha256, ...(source ? { source } : {}) })) } : {}),
    sitePaper: { paid: p.paid, keywords: v.keywords, doiStatus: p.doi.status, versions: p.versions },
  };
}

export const paidRegistry = paidRegistryJson as { archiveMaxNumber: number; ids: Record<string, { paid: string; source: string }> };

const isZenodoUrl = (u: string | null) => Boolean(u && /^https?:\/\/([a-z0-9-]+\.)*zenodo\.org\//i.test(u));

/** The site does not link to Zenodo: record pages, PDFs and files hosted there are not shown. DOIs are kept. */
export function withoutZenodoLinks(r: CatalogRecord): CatalogRecord {
  // The deposited PDF, recovered and checksum-verified, is published here instead (largest file first).
  // Files held only in object storage are linked only while it serves them (OBJECT_STORE_ONLINE).
  // Only files served from this site (verified in the P/A Press store; see lib/pdf-store.ts).
  const ed = editions.get(r.id);
  const hosted = OBJECT_STORE_ONLINE ? (depositedPdfs.get(r.id) ?? []) : [];
  const originals = OBJECT_STORE_ONLINE ? (originalFiles.get(r.id) ?? []) : [];
  const rendered = OBJECT_STORE_ONLINE ? (renderedPdfs.get(r.id) ?? []) : [];
  // Otherwise the same PDF as published on the author's homepage, where one exists.
  const onHomepage = hosted.length ? [] : (homepageCopies.get(r.id) ?? []);
  const pdfUrl = (name: string) => `${site.url}${servedPdfPath(r.id, name)}`;
  return {
    ...r,
    // The title is that of the edition opened here; the title of the first deposit is kept beside it.
    ...(ed && (ed.title !== r.title || ed.subtitle !== r.subtitle) ? { title: ed.title, subtitle: ed.subtitle, firstTitle: r.subtitle ? `${r.title}: ${r.subtitle}` : r.title } : {}),
    zenodoRecord: null,
    pdf: hosted.length ? pdfUrl(hosted[0].name) : onHomepage.length ? onHomepage[0].url : isZenodoUrl(r.pdf) ? null : r.pdf,
    files: [
      ...[...hosted, ...originals].map((f) => ({ name: f.originalName, size: f.bytes, url: pdfUrl(f.name) })),
      ...onHomepage.map((f) => ({ name: f.name, size: f.bytes, url: f.url })),
      ...r.files.filter((f) => !isZenodoUrl(f.url)),
    ],
    ...(onHomepage.length ? { homepagePdfs: onHomepage.map(({ name, url, bytes, sha256 }) => ({ name, url, bytes, sha256 })) } : {}),
    ...(hosted.length ? { hostedPdfs: hosted.map(({ name, originalName, bytes, sha256, source }) => ({ name, originalName, bytes, sha256, source })) } : {}),
    ...(originals.length ? { originalFiles: originals.map(({ name, originalName, format, bytes, sha256, source }) => ({ name, originalName, format, bytes, sha256, ...(source ? { source } : {}) })) } : {}),
    ...(rendered.length ? { renderedPdfs: rendered.map(({ name, source, bytes, sha256 }) => ({ name, source, bytes, sha256 })) } : {}),
    ...(hosted.length && editions.get(r.id)?.rights ? { license: null, depositLicense: r.license } : {}),
    ...(hosted.length && editions.get(r.id)?.abstract ? { abstract: editions.get(r.id)!.abstract! } : {}),
    publicationStatus: r.publicationStatus.replace(/^Deposited on Zenodo/, "Repository deposit"),
  };
}

/** Site papers first (newest first), then the synchronized catalog. */
export const records: CatalogRecord[] = [
  ...sitePapers.map(sitePaperRecord).sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "")),
  ...catalog.records.map((r) => withoutZenodoLinks({ ...r, paid: paidRegistry.ids[r.id]?.paid ?? null })),
];
export const recordById = new Map(records.map((r) => [r.id, r]));
export const books = booksJson as Book[];

/**
 * Covers held in public/images/books/<ASIN>.jpg: the cover image of the Amazon listing for that ASIN, so a title
 * and its cover always come from the same listing. Books not listed here show no cover.
 */
export const BOOK_COVERS = new Set(["B0H7W4HBHL", "B0HBMK9K1Z", "B0H8TTL8SV", "B0HDJP98H5", "B0HHNK2XKL", "B0H82RF1SP", "B0HQVZRZ4J", "B0HMMY4WTC", "B0HC2KBMM9", "B0H7W63K4F", "B0HQ7BXZCX", "B0HRVBKGK5", "B0HV15CFKR", "B0HTYV26WZ", "B0HPZ4SVWT", "B0HKLJS9VG", "B0HHLZ3RWW", "B0HM353HKZ", "B0HL5F3384", "B0HMLRPQ63", "B0HNGVMWXB", "B0HNF9H58H", "B0H2QYMKDJ", "B0HSM11PKV", "B0HRRS5NFG", "B0HTBKLP1C", "B0HQYYLPVQ", "B0GXZRQ8J6", "B0H38WWHWT", "B0H9SH5BRG", "B0H9BCKWJ7", "B0HWDVMSF1"]);
export const bookCover = (b: Pick<Book, "asin">) => (BOOK_COVERS.has(b.asin) ? `/images/books/${b.asin}.jpg` : null);
export const bookById = new Map(books.map((b) => [b.id, b]));

export type SelectedWork = { system?: string; title: string; refs: { kind: "pub" | "book"; id: string }[]; matchBasis: string };
export const selectedWorks = selectedJson.selectedWorks as SelectedWork[];
export const researchInProgress = selectedJson.researchInProgress as { title: string; note: string }[];

/** Keywords of a work: those of its site paper, else those given on its PhilArchive record. */
export const recordKeywords = (r: Pick<CatalogRecord, "sitePaper" | "keywords">) => r.sitePaper?.keywords ?? r.keywords ?? [];

export const fullTitle = (r: { title: string; subtitle: string | null }) => (r.subtitle ? `${r.title}: ${r.subtitle}` : r.title);

export const typeLabel = (r: CatalogRecord) =>
  r.publicationType === "site-preprint"
    ? "Preprint published on P/A Institute"
    : r.publicationType === "repository-deposit"
    ? `Repository deposit${r.repositoryResourceType ? ` (resource type: ${r.repositoryResourceType})` : ""}`
    : "PhilPapers / PhilArchive record";

export const authorshipLabel: Record<CatalogRecord["authorship"], string> = {
  "orcid-claimed": "Claimed on the author's ORCID record",
  "zenodo-creator-name": "Creator name in the repository record matches the author",
  "author-site": "Listed on the author's own website",
};

/** Map old publication slugs from the first version of this site to their current pages. */
export const legacyPublicationRedirects: Record<string, string> = {};

export function citationKey(r: CatalogRecord) {
  const year = r.publicationDate?.slice(0, 4) ?? "nd";
  const word = r.title.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").find((w) => w.length > 3) ?? "work";
  return `fujie${year}${word}`;
}

const bibEscape = (s: string) => s.replace(/([{}%&#_$])/g, "\\$1");

/** Zenodo records the author as "Naoto, Fujie" (given name first); citation formats need "Family, Given". */
export const citationName = (a: string) => (a.toLowerCase() === "naoto, fujie" || a === "Naoto Fujie" ? "Fujie, Naoto" : a);

export function toBibtex(r: CatalogRecord) {
  const f: [string, string | null][] = [
    ["title", fullTitle(r)],
    ["author", r.authors.map(citationName).join(" and ")],
    ["year", r.publicationDate?.slice(0, 4) ?? null],
    ["date", r.publicationDate],
    ["doi", r.doi],
    ["url", `${site.url}/publications/${r.id}`],
    ["publisher", r.zenodoRecord ? "Zenodo" : r.sitePaper ? "P/A Institute" : null],
    ["keywords", recordKeywords(r).join(", ") || null],
    ["note", r.publicationStatus],
  ];
  const body = f.filter(([, v]) => v).map(([k, v]) => `  ${k} = {${bibEscape(v!)}}`).join(",\n");
  return `@misc{${citationKey(r)},\n${body}\n}\n`;
}

export function toRis(r: CatalogRecord) {
  const lines: [string, string | null][] = [
    ["TY", "GEN"],
    ["TI", r.title],
    ["T2", r.subtitle],
    ...r.authors.map((a) => ["AU", citationName(a)] as [string, string]),
    ["DA", r.publicationDate?.replace(/-/g, "/") ?? null],
    ["PY", r.publicationDate?.slice(0, 4) ?? null],
    ["DO", r.doi],
    ["UR", `${site.url}/publications/${r.id}`],
    ...recordKeywords(r).map((k) => ["KW", k] as [string, string]),
    ["AB", (r.sitePaper || r.keywords) && r.abstract ? r.abstract.replace(/\s*\n\s*/g, " ") : null],
    ["PB", r.zenodoRecord ? "Zenodo" : r.sitePaper ? "P/A Institute" : null],
    ["N1", r.publicationStatus],
    ["ER", ""],
  ];
  return lines.filter(([, v]) => v !== null).map(([k, v]) => `${k}  - ${v}`).join("\r\n") + "\r\n";
}

export type PubLink = {
  label: "PhilPapers" | "PhilPapers (bibliographic record)" | "PhilPapers (full text)" | "PhilArchive" | "PhilArchive (full text)" | "DOI";
  url: string;
  /** True when the destination was checked: DOI resolved at doi.org, PhilPapers/PhilArchive page opened and title matched. */
  verified: boolean;
};

type Validation = { doiUnresolved: string[]; archiveVerified: Record<string, { title: string; checkedAt: string }> };
const validation = validationJson as unknown as Validation;
const unresolvedDois = new Set<string>(validation.doiUnresolved);
export const archiveVerified = validation.archiveVerified ?? {};

/** Verification state of PhilPapers / PhilArchive links (internal data; see scripts/verify-links.mjs). */
export type ExternalLink = { workId: string; service: "philpapers" | "philarchive"; url: string; originalUrl: string; remoteId: string; status: string; remoteTitle: string | null; checkedAt: string | null; source: string | null };
export const externalLinks = (externalLinksJson as unknown as { links: Record<string, ExternalLink> }).links;
const SHOWN_STATUS = new Set(["exact", "partial", "corrected"]);
/** The verified URL of a work's PhilPapers / PhilArchive record, or null (unverified links are not shown). */
export const verifiedExternal = (id: string, svc: "philpapers" | "philarchive") => {
  const l = externalLinks[`${id}|${svc}`];
  return l && SHOWN_STATUS.has(l.status) ? l.url : null;
};

/**
 * PhilArchive records whose full text was opened and checked (philarchive-fulltext.json). A PhilPapers entry
 * without such a copy is a bibliographic record only; the two are never presented as the same thing.
 */
const philarchiveFullText = philarchiveFullTextJson as unknown as {
  checkedAt: string;
  records: Record<string, { fullText: boolean; format: string | null; page: string | null }>;
};
export const philarchiveCheckedAt = philarchiveFullText.checkedAt;
/** The checked full text of one PhilPapers/PhilArchive record, by its id (FUJXES). */
export function checkedFullText(remoteId: string): { url: string; format: string } | null {
  const f = philarchiveFullText.records[remoteId];
  return f?.fullText && f.page && f.format ? { url: f.page, format: f.format } : null;
}
/** Where the full text of a work can be opened (PhilArchive, or its PhilPapers page when PhilArchive has no record page), and its file format. */
export function fullTextElsewhere(id: string): { url: string; format: string } | null {
  for (const svc of ["philarchive", "philpapers"] as const) {
    const l = externalLinks[`${id}|${svc}`];
    const f = l && SHOWN_STATUS.has(l.status) ? checkedFullText(l.remoteId) : null;
    if (f) return f;
  }
  return null;
}
export const philarchiveFullTextUrl = (id: string) => fullTextElsewhere(id)?.url ?? null;

/**
 * External pages for one work, in display order. Only stored URLs are used — nothing is derived from a title.
 * Old Zenodo DOIs (10.5281/zenodo.*) are never linked: Zenodo removed the deposits, so the number is kept as text only.
 * A DOI registered for a paper of this site (Crossref) is linked.
 */
/** DOIs of the removed Zenodo deposits: shown as numbers, never as links. */
const liveDois = new Set<string>(liveDoisJson.dois);
export const isLegacyZenodoDoi = (doi: string | null | undefined) => Boolean(doi && /^10\.5281\/zenodo\./i.test(doi) && !liveDois.has(doi.toLowerCase()));

export function publicationLinks(r: Pick<CatalogRecord, "id" | "philpapersRecord" | "philarchiveRecord" | "zenodoRecord" | "doi">): PubLink[] {
  const links: PubLink[] = [];
  // PhilPapers / PhilArchive are auxiliary channels: listed only once verified, never as "unverified".
  const pp = verifiedExternal(r.id, "philpapers");
  const full = philarchiveFullTextUrl(r.id);
  const pa = full ?? verifiedExternal(r.id, "philarchive");
  // Full text first: the PhilArchive copy when one was checked; the PhilPapers entry is then the bibliographic record.
  if (full) links.push({ label: full.includes("philarchive.org") ? "PhilArchive (full text)" : "PhilPapers (full text)", url: full, verified: true });
  // "bibliographic record" only once PhilArchive full texts have actually been checked.
  if (pp && pp !== full) links.push({ label: full || philarchiveCheckedAt === "pending" ? "PhilPapers" : "PhilPapers (bibliographic record)", url: pp, verified: true });
  if (pa && !full) links.push({ label: "PhilArchive", url: pa, verified: true });
  if (r.doi && !isLegacyZenodoDoi(r.doi) && !unresolvedDois.has(r.doi)) links.push({ label: "DOI", url: `https://doi.org/${r.doi}`, verified: true });
  return links;
}

/**
 * The page a title links to: the first verified destination in the order PhilPapers, PhilArchive, DOI.
 * Returns null when no destination is verified; the title then opens the record page on this site, which lists the unverified links.
 */
export const primaryUrl = (r: Parameters<typeof publicationLinks>[0]) => publicationLinks(r).find((x) => x.verified)?.url ?? null;

/** Page URL of a work on this site (canonical, English). */
export const recordUrl = (r: Pick<CatalogRecord, "id">) => `${site.url}/publications/${r.id}`;

/** "Fujie, N." from "Naoto, Fujie" / "Naoto Fujie" / "Fujie, Naoto"; other names are kept as given. */
function apaName(a: string): string {
  const c = citationName(a);
  const m = c.match(/^([^,]+),\s*(.+)$/);
  if (!m) return c;
  const initials = m[2].split(/[\s-]+/).filter(Boolean).map((g) => `${g[0]}.`).join(" ");
  return `${m[1]}, ${initials}`;
}

function joinAuthors(xs: string[]): string {
  if (xs.length <= 1) return xs[0] ?? "";
  if (xs.length === 2) return `${xs[0]}, & ${xs[1]}`;
  return `${xs.slice(0, -1).join(", ")}, & ${xs[xs.length - 1]}`;
}

/**
 * Recommended citation (APA-style). The link is the DOI only when it is registered
 * (and, for catalog records, resolved when last checked); otherwise the page on this site.
 */
export function citationText(r: CatalogRecord): string {
  const year = r.publicationDate?.slice(0, 4) ?? "n.d.";
  const version = r.sitePaper && r.sitePaper.versions.length > 1 ? `, version ${r.sitePaper.versions.length}` : "";
  const kind = r.sitePaper ? `[Preprint${version}]` : r.publicationType === "repository-deposit" ? "[Preprint]" : "";
  const doi = editions.get(r.id)?.doi ?? r.doi;
  const doiOk = doi && !unresolvedDois.has(doi);
  const where = " P/A Institute.";
  // The work is cited at its permanent page here; a registered DOI is given as an identifier.
  const title = fullTitle(r).replace(/[.?!]$/, "");
  return `${joinAuthors(r.authors.map(apaName))} (${year}). ${title}${kind ? ` ${kind}` : ""}.${where}${r.paid ? ` ${r.paid}.` : ""}${doiOk ? ` DOI: ${doi}.` : ""} ${recordUrl(r)}`;
}

/** CSL JSON (citation-style language), one item. */
export function toCslJson(r: CatalogRecord) {
  const parts = r.publicationDate?.split("-").map(Number);
  return {
    id: r.paid ?? r.id,
    type: "article",
    genre: "Preprint",
    title: fullTitle(r),
    author: r.authors.map((a) => {
      const m = citationName(a).match(/^([^,]+),\s*(.+)$/);
      return m ? { family: m[1], given: m[2] } : { literal: a };
    }),
    ...(parts ? { issued: { "date-parts": [parts] } } : {}),
    ...(r.doi && !unresolvedDois.has(r.doi) ? { DOI: r.doi } : {}),
    URL: recordUrl(r),
    ...(r.sitePaper ? { publisher: "P/A Institute", version: String(r.sitePaper.versions.length) } : {}),
    ...(r.paid ? { number: r.paid } : {}),
    ...(r.abstract ? { abstract: r.abstract } : {}),
    ...(recordKeywords(r).length ? { keyword: recordKeywords(r).join(", ") } : {}),
    ...(r.license ? { license: r.license } : {}),
  };
}
