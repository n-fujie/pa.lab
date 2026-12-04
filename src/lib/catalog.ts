import catalogJson from "@/data/catalog/publications.json";
import booksJson from "@/data/catalog/books.json";
import selectedJson from "@/data/catalog/selected-works.json";
import validationJson from "@/data/catalog/validation.json";
import { currentVersion, publicDoi, sitePapers, type DoiStatus, type SitePaper } from "@/lib/site-papers";
import { site } from "@/lib/site";

export type ProgrammeId =
  | "operational-shape-realism"
  | "xenoscience"
  | "total-observation-ziran"
  | "operational-nihilism"
  | "embodied-intelligence"
  | "alien-realism"
  | "transhumanism-posthumanism"
  | "marxian-political-economy"
  | "philosophy-of-science";

export type CatalogFile = { name: string; size: number | null; url: string };

/** One publication record. Unknown values are null; nothing is filled in. */
export type CatalogRecord = {
  id: string;
  title: string;
  subtitle: string | null;
  authors: string[];
  publicationDate: string | null;
  programmes: ProgrammeId[];
  programmeBasis: "title-keywords";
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
  authorship: "orcid-claimed" | "zenodo-creator-name" | "author-site";
  sources: string[];
  /** Present only for papers published on this site (see lib/site-papers.ts). */
  sitePaper?: { paid: string; keywords: string[]; doiStatus: DoiStatus; versions: SitePaper["versions"] };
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
    philpapersRecord: null,
    philarchiveRecord: null,
    pdf: `${site.url}${v.pdf}`,
    files: p.versions.map((x) => ({ name: `Version ${x.version} (${x.publishedAt.slice(0, 10)}).pdf`, size: x.bytes, url: `${site.url}${x.pdf}` })),
    associatedDataset: null,
    associatedSourceCode: null,
    versionRelationship: p.versions.length > 1 ? `Version ${v.version} of ${p.versions.length}; earlier versions are kept` : null,
    relatedBook: null,
    license: v.license,
    authorship: "author-site",
    sources: ["site-papers"],
    sitePaper: { paid: p.paid, keywords: v.keywords, doiStatus: p.doi.status, versions: p.versions },
  };
}

const isZenodoUrl = (u: string | null) => Boolean(u && /^https?:\/\/([a-z0-9-]+\.)*zenodo\.org\//i.test(u));

/** The site does not link to Zenodo: record pages, PDFs and files hosted there are not shown. DOIs are kept. */
export function withoutZenodoLinks(r: CatalogRecord): CatalogRecord {
  return { ...r, zenodoRecord: null, pdf: isZenodoUrl(r.pdf) ? null : r.pdf, files: r.files.filter((f) => !isZenodoUrl(f.url)) };
}

/** Site papers first (newest first), then the synchronized catalog. */
export const records: CatalogRecord[] = [
  ...sitePapers.map(sitePaperRecord).sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "")),
  ...catalog.records.map(withoutZenodoLinks),
];
export const recordById = new Map(records.map((r) => [r.id, r]));
export const books = booksJson as Book[];
export const bookById = new Map(books.map((b) => [b.id, b]));

export type SelectedWork = { title: string; refs: { kind: "pub" | "book"; id: string }[]; matchBasis: string };
export const selectedWorks = selectedJson.selectedWorks as SelectedWork[];
export const researchInProgress = selectedJson.researchInProgress as { title: string; note: string }[];

export const fullTitle = (r: { title: string; subtitle: string | null }) => (r.subtitle ? `${r.title}: ${r.subtitle}` : r.title);

export const typeLabel = (r: CatalogRecord) =>
  r.publicationType === "site-preprint"
    ? "Preprint published on P/A Institute"
    : r.publicationType === "repository-deposit"
    ? `Zenodo deposit${r.repositoryResourceType ? ` (resource type: ${r.repositoryResourceType})` : ""}`
    : "PhilPapers / PhilArchive record";

export const authorshipLabel: Record<CatalogRecord["authorship"], string> = {
  "orcid-claimed": "Claimed on the author's ORCID record",
  "zenodo-creator-name": "Creator name on Zenodo matches the author",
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
    ["url", `${site.url}/en/publications/${r.id}`],
    ["publisher", r.zenodoRecord ? "Zenodo" : r.sitePaper ? "P/A Institute" : null],
    ["keywords", r.sitePaper?.keywords.join(", ") || null],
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
    ["UR", `${site.url}/en/publications/${r.id}`],
    ...(r.sitePaper?.keywords ?? []).map((k) => ["KW", k] as [string, string]),
    ["AB", r.sitePaper && r.abstract ? r.abstract.replace(/\s*\n\s*/g, " ") : null],
    ["PB", r.zenodoRecord ? "Zenodo" : r.sitePaper ? "P/A Institute" : null],
    ["N1", r.publicationStatus],
    ["ER", ""],
  ];
  return lines.filter(([, v]) => v !== null).map(([k, v]) => `${k}  - ${v}`).join("\r\n") + "\r\n";
}

export type PubLink = {
  label: "PhilPapers" | "PhilArchive" | "DOI";
  url: string;
  /** True when the destination was checked: DOI resolved at doi.org, PhilPapers/PhilArchive page opened and title matched. */
  verified: boolean;
};

type Validation = { doiUnresolved: string[]; archiveVerified: Record<string, { title: string; checkedAt: string }> };
const validation = validationJson as unknown as Validation;
const unresolvedDois = new Set<string>(validation.doiUnresolved);
export const archiveVerified = validation.archiveVerified ?? {};

/**
 * External pages for one work, in display order. Only stored URLs are used — nothing is derived from a title.
 * A DOI is listed only if it resolved at doi.org when last checked.
 */
export function publicationLinks(r: Pick<CatalogRecord, "philpapersRecord" | "philarchiveRecord" | "zenodoRecord" | "doi">): PubLink[] {
  const links: PubLink[] = [];
  if (r.philpapersRecord) links.push({ label: "PhilPapers", url: r.philpapersRecord, verified: Boolean(archiveVerified[r.philpapersRecord]) });
  if (r.philarchiveRecord) links.push({ label: "PhilArchive", url: r.philarchiveRecord, verified: Boolean(archiveVerified[r.philarchiveRecord]) });
  if (r.doi && !unresolvedDois.has(r.doi)) links.push({ label: "DOI", url: `https://doi.org/${r.doi}`, verified: true });
  return links;
}

/**
 * The page a title links to: the first verified destination in the order PhilPapers, PhilArchive, DOI.
 * Returns null when no destination is verified; the title then opens the record page on this site, which lists the unverified links.
 */
export const primaryUrl = (r: Parameters<typeof publicationLinks>[0]) => publicationLinks(r).find((x) => x.verified)?.url ?? null;
