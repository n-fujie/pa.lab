import { describe, expect, it } from "vitest";
import { hyperagency as h } from "@/data/hyperagency";
import { crossProgrammes } from "@/data/cross-programmes";
import { recordById } from "@/lib/catalog";

describe("Rodenian Hyperagency", () => {
  it("is listed as a programme and does not claim a realized hyperagent", () => {
    expect(crossProgrammes.map((c) => c.id)).toContain(h.id);
    expect(h.status.en).toMatch(/No hyperagent has been realized/);
  });
  it("keeps ten research areas and five separate indicators", () => {
    expect(h.areas).toHaveLength(10);
    expect(h.indicators).toHaveLength(5);
    expect(h.indicatorsNote.en).toMatch(/not combined into one score/);
  });
  it("links only works with a public record", () => {
    for (const w of h.works) if (w.record) expect(recordById.has(w.record), w.record).toBe(true);
  });
});
