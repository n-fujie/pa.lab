import large from "@/data/press/bucket-objects.json";
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

const fixture = {
  schema: "pa-site-papers/1",
  paidStart: 2001,
  papers: [
    {
      id: "paid-2026-002001",
      paid: "PAID:2026:002001",
      doi: { status: "none", value: null, verifiedAt: null },
      versions: [
        { version: 1, publishedAt: "2026-12-01T00:00:00.000Z", title: "Fixture Preprint", subtitle: null, authors: ["Naoto Fujie"], abstract: "First abstract.", keywords: ["ontology"], license: "CC BY 4.0", publicationDate: "2026-12-01", pdf: "/papers/paid-2026-002001/v1.pdf", sha256: "a".repeat(64), bytes: 10, note: null },
        { version: 2, publishedAt: "2026-12-03T00:00:00.000Z", title: "Fixture Preprint", subtitle: "Revised", authors: ["Naoto Fujie"], abstract: "Second abstract.", keywords: ["ontology", "shape"], license: "CC BY 4.0", publicationDate: "2026-12-01", pdf: "/papers/paid-2026-002001/v2.pdf", sha256: "b".repeat(64), bytes: 12, note: "Corrections" },
      ],
    },
    {
      id: "paid-2026-002002",
      paid: "PAID:2026:002002",
      doi: { status: "pending", value: "10.99999/pa.2026.002002", verifiedAt: null },
      versions: [{ version: 1, publishedAt: "2026-12-02T00:00:00.000Z", title: "Pending DOI Paper", subtitle: null, authors: ["Naoto Fujie"], abstract: "Abstract.", keywords: [], license: "CC BY 4.0", publicationDate: "2026-12-02", pdf: "/papers/paid-2026-002002/v1.pdf", sha256: "c".repeat(64), bytes: 10, note: null }],
    },
    {
      id: "paid-2026-002003",
      paid: "PAID:2026:002003",
      doi: { status: "registered", value: "10.99999/pa.2026.002003", verifiedAt: "2026-12-04T00:00:00.000Z" },
      versions: [{ version: 1, publishedAt: "2026-12-02T00:00:00.000Z", title: "Registered DOI Paper", subtitle: null, authors: ["Naoto Fujie"], abstract: "Abstract.", keywords: [], license: "CC BY 4.0", publicationDate: "2026-12-02", pdf: "/papers/paid-2026-002003/v1.pdf", sha256: "d".repeat(64), bytes: 10, note: null }],
    },
  ],
};
vi.mock("@/data/catalog/site-papers.json", () => ({ default: fixture }));

type Meta = { alternates: { canonical: string }; description: string; openGraph: { type: string; url: string; images: { url: string }[] }; twitter: { card: string }; other: Record<string, unknown> };

describe("site papers in the catalog (fixture data)", async () => {
  const { recordById, records, toBibtex, toRis } = await import("@/lib/catalog");
  const { generateMetadata } = await import("@/app/[locale]/publications/[slug]/page");
  const { cardFootnote } = await import("@/lib/social/card-meta");
  const meta = async (slug: string) => (await generateMetadata({ params: Promise.resolve({ locale: "en", slug }) })) as unknown as Meta;

  it("publishes a paper without a DOI at a permanent URL, using the latest version", async () => {
    const r = recordById.get("paid-2026-002001")!;
    expect(records.indexOf(r)).toBeLessThan(3);
    expect(r.doi).toBeNull();
    expect(r.subtitle).toBe("Revised");
    expect(r.abstract).toBe("Second abstract.");
    expect(r.sitePaper!.paid).toBe("PAID:2026:002001");
    expect(r.sitePaper!.doiStatus).toBe("none");
    expect(r.files.map((f) => f.url)).toEqual([expect.stringMatching(/\/publications\/paid-2026-002001\/v1\.pdf$/), expect.stringMatching(/\/publications\/paid-2026-002001\/v2\.pdf$/)]);
    expect(r.peerReviewed).toBe(false);
    const m = await meta(r.id);
    expect(m.alternates.canonical).toBe("/publications/paid-2026-002001");
    expect(m.other.citation_doi).toBeUndefined();
    // Google Scholar: PDFs in the same subdirectory as the abstract page, latest first, every version.
    expect(m.other.citation_pdf_url).toEqual([expect.stringMatching(/\/publications\/paid-2026-002001\/v2\.pdf$/), expect.stringMatching(/\/publications\/paid-2026-002001\/v1\.pdf$/)]);
    expect(m.other.citation_technical_report_institution).toBe("P/A Institute");
    expect(m.other.citation_technical_report_number).toBe("PAID:2026:002001");
    expect(r.paid).toBe("PAID:2026:002001");
    expect(m.other.citation_keywords).toBe("ontology; shape");
    expect(m.other.citation_publication_date).toBe("2026/12/01");
    expect(m.openGraph.type).toBe("article");
    expect(m.openGraph.images[0].url).toBe("/og/publications/paid-2026-002001");
    expect(m.twitter.card).toBe("summary_large_image");
    expect(m.description).toMatch(/^Preprint · Not peer reviewed\./);
    expect(cardFootnote(r)).toBe("Preprint · Not peer reviewed · PAID:2026:002001");
  });

  it("does not show a pending DOI as a DOI", async () => {
    const r = recordById.get("paid-2026-002002")!;
    expect(r.doi).toBeNull();
    expect(r.sitePaper!.doiStatus).toBe("pending");
    expect((await meta(r.id)).other.citation_doi).toBeUndefined();
    expect(toBibtex(r)).not.toContain("10.99999");
    expect(cardFootnote(r)).not.toContain("10.99999");
  });

  it("shows a registered DOI everywhere, with the same URL", async () => {
    const r = recordById.get("paid-2026-002003")!;
    expect(r.doi).toBe("10.99999/pa.2026.002003");
    const m = await meta(r.id);
    expect(m.other.citation_doi).toBe("10.99999/pa.2026.002003");
    expect(m.alternates.canonical).toBe("/publications/paid-2026-002003");
    expect(toRis(r)).toContain("DO  - 10.99999/pa.2026.002003");
  });

  it("keeps one canonical URL per work across languages, and per-language PDF URLs in the page's directory", async () => {
    const ja = (await generateMetadata({ params: Promise.resolve({ locale: "ja", slug: "paid-2026-002001" }) })) as unknown as Meta;
    expect(ja.alternates.canonical).toBe("/publications/paid-2026-002001");
    expect((ja.other.citation_pdf_url as string[])[0]).toMatch(/\/ja\/publications\/paid-2026-002001\/v2\.pdf$/);
  });

  it("gives a recommended citation and CSL JSON; DOI only when registered", async () => {
    const { citationText, toCslJson } = await import("@/lib/catalog");
    const a = recordById.get("paid-2026-002001")!;
    expect(citationText(a)).toMatch(/^Fujie, N\. \(2026\)\. Fixture Preprint: Revised \[Preprint, version 2\]\. P\/A Institute\. PAID:2026:002001\. https?:\/\/\S+\/publications\/paid-2026-002001$/);
    expect(citationText(recordById.get("paid-2026-002002")!)).not.toContain("10.99999");
    expect(citationText(recordById.get("paid-2026-002003")!)).toMatch(/ DOI: 10\.99999\/pa\.2026\.002003\. https?:\/\/\S+\/publications\/paid-2026-002003$/);
    const csl = toCslJson(a);
    expect(csl).toMatchObject({ id: "PAID:2026:002001", type: "article", genre: "Preprint", author: [{ family: "Fujie", given: "Naoto" }], issued: { "date-parts": [[2026, 12, 1]] }, publisher: "P/A Institute", version: "2" });
    expect(csl).not.toHaveProperty("DOI");
    expect(toCslJson(recordById.get("paid-2026-002003")!)).toHaveProperty("DOI", "10.99999/pa.2026.002003");
  });

  it("exports BibTeX and RIS pointing at the site page", () => {
    const r = recordById.get("paid-2026-002001")!;
    expect(toBibtex(r)).toMatch(/url = \{.*\/publications\/paid-2026-002001\}/);
    expect(toBibtex(r)).toContain("publisher = {P/A Institute}");
    const ris = toRis(r);
    expect(ris).toMatch(/UR {2}- .*\/publications\/paid-2026-002001/);
    expect(ris).toContain("KW  - shape");
    expect(ris).toContain("AB  - Second abstract.");
  });
});

describe("live site-papers data", () => {
  const real = JSON.parse(readFileSync(join(process.cwd(), "src/data/catalog/site-papers.json"), "utf8")) as typeof fixture;
  const catalogIds = new Set((JSON.parse(readFileSync(join(process.cwd(), "src/data/catalog/publications.json"), "utf8")).records as { id: string }[]).map((r) => r.id));
  it("is consistent: unique ids/PAIDs, files present and unchanged, DOI rules respected", () => {
    const ids = new Set<string>();
    const paids = new Set<string>();
    for (const p of real.papers) {
      expect(ids.has(p.id) || catalogIds.has(p.id)).toBe(false);
      expect(paids.has(p.paid)).toBe(false);
      ids.add(p.id);
      paids.add(p.paid);
      expect(p.paid).toMatch(/^PAID:\d{4}:\d{6}$/);
      p.versions.forEach((v, i) => {
        expect(v.version).toBe(i + 1);
        const file = join(process.cwd(), "public", v.pdf);
        if (v.bytes > 25 * 1024 * 1024) {
          // Over the web host's asset limit: uploaded whole and recorded with its SHA-256 (scripts/large-files.mjs).
          expect((large as { objects: Record<string, { sha256: string }> }).objects[`pa-lab${v.pdf}`]?.sha256).toBe(v.sha256);
          return;
        }
        expect(existsSync(file)).toBe(true);
        expect(createHash("sha256").update(readFileSync(file)).digest("hex")).toBe(v.sha256);
      });
      if (p.doi.status === "registered") expect(p.doi.verifiedAt).toBeTruthy();
      if (p.doi.status === "none") expect(p.doi.value).toBeNull();
    }
  });
});

describe("scripts/papers.mjs", () => {
  const root = mkdtempSync(join(tmpdir(), "papers-"));
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "src/data/catalog"), { recursive: true });
  copyFileSync(join(process.cwd(), "scripts/papers.mjs"), join(root, "scripts/papers.mjs"));
  writeFileSync(join(root, "src/data/catalog/site-papers.json"), JSON.stringify({ schema: "pa-site-papers/1", paidStart: 2001, papers: [] }));
  writeFileSync(join(root, "src/data/catalog/publications.json"), JSON.stringify({ records: [{ id: "zenodo-1", title: "Already On Zenodo", subtitle: null, doi: "10.5281/zenodo.1", conceptDoi: null }] }));
  writeFileSync(join(root, "src/data/catalog/paid-registry.json"), JSON.stringify({ archiveMaxNumber: 724, ids: { "zenodo-1": { paid: "PAID:2026:000001", source: "archive" } } }));
  const pdf = join(root, "p.pdf");
  writeFileSync(pdf, "%PDF-1.4\n% test\n%%EOF\n");
  const meta = join(root, "meta.json");
  writeFileSync(meta, JSON.stringify({ title: "Script Paper", authors: ["Naoto Fujie"], abstract: "An abstract.", keywords: ["k"], license: "CC BY 4.0", publicationDate: "2026-12-04" }));
  const run = (...a: string[]) => {
    try {
      return { ok: true, out: execFileSync("node", [join(root, "scripts/papers.mjs"), ...a], { encoding: "utf8", stdio: "pipe" }) };
    } catch (e) {
      return { ok: false, out: String((e as { stderr?: string }).stderr) };
    }
  };
  const data = () => JSON.parse(readFileSync(join(root, "src/data/catalog/site-papers.json"), "utf8")) as typeof fixture;

  it("publishes without a DOI, adds versions, and enforces the DOI rules", () => {
    let r = run("add", "--pdf", pdf, "--meta", meta);
    expect(r.ok).toBe(true);
    const id = data().papers[0].id;
    expect(id).toMatch(/^paid-\d{4}-002001$/);
    expect(data().papers[0].doi.status).toBe("none");
    expect(existsSync(join(root, "public/papers", id, "v1.pdf"))).toBe(true);

    writeFileSync(join(root, "bad.json"), JSON.stringify({ title: "No abstract", authors: ["A"], keywords: [], license: "CC BY 4.0", publicationDate: "2026-12-04" }));
    expect(run("add", "--pdf", pdf, "--meta", join(root, "bad.json")).out).toMatch(/abstract is required/);
    expect(run("add", "--pdf", pdf, "--meta", meta).out).toMatch(/title exists/);

    r = run("version", id, "--pdf", pdf, "--note", "typo fixes");
    expect(r.ok).toBe(true);
    expect(data().papers[0].versions.map((v) => v.version)).toEqual([1, 2]);
    expect(existsSync(join(root, "public/papers", id, "v1.pdf"))).toBe(true);

    expect(run("doi", id, "--registered").out).toMatch(/no pending DOI/);
    expect(run("doi", id, "--pending", "10.5281/zenodo.1").out).toMatch(/already used by zenodo-1/);
    expect(run("doi", id, "--pending", "10.99999/pa.1").ok).toBe(true);
    expect(data().papers[0].doi).toEqual({ status: "pending", value: "10.99999/pa.1", verifiedAt: null });
    expect(run("doi", id, "--pending", "10.99999/pa.2").out).toMatch(/already has DOI 10\.99999\/pa\.1/);
    expect(run("doi", id, "--failed").ok).toBe(true);
    expect(run("doi", id, "--pending", "10.99999/pa.3").out).toMatch(/failed earlier/);
    expect(data().papers[0].doi.status).toBe("failed");

    // A work already published elsewhere (here: on Zenodo, with a DOI) is not published again.
    writeFileSync(join(root, "dup.json"), JSON.stringify({ title: "Already on Zenodo", authors: ["Naoto Fujie"], abstract: "x", keywords: [], license: "CC BY 4.0", publicationDate: "2026-12-04" }));
    expect(run("add", "--pdf", pdf, "--meta", join(root, "dup.json")).out).toMatch(/already published as zenodo-1 with DOI 10\.5281\/zenodo\.1/);

    // New catalog works get the next PAID in the one shared sequence; existing ones never change.
    writeFileSync(join(root, "src/data/catalog/publications.json"), JSON.stringify({ records: [{ id: "zenodo-1", title: "Already On Zenodo", doi: "10.5281/zenodo.1" }, { id: "zenodo-2", title: "New", doi: "10.5281/zenodo.2" }] }));
    expect(run("assign-paids").ok).toBe(true);
    const reg = JSON.parse(readFileSync(join(root, "src/data/catalog/paid-registry.json"), "utf8"));
    expect(reg.ids["zenodo-1"].paid).toBe("PAID:2026:000001");
    expect(reg.ids["zenodo-2"].paid).toMatch(/^PAID:\d{4}:002002$/);
  });
});
