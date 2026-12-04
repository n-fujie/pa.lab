import { records, type CatalogRecord } from "@/lib/catalog";

export type RecentItem = Pick<CatalogRecord, "id" | "title" | "subtitle" | "publicationDate" | "doi" | "zenodoRecord" | "philpapersRecord" | "philarchiveRecord"> & { inCatalog: boolean };

/**
 * Most recent publications on this site, sorted by the record's own publication date (never by import time).
 * Every item has a page on this site; nothing links to Zenodo.
 */
export async function recentPublications(limit = 8): Promise<{ items: RecentItem[]; live: boolean }> {
  const items: RecentItem[] = records
    .filter((r) => r.publicationDate)
    .map((r) => ({ id: r.id, title: r.title, subtitle: r.subtitle, publicationDate: r.publicationDate, doi: r.doi, zenodoRecord: null, philpapersRecord: r.philpapersRecord, philarchiveRecord: r.philarchiveRecord, inCatalog: true }));
  return { items: sortByDate(items).slice(0, limit), live: false };
}

const sortByDate = (xs: RecentItem[]) => xs.sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "") || a.title.localeCompare(b.title));
