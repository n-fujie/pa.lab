import { describe, expect, it } from "vitest";
import { pdfStore } from "@/lib/pdf-store";
import { recordById, records } from "@/lib/catalog";
import ledger from "@/data/catalog/ledger.json";
import { depositedPdfs, originalFiles, originalStore } from "@/lib/pdf-store";

describe("PDF store", () => {
  it("every stored PDF belongs to a known work and has a URL-safe served name", () => {
    for (const f of pdfStore.files) {
      expect(recordById.has(f.id)).toBe(true);
      expect(f.name).toMatch(/^[A-Za-z0-9._-]+\.pdf$/);
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(f.blobPath.startsWith(`pa-lab/publications/${f.id}/`)).toBe(true);
    }
  });
  it("hosted PDFs are served from the work's own directory, never from Zenodo", () => {
    for (const r of records.filter((x) => x.hostedPdfs?.length)) {
      expect(r.pdf).toMatch(new RegExp(`/en/publications/${r.id}/[^/]+\\.pdf$`));
      for (const f of r.files) expect(f.url).not.toMatch(/zenodo\.org/);
    }
  });
  it("every catalog work is in the ledger, and its status matches what the site serves", () => {
    const status = new Map<string, string>();
    for (const w of ledger.works) for (const r of w.records) status.set(r.id, w.status);
    for (const r of records) {
      const s = status.get(r.id);
      expect(s).toBeDefined();
      // The ledger records what is held, whether or not object storage is serving it right now.
      if (r.sitePaper || depositedPdfs.get(r.id)?.length) expect(s).toBe("pdf");
      else if (originalFiles.get(r.id)?.length) expect(["original-file", "pdf"]).toContain(s);
      else expect(["lost", "no-file-known", "held", "pdf"]).toContain(s);
    }
  });
  it("original files are served unchanged from the work's directory", () => {
    for (const f of originalStore.files) {
      expect(recordById.has(f.id)).toBe(true);
      expect(f.name).toMatch(/^[A-Za-z0-9._-]+\.(docx|txt|zip)$/);
      expect(f.blobPath.startsWith(`pa-lab/originals/${f.id}/`)).toBe(true);
      expect(f.sha256).toMatch(/^[0-9a-f]{64}$/);
    }
  });
});
