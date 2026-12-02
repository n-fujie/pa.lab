import catalogJson from "@/data/catalog/publications.json";
import booksJson from "@/data/catalog/books.json";
import selectedJson from "@/data/catalog/selected-works.json";

export type ProgrammeId =
  | "operational-shape-realism"
  | "xenoscience"
  | "xenophysics"
  | "operational-nihilism"
  | "embodied-intelligence"
  | "marxian-political-economy"
  | "transhumanism-posthumanism"
  | "philosophical-research"
  | "research-engineering";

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
  publicationType: "repository-deposit" | "philpapers-record";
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
export const records = catalog.records;
export const recordById = new Map(records.map((r) => [r.id, r]));
export const books = booksJson as Book[];
export const bookById = new Map(books.map((b) => [b.id, b]));

export type SelectedWork = { title: string; refs: { kind: "pub" | "book"; id: string }[]; matchBasis: string };
export const selectedWorks = selectedJson.selectedWorks as SelectedWork[];
export const researchInProgress = selectedJson.researchInProgress as { title: string; note: string }[];

export const fullTitle = (r: { title: string; subtitle: string | null }) => (r.subtitle ? `${r.title}: ${r.subtitle}` : r.title);

export const typeLabel = (r: CatalogRecord) =>
  r.publicationType === "repository-deposit"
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
    ["url", r.zenodoRecord ?? r.philpapersRecord ?? r.philarchiveRecord],
    ["publisher", r.zenodoRecord ? "Zenodo" : null],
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
    ["UR", r.zenodoRecord ?? r.philpapersRecord ?? r.philarchiveRecord],
    ["PB", r.zenodoRecord ? "Zenodo" : null],
    ["N1", r.publicationStatus],
    ["ER", ""],
  ];
  return lines.filter(([, v]) => v !== null).map(([k, v]) => `${k}  - ${v}`).join("\r\n") + "\r\n";
}
