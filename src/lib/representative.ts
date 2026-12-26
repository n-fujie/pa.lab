import data from "@/data/catalog/representative-works.json";
import ledgerJson from "@/data/catalog/ledger.json";
import { bookById, checkedFullText, fullTextElsewhere, isLegacyZenodoDoi, recordById, recordUrl, verifiedExternal } from "@/lib/catalog";
import { servedPdfPath } from "@/lib/pdf-store";
import { hasReadingPage, readingPath } from "@/lib/research-index";
import { versionPdfPath } from "@/lib/site-papers";
import { site } from "@/lib/site";

/**
 * Representative and independent works: the one list shown on this site and, through /export/site-feed.json, on the
 * author's site. Links are read from the work's catalogue record; a link that does not exist is absent, never guessed.
 */
export type WorkTier = "representative" | "independent";
export type Elsewhere = { date: string | null; doi: string | null; url: string | null; label: string | null };
type Source = {
  id: string;
  tier: WorkTier;
  order: number;
  title: string;
  subtitle: string | null;
  record: string | null;
  book: string | null;
  /** A public text by the author outside this catalogue, checked on 27 December 2026. */
  elsewhere?: Elsewhere;
  edition: { file: string | null; date: string | null; label: string | null; pages: number | null; embeddedFiles: number } | null;
};

export type RepresentativeWork = {
  id: string;
  tier: WorkTier;
  order: number;
  title: string;
  subtitle: string | null;
  /** The public edition the links below open. Null when this site opens none. */
  edition: { date: string | null; label: string | null; pages: number | null; bytes: number | null; embeddedFiles: number } | null;
  /** Public text outside this catalogue. The DOI is a number, not a link. */
  elsewhere: Elsewhere | null;
  record: string | null;
  page: string | null;
  read: { url: string; label: "Read PDF" | "Read online" } | null;
  download: { url: string; label: string; bytes: number | null } | null;
  epub: { url: string; bytes: number | null } | null;
  /** Full text checked on PhilArchive. */
  philarchive: { url: string; format: string } | null;
  philpapers: string | null;
  doi: string | null;
  amazon: string | null;
};

/** PhilPapers entries are matched to a work, which may join several catalogue records; the ledger holds that match. */
type LedgerWork = { records: { id: string }[]; philpapers: { service: string; url: string }[] };
const workOf = new Map((ledgerJson as unknown as { works: LedgerWork[] }).works.flatMap((w) => w.records.map((r) => [r.id, w] as const)));

const abs = (path: string) => `${site.url}${path}`;

function resolve(s: Source): RepresentativeWork {
  const r = s.record ? recordById.get(s.record) : undefined;
  if (s.record && !r) throw new Error(`representative-works.json: no catalogue record ${s.record}`);
  const b = s.book ? bookById.get(s.book) : undefined;
  if (s.book && !b) throw new Error(`representative-works.json: no book ${s.book}`);

  let read: RepresentativeWork["read"] = null;
  let download: RepresentativeWork["download"] = null;
  if (r?.sitePaper) {
    const v = r.sitePaper.versions.at(-1)!;
    const url = abs(versionPdfPath(r.id, v.version));
    read = { url, label: "Read PDF" };
    download = { url: `${url}?download=1`, label: "Download PDF", bytes: v.bytes };
  } else if (r?.hostedPdfs?.length) {
    // The file named in "edition" and no other: an edition is never described by one file and opened by another.
    const f = r.hostedPdfs.find((x) => x.name === s.edition?.file);
    if (!f) throw new Error(`representative-works.json: ${s.id} names ${s.edition?.file}, the record serves ${r.hostedPdfs.map((x) => x.name).join(", ")}`);
    const url = abs(servedPdfPath(r.id, f.name));
    read = { url, label: "Read PDF" };
    download = { url: `${url}?download=1`, label: "Download PDF", bytes: f.bytes };
  } else if (r?.originalFiles?.length) {
    const n = r.originalFiles.findIndex(hasReadingPage);
    if (n >= 0) {
      const f = r.originalFiles[n];
      read = { url: abs(readingPath(r.id, n)), label: "Read online" };
      download = { url: `${abs(servedPdfPath(r.id, f.name))}?download=1`, label: `Download ${f.format.toUpperCase()}`, bytes: f.bytes };
    }
  }
  const epub = r?.originalFiles?.find((f) => /^epub$/i.test(f.format));
  const work = r ? workOf.get(r.id) : undefined;
  const philarchive =
    (r && fullTextElsewhere(r.id)) ??
    work?.records.map((x) => fullTextElsewhere(x.id)).find(Boolean) ??
    work?.philpapers.map((p) => checkedFullText(p.url.split("/rec/")[1] ?? "")).find(Boolean) ??
    null;
  return {
    id: s.id,
    tier: s.tier,
    order: s.order,
    title: s.title,
    subtitle: s.subtitle,
    edition:
      read || philarchive
        ? {
            date: s.edition?.date ?? r?.publicationDate ?? null,
            label: s.edition?.label ?? null,
            pages: s.edition?.pages ?? null,
            bytes: download?.bytes ?? null,
            embeddedFiles: s.edition?.embeddedFiles ?? 0,
          }
        : null,
    elsewhere: s.elsewhere ?? null,
    record: s.record,
    page: r ? recordUrl(r) : null,
    read,
    download,
    epub: epub && r ? { url: abs(servedPdfPath(r.id, epub.name)), bytes: epub.bytes } : null,
    philarchive,
    philpapers: (r && verifiedExternal(r.id, "philpapers")) ?? work?.philpapers.find((p) => p.service === "philpapers")?.url ?? null,
    doi: r?.doi && !isLegacyZenodoDoi(r.doi) ? r.doi : null,
    amazon: b?.amazonUrl ?? null,
  };
}

export const representativeWorks: RepresentativeWork[] = (data as { works: Source[] }).works.map(resolve);
export const worksOfTier = (t: WorkTier) => representativeWorks.filter((w) => w.tier === t).sort((a, b) => a.order - b.order);
