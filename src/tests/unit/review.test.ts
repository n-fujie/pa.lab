import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PARR_FORMAT, assessmentDimensions, auditById, audits, consents, integrityPolicies, multiscaleScales, reviewAreas, reviewOperations, reviewServices, reviewedWorks, verdicts } from "@/data/review";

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
    expect(form).toMatch(/Manuscript upload is not enabled/);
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

  it("lists the 13 areas, the three verdicts, and the integrity policies including review/editorial conflicts", () => {
    expect(reviewAreas).toHaveLength(13);
    expect(verdicts.map((v) => v.code)).toEqual(["GO", "CONDITIONAL GO", "STOP"]);
    expect(integrityPolicies.length).toBeGreaterThanOrEqual(11);
    expect(integrityPolicies.map((p) => p.name)).toContain("Review and editorial conflicts of interest");
  });

  it("has the twelve audits in order, each fully described", () => {
    expect(audits.map((a) => a.name)).toEqual([
      "Comprehensive Research Audit", "Theoretical Regression Audit", "Systemic Coherence Audit", "Cross-Theoretical Integration Audit",
      "Multiscale Operational-Shape Audit", "Scientific Evidence Audit", "Reproducibility Audit", "Theoretical Invalidation Audit",
      "Novelty and Redundancy Audit", "Publication Readiness Assessment", "Research Appropriation and Attribution Audit", "Researcher-Body Capital Audit",
    ]);
    for (const a of audits) {
      for (const k of ["purpose", "object", "limits"] as const) expect(a[k].length).toBeGreaterThan(20);
      for (const k of ["materials", "criteria", "deliverables"] as const) expect(a[k].length).toBeGreaterThan(0);
    }
    const m = auditById.get("multiscale-operational-shape")!;
    expect(multiscaleScales).toEqual(["Molecular", "Cellular", "Neural", "Bodily", "Apparatus", "Institutional", "Economic", "Planetary"]);
    expect(m.criteria.join(" ")).toMatch(/no scale is applied mechanically/);
  });

  it("services refer only to existing audits", () => {
    for (const s of reviewServices) for (const id of s.audits) expect(auditById.has(id)).toBe(true);
  });

  it("keeps verdict records free of payment fields and the four assessment questions separate", () => {
    const src_ = src("src/data/review.ts");
    const block = src_.slice(src_.indexOf("export type VerdictRecord"), src_.indexOf("};", src_.indexOf("export type VerdictRecord")));
    for (const k of ["grounds", "unresolved", "requiredRevisions", "evidenceLimits", "reassessmentConditions", "dimension"]) expect(block).toContain(k);
    expect(block).not.toMatch(/price|payment|fee|service|tier|paid/i);
    expect(assessmentDimensions.map((d) => d.id)).toEqual(["quality", "theoretical-validity", "empirical-support", "circulation"]);
  });

  it("shows the prepared email for checking before anything is sent, and never asks for unpublished manuscripts", () => {
    const form = src("src/components/review/SubmissionForm.tsx");
    expect(form).toMatch(/Check the email before sending/);
    expect(form).toMatch(/<pre aria-label="Prepared email"/);
    expect(form).toMatch(/will not ask for unpublished manuscripts/);
    expect(form).not.toMatch(/will be sent after P\/A Institute replies/);
  });

  it("publishes no invented review records", () => {
    expect(reviewedWorks).toEqual([]);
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
