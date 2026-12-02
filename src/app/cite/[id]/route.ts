import { recordById, toBibtex, toRis } from "@/lib/catalog";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = recordById.get(id);
  if (!r) return new Response("Not found", { status: 404 });
  const format = new URL(req.url).searchParams.get("format");
  if (format === "ris")
    return new Response(toRis(r), { headers: { "content-type": "application/x-research-info-systems; charset=utf-8", "content-disposition": `attachment; filename="${id}.ris"` } });
  return new Response(toBibtex(r), { headers: { "content-type": "application/x-bibtex; charset=utf-8", "content-disposition": `attachment; filename="${id}.bib"` } });
}
