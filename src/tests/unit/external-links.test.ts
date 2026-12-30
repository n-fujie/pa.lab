import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { compare, parseExport, remoteId } from "../../../scripts/verify-links.mjs";
import { externalLinks, publicationLinks, records } from "@/lib/catalog";

const work = { title: "Operational Nihilism", subtitle: "The Non-Guaranteed Life" };

describe("PhilPapers link verification", () => {
  it("reads BibTeX, RIS and saved HTML exports", () => {
    const bib = parseExport("@article{FUJONT-2,\n  author = {Fujie, Naoto},\n  title = {Operational Nihilism: The Non-Guaranteed Life},\n  url = {https://philpapers.org/rec/FUJONT-2}\n}\n", "x.bib");
    expect(bib).toEqual([{ id: "FUJONT-2", title: "Operational Nihilism: The Non-Guaranteed Life", authors: ["Fujie, Naoto"] }]);
    const ris = parseExport("TY  - JOUR\nAU  - Fujie, Naoto\nTI  - Operational Nihilism\nUR  - https://philpapers.org/rec/FUJONT-2\nER  - \n", "x.ris");
    expect(ris[0]).toMatchObject({ id: "FUJONT-2", title: "Operational Nihilism" });
    const html = parseExport('<a href="/rec/FUJONT-2">Operational <b>Nihilism</b></a><a href="/rec/FUJONT-2">again</a>', "x.html");
    expect(html).toEqual([{ id: "FUJONT-2", title: "Operational Nihilism", authors: [] }]);
    expect(remoteId("https://philpapers.org/rec/FUJONT-2/")).toBe("FUJONT-2");
  });
  it("distinguishes exact, partial and mismatch; another author is a mismatch", () => {
    expect(compare(work, { title: "Operational Nihilism: The Non-Guaranteed Life", authors: ["Naoto Fujie"] })).toBe("exact");
    expect(compare(work, { title: "OPERATIONAL NIHILISM", authors: [] })).toBe("exact");
    expect(compare(work, { title: "Operational Nihilism. The Non-Guaranteed Life and more", authors: [] })).toBe("partial");
    expect(compare(work, { title: "Something Else Entirely", authors: [] })).toBe("mismatch");
    expect(compare(work, { title: "Operational Nihilism", authors: ["Someone Else"] })).toBe("mismatch");
  });
  it("ignores formatting noise but not a different subtitle", () => {
    expect(compare(work, { title: "OperationalNihilism The Non-GuaranteedLife", authors: [] })).toBe("exact");
    expect(compare(work, { title: "Operational Nihilism Subtitle: The Non-Guaranteed Life", authors: [] })).toBe("exact");
    expect(compare(work, { title: "V5 — Operational Nihilism: The Non-Guaranteed Life", authors: [] })).toBe("exact");
    expect(compare(work, { title: "Operational Nihilsm: The Non-Guaranteed Life", authors: [] })).toBe("partial");
    expect(compare(work, { title: "Operational Realism: The Non-Guaranteed Life", authors: [] })).toBe("mismatch");
  });
  it("shows a PhilPapers / PhilArchive link only when verified", () => {
    const shown = new Set(["exact", "partial", "corrected"]);
    for (const r of records)
      for (const x of publicationLinks(r).filter((l) => l.label !== "DOI" && !l.label.endsWith("(full text)"))) {
        const l = externalLinks[`${r.id}|${x.label.startsWith("PhilPapers") ? "philpapers" : "philarchive"}`];
        expect(l && shown.has(l.status) && l.url === x.url).toBe(true);
      }
  });
  it("calls a link full text only for a verified record whose PhilArchive PDF was checked", async () => {
    const { philarchiveFullTextUrl } = await import("@/lib/catalog");
    const ft = (await import("@/data/catalog/philarchive-fulltext.json")).default as unknown as { records: Record<string, { fullText: boolean }> };
    for (const r of records) {
      const url = philarchiveFullTextUrl(r.id);
      if (!url) continue;
      const remote = url.split("/rec/")[1];
      expect(ft.records[remote]?.fullText).toBe(true);
      expect(["philpapers", "philarchive"].some((svc) => externalLinks[`${r.id}|${svc}`]?.remoteId === remote)).toBe(true);
    }
  });
});

describe("repository DOIs", () => {
  it("are linked only while they resolve to a public deposit; the others are numbers", async () => {
    const { isLegacyZenodoDoi } = await import("@/lib/catalog");
    const live = new Set((await import("@/data/catalog/live-dois.json")).default.dois);
    expect(isLegacyZenodoDoi("10.5281/zenodo.21032166")).toBe(true);
    expect(isLegacyZenodoDoi("10.12345/pa.2026.000001")).toBe(false);
    for (const r of records) for (const l of publicationLinks(r)) {
      expect(l.url).not.toMatch(/zenodo\.org/);
      if (l.url.includes("doi.org/10.5281")) expect(live.has(l.url.replace("https://doi.org/", ""))).toBe(true);
    }
  });
});
