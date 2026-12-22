import { fullTextElsewhere, type CatalogRecord } from "@/lib/catalog";
import { editions, servedPdfPath } from "@/lib/pdf-store";
import { versionPdfPath } from "@/lib/site-papers";
import { pressById } from "@/lib/press";

/** Author names as shown and filtered: the repository's "Surname, Given" form is normalised to the name the author uses. */
export const authorName = (a: string) => (a === "Naoto, Fujie" || a === "Fujie, Naoto" ? "Naoto Fujie" : a);

/**
 * The latest revision of a work, when one is recorded: a later version of a paper published on this site,
 * or a current edition registered by P/A Press after the record's first publication. Null otherwise.
 */
export function latestRevision(r: CatalogRecord): string | null {
  const p = pressById.get(r.id);
  const e = editions.get(r.id)?.date ?? null;
  const cands = [p?.latestRevision ?? null, e && r.publicationDate && e > r.publicationDate ? e : null].filter((d): d is string => Boolean(d)).sort();
  return cands.at(-1) ?? null;
}

/**
 * Reading page of the n-th published original (DOCX or TXT) of a work, written by scripts/reading-pages.py at deploy.
 * A browser downloads a DOCX instead of opening it; the reading page shows its text.
 */
export const readingPath = (id: string, n = 0) => `/publications/${id}/${n ? `read-${n + 1}` : "read"}`;
export const hasReadingPage = (f: { format: string }) => /^(docx|txt)$/i.test(f.format);

/** The first direct link to the full text, in order of preference, with its format. Null when none is published. */
export function fullTextLink(r: CatalogRecord): { url: string; label: string } | null {
  const sp = r.sitePaper;
  if (sp) return { url: versionPdfPath(r.id, sp.versions.at(-1)!.version), label: `PDF v${sp.versions.at(-1)!.version}` };
  if (r.hostedPdfs?.length) return { url: servedPdfPath(r.id, r.hostedPdfs[0].name), label: "PDF" };
  if (r.renderedPdfs?.length) return { url: servedPdfPath(r.id, r.renderedPdfs[0].name), label: "PDF" };
  const n = r.originalFiles?.findIndex(hasReadingPage) ?? -1;
  if (n >= 0) return { url: readingPath(r.id, n), label: "HTML" };
  if (r.originalFiles?.length) return { url: servedPdfPath(r.id, r.originalFiles[0].name), label: r.originalFiles[0].format.toUpperCase() };
  if (r.homepagePdfs?.length) return { url: r.homepagePdfs[0].url, label: "PDF" };
  if (r.pdf) return { url: r.pdf, label: "PDF" };
  const el = fullTextElsewhere(r.id);
  if (el) return { url: el.url, label: `${el.format.toUpperCase()} (${el.url.includes("philarchive.org") ? "PhilArchive" : "PhilPapers"})` };
  return null;
}
