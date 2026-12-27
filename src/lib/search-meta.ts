import { fullTitle, records, type CatalogRecord } from "@/lib/catalog";
import { reviewText } from "@/lib/social/card-meta";
import { authorName, fullTextLink } from "@/lib/research-index";

/** Repository notices that some deposits carry in place of an abstract. They say nothing about the work itself. */
const NOTICE = /^\s*(usage policy|citation, use|new paper published|creator:|this record forms part|this (work|paper) is made (publicly )?available)/i;

const titleCount = new Map<string, number>();
for (const r of records) titleCount.set(fullTitle(r), (titleCount.get(fullTitle(r)) ?? 0) + 1);

/** Title for search results. Editions that share one title are told apart by date, or by record id without one. */
export function searchTitle(r: CatalogRecord): string {
  const title = fullTitle(r);
  if ((titleCount.get(title) ?? 0) < 2) return title;
  const sameDate = records.filter((x) => fullTitle(x) === title && x.publicationDate === r.publicationDate).length > 1;
  return `${title} (${r.publicationDate && !sameDate ? r.publicationDate : r.id})`;
}

/** Description for search results: the abstract, or, where none is recorded, what the record itself states. */
export function searchDescription(r: CatalogRecord): string {
  const abstract = r.abstract?.trim();
  if (abstract && !NOTICE.test(abstract)) return `${reviewText(r)}. ${abstract}`.slice(0, 300);
  const by = [...new Set(r.authors.map(authorName))].join("; ");
  const tail = `${by}${r.publicationDate ? `, ${r.publicationDate}` : ""}. ${fullTextLink(r) ? "Read the full text. " : ""}${reviewText(r)}.`;
  const title = fullTitle(r);
  const room = 300 - tail.length - 5;
  return `${title.length > room ? `${title.slice(0, room)}…` : title}. ${tail}`;
}
