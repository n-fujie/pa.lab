import { WorkLink } from "@/components/catalog";
import Link from "next/link";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { recordById } from "@/lib/catalog";
import { programmeById } from "@/data/programmes";
import { nodeById } from "@/data/research/nodes";
import { connectionTypeLabel, connectionTypeNote, type ConnectionType, type CrossProgramme } from "@/data/cross-programmes";

const typeOrder: ConnectionType[] = [
  "methodological-foundation",
  "theoretical-connection",
  "mathematical-formalization",
  "political-economic-application",
  "institutional-design",
  "experimental-research",
  "hypothetical-connection",
];

const typeStroke: Record<ConnectionType, { color: string; dash?: string; width: number }> = {
  "methodological-foundation": { color: "var(--institutional-blue)", width: 2 },
  "theoretical-connection": { color: "var(--foreground)", width: 1.2 },
  "mathematical-formalization": { color: "var(--institutional-blue)", dash: "6 4", width: 1.6 },
  "political-economic-application": { color: "var(--dark-brown)", width: 1.8 },
  "institutional-design": { color: "var(--dark-brown)", dash: "6 4", width: 1.6 },
  "experimental-research": { color: "var(--deep-red)", width: 1.6 },
  "hypothetical-connection": { color: "var(--muted)", dash: "2 4", width: 1.2 },
};

function Swatch({ type }: { type: ConnectionType }) {
  const s = typeStroke[type];
  return (
    <svg width="28" height="8" aria-hidden="true" className="mr-2 inline-block align-middle">
      <line x1="0" y1="4" x2="28" y2="4" stroke={s.color} strokeWidth={s.width + 0.4} strokeDasharray={s.dash} />
    </svg>
  );
}

/** Radial diagram: the programme at the centre, connected research around it, grouped by kind of connection. */
export function ProgrammeConnectionDiagram({ programme }: { programme: CrossProgramme }) {
  const items = typeOrder.flatMap((t) => programme.connections.filter((c) => c.type === t));
  const W = 1120;
  const H = 640;
  const cx = W / 2;
  const cy = H / 2;
  const rx = 270;
  const ry = 250;
  return (
    <figure className="hidden border border-border bg-surface md:block">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby="pc-title" className="h-auto w-full">
        <title id="pc-title">{`${programme.title}: connected research, by kind of connection`}</title>
        {items.map((c, i) => {
          const a = (i / items.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + rx * Math.cos(a);
          const y = cy + ry * Math.sin(a);
          const s = typeStroke[c.type];
          const right = Math.cos(a) > 0.15;
          const left = Math.cos(a) < -0.15;
          return (
            <g key={c.id}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke={s.color} strokeWidth={s.width} strokeDasharray={s.dash} />
              <circle cx={x} cy={y} r={6} fill="var(--background)" stroke={s.color} strokeWidth={1.6} />
              <text
                x={x + (right ? 12 : left ? -12 : 0)}
                y={y + (right || left ? 4 : Math.sin(a) < 0 ? -12 : 20)}
                textAnchor={right ? "start" : left ? "end" : "middle"}
                fontSize="14"
                fill="var(--foreground)"
                fontFamily="var(--font-sans)"
              >
                {c.short ?? c.title}
              </text>
            </g>
          );
        })}
        <rect x={cx - 170} y={cy - 46} width={340} height={92} fill="var(--institutional-blue)" />
        <text x={cx} y={cy - 14} textAnchor="middle" fontSize="15" fill="var(--background)" fontFamily="var(--font-serif)">Transhumanist Political Economy</text>
        <text x={cx} y={cy + 6} textAnchor="middle" fontSize="15" fill="var(--background)" fontFamily="var(--font-serif)">of Heterogeneous Embodiment</text>
        <text x={cx} y={cy + 30} textAnchor="middle" fontSize="11" fill="var(--background)" fontFamily="var(--font-mono)">{programme.connections.length} CONNECTIONS</text>
      </svg>
      <figcaption className="border-t border-border p-4 text-xs text-muted">
        <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
          {typeOrder.map((t) => (
            <li key={t}><Swatch type={t} />{connectionTypeLabel[t]}</li>
          ))}
        </ul>
        <p className="mt-2">A line records the kind of relation the author states. It is not a demonstrated causal relation. Every connection is listed below with its basis.</p>
      </figcaption>
    </figure>
  );
}

/** The same connections as a list, grouped by kind, with the works and pages that ground each one. */
export function ProgrammeConnectionList({ programme, locale }: { programme: CrossProgramme; locale: Locale }) {
  const p = localePrefix(locale);
  const manuscript = new Map(programme.manuscripts.map((m) => [m.id, m]));
  return (
    <div className="space-y-8">
      {typeOrder.map((t) => {
        const items = programme.connections.filter((c) => c.type === t);
        if (!items.length) return null;
        return (
          <div key={t}>
            <h3 className="mb-1 font-semibold"><Swatch type={t} />{connectionTypeLabel[t]}</h3>
            <p className="mb-3 text-xs text-muted">{connectionTypeNote[t]}</p>
            <ul className="grid gap-px border border-border bg-border md:grid-cols-2">
              {items.map((c) => (
                <li key={c.id} className="bg-background p-4 text-sm">
                  <p className="font-medium">{c.title}</p>
                  {c.titleJa && <p className="text-xs text-muted" lang="ja">{c.titleJa}</p>}
                  <p className="mt-1">{c.description}</p>
                  <ul className="mono mt-2 space-y-0.5 text-xs">
                    {c.areas?.map((a) => (
                      <li key={a}>Area: <Link href={`${p}/research/programmes/${a}`}>{programmeById.get(a)?.title}</Link></li>
                    ))}
                    {c.nodes?.map((n) => {
                      const node = nodeById.get(n);
                      return node ? <li key={n}>Research record: <Link href={`${p}/projects/${n}`}>{node.title}</Link></li> : null;
                    })}
                    {c.records?.map((r) => {
                      const rec = recordById.get(r);
                      return rec ? <li key={r}>Publication: <WorkLink id={r} locale={locale}>{rec.title}</WorkLink> ({rec.publicationDate ?? "date not recorded"})</li> : null;
                    })}
                    {c.manuscripts?.map((m) => (
                      <li key={m} className="text-muted">Manuscript: {manuscript.get(m)?.publicAt ? <a href={manuscript.get(m)!.publicAt!.url} rel="noopener noreferrer">{manuscript.get(m)!.title} ↗</a> : <>{manuscript.get(m)?.title} (no public record identified yet)</>}</li>
                    ))}
                    <li className="text-muted">Basis: {c.basis}</li>
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
