import type { MetadataRoute } from "next";
import { areas } from "@/data/areas";
import { site } from "@/lib/site";
import { localePrefix, locales } from "@/lib/i18n/config";
import { sections } from "@/data/research/sections";
import { labAreas } from "@/data/laboratory";
import { books, records } from "@/lib/catalog";
import { programmes } from "@/data/programmes";
import { crossProgrammes } from "@/data/cross-programmes";
import { projectNodes } from "@/lib/research/queries";
import { policies } from "@/data/policies";
import { reviewedWorks } from "@/data/review";
import { series } from "@/lib/press";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/research",
    "/community",
    "/join",
    ...sections.map((s) => `/research/${s.id}`),
    "/projects",
    ...projectNodes.map((n) => `/projects/${n.id}`),
    "/laboratory",
    ...labAreas.map((a) => `/laboratory/${a.id}`),
    "/publications",
    "/publications/by-date",
    "/publications/pdf-status",
    ...records.map((r) => `/publications/${r.id}`),
    "/books",
    "/press",
    ...["publications", "monographs", "papers", "technical", "series", "archive", "submissions", "editorial-policy", "about"].map((x) => `/press/${x}`),
    ...series.map((s) => `/press/series/${s.id}`),
    ...books.map((b) => `/books/${b.id}`),
    ...programmes.map((p) => `/research/programmes/${p.id}`),
    ...crossProgrammes.map((p) => `/research/programmes/${p.id}`),
    "/experiments",
    "/systems",
    "/essays",
    "/capital",
    "/technology",
    "/theories",
    ...areas.map((a) => `/research/areas/${a.id}`),
    "/about",
    "/research-map",
    "/methods",
    "/research-history",
    "/institute",
    "/contact",
    "/support",
    "/review",
    "/review/submit",
    "/review/integrity",
    "/review/audits",
    "/review/archive",
    ...reviewedWorks.map((w) => `/review/archive/${w.id}`),
    "/editorial",
    "/infrastructure",
    "/policies",
    ...policies.map((p) => `/policies/${p.id}`),
  ];
  return paths.map((p) => ({
    url: `${site.url}${p}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${site.url}${localePrefix(l)}${p}`])) },
  }));
}
