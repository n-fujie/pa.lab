/**
 * 1200 × 630 social card for one paper, in the P/A Institute identity:
 * ivory/beige ground, dark ink, one thin rule, a small P/A mark, the title and
 * the authors. No imagery, gradients or decoration.
 *
 * Rendered with next/og (no browser, no JavaScript needed by crawlers).
 * Text outside Latin script (e.g. Japanese titles) is drawn with Noto Sans JP,
 * fetched as a subset for exactly the characters used; if that fetch fails the
 * card is still produced with the default font.
 */
import { ImageResponse } from "next/og";
import React from "react"; // explicit for non-Next runtimes (tsx integration tests)

export const CARD_SIZE = { width: 1200, height: 630 } as const;

const C = { bg: "#d6b497", ink: "#24211d", muted: "#4a443d", rule: "#b8987c" };

export interface CardInput {
  site: string; // "P/A Institute" | "P/A Archive"
  title: string;
  authors: string[];
  /** Small line under the authors, e.g. "Not peer reviewed · DOI 10.5281/zenodo.1". */
  footnote?: string | null;
}

export function titleSize(title: string): number {
  const n = title.length;
  if (n > 160) return 38;
  if (n > 110) return 44;
  if (n > 70) return 52;
  return 60;
}

export function clip(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s;
}

const NON_LATIN = /[^\u0000-ɏ -⁯←-⇿]/;

async function cjkFont(text: string): Promise<ArrayBuffer | null> {
  if (!NON_LATIN.test(text)) return null;
  try {
    const chars = Array.from(new Set(Array.from(text))).join("");
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400&text=${encodeURIComponent(chars)}`, { signal: AbortSignal.timeout(4000) })).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    if (!url) return null;
    return await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer();
  } catch {
    return null;
  }
}

export async function renderCard(input: CardInput): Promise<ImageResponse> {
  const title = clip(input.title, 220);
  const authors = clip(input.authors.join(", "), 120);
  const font = await cjkFont(`${title}${authors}${input.footnote ?? ""}`);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: C.bg, color: C.ink, padding: "64px 80px", ...(font ? { fontFamily: "NotoJP" } : {}) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, color: C.muted, fontSize: 24, letterSpacing: 1 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 22, border: `1.5px solid ${C.ink}`, color: C.ink, fontSize: 16, fontWeight: 600 }}>P/A</div>
          <div style={{ display: "flex" }}>{input.site}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ display: "flex", fontSize: titleSize(title), lineHeight: 1.18, fontWeight: 500 }}>{title}</div>
          <div style={{ display: "flex", width: 120, height: 1.5, background: C.rule }} />
          <div style={{ display: "flex", fontSize: 28, color: C.ink }}>{authors}</div>
        </div>
        <div style={{ display: "flex", fontSize: 20, color: C.muted }}>{input.footnote ?? ""}</div>
      </div>
    ),
    {
      ...CARD_SIZE,
      fonts: font ? [{ name: "NotoJP", data: font, weight: 400, style: "normal" }] : undefined,
      headers: { "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    },
  );
}
