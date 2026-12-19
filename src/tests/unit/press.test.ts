import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AUDIT_CHECKS, authorLine, extractMetadata, frontMatter, gate, matchExisting, parseMetaTxt } from "../../../scripts/press-lib.mjs";
import { records, selectedWorks } from "@/lib/catalog";
import { byDivision, currentWorks, divisionOf, monographBooks, pastEditions, press, pressById, pressRecords, series, seriesById, seriesSummary } from "@/lib/press";
import audits from "@/data/press/audits.json";

const sha = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");

describe("P/A Press catalogue (one source with the Institute's publication list)", () => {
  it("every catalog record is a Press record, and nothing else is", () => {
    expect(pressRecords.map((p) => p.id).sort()).toEqual(records.map((r) => r.id).sort());
    expect(currentWorks.length + pastEditions.length).toBe(records.length);
  });
  it("every current work is in exactly one division", () => {
    const n = byDivision("monograph").length + byDivision("paper").length + byDivision("technical").length;
    expect(n).toBe(currentWorks.length);
  });
  it("every division assignment states its basis", () => {
    for (const p of pressRecords) expect(p.divisionBasis).toBeTruthy();
    for (const r of records.filter((x) => x.relatedBook)) expect(divisionOf(r).division).toBe("monograph");
  });
  it("representative works are those of the research systems, and only those", () => {
    const ids = new Set(selectedWorks.flatMap((w) => w.refs.filter((r) => r.kind === "pub").map((r) => r.id)));
    for (const p of pressRecords) expect(p.representative).toBe(ids.has(p.id));
    expect(monographBooks.filter((b) => b.representative).length).toBeGreaterThan(0);
  });
  it("series: unique ids, parents exist, patterns compile, formation never inferred from publication dates", () => {
    expect(new Set(series.map((s) => s.id)).size).toBe(series.length);
    for (const s of series) {
      if (s.parent) expect(seriesById.has(s.parent)).toBe(true);
      expect(() => new RegExp(s.pattern, "i")).not.toThrow();
      if (s.formation) {
        expect(s.formation.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/);
        expect(s.formation.source).toBeTruthy();
      }
      const x = seriesSummary(s);
      if (!s.formation) expect(x.firstPublication === null || typeof x.firstPublication === "string").toBe(true);
    }
    expect(seriesById.get("operational-shape-realism")).toBeTruthy();
    expect(seriesById.get("operagear")).toBeTruthy();
  });
  it("past editions point to a newer record of the same work and keep their own page", () => {
    for (const p of pastEditions) expect(pressById.get(p.id)?.superseded).toBe(true);
  });
  it("site-paper editions are numbered by version; others are not invented", () => {
    for (const p of pressRecords) {
      if (p.record.sitePaper) expect(p.edition).toBe(p.record.sitePaper.versions.length);
      else expect(p.edition).toBeNull();
    }
  });
  it("audit ledger: every record bound to a SHA-256, with every check and a decision", () => {
    for (const a of audits.records as { sha256: string; decision: string; checks: Record<string, unknown> }[]) {
      expect(a.sha256).toMatch(/^[0-9a-f]{64}$/);
      expect(["approved", "held", "rejected"]).toContain(a.decision);
      for (const c of AUDIT_CHECKS) expect(a.checks[c]).toBeTruthy();
    }
  });
  it("profile is the one specified", () => {
    expect(press.profile).toBe("Independent academic publishing by P/A Institute. Open Access & Data Immortalism. Publishing inquiries via DM.");
  });
});

describe("metadata extraction never invents", () => {
  it("leaves absent fields empty", () => {
    const m = extractMetadata("Some Title\n\nBody text without any heading.", {});
    expect(m.title).toBe("Some Title");
    expect(m.authors).toEqual([]);
    expect(m.abstract).toBeNull();
    expect(m.keywords).toEqual([]);
    expect(m.missing).toEqual(expect.arrayContaining(["authors", "abstract", "keywords"]));
  });
  it("reads abstract and wrapped keywords", () => {
    const text = "T\n\nAbstract\nThis paper argues a thing at sufficient length to count as an abstract of a work.\n\nKeywords: alpha; beta; gamma\ndelta; epsilon\nLicence: CC BY 4.0\n\n1. Introduction";
    const m = extractMetadata(text, {});
    expect(m.abstract).toMatch(/^This paper argues/);
    expect(m.keywords).toContain("alpha");
    expect(m.keywords).toContain("epsilon");
    expect(m.keywords.join()).not.toMatch(/Licence/);
  });
  it("skips a table-of-contents entry for the abstract", () => {
    const m = extractMetadata("Contents\nAbstract.............................3\n1 Intro.........4\n\nAbstract\nThe real abstract begins here and continues for long enough to be accepted.\n\nKeywords: a; b", {});
    expect(m.abstract).toMatch(/^The real abstract/);
  });
  it("front matter by type size: header, title, subtitle, by-line", () => {
    const fm = frontMatter(
      [
        { text: "P/A Institute | Research paper", h: 11 },
        { text: "Recourse After", h: 35 },
        { text: "Approval", h: 35 },
        { text: "Individual and Collective", h: 19 },
        { text: "Recourse", h: 19 },
        { text: "Jane Roe • Some University", h: 11 },
        { text: "Abstract", h: 16 },
      ],
      [],
    );
    expect(fm).toEqual({ title: "Recourse After Approval", subtitle: "Individual and Collective Recourse", authors: ["Jane Roe"] });
  });
  it("a title-cased subtitle line is not mistaken for authors", () => {
    const fm = frontMatter(
      [
        { text: "Minimal Shape", h: 36 },
        { text: "Common Shapes Across Theories", h: 18 },
        { text: "Category Theory, AI Conceptual Engineering, and", h: 17 },
        { text: "Neuromorphic Engineering", h: 17 },
        { text: "Naoto Fujie | 28 November 2026", h: 10 },
      ],
      ["Naoto Fujie"],
    );
    expect(fm?.authors).toEqual(["Naoto Fujie"]);
    expect(fm?.subtitle).toBe("Common Shapes Across Theories — Category Theory, AI Conceptual Engineering, and Neuromorphic Engineering");
  });
  it("by-line parsing ignores institutions and dates", () => {
    expect(authorLine("Naoto Fujie | P/A Institute | 3 December 2026")).toEqual(["Naoto Fujie"]);
    expect(authorLine("P/A Institute | Research paper")).toEqual([]);
  });
  it("meta.txt carries only what the author wrote", () => {
    const m = parseMetaTxt("Title: X\nAuthors: A B; C D\nUpdates: paid-2026-002001\n\nAbstract para.");
    expect(m).toMatchObject({ title: "X", authors: ["A B", "C D"], license: null, publicationDate: null, updates: "paid-2026-002001", abstract: "Abstract para." });
  });
});

describe("matching against existing works", () => {
  const ctx = {
    sitePapers: [{ id: "paid-2026-002001", versions: [{ title: "Known Paper", subtitle: null }] }],
    catalogRecords: [{ id: "zenodo-1", title: "Deposited Work", subtitle: "Sub", publicationDate: "2026-10-01" }],
    publishedHashes: new Map([["f".repeat(64), "paid-2026-002001 v1"]]),
  };
  it("same file → duplicate", () => expect(matchExisting({ sha: "f".repeat(64), title: "Anything" }, ctx).kind).toBe("duplicate"));
  it("same title as a site paper → new version", () => expect(matchExisting({ sha: "1".repeat(64), title: "Known  paper" }, ctx)).toMatchObject({ kind: "new-version", target: "paid-2026-002001" }));
  it("same title as a deposit → needs a decision", () => expect(matchExisting({ sha: "1".repeat(64), title: "Deposited Work", subtitle: "Sub" }, ctx)).toMatchObject({ kind: "catalog-work", target: "zenodo-1" }));
  it("explicit update of a deposit → edition", () => expect(matchExisting({ sha: "1".repeat(64), title: "Other", updates: "zenodo-1" }, ctx)).toMatchObject({ kind: "catalog-work", decision: "edition" }));
  it("unknown → new work", () => expect(matchExisting({ sha: "1".repeat(64), title: "Brand New" }, ctx).kind).toBe("new-work"));
});

describe("publication gate (audit bound to the file)", () => {
  const S = "a".repeat(64);
  const checks = Object.fromEntries(AUDIT_CHECKS.map((c: string) => [c, { status: "pass", note: null }]));
  const audit = { sha256: S, checks, decision: "approved" };
  const meta = { title: "T", authors: ["A"], abstract: "x", keywords: [], license: "CC BY 4.0", publicationDate: "2026-12-18" };
  const match = { kind: "new-work" };
  it("clear when everything is in order", () => expect(gate({ pdfSha: S, meta, match, audit, approval: { sha256: S } })).toEqual([]));
  it("no audit → blocked", () => expect(gate({ pdfSha: S, meta, match, audit: null, approval: { sha256: S } })).toContain("no audit recorded"));
  it("audit of another file → blocked", () => expect(gate({ pdfSha: "b".repeat(64), meta, match, audit, approval: { sha256: "b".repeat(64) } }).join()).toMatch(/different file/));
  it("unapproved → blocked", () => expect(gate({ pdfSha: S, meta, match, audit, approval: null })).toContain("not approved for publication"));
  it("approval of another file → blocked", () => expect(gate({ pdfSha: S, meta, match, audit, approval: { sha256: "c".repeat(64) } }).join()).toMatch(/approval is for a different file/));
  it("failed or unrun check → blocked", () => {
    expect(gate({ pdfSha: S, meta, match, audit: { ...audit, checks: { ...checks, references: { status: "fail", note: null } } }, approval: { sha256: S } }).join()).toMatch(/failed: references/);
    expect(gate({ pdfSha: S, meta, match, audit: { ...audit, checks: { ...checks, regression: { status: "not-run", note: null } } }, approval: { sha256: S } }).join()).toMatch(/not run: regression/);
    expect(gate({ pdfSha: S, meta, match, audit: { ...audit, checks: { ...checks, regression: { status: "not-applicable", note: null } } }, approval: { sha256: S } }).join()).toMatch(/without a reason/);
  });
  it("held decision → blocked", () => expect(gate({ pdfSha: S, meta, match, audit: { ...audit, decision: "held" }, approval: { sha256: S } }).join()).toMatch(/"held"/));
  it("missing metadata → blocked, never filled", () => expect(gate({ pdfSha: S, meta: { ...meta, abstract: null, license: "" }, match, audit, approval: { sha256: S } }).join()).toMatch(/missing: abstract.*missing: license/));
  it("duplicates and undecided same-title cases → blocked", () => {
    expect(gate({ pdfSha: S, meta, match: { kind: "duplicate", reason: "x" }, audit, approval: { sha256: S } }).join()).toMatch(/duplicate/);
    expect(gate({ pdfSha: S, meta, match: { kind: "catalog-work", reason: "x" }, audit, approval: { sha256: S } }).join()).toMatch(/decide/);
    expect(gate({ pdfSha: S, meta, match: { kind: "catalog-work", reason: "x", decision: "edition" }, audit, approval: { sha256: S } })).toEqual([]);
  });
});

/** A one-page PDF with the given lines (Helvetica, sizes in points). Enough for pdftotext. */
function makePdf(lines: { text: string; size: number }[]) {
  let y = 760;
  const ops = lines.map((l) => { const s = `BT /F1 ${l.size} Tf 60 ${y} Td (${l.text.replace(/[()\\]/g, "\\$&")}) Tj ET`; y -= l.size * 1.6; return s; }).join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${Buffer.byteLength(ops)} >>\nstream\n${ops}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let out = "%PDF-1.4\n";
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = Buffer.byteLength(out);
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

const hasPoppler = spawnSync("pdftotext", ["-v"]).status === 0;

describe.skipIf(!hasPoppler)("scripts/press.mjs pipeline (in a scratch copy of the repository)", () => {
  const root = mkdtempSync(join(tmpdir(), "pa-press-"));
  const home = join(root, "PA-Press");
  for (const d of ["scripts", "src/data/catalog", "src/data/press", "public/papers"]) mkdirSync(join(root, d), { recursive: true });
  for (const f of ["scripts/press.mjs", "scripts/press-lib.mjs", "scripts/press-store.mjs", "scripts/press-integrity.mjs", "scripts/papers.mjs"]) copyFileSync(join(process.cwd(), f), join(root, f));
  for (const f of ["publications.json", "paid-registry.json", "pdf-store.json"]) copyFileSync(join(process.cwd(), "src/data/catalog", f), join(root, "src/data/catalog", f));
  writeFileSync(join(root, "src/data/catalog/site-papers.json"), JSON.stringify({ schema: "pa-site-papers/1", paidStart: 2001, papers: [] }));
  writeFileSync(join(root, "src/data/press/audits.json"), JSON.stringify({ schema: "pa-press-audits/1", records: [] }));
  writeFileSync(join(root, "src/data/press/file-availability.json"), JSON.stringify({ schema: "x", checkedAt: "", maxAssetBytes: 26214400, files: {} }));
  const run = (...a: string[]) => spawnSync("node", ["scripts/press.mjs", ...a], { cwd: root, encoding: "utf8", env: { ...process.env, PA_PRESS_HOME: home } });
  const job = () => readdirSync(join(home, "jobs"))[0];
  const pass = AUDIT_CHECKS.flatMap((c: string) => [`--${c}`, "pass"]);
  const v1 = makePdf([
    { text: "A Test of the Press Pipeline", size: 28 },
    { text: "Extraction, Gating and Versions", size: 16 },
    { text: "Jane Roe | Test Institute", size: 10 },
    { text: "Abstract", size: 14 },
    { text: "This paper exists only to test the publishing pipeline of P/A Press end to end.", size: 10 },
    { text: "Keywords: testing; publishing", size: 10 },
  ]);

  it("intake extracts, matches and refuses to publish without audit and approval", () => {
    expect(run("init").status).toBe(0);
    writeFileSync(join(home, "inbox/paper.pdf"), v1);
    const r = run("intake");
    expect(r.status, r.stderr).toBe(0);
    const j = JSON.parse(readFileSync(join(home, "jobs", job(), "job.json"), "utf8"));
    expect(j.meta).toMatchObject({ title: "A Test of the Press Pipeline", subtitle: "Extraction, Gating and Versions", authors: ["Jane Roe"], keywords: ["testing", "publishing"], license: null, publicationDate: null });
    expect(j.match.kind).toBe("new-work");
    expect(existsSync(join(home, "received", job(), "paper.pdf"))).toBe(true);
    const p = run("publish", job());
    expect(p.status).not.toBe(0);
    expect(p.stderr).toMatch(/no audit recorded/);
    expect(p.stderr).toMatch(/metadata missing: license/);
  });

  it("approval is refused until the audit approves; then it publishes v1", () => {
    expect(run("approve", job(), "--by", "Tester").status).not.toBe(0);
    expect(run("set", job(), "license", "CC BY 4.0").status).toBe(0);
    expect(run("audit", job(), ...pass, "--decision", "approved", "--by", "Test auditor").status).toBe(0);
    expect(run("approve", job(), "--by", "Tester").status).toBe(0);
    const r = run("publish", job());
    expect(r.status, r.stderr).toBe(0);
    const sp = JSON.parse(readFileSync(join(root, "src/data/catalog/site-papers.json"), "utf8"));
    expect(sp.papers).toHaveLength(1);
    expect(sp.papers[0].versions[0].sha256).toBe(sha(v1));
    const ledger = JSON.parse(readFileSync(join(root, "src/data/press/audits.json"), "utf8"));
    expect(ledger.records[0]).toMatchObject({ sha256: sha(v1), workId: sp.papers[0].id, decision: "approved" });
    expect(readFileSync(join(home, "store/pa-lab/papers", sp.papers[0].id, "v1.pdf")).equals(v1)).toBe(true);
    expect(run("archive", job(), "--unverified").status).toBe(0);
  });

  it("the same file again is a duplicate and cannot be published", () => {
    writeFileSync(join(home, "inbox/again.pdf"), v1);
    run("intake");
    const j = JSON.parse(readFileSync(join(home, "jobs", job(), "job.json"), "utf8"));
    expect(j.match.kind).toBe("duplicate");
    run("audit", job(), ...pass, "--decision", "approved", "--by", "T");
    expect(run("approve", job(), "--by", "T").status).not.toBe(0);
    execFileSync("rm", ["-rf", join(home, "jobs", job())]);
  });

  it("a revision becomes v2; v1 is kept; a changed file after audit cannot be published", () => {
    const v2 = makePdf([
      { text: "A Test of the Press Pipeline", size: 28 },
      { text: "Extraction, Gating and Versions", size: 16 },
      { text: "Jane Roe | Test Institute", size: 10 },
      { text: "Abstract", size: 14 },
      { text: "Revised: this paper exists only to test the publishing pipeline of P/A Press.", size: 10 },
      { text: "Keywords: testing; publishing; revision", size: 10 },
    ]);
    writeFileSync(join(home, "inbox/v2.pdf"), v2);
    run("intake");
    const id = job();
    const j = JSON.parse(readFileSync(join(home, "jobs", id, "job.json"), "utf8"));
    expect(j.match.kind).toBe("new-version");
    run("set", id, "license", "CC BY 4.0");
    run("audit", id, ...pass, "--decision", "approved", "--by", "T");
    run("approve", id, "--by", "T");
    writeFileSync(join(home, "jobs", id, "source.pdf"), Buffer.concat([v2, Buffer.from("\n")]));
    const bad = run("publish", id);
    expect(bad.status).not.toBe(0);
    expect(bad.stderr).toMatch(/changed after intake|different file/);
    writeFileSync(join(home, "jobs", id, "source.pdf"), v2);
    const r = run("publish", id);
    expect(r.status, r.stderr).toBe(0);
    const sp = JSON.parse(readFileSync(join(root, "src/data/catalog/site-papers.json"), "utf8"));
    expect(sp.papers[0].versions.map((v: { sha256: string }) => v.sha256)).toEqual([sha(v1), sha(v2)]);
    expect(readFileSync(join(root, "public/papers", sp.papers[0].id, "v1.pdf")).equals(v1)).toBe(true);
  });

  it("deploy refuses without the user's explicit approval", () => {
    const r = run("deploy");
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/explicit approval/);
  });

  it("registration packet uses only recorded fields and sends nothing", () => {
    const sp = JSON.parse(readFileSync(join(root, "src/data/catalog/site-papers.json"), "utf8"));
    expect(run("packet", sp.papers[0].id).status).toBe(0);
    const t = readFileSync(join(home, "packets", sp.papers[0].id, "philpapers.txt"), "utf8");
    expect(t).toMatch(/A Test of the Press Pipeline/);
    expect(readFileSync(join(home, "packets", sp.papers[0].id, "README.txt"), "utf8")).toMatch(/Nothing has been sent/);
  });
});
