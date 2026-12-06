import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cscsRecordTypes, cscsRecords, cscsStatus, epistemicStatusLabel } from "@/data/cscs";
import { units } from "@/data/infrastructure";

const src = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("CSCS-ready records", () => {
  it("is marked as planned and has no records", () => {
    expect(cscsStatus.state).toBe("planned");
    for (const list of Object.values(cscsRecords)) expect(list).toEqual([]);
  });

  it("covers the eight record types of the specification", () => {
    expect(cscsRecordTypes.map((t) => t.name)).toEqual([
      "Research Provenance", "Research Contribution Records", "Evidence of Research Appropriation", "Attribution Disputes",
      "Researcher-Body Capital", "Researcher Discard Threshold", "Collective Evidence Verification", "Institutional Accountability",
    ]);
  });

  it("keeps allegations, claims under verification and verified facts apart", () => {
    expect(Object.keys(epistemicStatusLabel)).toEqual(expect.arrayContaining(["allegation", "under-verification", "verified"]));
  });

  it("has no score, rank, rating or blacklist field in any record type", () => {
    const types = src("src/data/cscs.ts").split("export const cscsRecordTypes")[0];
    const code = types.replace(/\/\*\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/\b(score|rank|rating|blacklist|sanction)\w*\s*[?:]/i);
  });
});

describe("research infrastructure", () => {
  it("lists the six units with the roles given by the author", () => {
    expect(units.map((u) => [u.name, u.role])).toEqual([
      ["P/A Institute", "Philosophical, Scientific, and Experimental Research"],
      ["P/A Archive", "Research Preservation and Publication"],
      ["P/A Research Review", "Independent Research Auditing"],
      ["P/A Editorial", "Editorial and Scholarly Dissemination Support"],
      ["CSCS", "Collective Research Credit and Evidence Infrastructure"],
      ["Fujie Denko", "Engineering Implementation and Product Development"],
    ]);
  });

  it("never shows CSCS as running or Fujie Denko as a partner", () => {
    expect(units.find((u) => u.id === "cscs")!.status).toBe("planned");
    const fd = units.find((u) => u.id === "fujie-denko")!;
    expect(fd.status).toBe("separate");
    expect(fd.statusText).toMatch(/No legal, organisational, funding, licensing, or collaboration relationship/);
  });
});
