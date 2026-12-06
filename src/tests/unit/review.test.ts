import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARR_FORMAT, consents, integrityPolicies, reviewAreas, reviewOperations, reviewServices, reviewedWorks, verdicts } from "@/data/review";

const src = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("P/A Research Review", () => {
  it("offers no purchase button while payment is not connected", () => {
    const page = src("src/app/[locale]/review/page.tsx");
    if (!reviewOperations.payment.connected) {
      expect(page).not.toMatch(/buy\.stripe\.com|>\s*Buy|Purchase|Pay now/i);
      expect(page).toMatch(/Request a quotation/);
    }
  });

  it("keeps manuscript upload off until private storage is verified, and the form says so", () => {
    expect(reviewOperations.submission.uploadEnabled).toBe(false);
    const form = src("src/components/review/SubmissionForm.tsx");
    expect(form).toMatch(/disabled=\{!uploadEnabled\}/);
    expect(form).toMatch(/Manuscript upload is not enabled yet/);
    expect(form).not.toMatch(/fetch\(|method="post"|action=/i);
  });

  it("offers External Expert Review only when an external reviewer is engaged", () => {
    const ext = reviewServices.find((s) => s.id === "external-expert-review")!;
    expect(ext.available).toBe(reviewOperations.externalReviewers > 0);
    if (!ext.available) expect(ext.unavailableReason).toBeTruthy();
  });

  it("has independent, unselected consents; publication permissions never required", () => {
    expect(consents.map((c) => c.id)).toEqual(["confidential", "ai", "website", "social", "excerpt", "archive"]);
    for (const c of consents.filter((c) => c.id !== "confidential")) expect(c.requiredForReview).toBe(false);
    expect(src("src/components/review/SubmissionForm.tsx")).not.toMatch(/defaultChecked|checked=\{true\}/);
  });

  it("lists the 13 areas, 9 audits' verdicts and 10 integrity policies of the specification", () => {
    expect(reviewAreas).toHaveLength(13);
    expect(verdicts.map((v) => v.code)).toEqual(["GO", "CONDITIONAL GO", "STOP"]);
    expect(integrityPolicies).toHaveLength(10);
  });

  it("gives archive works PARR identifiers distinct from PAID, unique ids and SHA-256 hashes", () => {
    const ids = new Set<string>();
    for (const w of reviewedWorks) {
      expect(w.parr).toMatch(PARR_FORMAT);
      expect(w.parr).not.toMatch(/^PAID/);
      expect(w.manuscriptSha256).toMatch(/^[0-9a-f]{64}$/);
      expect(ids.has(w.id)).toBe(false);
      ids.add(w.id);
    }
  });
});
