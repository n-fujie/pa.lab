import { NextResponse, type NextRequest } from "next/server";
import { CANONICAL_ORIGIN, RETIRED_HOSTS } from "@/lib/site";

/**
 * English is the default language and is served at the root: /research, /publications/<id>.
 * Other languages keep their prefix: /ja/research. Pages are still built under app/[locale]; a request
 * without a prefix is rewritten to the English build. Old /en/... URLs redirect permanently to the root form,
 * so links and citations made before 6 December 2026 keep working.
 */
const SECTIONS = new Set([
  "about", "books", "community", "join", "contact", "essays", "experiments", "institute", "laboratory", "methods", "policies",
  "press", "projects", "publications", "research", "research-history", "research-map", "support", "systems", "technology", "theories", "capital", "review", "editorial", "infrastructure",
]);

export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // The former domain (if it is ever pointed at this project again) sends every path to the same page on the canonical domain.
  const host = (req.headers.get("host") || "").toLowerCase().replace(/:\d+$/, "");
  if (RETIRED_HOSTS.includes(host)) {
    const path = pathname === "/en" || pathname.startsWith("/en/") ? pathname.slice(3) || "/" : pathname;
    return NextResponse.redirect(`${CANONICAL_ORIGIN}${path}${search}`, 308);
  }
  // Japanese pages are withdrawn (2026-12-18): old /ja/... links go to the same page in English.
  if (pathname === "/ja" || pathname.startsWith("/ja/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url, 308);
  }
  const first = pathname.split("/")[1] ?? "";
  if (pathname === "/" || SECTIONS.has(first)) {
    const url = req.nextUrl.clone();
    url.pathname = `/en${pathname === "/" ? "" : pathname}`;
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = {
  // Files (PDFs, images, feeds) are left to next.config rewrites and the file system.
  matcher: ["/((?!_next/|.*\\.(?:pdf|docx|txt|png|jpe?g|webp|svg|ico|json|xml|webmanifest|js|css|map|mp4)$).*)"],
};
