import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { community, joinMessage, joinQuestions, SESSION_ID } from "@/data/community";
import { support } from "@/data/support";
import { programmeById } from "@/data/programmes";

describe("P/A community and Join P/A", () => {
  it("uses the exact Session ID supplied by the author", () => {
    expect(SESSION_ID).toBe("051b38090a549e50375a0aa493ebb72a205629cbd0b5e5049ec4e46f8e7a06b34a");
    expect(SESSION_ID).toMatch(/^05[0-9a-f]{64}$/);
  });
  it("asks the four questions and nothing about name, degree or occupation", () => {
    expect(joinQuestions.map((q) => q.id)).toEqual(["about", "practice", "explore", "reason"]);
    const m = joinMessage({ about: "a", practice: "b", explore: "c", reason: "d" });
    for (const q of joinQuestions) expect(m).toContain(q.label);
  });
  it("shows nine programmes as open to change", () => {
    expect(community.programmes).toHaveLength(9);
    expect(community.programmesNote).toMatch(/not nine fixed doctrines/);
    for (const p of community.programmes) if (p.href?.startsWith("/research/programmes/")) expect(programmeById.has(p.href.split("/").pop() as never), p.href).toBe(true);
  });
  it("keeps participation apart from support, and no payment link on the join page", () => {
    expect(community.support).toMatch(/separate/);
    for (const f of ["src/app/[locale]/join/page.tsx", "src/components/JoinForm.tsx", "src/data/community.ts"]) expect(readFileSync(f, "utf8")).not.toMatch(/stripe/i);
    expect(support.oneTime.url).toBe("https://buy.stripe.com/00w4gAck0gIodi4f7E7wA00");
  });
});
