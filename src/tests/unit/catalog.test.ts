import { editions } from "@/lib/pdf-store";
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
    for (const r of catalog.records) {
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

  it("shows no Zenodo links (record pages, PDFs, files); DOIs are kept", () => {
    const zen = /zenodo\.org/i;
    for (const r of records) {
      expect(r.zenodoRecord).toBeNull();
      expect(zen.test(r.pdf ?? "")).toBe(false);
      expect(r.files.some((f) => zen.test(f.url))).toBe(false);
      expect(publicationLinks(r).some((x) => zen.test(x.url))).toBe(false);
      expect(zen.test(toBibtex(r)) || zen.test(toRis(r))).toBe(false);
    }
    expect(records.filter((r) => r.doi?.startsWith("10.5281/zenodo.")).length).toBeGreaterThan(700);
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
        // A full-text link is the PhilArchive page of a record on that list (checked in philarchive-fulltext.json).
        if (x.label.endsWith("(full text)")) expect(Object.keys(ppSource).some((u) => u.endsWith(`/rec/${x.url.split("/rec/")[1]}`))).toBe(true);
        else if (x.label.startsWith("PhilPapers") || x.label === "PhilArchive") expect(ppSource[x.url]).toBeTruthy();
        if (x.label === "DOI") expect(x.url).toBe(`https://doi.org/${r.doi}`);
      }
    }
  });

  it("never links a DOI that failed to resolve", () => {
    for (const r of records) {
      if (r.doi && validation.doiUnresolved.includes(r.doi)) expect(publicationLinks(r).some((x) => x.label === "DOI")).toBe(false);
    }
  });

  it("links a title only to a verified destination", () => {
    for (const r of records) {
      const url = primaryUrl(r);
      const links = publicationLinks(r);
      if (url === null) {
        expect(links.every((x) => !x.verified)).toBe(true);
      } else {
        expect(url).toMatch(/^https:\/\//);
        expect(links.find((x) => x.url === url)?.verified).toBe(true);
        expect(url).toBe(links.find((x) => x.verified)?.url);
      }
      // A Zenodo deposit always has a verified title link.
      if (r.zenodoRecord) expect(url).not.toBeNull();
    }
  });

  it("attaches each PhilPapers / PhilArchive URL to exactly one work", () => {
    const owners = new Map<string, string[]>();
    for (const r of records) for (const u of [r.philpapersRecord, r.philarchiveRecord]) if (u) owners.set(u, [...(owners.get(u) ?? []), r.id]);
    for (const [, ids] of owners) expect(ids).toHaveLength(1);
    expect(owners.size).toBe(Object.keys(ppSource).length);
  });

  it("does not send different works to the same title link", () => {
    const seen = new Map<string, string>();
    for (const r of records) {
      const url = primaryUrl(r);
      if (!url) continue;
      expect(seen.get(url) ?? r.id).toBe(r.id);
      seen.set(url, r.id);
    }
  });

  it("attaches a PhilPapers link only where the listed title matches the record title", () => {
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const raw = new Map(catalog.records.map((r) => [r.id, r.title]));
    for (const r of records) {
      for (const url of [r.philpapersRecord, r.philarchiveRecord]) {
        if (!url) continue;
        const listed = norm(ppSource[url]);
        const full = norm(r.firstTitle ?? `${r.title} ${r.subtitle ?? ""}`);
        // Or the title of the current edition, where the author retitled the work.
        const ed = editions.get(r.id);
        const edTitle = ed ? norm(`${ed.title} ${ed.subtitle ?? ""}`) : "";
        expect(full.startsWith(listed) || norm(r.title) === listed || norm(raw.get(r.id) ?? "") === listed || edTitle.startsWith(listed) || (ed !== undefined && listed.startsWith(norm(ed.title))), `${r.id}: ${listed}`).toBe(true);
      }
    }
  });

  it("maps former programme ids to current programmes", () => {
    const ids = new Set(programmes.map((p) => p.id));
    for (const to of Object.values(formerProgrammeIds)) expect(ids.has(to)).toBe(true);
    expect(programmes).toHaveLength(9);
  });
});
