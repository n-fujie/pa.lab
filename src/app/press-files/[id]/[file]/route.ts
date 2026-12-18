/**
 * Files larger than the web host's 25 MiB static-asset limit, served from object storage (Cloudflare R2, binding
 * PRESS_FILES) at the same URL as every other file of a work: /en/publications/<id>/<file> is rewritten here
 * (next.config.ts) only when no static asset of that name exists. Only objects listed in bucket-objects.json —
 * uploaded by `press.mjs bucket-sync` and read back with a matching SHA-256 — are served; anything else is a 404.
 */
import { getCloudflareContext } from "@opennextjs/cloudflare";
import bucket from "@/data/press/bucket-objects.json";

type Obj = { sha256: string; bytes: number; type: string; url: string };
const objects = (bucket as { objects: Record<string, Obj> }).objects;
const byUrl = new Map(Object.entries(objects).map(([key, o]) => [o.url, { key, ...o }]));

type R2Like = {
  get(key: string, opts?: { range?: Headers; onlyIf?: Headers }): Promise<{ body?: ReadableStream; range?: { offset?: number; length?: number }; size: number; httpEtag: string } | null>;
  head(key: string): Promise<{ size: number; httpEtag: string } | null>;
};

async function serve(req: Request, params: Promise<{ id: string; file: string }>, head: boolean) {
  const { id, file } = await params;
  const o = byUrl.get(`en/publications/${id}/${decodeURIComponent(file)}`);
  if (!o) return new Response("Not found", { status: 404 });
  const store = (getCloudflareContext().env as unknown as { PRESS_FILES?: R2Like }).PRESS_FILES;
  if (!store) return new Response("Not found", { status: 404 });
  const h = new Headers({
    "Content-Type": o.type,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${o.type === "application/pdf" ? "inline" : "attachment"}; filename="${decodeURIComponent(file)}"`,
  });
  if (o.type === "application/pdf") h.set("Content-Security-Policy", "frame-ancestors 'self' https://nfujie.painstitute.io https://www.platodesignlab.com https://platodesignlab.com");
  if (head) {
    const m = await store.head(o.key);
    if (!m) return new Response("Not found", { status: 404 });
    h.set("Content-Length", String(m.size));
    h.set("ETag", m.httpEtag);
    return new Response(null, { status: 200, headers: h });
  }
  const r = await store.get(o.key, { range: req.headers, onlyIf: req.headers });
  if (!r) return new Response("Not found", { status: 404 });
  h.set("ETag", r.httpEtag);
  if (!r.body) return new Response(null, { status: 304, headers: h });
  if (req.headers.has("range") && r.range && (r.range.offset !== undefined || r.range.length !== undefined)) {
    const start = r.range.offset ?? 0;
    const len = r.range.length ?? r.size - start;
    h.set("Content-Range", `bytes ${start}-${start + len - 1}/${r.size}`);
    h.set("Content-Length", String(len));
    return new Response(r.body, { status: 206, headers: h });
  }
  h.set("Content-Length", String(r.size));
  return new Response(r.body, { status: 200, headers: h });
}

export const GET = (req: Request, ctx: { params: Promise<{ id: string; file: string }> }) => serve(req, ctx.params, false);
export const HEAD = (req: Request, ctx: { params: Promise<{ id: string; file: string }> }) => serve(req, ctx.params, true);
