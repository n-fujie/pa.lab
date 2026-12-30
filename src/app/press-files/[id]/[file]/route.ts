/**
 * Files larger than the web host's 25 MiB static-asset limit. Their URL on the record
 * (/en/publications/<id>/<file>) is not a static asset; it leads to /files/<id>/<file>, which workers/press-files
 * serves whole. Only files recorded in bucket-objects.json (uploaded, SHA-256 checked) are known here; anything else is a 404.
 */
import large from "@/data/press/bucket-objects.json";

const urls = new Set(Object.values((large as { objects: Record<string, { url: string }> }).objects).map((o) => o.url));

async function serve(params: Promise<{ id: string; file: string }>) {
  const { id, file } = await params;
  const url = `/files/${id}/${decodeURIComponent(file)}`;
  return urls.has(url) ? new Response(null, { status: 302, headers: { Location: encodeURI(url) } }) : new Response("Not found", { status: 404 });
}

export const GET = (_: Request, ctx: { params: Promise<{ id: string; file: string }> }) => serve(ctx.params);
export const HEAD = GET;
