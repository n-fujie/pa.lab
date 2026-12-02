"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

export type SearchRow = {
  id: string;
  t: string; // title
  s: string | null; // subtitle
  d: string | null; // date
  p: string[]; // programmes
  k: "zenodo" | "philpapers"; // record kind
  doi: string | null;
  o: boolean; // claimed on ORCID
};

const PAGE = 50;

export function PublicationSearch({ rows, programmes, locale }: { rows: SearchRow[]; programmes: { id: string; title: string }[]; locale: string }) {
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [programme, setProgramme] = useState(params.get("programme") ?? "");
  const [year, setYear] = useState("");
  const [kind, setKind] = useState("");
  const [orcidOnly, setOrcidOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const years = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(), [rows]);
  const months = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 7)).filter(Boolean) as string[])].sort().reverse(), [rows]);

  const filtered = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (programme && !r.p.includes(programme)) return false;
      if (year && !(r.d ?? "").startsWith(year)) return false;
      if (kind && r.k !== kind) return false;
      if (orcidOnly && !r.o) return false;
      if (terms.length) {
        const hay = `${r.t} ${r.s ?? ""} ${r.doi ?? ""}`.toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    });
  }, [rows, q, programme, year, kind, orcidOnly]);

  const reset = () => setShown(PAGE);

  return (
    <div>
      <form role="search" className="grid gap-3 border-y border-border py-4 md:grid-cols-[2fr_1fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">Search title or DOI</span>
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} className="w-full border border-border bg-surface px-3 py-2 text-foreground" />
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">Programme</span>
          <select value={programme} onChange={(e) => { setProgramme(e.target.value); reset(); }} className="w-full border border-border bg-surface px-2 py-2 text-foreground">
            <option value="">All</option>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">Date</span>
          <select value={year} onChange={(e) => { setYear(e.target.value); reset(); }} className="w-full border border-border bg-surface px-2 py-2 text-foreground">
            <option value="">All</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">Record</span>
          <select value={kind} onChange={(e) => { setKind(e.target.value); reset(); }} className="w-full border border-border bg-surface px-2 py-2 text-foreground">
            <option value="">All</option>
            <option value="zenodo">Zenodo deposit</option>
            <option value="philpapers">PhilPapers / PhilArchive only</option>
          </select>
        </label>
        <label className="inline-flex items-center gap-2 text-sm md:col-span-4">
          <input type="checkbox" checked={orcidOnly} onChange={(e) => { setOrcidOnly(e.target.checked); reset(); }} />
          Only works claimed on the author&apos;s ORCID record
        </label>
      </form>
      <p className="mono mt-3 text-xs text-muted" aria-live="polite">
        {filtered.length} of {rows.length} records
      </p>
      <ul lang={locale === "ja" ? "en" : undefined}>
        {filtered.slice(0, shown).map((r) => (
          <li key={r.id} className="border-b border-border py-3">
            <p className="mono text-xs text-muted">
              {r.d ?? "Date not recorded"} · {r.k === "zenodo" ? "Zenodo" : "PhilPapers"}
              {r.doi ? ` · ${r.doi}` : ""}
              {r.o ? " · ORCID" : ""}
            </p>
            <Link href={`/${locale}/publications/${r.id}`} className="serif text-base text-foreground">{r.t}</Link>
            {r.s && <span className="text-sm text-muted"> — {r.s}</span>}
          </li>
        ))}
      </ul>
      {shown < filtered.length && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 border border-border px-4 py-2 text-sm">
          Show {Math.min(PAGE, filtered.length - shown)} more
        </button>
      )}
    </div>
  );
}
