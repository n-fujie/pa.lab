import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, onTestFinished } from "vitest";
import { paidRegistry, records, recordById, citationText } from "@/lib/catalog";
import { sitePapers } from "@/lib/site-papers";
import { GET as paidGET } from "@/app/paid/[paid]/route";
import { GET as citeGET } from "@/app/cite/[id]/route";
import { GET as exportGET } from "@/app/export/works.json/route";

describe("PAID: permanent identifier for every work", () => {
  it("every work has exactly one PAID and no PAID is shared", () => {
    expect(records.every((r) => /^PAID:\d{4}:\d{6}$/.test(r.paid ?? ""))).toBe(true);
    const all = records.map((r) => r.paid);
    expect(new Set(all).size).toBe(all.length);
    const numbers = all.map((p) => p!.split(":")[2]);
    expect(new Set(numbers).size).toBe(numbers.length);
  });
  it("keeps P/A Archive's numbers and allocates new ones above them", () => {
    for (const v of Object.values(paidRegistry.ids)) {
      const n = Number(v.paid.split(":")[2]);
      if (v.source === "archive") expect(n).toBeLessThanOrEqual(paidRegistry.archiveMaxNumber);
      else expect(n).toBeGreaterThan(paidRegistry.archiveMaxNumber);
    }
    for (const p of sitePapers) expect(Number(p.paid.split(":")[2])).toBeGreaterThan(paidRegistry.archiveMaxNumber);
  });
  it("resolves /paid/<PAID> to the work's permanent page", async () => {
    const r = records.find((x) => x.paid)!;
    const [, y, n] = r.paid!.split(":");
    for (const form of [`${y}-${n}`, r.paid!, n]) {
      const res = await paidGET(new Request("http://x"), { params: Promise.resolve({ paid: form }) });
      expect(res.status).toBe(308);
      expect(res.headers.get("location")).toBe(`/publications/${r.id}`);
    }
    expect((await paidGET(new Request("http://x"), { params: Promise.resolve({ paid: "1999-000001" }) })).status).toBe(404);
  });
});

describe("citation formats", () => {
  it("serves BibTeX, RIS, CSL JSON and plain text for any work", async () => {
    const r = records.find((x) => x.doi)!;
    const get = async (format: string) => citeGET(new Request(`http://x/cite/${r.id}?format=${format}`), { params: Promise.resolve({ id: r.id }) });
    expect(await (await get("bibtex")).text()).toContain("@misc{");
    expect(await (await get("ris")).text()).toContain("TY  - GEN");
    const csl = await (await get("csl")).json();
    expect(csl[0]).toMatchObject({ id: r.paid, DOI: r.doi });
    expect((await get("csl")).headers.get("content-type")).toContain("csl+json");
    expect(await (await get("text")).text()).toBe(citationText(r) + "\n");
  });
  it("cites a registered DOI, otherwise this site's page; never an invented DOI", () => {
    for (const r of records) {
      const t = citationText(r);
      if (!r.doi) expect(t).not.toMatch(/doi\.org/);
      expect(t).not.toMatch(/zenodo\.org/);
    }
    expect(citationText(recordById.get(records.find((x) => x.doi)!.id)!)).toMatch(/ DOI: 10\.\S+\. https?:\/\/\S+\/publications\/\S+$/);
  });
});

describe("bulk export, backup and restore", () => {
  it("public JSON export lists every work with identifiers and PDF hashes", async () => {
    const body = await (await exportGET()).json();
    expect(body.count).toBe(records.length);
    const here = body.works.filter((w: { versions: unknown[] }) => w.versions.length);
    expect(here.length).toBe(sitePapers.length);
    for (const w of here) for (const v of w.versions) expect(v.sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it("export → verify → detects damage → restores byte-identical data into a clean checkout", () => {
    const tmp = mkdtempSync(join(tmpdir(), "pa-export-"));
    onTestFinished(() => rmSync(tmp, { recursive: true, force: true }));
    const run = (...a: string[]) => execFileSync("node", ["scripts/export.mjs", ...a], { encoding: "utf8", cwd: process.cwd() });
    expect(run("export", "--out", tmp)).toMatch(/verified/);
    const bundle = join(tmp, readdirSync(tmp)[0]);
    expect(run("verify", bundle)).toMatch(/match/);

    // Restore into an empty checkout skeleton and compare with the repository byte for byte.
    const into = join(tmp, "restored");
    mkdirSync(join(into, "src/data/catalog"), { recursive: true });
    mkdirSync(join(into, "public"), { recursive: true });
    run("restore", bundle, "--into", into);
    for (const f of ["site-papers.json", "paid-registry.json", "publications.json", "books.json"])
      expect(readFileSync(join(into, "src/data/catalog", f)).equals(readFileSync(join(process.cwd(), "src/data/catalog", f)))).toBe(true);
    for (const p of sitePapers)
      for (const v of p.versions) expect(readFileSync(join(into, "public", v.pdf)).equals(readFileSync(existsSync(join(process.cwd(), "public", v.pdf)) ? join(process.cwd(), "public", v.pdf) : join(homedir(), "PA-Press/store/pa-lab", v.pdf)))).toBe(true);

    // Damage is detected and nothing is restored from a damaged bundle (the bundle itself is damaged last: a copy would need its size again).
    writeFileSync(join(bundle, "data/site-papers.json"), "{}");
    expect(() => run("verify", bundle)).toThrow();
    const none = join(tmp, "none");
    mkdirSync(join(none, "src/data/catalog"), { recursive: true });
    expect(() => run("restore", bundle, "--into", none)).toThrow();
    expect(readdirSync(join(none, "src/data/catalog"))).toEqual([]);
  }, 240000);
});
