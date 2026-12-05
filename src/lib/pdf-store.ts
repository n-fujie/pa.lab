/**
 * Where every PDF published on this site is stored (src/data/catalog/pdf-store.json).
 *
 * PDFs deposited earlier in a repository (recovered and checked against the repository's
 * checksums) are kept in object storage and served from the work's own directory:
 *   /<locale>/publications/<id>/<name>   (rewritten to baseUrl/blobPath in next.config.ts)
 * so the URL never depends on the storage provider. Moving storage = copy objects, change baseUrl.
 */
import store from "@/data/catalog/pdf-store.json";
import originals from "@/data/catalog/original-files.json";
import rendered from "@/data/catalog/rendered-pdfs.json";
import homeCopies from "@/data/catalog/homepage-copies.json";

export type StoredPdf = {
  id: string;
  name: string;
  originalName: string;
  blobPath: string;
  bytes: number;
  sha256: string;
  source: "zenodo-deposit" | "site-paper" | "homepage";
};

/** A non-PDF file of an original deposit (DOCX, TXT), recovered and checksum-verified, served unchanged. */
export type OriginalFile = { id: string; name: string; originalName: string; format: string; blobPath: string; bytes: number; sha256: string; md5: string };
export const originalStore = originals as { schema: string; provider: string; baseUrl: string; files: OriginalFile[] };
export const originalFiles = new Map<string, OriginalFile[]>();
for (const f of originalStore.files) originalFiles.set(f.id, [...(originalFiles.get(f.id) ?? []), f]);

export const pdfStore = store as { schema: string; provider: string; baseUrl: string; files: StoredPdf[] };

/**
 * PDFs of a catalog work served from object storage (site papers are listed in site-papers.json instead):
 * the PDF of the original deposit first, then a PDF the author published on the personal homepage.
 */
export const depositedPdfs = new Map<string, StoredPdf[]>();
for (const f of pdfStore.files) if (f.source !== "site-paper") depositedPdfs.set(f.id, [...(depositedPdfs.get(f.id) ?? []), f]);
for (const fs of depositedPdfs.values()) fs.sort((a, b) => Number(a.source === "homepage") - Number(b.source === "homepage") || b.bytes - a.bytes);

export const servedPdfPath = (id: string, name: string, locale: "en" | "ja" = "en") => `/${locale}/publications/${id}/${name}`;

/**
 * Reading PDFs made from a DOCX/TXT original (src/data/catalog/rendered-pdfs.json): the deposited text laid out
 * as a PDF so it can be read in any browser. Content is the original's; only the layout is new. The original
 * file stays published unchanged next to it, and the rendering is always labelled as such.
 */
export type RenderedPdf = { id: string; name: string; source: string; method: string; blobPath: string; bytes: number; sha256: string; coverage: number };
export const renderedStore = rendered as { schema: string; provider: string; baseUrl: string; files: RenderedPdf[] };
export const renderedPdfs = new Map<string, RenderedPdf[]>();
for (const f of renderedStore.files) renderedPdfs.set(f.id, [...(renderedPdfs.get(f.id) ?? []), f]);

/**
 * Whether object storage (Vercel Blob) is serving files. While false, nothing held only there is linked or embedded
 * anywhere (record pages, the homepage feed): the store answered 403 "store is blocked" from 2026-12-05. The data
 * above is kept unchanged; set this back to true once the store serves again and every file link returns.
 */
export const OBJECT_STORE_ONLINE = false;

/** PDFs the personal homepage serves itself (www.platodesignlab.com/papers/), mapped to P/A records (homepage-copies.json). */
export type HomepageCopy = { id: string; name: string; url: string; bytes: number; sha256: string; match: string };
export const homepageCopies = new Map<string, HomepageCopy[]>();
for (const f of (homeCopies as { files: HomepageCopy[] }).files) homepageCopies.set(f.id, [...(homepageCopies.get(f.id) ?? []), f]);
