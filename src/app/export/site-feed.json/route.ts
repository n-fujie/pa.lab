import { checkedFullText, fullTextElsewhere, recordById, recordUrl, type CatalogRecord } from "@/lib/catalog";
import { servedPdfPath } from "@/lib/pdf-store";
import { hasReadingPage, readingPath } from "@/lib/research-index";
import { versionPdfPath } from "@/lib/site-papers";
import { site } from "@/lib/site";
import { representativeWorks } from "@/lib/representative";
import { apps, STAGE, techSystems } from "@/data/technology";
import ledgerJson from "@/data/catalog/ledger.json";
import homepageJson from "../../../../data-sources/homepage-papers-2026-12-05.json";

/**
 * Every work, as the personal homepage (www.platodesignlab.com) shows it. This file is the homepage's only
 * source of papers: the homepage keeps no list of its own, so a paper registered here appears there too.
 * Files are always the copies held in P/A storage (served from this site); old repository DOIs are not
 * included, because the homepage never links to the removed deposits.
 */
export const dynamic = "force-static";

type LedgerFile = {
  name: string;
  format: string;
  bytes: number | null;
  state: string;
  url: string | null;
  origin: string;
  version: string | null;
};
type LedgerWork = {
  id: string;
  title: string;
  subtitle: string | null;
  firstDate: string | null;
  latestDate: string | null;
  status: string;
  records: { id: string; paid: string | null; date?: string | null }[];
  philpapers: { service: string; url: string; match: string }[];
  homepage: { slug: string }[];
  files: LedgerFile[];
};
type HomepageEntry = {
  slug: string;
  title: string;
  year?: string;
  category?: string;
  abstract?: string;
  keywords?: string[];
  status?: string;
};

// The ledger lists every version of a site paper under the same record id; here a record counts once.
const ledger = {
  works: (ledgerJson as unknown as { works: LedgerWork[] }).works.map((w) => ({
    ...w,
    records: w.records.filter(
      (r, i) => w.records.findIndex((x) => x.id === r.id) === i,
    ),
  })),
};
const homepage = new Map(
  (homepageJson as HomepageEntry[]).map((h) => [h.slug, h]),
);

/** Files of every version of the work, newest version first; each file stays tied to its own version. */
function filesOf(w: LedgerWork) {
  const pdfs: { url: string; bytes: number | null; label: string }[] = [];
  const originals: {
    url: string;
    format: string;
    name: string;
    bytes: number | null;
  }[] = [];
  /** PDFs laid out from a DOCX/TXT original for reading (content unchanged); never the deposited PDF. */
  const renderings: { url: string; bytes: number | null; from: string }[] = [];
  /** Pages that show the text of a DOCX/TXT original in the browser (scripts/reading-pages.py), newest version first. */
  const readings: { url: string; from: string }[] = [];
  const many = w.records.length > 1;
  for (const rec of [...w.records].reverse()) {
    const r = recordById.get(rec.id);
    if (r) add(r, many ? ` · ${r.publicationDate ?? "undated"} version` : "");
  }
  function add(r: CatalogRecord, suffix: string) {
    if (r.sitePaper) {
      const v = r.sitePaper.versions.at(-1)!;
      pdfs.push({
        url: `${site.url}${versionPdfPath(r.id, v.version)}`,
        bytes: v.bytes,
        label: `PDF v${v.version}`,
      });
    }
    if (r?.hostedPdfs)
      for (const f of r.hostedPdfs)
        pdfs.push({
          url: `${site.url}${servedPdfPath(r.id, f.name)}`,
          bytes: f.bytes,
          label:
            (f.source === "homepage" ? "PDF (homepage edition)" : "PDF") +
            suffix,
        });
    // While object storage is offline: the same PDF as served by the homepage itself.
    if (r?.homepagePdfs)
      for (const f of r.homepagePdfs)
        pdfs.push({ url: f.url, bytes: f.bytes, label: "PDF" + suffix });
    if (r?.originalFiles)
      for (const f of r.originalFiles)
        originals.push({
          url: `${site.url}${servedPdfPath(r.id, f.name)}`,
          format: f.format,
          name: f.originalName,
          bytes: f.bytes,
        });
    r?.originalFiles?.forEach((f, n) => {
      if (hasReadingPage(f)) readings.push({ url: `${site.url}${readingPath(r.id, n)}`, from: f.format });
    });
    if (r?.renderedPdfs)
      for (const f of r.renderedPdfs)
        renderings.push({
          url: `${site.url}${servedPdfPath(r.id, f.name)}`,
          bytes: f.bytes,
          from: f.source.replace(/^.*\.(\w+)$/, "$1"),
        });
  }
  // A PDF that so far exists only on the homepage itself (kept there; not yet in P/A storage).
  if (!pdfs.length)
    for (const f of w.files)
      if (f.state === "homepage-only" && f.url)
        pdfs.push({ url: f.url, bytes: f.bytes, label: "PDF" });
  return { pdfs, originals, renderings, readings };
}

export function GET() {
  const used = new Set<string>();
  const works = ledger.works.map((w) => {
    const latest = w.records.at(-1);
    const r = latest ? recordById.get(latest.id) : undefined;
    const h = w.homepage.map((x) => homepage.get(x.slug)).find(Boolean);
    let slug =
      w.homepage[0]?.slug ??
      (latest?.paid
        ? latest.paid.replace(/^PAID:(\d{4}):(\d+)$/, "paid-$1-$2")
        : (latest?.id ?? w.id).toLowerCase());
    while (used.has(slug)) slug = `${slug}-2`;
    used.add(slug);
    const { pdfs, originals, renderings, readings } = filesOf(w);
    /** PhilArchive page of a full text that was opened and checked; PhilPapers alone is a bibliographic record. */
    const elsewhere =
      w.records.map((x) => fullTextElsewhere(x.id)).find(Boolean) ??
      // A work listed on PhilPapers that has no record page on this site.
      w.philpapers.map((p) => checkedFullText(p.url.split("/rec/")[1] ?? "")).find(Boolean) ??
      null;
    const philarchive = elsewhere?.url ?? null;
    return {
      slug,
      /** Catalogue records merged into this work (ties it to "representative" below). */
      records: w.records.map((x) => x.id),
      /** Other homepage URLs of the same work (entries merged into it); the homepage redirects them here. */
      aliases: [...w.homepage.slice(1).map((x) => x.slug), ...w.records.map((x) => x.paid?.replace(/^PAID:(\d{4}):(\d+)$/, "paid-$1-$2")).filter((x): x is string => !!x)].filter((x) => x !== slug),
      paid: latest?.paid ?? null,
      title: w.title,
      subtitle: w.subtitle,
      authors: (r?.authors ?? ["Naoto Fujie"]).map((a) =>
        /fujie/i.test(a) ? "Naoto Fujie" : a,
      ),
      date: w.latestDate,
      /** Date of the earliest dated version (first appearance). Revisions never move it; null if no version is dated. */
      firstDate: w.records.map((x) => x.date).filter((d): d is string => !!d).sort()[0] ?? null,
      /** Date of the latest version (most recent revision). */
      latestDate: w.latestDate,
      year: (w.latestDate ?? h?.year ?? "").slice(0, 4) || null,
      category: h?.category ?? null,
      abstract: r?.abstract || h?.abstract || null,
      keywords: r?.sitePaper?.keywords ?? h?.keywords ?? [],
      license: r?.license ?? null,
      status: r?.sitePaper
        ? "Preprint"
        : r
          ? "Repository deposit"
          : (h?.status ?? "Listed on PhilPapers"),
      page: r ? recordUrl(r) : null,
      fullText: pdfs.length
        ? "pdf"
        : renderings.length || originals.length
          ? "original-file"
          : philarchive
            ? "philarchive"
            : "unavailable",
      philarchive,
      philarchiveFormat: elsewhere?.format ?? null,
      pdfs,
      renderings,
      readings,
      originals,
      philpapers:
        w.philpapers
          .filter((p) => p.service === "philpapers")
          .map((p) => p.url)[0] ?? null,
    };
  });
  return Response.json(
    {
      schema: "pa-site-feed/1",
      source: `${site.url}/export/site-feed.json`,
      count: works.length,
      /** The eleven representative and eleven independent works (lib/representative.ts). Every other work is the research archive. */
      representative: representativeWorks,
      /** Systems and apps with how far each exists; the author's site shows the same statements. */
      systems: techSystems.map((s) => ({ id: s.id, title: s.title, summary: s.summary, stage: STAGE[s.stage].en, url: s.url, code: s.code })),
      apps: apps.map((a) => ({ id: a.id, title: a.title, url: a.url, state: a.state })),
      works,
    },
    { headers: { "cache-control": "public, max-age=600" } },
  );
}
