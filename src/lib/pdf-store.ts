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
