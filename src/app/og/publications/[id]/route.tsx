import { recordById, fullTitle } from "@/lib/catalog";
import { renderCard } from "@/lib/social/card";
import { cardFootnote, displayAuthor } from "@/lib/social/card-meta";

// Rendered on request (not pre-rendered at build: there are hundreds of
// publications) and cached at the CDN by the s-maxage header set in renderCard.
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = recordById.get(decodeURIComponent(id));
  if (!r) return new Response("Not found", { status: 404 });
  return renderCard({ site: "P/A Institute", title: fullTitle(r), authors: r.authors.map(displayAuthor), footnote: cardFootnote(r) });
}
