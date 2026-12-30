import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import data from "@/data/catalog/representative-works.json";
import availability from "@/data/press/file-availability.json";
import { recordById } from "@/lib/catalog";
import { representativeWorks, worksOfTier } from "@/lib/representative";

describe("representative works", () => {
  it("lists eleven representative and eleven independent works, each once", () => {
    expect(worksOfTier("representative").map((w) => w.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(worksOfTier("independent").map((w) => w.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(new Set(representativeWorks.map((w) => w.id)).size).toBe(22);
    const recs = representativeWorks.flatMap((w) => (w.record ? [w.record] : []));
    expect(new Set(recs).size).toBe(recs.length);
  });
  it("offers reading and download together, and only for files this site serves", () => {
    const files = (availability as unknown as { files: Record<string, { id: string; served: boolean }> }).files;
    for (const w of representativeWorks) {
      expect(Boolean(w.read), w.id).toBe(Boolean(w.download));
      if (!w.read || recordById.get(w.record!)?.sitePaper) continue;
      const name = decodeURIComponent(new URL(w.download!.url).pathname.split("/").pop()!);
      const hit = Object.entries(files).some(([k, v]) => v.id === w.record && v.served && decodeURIComponent(k).endsWith(`/${name}`));
      expect(hit, `${w.id}: ${name}`).toBe(true);
    }
  });
  it("shows no edition for a work without public text, and never a Zenodo link", () => {
    for (const w of representativeWorks) if (!w.read && !w.philarchive) expect(w.edition, w.id).toBeNull();
    expect(JSON.stringify(representativeWorks)).not.toMatch(/zenodo\.org/);
  });
  it("links Operagear through its catalogue record; a text outside the catalogue is one URL or one DOI", () => {
    const og = representativeWorks.find((w) => w.id === "operagear")!;
    expect(og.elsewhere).toBeNull();
    expect(og.record).toBe("pp-FUJOAI");
    expect(og.philarchive?.url).toMatch(/\/rec\/FUJOAI$/);
    for (const w of representativeWorks) {
      if (!w.elsewhere) continue;
      expect(w.edition, w.id).toBeNull();
      expect(Boolean(w.elsewhere.url) !== Boolean(w.elsewhere.doi), w.id).toBe(true);
    }
  });
  it("names the file that is the registered current edition", () => {
    const editions = JSON.parse(readFileSync("src/data/press/editions.json", "utf8")).works as Record<string, { files: { name: string }[]; date: string | null }>;
    for (const s of data.works) {
      const e = s.record ? editions[s.record] : undefined;
      if (e && s.edition?.file) {
        expect(e.files.map((f) => f.name), s.id).toContain(s.edition.file);
        if (e.date) expect(s.edition.date, s.id).toBe(e.date);
      }
    }
    expect(existsSync("public/papers/paid-2026-002013/v1.pdf")).toBe(true);
  });
});

describe("PhilPapers links of representative works", () => {
  it("agree with the ledger's match for the whole work", async () => {
    const ledger = (await import("@/data/catalog/ledger.json")).default as unknown as { works: { records: { id: string }[]; philpapers: { service: string; url: string }[] }[] };
    for (const w of representativeWorks) {
      const urls = ledger.works.find((x) => x.records.some((r) => r.id === w.record))?.philpapers.filter((p) => p.service === "philpapers").map((p) => p.url) ?? [];
      if (urls.length) expect(urls, w.id).toContain(w.philpapers);
      else expect(w.philpapers, w.id).toBeNull();
    }
  });
});
