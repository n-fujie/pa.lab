import type { Metadata } from "next";
import { site } from "@/lib/site";
import { locales, type Locale, localeHref } from "@/lib/i18n/config";

/** Per-page metadata with canonical URL and hreflang alternates. `path` excludes the locale prefix. */
export function pageMetadata(locale: Locale, path: string, title: string, description?: string): Metadata {
  const languages = Object.fromEntries(locales.map((l) => [l, localeHref(l, path)]));
  return {
    title,
    description,
    alternates: { canonical: localeHref(locale, path), languages: { ...languages, "x-default": localeHref("en", path) } },
    openGraph: { title, description, url: localeHref(locale, path), siteName: "P/A Institute", type: "website", locale: locale === "ja" ? "ja_JP" : "en_GB", images: [{ url: "/video/xenoscience-reel.jpg", width: 1280, height: 738, alt: "P/A Institute — AI, Technology & Philosophy Lab" }] },
    robots: site.urlConfigured ? undefined : { index: false, follow: false },
  };
}
