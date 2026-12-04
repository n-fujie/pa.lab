import { recordUrl, records, toCslJson } from "@/lib/catalog";

/**
 * Public bulk export of every work's bibliographic data, identifiers and versions
 * (JSON, no login). PDFs published on this site are listed with their SHA-256.
 * The full offline bundle with the PDFs themselves is made by scripts/export.mjs.
 */
export const dynamic = "force-static";

export function GET() {
  const works = records.map((r) => ({
    paid: r.paid,
    id: r.id,
    url: recordUrl(r),
    title: r.title,
    subtitle: r.subtitle,
    authors: r.authors,
    publicationDate: r.publicationDate,
    abstract: r.abstract,
    keywords: r.sitePaper?.keywords ?? [],
    license: r.license,
    peerReviewed: r.peerReviewed,
    doi: r.doi,
    doiState: r.sitePaper ? r.sitePaper.doiStatus : r.doi ? "registered" : "none",
    hostedHere: Boolean(r.sitePaper),
    versions: r.sitePaper?.versions.map((v) => ({ version: v.version, publishedAt: v.publishedAt, pdf: `${recordUrl(r)}/v${v.version}.pdf`, sha256: v.sha256, bytes: v.bytes, license: v.license, note: v.note })) ?? [],
    csl: toCslJson(r),
  }));
  return Response.json({ schema: "pa-works/1", count: works.length, works }, { headers: { "cache-control": "public, max-age=3600" } });
}
