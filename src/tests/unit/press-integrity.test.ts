import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { check } from "../../../scripts/press-integrity.mjs";

/** A minimal DOCX: paragraphs as [style, text]. */
function docx(dir: string, name: string, paras: [string, string][]) {
  const d = join(dir, name.replace(/\.docx$/, ""));
  mkdirSync(join(d, "word/_rels"), { recursive: true });
  mkdirSync(join(d, "_rels"), { recursive: true });
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const body = paras.map(([st, t]) => `<w:p>${st ? `<w:pPr><w:pStyle w:val="${st}"/></w:pPr>` : ""}<w:r><w:t>${esc(t)}</w:t></w:r></w:p>`).join("");
  writeFileSync(join(d, "word/document.xml"), `<?xml version="1.0"?><w:document xmlns:w="w" xmlns:m="m"><w:body>${body}</w:body></w:document>`);
  writeFileSync(join(d, "word/_rels/document.xml.rels"), `<?xml version="1.0"?><Relationships></Relationships>`);
  writeFileSync(join(d, "[Content_Types].xml"), `<?xml version="1.0"?><Types/>`);
  const out = join(dir, name);
  execFileSync("zip", ["-qr", out, "."], { cwd: d });
  return out;
}

const prose = (seed: string) => Array.from({ length: 60 }, (_, i) => `${seed} sentence ${i} examines institutional variable ${i * 7} under condition ${seed}${i}.`).join(" ");
const base: [string, string][] = [
  ["Heading1", "1 Introduction"],
  ["", prose("alpha")],
  ["Heading1", "2 Results"],
  ["", `The estimate is 0.734 with p < 0.01 and n = 212, as Figure 1 and Table 1 show. ${prose("beta")}`],
  ["", "Figure 1: Distribution of the operational shapes"],
  ["", "Table 1: Coefficients of the main model"],
  ["Heading1", "Appendix A. Derivations"],
  ["", prose("gamma")],
  ["Heading1", "References"],
  ["", "Marx, Karl. 1867. Capital, Volume I. Hamburg: Meissner."],
  ["", "Land, Nick. 2011. Fanged Noumena. Falmouth: Urbanomic."],
];

describe("press-integrity (manuscript completeness)", () => {
  const dir = mkdtempSync(join(tmpdir(), "pa-integrity-test-"));
  const old = docx(dir, "old.docx", base);

  it("finds nothing missing when the candidate contains the earlier manuscript and adds to it", () => {
    const cand = docx(dir, "cand.docx", [...base.slice(0, 8), ["Heading1", "3 Discussion"], ["", prose("delta")], ...base.slice(8)]);
    const r = check(cand, [old]);
    expect(r.against[0].findings).toEqual([]);
    expect(r.dangling).toEqual([]);
  });

  it("reports a lost appendix, caption, reference, reported figure and passage", () => {
    const cand = docx(dir, "cut.docx", [base[0], base[1], base[2], ["", `The estimate is reported as Figure 1 shows. ${prose("beta")}`], base[4], base[8], base[10]]);
    const kinds = check(cand, [old]).against[0].findings.map((f: { kind: string }) => f.kind);
    expect(kinds).toEqual(expect.arrayContaining(["text", "appendices", "captions", "references", "headings"]));
  });

  it("reports a cross-reference to a table the manuscript does not contain", () => {
    const cand = docx(dir, "dangling.docx", base.filter((p) => !p[1].startsWith("Table 1:")));
    expect(check(cand, [old]).dangling.join(" ")).toMatch(/table 1/);
  });
});
