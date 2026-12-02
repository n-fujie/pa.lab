import { records, type CatalogRecord } from "@/lib/catalog";

export type RecentItem = Pick<CatalogRecord, "id" | "title" | "subtitle" | "publicationDate" | "doi" | "zenodoRecord" | "philpapersRecord" | "philarchiveRecord"> & { inCatalog: boolean };

const splitTitle = (raw: string) => {
  const parts = raw.trim().split(/\s{2,}/);
  return parts.length > 1 ? { title: parts[0].trim(), subtitle: parts.slice(1).join(" ").trim() } : { title: raw.trim(), subtitle: null };
};

/**
 * Most recent publications, sorted by the record's own publication date (never by import time).
 * Revalidated daily from Zenodo; on any failure the committed, verified snapshot is used unchanged.
 */
export async function recentPublications(limit = 8): Promise<{ items: RecentItem[]; live: boolean }> {
  const snapshot: RecentItem[] = records
    .filter((r) => r.publicationDate)
    .map((r) => ({ id: r.id, title: r.title, subtitle: r.subtitle, publicationDate: r.publicationDate, doi: r.doi, zenodoRecord: r.zenodoRecord, philpapersRecord: r.philpapersRecord, philarchiveRecord: r.philarchiveRecord, inCatalog: true }));
  try {
    const q = encodeURIComponent('creators.name:"Naoto, Fujie"');
    const res = await fetch(`https://zenodo.org/api/records?q=${q}&size=25&sort=newest`, {
      headers: { accept: "application/json", "user-agent": "pa-institute-site/1.0 (+https://github.com/n-fujie/pa.lab)" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const body = (await res.json()) as { hits?: { hits?: { id: number; doi?: string; metadata: { title: string; publication_date?: string; creators?: { name: string }[] } }[] } };
    const live: RecentItem[] = (body.hits?.hits ?? [])
      .filter((h) => (h.metadata.creators ?? []).some((c) => c.name.toLowerCase() === "naoto, fujie"))
      .map((h) => {
        const id = `zenodo-${h.id}`;
        const known = snapshot.find((s) => s.id === id);
        return known ?? { id, ...splitTitle(h.metadata.title), publicationDate: h.metadata.publication_date ?? null, doi: null /* not yet checked at doi.org; the Zenodo record is linked instead */, zenodoRecord: `https://zenodo.org/records/${h.id}`, philpapersRecord: null, philarchiveRecord: null, inCatalog: false };
      });
    const merged = new Map([...snapshot, ...live].map((x) => [x.id, x]));
    return { items: sortByDate([...merged.values()]).slice(0, limit), live: true };
  } catch {
    return { items: sortByDate(snapshot).slice(0, limit), live: false };
  }
}

const sortByDate = (xs: RecentItem[]) => xs.sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "") || a.title.localeCompare(b.title));
