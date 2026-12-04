"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type SearchRow = {
  id: string;
  t: string; // title
  s: string | null; // subtitle
  d: string | null; // date
  p: string[]; // programmes
  k: "zenodo" | "philpapers" | "site"; // record kind
  doi: string | null;
  o: boolean; // claimed on ORCID
  l: [string, string, boolean][]; // external links [label, url, verified], in display order; the title opens the first verified one
};

type Sort = "newest" | "oldest" | "title";

const PAGE = 50;

const ui = {
  en: {
    search: "Search title, subtitle or DOI",
    programme: "Research programme",
    date: "Date",
    record: "Record",
    sort: "Sort",
    all: "All",
    newest: "Newest first",
    oldest: "Oldest first",
    title: "Title A–Z",
    zenodo: "Zenodo deposit",
    site: "Preprint on this site",
    philpapers: "PhilPapers / PhilArchive only",
    orcid: "Only works claimed on the author's ORCID record",
    of: (a: number, b: number) => `${a} of ${b} records`,
    noDate: "Date not recorded",
    details: "Record details",
    unverified: "unverified",
    more: (n: number) => `Show ${n} more`,
  },
  ja: {
    search: "題名・副題・DOIで検索",
    programme: "研究領域",
    date: "公開日",
    record: "記録の種類",
    sort: "並べ替え",
    all: "すべて",
    newest: "新しい順",
    oldest: "古い順",
    title: "題名順",
    zenodo: "Zenodo 登録",
    site: "本サイト公開（プレプリント）",
    philpapers: "PhilPapers / PhilArchive のみ",
    orcid: "著者の ORCID に登録された論文のみ",
    of: (a: number, b: number) => `${b} 件中 ${a} 件`,
    noDate: "日付記録なし",
    details: "書誌情報",
    unverified: "未確認",
    more: (n: number) => `さらに ${n} 件表示`,
  },
};

export function PublicationSearch({ rows, programmes, locale }: { rows: SearchRow[]; programmes: { id: string; title: string }[]; locale: string }) {
  const t = locale === "ja" ? ui.ja : ui.en;
  const [q, setQ] = useState("");
  const [programme, setProgramme] = useState("");
  // Read ?programme= after hydration, so the full list is rendered on the server (crawlers and no-JS browsers get real links).
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("programme");
    if (p && programmes.some((x) => x.id === p)) setProgramme(p);
  }, [programmes]);
  const [year, setYear] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [orcidOnly, setOrcidOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);

  const years = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(), [rows]);
  const months = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 7)).filter(Boolean) as string[])].sort().reverse(), [rows]);

  const filtered = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = rows.filter((r) => {
      if (programme && !r.p.includes(programme)) return false;
      if (year && !(r.d ?? "").startsWith(year)) return false;
      if (kind && r.k !== kind) return false;
      if (orcidOnly && !r.o) return false;
      if (terms.length) {
        const hay = `${r.t} ${r.s ?? ""} ${r.doi ?? ""}`.toLowerCase();
        if (!terms.every((x) => hay.includes(x))) return false;
      }
      return true;
    });
    // Undated records always sort last.
    const byDate = (a: SearchRow, b: SearchRow, dir: 1 | -1) =>
      !a.d && !b.d ? a.t.localeCompare(b.t) : !a.d ? 1 : !b.d ? -1 : dir * a.d.localeCompare(b.d) || a.t.localeCompare(b.t);
    return out.sort((a, b) => (sort === "title" ? a.t.localeCompare(b.t) : byDate(a, b, sort === "newest" ? -1 : 1)));
  }, [rows, q, programme, year, kind, orcidOnly, sort]);

  const reset = () => setShown(PAGE);
  const field = "w-full border border-border bg-surface px-2 py-2 text-base text-foreground";

  return (
    <div>
      <form role="search" className="grid gap-3 border-y border-border py-4 sm:grid-cols-2 lg:grid-cols-[2fr_1.4fr_1fr_1fr_1fr]" onSubmit={(e) => e.preventDefault()}>
        <label className="text-sm sm:col-span-2 lg:col-span-1">
          <span className="eyebrow mb-1 block">{t.search}</span>
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} className={field} />
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">{t.programme}</span>
          <select value={programme} onChange={(e) => { setProgramme(e.target.value); reset(); }} className={field}>
            <option value="">{t.all}</option>
            {programmes.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">{t.date}</span>
          <select value={year} onChange={(e) => { setYear(e.target.value); reset(); }} className={field}>
            <option value="">{t.all}</option>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
            {months.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">{t.record}</span>
          <select value={kind} onChange={(e) => { setKind(e.target.value); reset(); }} className={field}>
            <option value="">{t.all}</option>
            <option value="site">{t.site}</option>
            <option value="zenodo">{t.zenodo}</option>
            <option value="philpapers">{t.philpapers}</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="eyebrow mb-1 block">{t.sort}</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value as Sort); reset(); }} className={field}>
            <option value="newest">{t.newest}</option>
            <option value="oldest">{t.oldest}</option>
            <option value="title">{t.title}</option>
          </select>
        </label>
        <label className="inline-flex min-h-11 items-center gap-2 text-sm sm:col-span-2 lg:col-span-5">
          <input type="checkbox" checked={orcidOnly} onChange={(e) => { setOrcidOnly(e.target.checked); reset(); }} />
          {t.orcid}
        </label>
      </form>
      <p className="mono mt-3 text-xs text-muted" aria-live="polite">
        {t.of(filtered.length, rows.length)}
      </p>
      <ul>
        {filtered.slice(0, shown).map((r) => {
          const href = r.l.find((x) => x[2])?.[1] ?? `/${locale}/publications/${r.id}`;
          return (
            <li key={r.id} className="border-b border-border py-3">
              <p className="mono text-xs text-muted">
                {r.d ?? t.noDate} · {r.k === "site" ? t.site : r.k === "zenodo" ? "Zenodo" : "PhilPapers"}
                {r.doi ? ` · ${r.doi}` : ""}
                {r.o ? " · ORCID" : ""}
              </p>
              <p lang={locale === "ja" ? "en" : undefined}>
                {href.startsWith("http") ? (
                  <a href={href} rel="noopener noreferrer" className="serif text-base text-foreground">{r.t}</a>
                ) : (
                  <Link href={href} className="serif text-base text-foreground">{r.t}</Link>
                )}
                {r.s && <span className="text-sm text-muted"> — {r.s}</span>}
              </p>
              <p className="mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {r.l.map(([label, url, verified]) => (
                  <a key={label} href={url} rel="noopener noreferrer">
                    {label}
                    {!verified && <span className="text-muted"> ({t.unverified})</span>}
                  </a>
                ))}
                <Link href={`/${locale}/publications/${r.id}`}>{t.details}</Link>
              </p>
            </li>
          );
        })}
      </ul>
      {shown < filtered.length && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 min-h-11 border border-border px-4 text-sm">
          {t.more(Math.min(PAGE, filtered.length - shown))}
        </button>
      )}
    </div>
  );
}
