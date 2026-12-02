import { publications as legacyPublications } from "@/data/publications/publications";
import { books, records } from "@/lib/catalog";

/** amzn.eu short links used by the first version of the site, resolved to ASINs on 2026-12-02. */
const shortToAsin: Record<string, string> = {
  "08W4W72H": "B0HPZ4SVWT",
  "0iCthJqY": "B0HNGVMWXB",
  "01SMS6W7": "B0H2QYMKDJ",
  "0hUTiCiT": "B0HMLRPQ63",
  "02lquegQ": "B0HL5F3384",
  "038PcVpS": "B0HNF9H58H",
};

/**
 * Old /publications/<slug> URLs → their current page path (without locale).
 * Preserves every URL published by the first version of the site.
 */
export const legacyPublicationTargets: Record<string, string> = Object.fromEntries(
  legacyPublications.flatMap((p) => {
    const url = p.canonicalUrl ?? "";
    if (p.publicationType === "book") {
      const asin = shortToAsin[url.split("/").pop() ?? ""];
      const b = books.find((x) => x.asin === asin);
      return b ? [[p.id, `/books/${b.id}`]] : [];
    }
    const r = records.find((x) => x.philpapersRecord === url || x.philarchiveRecord === url);
    return r ? [[p.id, `/publications/${r.id}`]] : [];
  }),
);
