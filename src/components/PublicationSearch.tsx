"use client";

import Link from "next/link";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { useEffect, useMemo, useState } from "react";

export type SearchRow = {
  id: string;
  t: string; // title
  s: string | null; // subtitle
  d: string | null; // first publication date
  p: string[]; // programmes
  k: "zenodo" | "philpapers" | "site"; // record kind
  doi: string | null;
  o: boolean; // claimed on ORCID
  l: [string, string, boolean][]; // external links [label, url, verified], in display order
  a: string[]; // research areas (content-based)
  ty: string; // research type
  au: string[]; // authors, normalised
  rv: string | null; // latest revision date
  f: { url: string; label: string } | null; // direct full-text link
  th: [string, string][]; // theories named by the work [id, title]
};

type Sort = "newest" | "oldest" | "revised" | "title";
type Opt = { id: string; title: string };

const PAGE = 50;

const ui = {
  en: {
    search: "Search titles, subtitles or DOI",
    area: "Research area",
    type: "Research type",
    author: "Author",
    programme: "Research programme",
    date: "Published",
    record: "Record",
    sort: "Sort",
    all: "All",
    newest: "Newest first",
    oldest: "First published (oldest first)",
    revised: "Recently revised",
    title: "Title A–Z",
    zenodo: "Repository deposit (DOI)",
    site: "Preprint on this site",
    philpapers: "PhilPapers / PhilArchive only",
    orcid: "Only works claimed on the author's ORCID record",
    withText: "Only works with full text",
    of: (a: number, b: number) => `${a} of ${b} records`,
    noDate: "Date not recorded",
    revisedOn: "revised",
    details: "Details",
    read: "Read",
    noText: "Full text not published",
    more: (n: number) => `Show ${n} more`,
    reset: "Clear filters",
  },
  ja: {
    search: "題名・副題・DOIで検索",
    area: "研究領域",
    type: "研究の種類",
    author: "著者",
    programme: "研究プログラム",
    date: "公開日",
    record: "記録の種類",
    sort: "並べ替え",
    all: "すべて",
    newest: "新しい順",
    oldest: "初出順（古い順）",
    revised: "改訂の新しい順",
    title: "題名順",
    zenodo: "リポジトリ登録（DOIあり）",
    site: "本サイト公開（プレプリント）",
    philpapers: "PhilPapers / PhilArchive のみ",
    orcid: "著者の ORCID に登録された論文のみ",
    withText: "本文を公開している論文のみ",
    of: (a: number, b: number) => `${b} 件中 ${a} 件`,
    noDate: "日付記録なし",
    revisedOn: "改訂",
    details: "書誌情報",
    read: "本文",
    noText: "本文未公開",
    more: (n: number) => `さらに ${n} 件表示`,
    reset: "条件をクリア",
  },
};

export function PublicationSearch({ rows, programmes, areas, types, locale }: { rows: SearchRow[]; programmes: Opt[]; areas: Opt[]; types: Opt[]; locale: string }) {
  const t = locale === "ja" ? ui.ja : ui.en;
  const L = localePrefix(locale as Locale);
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [type, setType] = useState("");
  const [author, setAuthor] = useState("");
  const [programme, setProgramme] = useState("");
  const [year, setYear] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [orcidOnly, setOrcidOnly] = useState(false);
  const [textOnly, setTextOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [ready, setReady] = useState(false);

  // Read filters from the URL after hydration, so the full list is rendered on the server (crawlers and no-JS browsers get real links).
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const pick = (k: string, ok: (v: string) => boolean, set: (v: string) => void) => { const v = u.get(k); if (v && ok(v)) set(v); };
    pick("programme", (v) => programmes.some((x) => x.id === v), setProgramme);
    pick("area", (v) => areas.some((x) => x.id === v), setArea);
    pick("type", (v) => types.some((x) => x.id === v), setType);
    pick("q", () => true, setQ);
    pick("sort", (v) => ["newest", "oldest", "revised", "title"].includes(v), (v) => setSort(v as Sort));
    setReady(true);
  }, [programmes, areas, types]);

  // Keep the URL in step with the filters, so a filtered view can be linked and survives reload.
  useEffect(() => {
    if (!ready) return;
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (area) u.set("area", area);
    if (type) u.set("type", type);
    if (programme) u.set("programme", programme);
    if (sort !== "newest") u.set("sort", sort);
    const qs = u.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [ready, q, area, type, programme, sort]);

  const authors = useMemo(() => [...new Set(rows.flatMap((r) => r.au))].sort(), [rows]);
  const years = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 4)).filter(Boolean) as string[])].sort().reverse(), [rows]);
  const months = useMemo(() => [...new Set(rows.map((r) => r.d?.slice(0, 7)).filter(Boolean) as string[])].sort().reverse(), [rows]);
  const areaTitle = useMemo(() => new Map(areas.map((a) => [a.id, a.title])), [areas]);
  const typeTitle = useMemo(() => new Map(types.map((a) => [a.id, a.title])), [types]);

  const filtered = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    const out = rows.filter((r) => {
      if (area && !r.a.includes(area)) return false;
      if (type && r.ty !== type) return false;
      if (author && !r.au.includes(author)) return false;
      if (programme && !r.p.includes(programme)) return false;
      if (year && !(r.d ?? "").startsWith(year)) return false;
      if (kind && r.k !== kind) return false;
      if (orcidOnly && !r.o) return false;
      if (textOnly && !r.f) return false;
      if (terms.length) {
        const hay = `${r.t} ${r.s ?? ""} ${r.doi ?? ""}`.toLowerCase();
        if (!terms.every((x) => hay.includes(x))) return false;
      }
      return true;
    });
    // Undated records always sort last.
    const cmp = (a: string | null, b: string | null, dir: 1 | -1) => (!a && !b ? 0 : !a ? 1 : !b ? -1 : dir * a.localeCompare(b));
    return out.sort((a, b) =>
      sort === "title"
        ? a.t.localeCompare(b.t)
        : sort === "revised"
          ? cmp(a.rv ?? a.d, b.rv ?? b.d, -1) || a.t.localeCompare(b.t)
          : cmp(a.d, b.d, sort === "newest" ? -1 : 1) || a.t.localeCompare(b.t),
    );
  }, [rows, q, area, type, author, programme, year, kind, orcidOnly, textOnly, sort]);

  const reset = () => setShown(PAGE);
  const clear = () => { setQ(""); setArea(""); setType(""); setAuthor(""); setProgramme(""); setYear(""); setKind(""); setOrcidOnly(false); setTextOnly(false); setSort("newest"); reset(); };
  const field = "w-full border border-border bg-background px-2 py-2 text-base text-foreground";
  const sel = (label: string, value: string, set: (v: string) => void, opts: Opt[]) => (
    <label className="text-sm">
      <span className="eyebrow mb-1 block">{label}</span>
      <select value={value} onChange={(e) => { set(e.target.value); reset(); }} className={field}>
        <option value="">{t.all}</option>
        {opts.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}
      </select>
    </label>
  );

  return (
    <div>
      <form role="search" className="grid gap-3 border-y border-border py-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(e) => e.preventDefault()}>
        <label className="text-sm sm:col-span-2">
          <span className="eyebrow mb-1 block">{t.search}</span>
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); reset(); }} className={field} />
        </label>
        {sel(t.area, area, setArea, areas)}
        {sel(t.type, type, setType, types)}
        {sel(t.author, author, setAuthor, authors.map((a) => ({ id: a, title: a })))}
        {sel(t.date, year, setYear, [...years, ...months].map((y) => ({ id: y, title: y })))}
        {sel(t.programme, programme, setProgramme, programmes)}
        {sel(t.record, kind, setKind, [{ id: "site", title: t.site }, { id: "zenodo", title: t.zenodo }, { id: "philpapers", title: t.philpapers }])}
        <label className="text-sm">
          <span className="eyebrow mb-1 block">{t.sort}</span>
          <select value={sort} onChange={(e) => { setSort(e.target.value as Sort); reset(); }} className={field}>
            <option value="newest">{t.newest}</option>
            <option value="oldest">{t.oldest}</option>
            <option value="revised">{t.revised}</option>
            <option value="title">{t.title}</option>
          </select>
        </label>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm sm:col-span-2 lg:col-span-3">
          <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" checked={textOnly} onChange={(e) => { setTextOnly(e.target.checked); reset(); }} />{t.withText}</label>
          <label className="inline-flex min-h-11 items-center gap-2"><input type="checkbox" checked={orcidOnly} onChange={(e) => { setOrcidOnly(e.target.checked); reset(); }} />{t.orcid}</label>
          <button type="button" onClick={clear} className="min-h-11 text-blue underline">{t.reset}</button>
        </div>
      </form>
      <p className="mono mt-3 text-xs text-muted" aria-live="polite">
        {t.of(filtered.length, rows.length)}
      </p>
      <ul>
        {filtered.slice(0, shown).map((r) => (
          <li key={r.id} className="border-b border-border py-3">
            <p className="mono text-xs text-muted">
              {r.d ?? t.noDate}
              {r.rv ? ` · ${t.revisedOn} ${r.rv}` : ""} · {typeTitle.get(r.ty) ?? r.ty}
              {r.a.length ? ` · ${r.a.map((x) => areaTitle.get(x)).join("; ")}` : ""}
            </p>
            <p lang={locale === "ja" ? "en" : undefined}>
              {r.f ? <a href={r.f.url} rel="noopener" className="serif text-base text-foreground">{r.t}</a> : <Link href={`${L}/publications/${r.id}`} className="serif text-base text-foreground">{r.t}</Link>}
              {r.s && <span className="text-sm text-muted"> — {r.s}</span>}
            </p>
            <p className="mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {r.f ? <a href={r.f.url} rel="noopener">{t.read} ({r.f.label})</a> : <span className="text-muted">{t.noText}</span>}
              {r.doi && <span className="text-muted">DOI {r.doi}</span>}
              {r.l.filter(([, url]) => url !== r.f?.url).map(([label, url]) => <a key={label} href={url} rel="noopener noreferrer">{label}</a>)}
              {r.th.map(([id, title]) => <Link key={id} href={`${L}/theories#${id}`} className="text-muted">{title}</Link>)}
              <Link href={`${L}/publications/${r.id}`}>{t.details}</Link>
            </p>
          </li>
        ))}
      </ul>
      {shown < filtered.length && (
        <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 min-h-11 border border-border px-4 text-sm">
          {t.more(Math.min(PAGE, filtered.length - shown))}
        </button>
      )}
    </div>
  );
}
