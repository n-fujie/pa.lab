import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { buildLedger } from "../../../scripts/ledger.mjs";
import ledger from "@/data/catalog/ledger.json";

describe("recovery ledger", () => {
  it("is up to date with the catalog, storage and source data", () => {
    expect(JSON.parse(JSON.stringify(buildLedger()))).toEqual(ledger);
  });
  it("counts every work once and every status adds up", () => {
    const s = ledger.summary;
    expect(Object.values(s.byStatus).reduce((a, b) => a + b, 0)).toBe(s.works);
    expect(new Set(ledger.works.map((w) => w.id)).size).toBe(ledger.works.length);
  });
  it("never shows a file as available unless P/A storage holds it", () => {
    for (const w of ledger.works) for (const f of w.files) if (f.state === "available") expect(f.url).toMatch(/^https:\/\/pa\.platodesignlab\.com\//);
  });
});
