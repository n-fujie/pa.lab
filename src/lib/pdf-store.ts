/**
 * Where every PDF published on this site is stored (src/data/catalog/pdf-store.json).
 *
 * PDFs deposited earlier in a repository (recovered and checked against the repository's
 * checksums) are kept in object storage and served from the work's own directory:
 *   /<locale>/publications/<id>/<name>   (rewritten to baseUrl/blobPath in next.config.ts)
 * so the URL never depends on the storage provider. Moving storage = copy objects, change baseUrl.
 */
import store from "@/data/catalog/pdf-store.json";

export type StoredPdf = {
  id: string;
  name: string;
  originalName: string;
  blobPath: string;
  bytes: number;
  sha256: string;
  source: "zenodo-deposit" | "site-paper";
};

export const pdfStore = store as { schema: string; provider: string; baseUrl: string; files: StoredPdf[] };

/** PDFs of a catalog work served from object storage (site papers are listed in site-papers.json instead). */
export const depositedPdfs = new Map<string, StoredPdf[]>();
for (const f of pdfStore.files) if (f.source === "zenodo-deposit") depositedPdfs.set(f.id, [...(depositedPdfs.get(f.id) ?? []), f]);

export const servedPdfPath = (id: string, name: string, locale: "en" | "ja" = "en") => `/${locale}/publications/${id}/${name}`;
