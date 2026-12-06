import type { NextConfig } from "next";
import pdfStore from "./src/data/catalog/pdf-store.json";
import originalStore from "./src/data/catalog/original-files.json";
import renderedStore from "./src/data/catalog/rendered-pdfs.json";

const isDev = process.env.NODE_ENV !== "production";

// No third-party scripts, fonts, or analytics. The Archive API is fetched server-side only.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
  async headers() {
    // PDFs may be shown in a frame by this site and by the author's homepage. A path gets exactly one rule:
    // on Vercel a later rule does not replace a header set by an earlier one.
    const pdfHeaders = [
      ...securityHeaders.filter((h) => h.key !== "Content-Security-Policy" && h.key !== "X-Frame-Options"),
      { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://nfujie.painstitute.io https://www.platodesignlab.com https://platodesignlab.com" },
    ];
    return [
      { source: "/:path((?!(?:(?:en|ja)/)?publications/[^/]+/[^/]+\\.pdf$|papers/[^/]+/[^/]+\\.pdf$).*)", headers: securityHeaders },
      { source: "/publications/:id/:file([^/]+\\.pdf)", headers: pdfHeaders },
      { source: "/:locale(en|ja)/publications/:id/:file([^/]+\\.pdf)", headers: pdfHeaders },
      { source: "/papers/:id/:file([^/]+\\.pdf)", headers: pdfHeaders },
      // ?download=1 saves the PDF instead of opening it, as it does for PDFs held in object storage.
      { source: "/:locale(en|ja)/publications/:id/:file(v\\d+\\.pdf)", has: [{ type: "query" as const, key: "download" }], headers: [{ key: "Content-Disposition", value: "attachment" }] },
      { source: "/publications/:id/:file(v\\d+\\.pdf)", has: [{ type: "query" as const, key: "download" }], headers: [{ key: "Content-Disposition", value: "attachment" }] },
      { source: "/papers/:id/:file(v\\d+\\.pdf)", has: [{ type: "query" as const, key: "download" }], headers: [{ key: "Content-Disposition", value: "attachment" }] },
    ];
  },
  // PDFs of papers published on this site are also served inside the paper's own
  // directory (/<locale>/publications/<id>/v<n>.pdf), as Google Scholar requires
  // citation_pdf_url to be in the same subdirectory as the abstract page.
  // The /papers/<id>/v<n>.pdf URLs stay valid.
  async rewrites() {
    // Recovered repository-deposit PDFs live in object storage (src/data/catalog/pdf-store.json)
    // and are served from the same directory; the page URL does not depend on the storage provider.
    const deposited = pdfStore.files
      .filter((f) => f.source !== "site-paper")
      .map((f) => ({ source: `/:locale(en|ja)/publications/${f.id}/${f.name}`, destination: `${pdfStore.baseUrl}/${f.blobPath}` }));
    // Original deposited files that are not PDFs (DOCX, TXT), served unchanged.
    const originals = originalStore.files.map((f) => ({ source: `/:locale(en|ja)/publications/${f.id}/${f.name}`, destination: `${originalStore.baseUrl}/${f.blobPath}` }));
    // Reading PDFs laid out from those originals (labelled as such on every page that links them).
    const rendered = renderedStore.files.map((f) => ({ source: `/:locale(en|ja)/publications/${f.id}/${f.name}`, destination: `${renderedStore.baseUrl}/${f.blobPath}` }));
    // English pages have no prefix since 6 December 2026. Object-store files keep their prefixed URLs (/en/publications/<id>/<file>).
    return [
      { source: "/:locale(en|ja)/publications/:id/:file(v\\d+\\.pdf)", destination: "/papers/:id/:file" },
      { source: "/publications/:id/:file(v\\d+\\.pdf)", destination: "/papers/:id/:file" },
      ...deposited, ...originals, ...rendered,
    ];
  },
};

export default nextConfig;
