import { describe, expect, it } from "vitest";
import { books, catalog, recordById, records, researchInProgress, selectedWorks, bookById, toBibtex, toRis } from "@/lib/catalog";
import { legacyPublicationTargets } from "@/lib/legacy";
import { publications as legacy } from "@/data/publications/publications";
import { experiments } from "@/data/experiments/experiments";
import { programmes } from "@/data/programmes";

describe("publication catalog", () => {
  it("has unique ids", () => {
    expect(new Set(records.map((r) => r.id)).size).toBe(records.length);
  });

  it("uses only identifiers that match their source record", () => {
    for (const r of records) {
      if (r.zenodoRecord) {
        const id = r.zenodoRecord.split("/").pop();
        expect(r.doi).toBe(`10.5281/zenodo.${id}`);
      } else {
        expect(r.doi).toBeNull();
      }
      if (r.philpapersRecord) expect(r.philpapersRecord).toMatch(/^https:\/\/philpapers\.org\/(rec|archive)\/[A-Z0-9-]+$/);
      if (r.philarchiveRecord) expect(r.philarchiveRecord).toMatch(/^https:\/\/philarchive\.org\/(rec|archive)\/[A-Z0-9-]+$/);
    }
  });

  it("never marks a deposit as peer reviewed", () => {
    expect(records.every((r) => r.peerReviewed !== (true as unknown))).toBe(true);
    expect(records.filter((r) => r.publicationType === "repository-deposit").every((r) => r.peerReviewed === false)).toBe(true);
  });

  it("excludes records whose creator is not the author", () => {
    for (const s of catalog.suppliedIdCheck.filter((x) => !x.authorshipVerified)) {
      expect(recordById.has(`zenodo-${s.id}`)).toBe(false);
    }
    for (const r of records.filter((x) => x.zenodoRecord)) expect(r.authors.some((a) => /naoto, fujie/i.test(a))).toBe(true);
  });

  it("assigns only known programmes", () => {
    const ids = new Set(programmes.map((p) => p.id));
    for (const r of records) for (const p of r.programmes) expect(ids.has(p)).toBe(true);
  });
});

describe("books", () => {
  it("has one entry per ASIN with an Amazon product link", () => {
    expect(new Set(books.map((b) => b.asin)).size).toBe(books.length);
    for (const b of books) {
      expect(b.asin).toMatch(/^B0[A-Z0-9]{8}$/);
      expect(b.amazonUrl).toBe(`https://www.amazon.co.uk/dp/${b.asin}`);
      expect(b.isbn).toBeNull();
    }
  });
});

describe("selected works", () => {
  it("references only verified records", () => {
    for (const w of selectedWorks)
      for (const ref of w.refs) expect(ref.kind === "pub" ? recordById.has(ref.id) : bookById.has(ref.id)).toBe(true);
  });
  it("keeps unverified titles out of selected works", () => {
    const sel = new Set(selectedWorks.map((w) => w.title));
    for (const w of researchInProgress) expect(sel.has(w.title)).toBe(false);
  });
});

describe("preservation", () => {
  it("keeps every first-version publication URL reachable", () => {
    for (const p of legacy) expect(legacyPublicationTargets[p.id], p.id).toBeTruthy();
  });
  it("keeps all experiment records and classifies each", () => {
    expect(experiments.length).toBeGreaterThanOrEqual(7);
    for (const e of experiments) expect(e.evidenceClass).toBeTruthy();
  });
});

describe("citation export", () => {
  it("produces BibTeX and RIS with the DOI", () => {
    const r = records.find((x) => x.doi)!;
    expect(toBibtex(r)).toContain(`doi = {${r.doi!.replace(/_/g, "\\_")}}`);
    expect(toRis(r)).toContain(`DO  - ${r.doi}`);
  });
});
