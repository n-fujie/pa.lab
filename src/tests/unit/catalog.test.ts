import { describe, expect, it } from "vitest";
import ppSourceJson from "@/data/catalog/philpapers-source.json";
import validationJson from "@/data/catalog/validation.json";
import { books, catalog, recordById, records, researchInProgress, selectedWorks, bookById, toBibtex, toRis, primaryUrl, publicationLinks } from "@/lib/catalog";
import { legacyPublicationTargets } from "@/lib/legacy";
import { publications as legacy } from "@/data/publications/publications";
import { experiments } from "@/data/experiments/experiments";
import { formerProgrammeIds, programmes } from "@/data/programmes";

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

describe("publication links (P/A Institute, 2 December 2026)", () => {
  const ppSource = ppSourceJson as Record<string, string>;
  const validation = validationJson as { doiUnresolved: string[] };

  it("uses only stored URLs: every PhilPapers/PhilArchive link comes from the author's list", () => {
    for (const r of records) {
      for (const x of publicationLinks(r)) {
        if (x.label === "PhilPapers" || x.label === "PhilArchive") expect(ppSource[x.url]).toBeTruthy();
        if (x.label === "Zenodo") expect(x.url).toBe(r.zenodoRecord);
        if (x.label === "DOI") expect(x.url).toBe(`https://doi.org/${r.doi}`);
      }
    }
  });

  it("never links a DOI that failed to resolve", () => {
    for (const r of records) {
      if (r.doi && validation.doiUnresolved.includes(r.doi)) expect(publicationLinks(r).some((x) => x.label === "DOI")).toBe(false);
    }
  });

  it("gives every record a direct title link, PhilPapers first where one exists", () => {
    for (const r of records) {
      const url = primaryUrl(r);
      expect(url).toMatch(/^https:\/\//);
      if (r.philpapersRecord) expect(url).toBe(r.philpapersRecord);
    }
  });

  it("attaches a PhilPapers link only where the listed title matches the record title", () => {
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    for (const r of records) {
      for (const url of [r.philpapersRecord, r.philarchiveRecord]) {
        if (!url) continue;
        const listed = norm(ppSource[url]);
        const full = norm(`${r.title} ${r.subtitle ?? ""}`);
        expect(full.startsWith(listed) || norm(r.title) === listed).toBe(true);
      }
    }
  });

  it("maps former programme ids to current programmes", () => {
    const ids = new Set(programmes.map((p) => p.id));
    for (const to of Object.values(formerProgrammeIds)) expect(ids.has(to)).toBe(true);
    expect(programmes).toHaveLength(9);
  });
});
