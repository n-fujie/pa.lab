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
import availability from "@/data/press/file-availability.json";
import factsJson from "@/data/press/file-facts.json";
import editionsJson from "@/data/press/editions.json";

/**
 * Files the site can serve itself: held in the P/A Press store with a matching SHA-256 and small enough for the
 * web host (scripts/press-store.mjs writes file-availability.json; scripts/static-pages.mjs copies them in).
 */
const availableFiles = (availability as { files: Record<string, { served: boolean; stored: boolean }> }).files;
export const servedOnSite = (blobPath: string) => availableFiles[blobPath]?.served === true;
export const storedInPress = (blobPath: string) => availableFiles[blobPath]?.stored === true;

export type StoredPdf = {
  id: string;
  name: string;
  originalName: string;
  blobPath: string;
  bytes: number;
  sha256: string;
  source: "zenodo-deposit" | "site-paper" | "homepage" | "philarchive" | "press-edition" | "earlier-edition";
};

/**
 * A non-PDF file of a work (DOCX, TXT), served unchanged: recovered from the original deposit and checksum-verified,
 * or, with source "philarchive", the file the author published on PhilArchive.
 */
export type OriginalFile = { id: string; name: string; originalName: string; format: string; blobPath: string; bytes: number; sha256: string; md5: string; source?: "philarchive" | "press-edition" | "earlier-edition" };
export const originalStore = originals as { schema: string; provider: string; baseUrl: string; files: OriginalFile[] };
export const originalFiles = new Map<string, OriginalFile[]>();
for (const f of originalStore.files) if (servedOnSite(f.blobPath)) originalFiles.set(f.id, [...(originalFiles.get(f.id) ?? []), f]);

export const pdfStore = store as { schema: string; provider: string; baseUrl: string; files: StoredPdf[] };

/**
 * PDFs of a catalog work served from object storage (site papers are listed in site-papers.json instead):
 * the PDF of the original deposit first, then a PDF the author published on the personal homepage.
 */
export const depositedPdfs = new Map<string, StoredPdf[]>();
for (const f of pdfStore.files) if (f.source !== "site-paper" && servedOnSite(f.blobPath)) depositedPdfs.set(f.id, [...(depositedPdfs.get(f.id) ?? []), f]);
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
for (const f of renderedStore.files) if (servedOnSite(f.blobPath)) renderedPdfs.set(f.id, [...(renderedPdfs.get(f.id) ?? []), f]);

/**
 * Stored files are served from this site's own domain (Cloudflare static assets), one by one as listed in
 * file-availability.json. Vercel Blob, the earlier store, has refused every request since 2026-12-05; nothing links to it.
 */
export const OBJECT_STORE_ONLINE = true;

/** PDFs the personal homepage serves itself (www.platodesignlab.com/papers/), mapped to P/A records (homepage-copies.json). */
export type HomepageCopy = { id: string; name: string; url: string; bytes: number; sha256: string; match: string };
export const homepageCopies = new Map<string, HomepageCopy[]>();
for (const f of (homeCopies as { files: (HomepageCopy & { available?: boolean })[] }).files) if (f.available !== false) homepageCopies.set(f.id, [...(homepageCopies.get(f.id) ?? []), f]);

/** Page count and language read from each published file, and the cover (page 1 of the current PDF): scripts/file-facts.py. */
type Facts = { files: Record<string, { sha256: string; pages: number | null; language: "en" | "ja" | null }>; covers: Record<string, { width: number; height: number }> };
const facts = factsJson as unknown as Facts;
const factsBySha = new Map(Object.values(facts.files).map((f) => [f.sha256, f]));
export const fileFacts = (sha256: string | undefined) => (sha256 ? factsBySha.get(sha256) ?? null : null);
export const coverOf = (id: string) => (facts.covers[id] ? { src: `/covers/${id}.jpg`, width: facts.covers[id].width, height: facts.covers[id].height } : null);

/** Current editions (src/data/press/editions.json, written by scripts/press.mjs edition). */
export type EditionFile = { name: string; format: string; bytes: number; sha256: string; source: string; pages?: number };
export type Edition = { title: string; subtitle: string | null; date: string | null; label: string | null; language: string | null; registeredAt: string; basis: string; files: EditionFile[]; replaces: string[];
  /** Rights statement and abstract printed in the edition, where they differ from those of the original deposit. */
  rights?: string | null; abstract?: string | null;
  /** DOI of this edition, where its file is itself a public deposit. */
  doi?: string;
  /** Editions this one follows; their files stay published at their own URLs. */
  earlier?: { title: string; subtitle: string | null; date: string | null; label: string | null; files: EditionFile[] }[] };
export const editions = new Map(Object.entries((editionsJson as unknown as { works: Record<string, Edition> }).works));
for (const [id, e] of editions) {
  const served = e.files.filter((f) => servedOnSite(`press/${id}/${f.name}`));
  const pdfs = served.filter((f) => f.format === "pdf").map((f) => ({ id, name: f.name, originalName: f.name, blobPath: `press/${id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, source: "press-edition" as const }));
  const others = served.filter((f) => f.format !== "pdf").map((f) => ({ id, name: f.name, originalName: f.name, format: f.format.toUpperCase(), blobPath: `press/${id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, md5: "", source: "press-edition" as const }));
  const earlierPdfs = (e.earlier ?? []).flatMap((x) => x.files).filter((f) => f.format === "pdf" && servedOnSite(`press/${id}/${f.name}`)).map((f) => ({ id, name: f.name, originalName: f.name, blobPath: `press/${id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, source: "earlier-edition" as const }));
  const earlierOthers = (e.earlier ?? []).flatMap((x) => x.files).filter((f) => f.format !== "pdf" && servedOnSite(`press/${id}/${f.name}`)).map((f) => ({ id, name: f.name, originalName: f.name, format: f.format.toUpperCase(), blobPath: `press/${id}/${f.name}`, bytes: f.bytes, sha256: f.sha256, md5: "", source: "earlier-edition" as const }));
  if (pdfs.length) depositedPdfs.set(id, [...pdfs, ...earlierPdfs, ...(depositedPdfs.get(id) ?? []).filter((f) => !e.replaces.includes(f.blobPath))]);
  if (others.length || earlierOthers.length || e.replaces.length) originalFiles.set(id, [...others, ...earlierOthers, ...(originalFiles.get(id) ?? []).filter((f) => !e.replaces.includes(f.blobPath))]);
  if (e.replaces.length) for (const [k, v] of renderedPdfs) if (k === id) renderedPdfs.set(k, v.filter((f) => !e.replaces.includes(f.blobPath)));
}
