/**
 * Per-publication share card: which image a publication uses and what the
 * generated card says. Pure functions (no next/og), so they are unit-tested.
 *
 * Generated card: /og/publications/<id> (rendered on first request, then cached).
 * Override: put a 1200 × 630 PNG or JPEG at public/cards/publications/<id>.png|jpg
 * and list it in src/data/card-overrides.json as { "<id>": "/cards/publications/<id>.png" }.
 */
import overrides from "@/data/card-overrides.json";
import validation from "@/data/catalog/validation.json";
import type { CatalogRecord } from "@/lib/catalog";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export const cardOverrides = overrides as Record<string, string>;

/** Path (site-relative) of the share image for a publication. */
export function cardPath(id: string): string {
  return cardOverrides[id] ?? `/og/publications/${encodeURIComponent(id)}`;
}

/** Zenodo stores the author as "Naoto, Fujie" (given name first); show it as written by the author. */
export function displayAuthor(a: string): string {
  return a.trim().toLowerCase() === "naoto, fujie" ? "Naoto Fujie" : a;
}

export function reviewText(r: Pick<CatalogRecord, "peerReviewed" | "sitePaper">): string {
  if (r.sitePaper) return "Preprint · Not peer reviewed";
  return r.peerReviewed === false ? "Not peer reviewed" : "Peer review not stated";
}

/** A DOI is printed on the card only when it resolved at doi.org when last checked. */
export function cardFootnote(r: Pick<CatalogRecord, "peerReviewed" | "doi" | "sitePaper"> & { paid?: string | null }): string {
  const unresolved = (validation as { doiUnresolved?: string[] }).doiUnresolved ?? [];
  const doi = r.doi && !unresolved.includes(r.doi) ? `DOI ${r.doi}` : null;
  return [reviewText(r), doi ?? r.paid ?? null].filter(Boolean).join(" · ");
}
