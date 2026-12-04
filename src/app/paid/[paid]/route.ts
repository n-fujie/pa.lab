import { records } from "@/lib/catalog";

/**
 * Permanent PAID resolver: /paid/2026-000596, /paid/PAID:2026:000596 or /paid/000596
 * redirect (308) to the work's page. The page URL itself is also permanent.
 */
const byNumber = new Map(records.filter((r) => r.paid).map((r) => [r.paid!.split(":")[2], { id: r.id, year: r.paid!.split(":")[1] }]));

export async function GET(_req: Request, { params }: { params: Promise<{ paid: string }> }) {
  const raw = decodeURIComponent((await params).paid).trim();
  const m = raw.match(/^(?:PAID[:-])?(?:(\d{4})[:-])?(\d{1,6})$/i);
  const hit = m ? byNumber.get(m[2].padStart(6, "0")) : undefined;
  if (!hit || (m![1] && m![1] !== hit.year)) return new Response("Unknown PAID", { status: 404 });
  return new Response(null, { status: 308, headers: { location: `/en/publications/${hit.id}` } });
}
