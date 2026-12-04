import { describe, expect, it } from "vitest";
import { pdfStore } from "@/lib/pdf-store";
import { recordById, records } from "@/lib/catalog";
import unrecovered from "@/data/catalog/pdf-unrecovered.json";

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
  it("every work either has a PDF here or is listed as not recovered", () => {
    const withPdf = new Set(records.filter((r) => r.sitePaper || r.hostedPdfs?.length).map((r) => r.id));
    const missing = new Set(unrecovered.works.map((w) => w.id));
    for (const r of records) expect(withPdf.has(r.id) !== missing.has(r.id)).toBe(true);
  });
});
