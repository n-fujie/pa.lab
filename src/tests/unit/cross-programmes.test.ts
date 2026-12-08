import { describe, expect, it } from "vitest";
import { crossProgrammes, featuredProgramme } from "@/data/cross-programmes";
import { programmeById, programmes } from "@/data/programmes";
import { nodeById } from "@/data/research/nodes";
import { bookById, records, recordById } from "@/lib/catalog";

const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

describe("cross-disciplinary programmes", () => {
  it("keeps the nine research areas and adds the programme beside them", () => {
    expect(programmes).toHaveLength(9);
    expect(crossProgrammes.map((p) => p.id)).toContain("transhumanist-political-economy-of-heterogeneous-embodiment");
    for (const c of crossProgrammes) expect(programmeById.has(c.id as never)).toBe(false);
  });

  it("states the central proposition", () => {
    expect(featuredProgramme.proposition).toBe("The expansion of bodily capacities does not justify the subordination of bodies.");
  });

  it("points only at areas, records, nodes, books and manuscripts that exist", () => {
    for (const c of crossProgrammes) {
      for (const a of c.areas) expect(programmeById.has(a)).toBe(true);
      for (const r of c.records) expect(recordById.has(r), r).toBe(true);
      for (const b of c.books) expect(bookById.has(b), b).toBe(true);
      const ms = new Set(c.manuscripts.map((m) => m.id));
      for (const k of c.connections) {
        k.areas?.forEach((a) => expect(programmeById.has(a)).toBe(true));
        k.records?.forEach((r) => expect(recordById.has(r), r).toBe(true));
        k.nodes?.forEach((n) => expect(nodeById.has(n), n).toBe(true));
        k.manuscripts?.forEach((m) => expect(ms.has(m), m).toBe(true));
        expect(k.basis.length).toBeGreaterThan(0);
      }
    }
  });

  it("links every area the author named", () => {
    expect(featuredProgramme.areas.sort()).toEqual(["ethics-intelligence", "marxian-political-economy", "operational-nihilism", "transhumanism-posthumanism", "xenoscience"]);
  });

  it("lists manuscripts without publication identifiers and without duplicating published records", () => {
    const published = new Set(records.map((r) => norm(r.title)));
    for (const m of featuredProgramme.manuscripts) {
      expect(published.has(norm(m.title)), m.title).toBe(false);
      expect(Object.keys(m).sort()).toEqual(expect.arrayContaining(["completed", "id", "subtitle", "title"]));
      expect(m).not.toHaveProperty("doi");
      expect(m).not.toHaveProperty("pdf");
      expect(m.completed).toMatch(/^2026-12-0[78]$/);
    }
  });

  it("does not present ON10 productivity effects or CSCS/RSRS as established", () => {
    const s = featuredProgramme.status.join(" ");
    expect(s).toMatch(/has not been demonstrated/);
    expect(s).toMatch(/not completed systems/);
    expect(s).toMatch(/judge different objects/);
  });
});
