import { describe, expect, it } from "vitest";
import { records } from "@/lib/catalog";
import { searchDescription, searchTitle } from "@/lib/search-meta";

describe("search metadata", () => {
  it("gives every publication its own title and a description that is more than a notice", () => {
    expect(new Set(records.map(searchTitle)).size).toBe(records.length);
    for (const r of records) {
      const d = searchDescription(r);
      expect(d.length).toBeGreaterThan(40);
      expect(d.length).toBeLessThanOrEqual(300);
      expect(d).not.toMatch(/^Not peer reviewed\. (Usage Policy|Citation, Use|New paper published|Creator:|This record forms part)/);
    }
  });
});
