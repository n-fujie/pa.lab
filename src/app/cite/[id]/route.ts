import { citationText, recordById, toBibtex, toCslJson, toRis } from "@/lib/catalog";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = recordById.get(id);
  if (!r) return new Response("Not found", { status: 404 });
  const format = new URL(req.url).searchParams.get("format");
  if (format === "csl" || format === "csl-json")
    return new Response(JSON.stringify([toCslJson(r)], null, 2), { headers: { "content-type": "application/vnd.citationstyles.csl+json; charset=utf-8", "content-disposition": `attachment; filename="${id}.json"` } });
  if (format === "text") return new Response(citationText(r) + "\n", { headers: { "content-type": "text/plain; charset=utf-8" } });
  if (format === "ris")
    return new Response(toRis(r), { headers: { "content-type": "application/x-research-info-systems; charset=utf-8", "content-disposition": `attachment; filename="${id}.ris"` } });
  return new Response(toBibtex(r), { headers: { "content-type": "application/x-bibtex; charset=utf-8", "content-disposition": `attachment; filename="${id}.bib"` } });
}
