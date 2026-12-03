import { describe, expect, it } from "vitest";
import { policies, policyById } from "@/data/policies";

describe("policies", () => {
  it("has 12 policies with unique ids, each in English and Japanese", () => {
    expect(policies).toHaveLength(12);
    expect(new Set(policies.map((p) => p.id)).size).toBe(12);
    for (const p of policies) {
      expect(p.bodyJa).toHaveLength(p.body.length);
      expect(p.bodyJa.join("")).toMatch(/[぀-ヿ一-鿿]/);
    }
  });

  it("claims no DOI registration, peer review or preservation agreement", () => {
    expect(policyById.identifiers.body.join(" ")).toMatch(/not a member of a DOI registration agency/);
    expect(policyById["peer-review"].body.join(" ")).toMatch(/not peer reviewed by the Institute/);
    expect(policyById.preservation.body.join(" ")).toMatch(/no separate agreement/);
    expect(policies.flatMap((p) => p.body).join(" ")).not.toMatch(/CLOCKSS|Portico|PAID/);
  });
});
