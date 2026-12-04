import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { records } from "@/lib/catalog";
import { cardFootnote, cardOverrides, cardPath, displayAuthor, reviewText } from "@/lib/social/card-meta";
import { generateMetadata } from "@/app/[locale]/publications/[slug]/page";

type Meta = { description: string; openGraph: { type: string; siteName: string; url: string; images: { url: string; width: number; height: number }[] }; twitter: { card: string; images: string[] }; other: Record<string, unknown> };

function dims(b: Buffer): { w: number; h: number } | null {
  if (b[0] === 0x89 && b[1] === 0x50) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      const len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + len;
    }
  }
  return null;
}

describe("share card data", () => {
  it("uses the generated card unless an override is listed", () => {
    expect(cardPath("zenodo-1")).toBe("/og/publications/zenodo-1");
  });
  it("shows the author name as the author writes it", () => {
    expect(displayAuthor("Naoto, Fujie")).toBe("Naoto Fujie");
    expect(displayAuthor("Someone Else")).toBe("Someone Else");
  });
  it("states peer review honestly", () => {
    expect(reviewText({ peerReviewed: false })).toBe("Not peer reviewed");
    expect(reviewText({ peerReviewed: null })).toBe("Peer review not stated");
    expect(cardFootnote({ peerReviewed: null, doi: null })).toBe("Peer review not stated");
    expect(cardFootnote({ peerReviewed: false, doi: "10.5281/zenodo.1" })).toBe("Not peer reviewed · DOI 10.5281/zenodo.1");
  });
  it("every override points at an existing 1200 × 630 PNG/JPEG for a known publication", () => {
    const ids = new Set(records.map((r) => r.id));
    for (const [id, path] of Object.entries(cardOverrides)) {
      expect(ids.has(id)).toBe(true);
      expect(path).toMatch(/^\/cards\/publications\/.+\.(png|jpe?g)$/);
      const file = join(process.cwd(), "public", path);
      expect(existsSync(file)).toBe(true);
      expect(dims(readFileSync(file))).toEqual({ w: 1200, h: 630 });
    }
  });
});

describe("publication page metadata", () => {
  it("has og:image, summary_large_image and citation tags", async () => {
    const r = records.find((x) => x.doi)!;
    const m = (await generateMetadata({ params: Promise.resolve({ locale: "en", slug: r.id }) })) as Meta;
    expect(m.openGraph.type).toBe("article");
    expect(m.openGraph.siteName).toBe("P/A Institute");
    expect(m.openGraph.url).toBe(`/en/publications/${r.id}`);
    expect(m.openGraph.images[0]).toMatchObject({ url: `/og/publications/${r.id}`, width: 1200, height: 630 });
    expect(m.twitter.card).toBe("summary_large_image");
    expect(m.twitter.images).toEqual([`/og/publications/${r.id}`]);
    expect(m.description).toMatch(/^Not peer reviewed\./);
    expect(m.other.citation_title).toBeTruthy();
    if (r.hostedPdfs?.length) expect(m.other.citation_pdf_url).toEqual(r.hostedPdfs.map((f) => expect.stringMatching(new RegExp(`/en/publications/${r.id}/${f.name.replace(/\./g, "\\.")}$`))));
    else expect(m.other.citation_pdf_url).toBe(r.pdf ?? undefined);
    expect(m.other.citation_doi).toBe(r.doi);
  });
  it("omits citation_doi when a publication has no DOI", async () => {
    const r = records.find((x) => !x.doi);
    if (!r) return;
    const m = (await generateMetadata({ params: Promise.resolve({ locale: "ja", slug: r.id }) })) as Meta;
    expect(m.other.citation_doi).toBeUndefined();
    expect(m.twitter.card).toBe("summary_large_image");
  });
});
