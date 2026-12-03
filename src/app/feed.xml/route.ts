import { records, fullTitle } from "@/lib/catalog";
import { site } from "@/lib/site";

export const dynamic = "force-static";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of the 50 most recent publications. */
export function GET() {
  const latest = [...records]
    .filter((r) => r.publicationDate)
    .sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""))
    .slice(0, 50);
  const items = latest
    .map((r) => {
      const url = `${site.url}/en/publications/${r.id}`;
      return [
        "<item>",
        `<title>${esc(fullTitle(r))}</title>`,
        `<link>${esc(url)}</link>`,
        `<guid isPermaLink="true">${esc(url)}</guid>`,
        `<pubDate>${new Date(`${r.publicationDate}T00:00:00Z`).toUTCString()}</pubDate>`,
        r.abstract ? `<description>${esc(r.abstract.slice(0, 1000))}</description>` : "",
        "</item>",
      ].join("");
    })
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>P/A Institute — Publications</title>
<link>${esc(site.url)}/en/publications</link>
<description>Recent publications of P/A Institute</description>
<language>en</language>
${items}
</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
