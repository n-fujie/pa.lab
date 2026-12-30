// www.painstitute.io/files/<work id>/<file>: publication files over the 25 MiB static-asset limit, streamed whole
// from the release assets recorded (with their SHA-256) in src/data/press/bucket-objects.json.
import data from "../../src/data/press/bucket-objects.json";
const byUrl = new Map(Object.values(data.objects).map((o) => [o.url, o]));

export default {
  async fetch(req) {
    if (req.method !== "GET" && req.method !== "HEAD") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET, HEAD" } });
    const path = decodeURIComponent(new URL(req.url).pathname);
    const o = byUrl.get(path);
    if (!o) return new Response("Not found", { status: 404 });
    const etag = `"${o.sha256}"`;
    const h = new Headers({
      "Content-Type": o.type,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600",
      ETag: etag,
      "Content-Disposition": `${o.type === "application/pdf" ? "inline" : "attachment"}; filename="${path.split("/").at(-1)}"`,
      "X-Content-Type-Options": "nosniff",
      "X-File-SHA256": o.sha256,
      "Strict-Transport-Security": "max-age=63072000; includeSubDomains",
      "Content-Security-Policy": "frame-ancestors 'self' https://nfujie.painstitute.io https://www.platodesignlab.com https://platodesignlab.com",
    });
    if (req.headers.get("If-None-Match") === etag) return new Response(null, { status: 304, headers: h });
    if (req.method === "HEAD") { h.set("Content-Length", String(o.bytes)); return new Response(null, { headers: h }); }
    const range = req.headers.get("Range"), ifRange = req.headers.get("If-Range");
    const up = await fetch(o.asset, { headers: range && (!ifRange || ifRange === etag) ? { Range: range } : {} });
    if (up.status === 416) { h.set("Content-Range", `bytes */${o.bytes}`); return new Response(null, { status: 416, headers: h }); }
    if (!up.ok) return new Response("The file store did not answer. Please try again.", { status: 502, headers: { "Retry-After": "30" } });
    for (const k of ["Content-Length", "Content-Range"]) if (up.headers.get(k)) h.set(k, up.headers.get(k));
    return new Response(up.body, { status: up.status, headers: h });
  },
};
