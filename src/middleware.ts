import { NextResponse, type NextRequest } from "next/server";

/**
 * English is the default language and is served at the root: /research, /publications/<id>.
 * Other languages keep their prefix: /ja/research. Pages are still built under app/[locale]; a request
 * without a prefix is rewritten to the English build. Old /en/... URLs redirect permanently to the root form,
 * so links and citations made before 6 December 2026 keep working.
 */
const SECTIONS = new Set([
  "about", "books", "contact", "essays", "experiments", "institute", "laboratory", "methods", "policies",
  "projects", "publications", "research", "research-history", "research-map", "support", "systems", "review", "editorial",
]);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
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
  matcher: ["/((?!_next/|ja(?:/|$)|.*\\.(?:pdf|docx|txt|png|jpe?g|webp|svg|ico|json|xml|webmanifest|js|css|map)$).*)"],
};
