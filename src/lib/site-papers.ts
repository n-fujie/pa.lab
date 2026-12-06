/**
 * Papers published directly on this site, before (or without) a DOI.
 *
 * Data: src/data/catalog/site-papers.json, written by scripts/papers.mjs.
 * PDFs: public/papers/<id>/v<n>.pdf — every published version is kept.
 *
 * Rules:
 *  - The page URL /<locale>/publications/<id> never changes, including when a DOI is added.
 *  - A DOI is shown as the paper's DOI only when doi.status is "registered", which the
 *    script sets only after https://doi.org/<doi> was seen redirecting to this page.
 *    A pending or failed DOI is never shown as a DOI.
 *  - Every paper is labelled as a preprint that is not peer reviewed.
 */
import data from "@/data/catalog/site-papers.json";
import { localePrefix } from "@/lib/i18n/config";

export type DoiStatus = "none" | "pending" | "registered" | "failed";

export const DOI_STATUS_LABEL: Record<DoiStatus, { en: string; ja: string }> = {
  none: { en: "Not registered", ja: "未登録" },
  pending: { en: "Registration pending", ja: "登録待ち" },
  registered: { en: "Registered", ja: "登録済み" },
  failed: { en: "Registration failed", ja: "登録失敗" },
};

export type SitePaperVersion = {
  version: number;
  publishedAt: string; // ISO date the version went online
  title: string;
  subtitle: string | null;
  authors: string[];
  abstract: string;
  keywords: string[];
  license: string;
  publicationDate: string; // YYYY-MM-DD
  pdf: string; // site path, /papers/<id>/v<n>.pdf
  sha256: string;
  bytes: number;
  note: string | null;
};

export type SitePaper = {
  id: string; // permanent, used in the URL
  paid: string; // PAID:YYYY:NNNNNN
  doi: {
    status: DoiStatus;
    /** The DOI value. Present for pending, registered and failed; shown publicly only when registered. */
    value: string | null;
    /** When doi.org was seen resolving to this page (required for "registered"). */
    verifiedAt: string | null;
  };
  versions: SitePaperVersion[];
};

export const sitePapers = (data as { papers: SitePaper[] }).papers;

export const currentVersion = (p: SitePaper) => p.versions[p.versions.length - 1];

/** Public PDF path of a version, inside the paper's own directory (Google Scholar same-subdirectory rule). */
export const versionPdfPath = (id: string, version: number, locale: "en" | "ja" = "en") => `${localePrefix(locale)}/publications/${id}/v${version}.pdf`;

/** The DOI that may be shown and cited: only a registered, resolution-checked one. */
export const publicDoi = (p: SitePaper): string | null => (p.doi.status === "registered" && p.doi.value && p.doi.verifiedAt ? p.doi.value : null);
