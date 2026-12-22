import { WorkLink } from "@/components/catalog";
import Link from "next/link";
import type { ReactNode } from "react";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { fullTitle } from "@/lib/catalog";
import { DIVISION_LABEL, seriesById, type PressRecord } from "@/lib/press";

export const tr = (locale: Locale, en: string, ja: string) => (locale === "ja" ? ja : en);

/** Sub-navigation of P/A Press. */
export const PRESS_NAV: [string, string, string][] = [
  ["", "Overview", "概要"],
  ["/publications", "Publications", "全出版物"],
  ["/monographs", "Research Monographs", "研究著作"],
  ["/papers", "Research Papers", "研究論文"],
  ["/technical", "Technical Publications", "技術文書・実験研究"],
  ["/series", "Theory Lineages", "理論系列"],
  ["/archive", "Archive", "アーカイブ"],
  ["/submissions", "Submissions", "出版依頼"],
  ["/editorial-policy", "Editorial Policy", "出版方針"],
  ["/about", "About", "P/A Pressについて"],
];

export function PressNav({ locale, current }: { locale: Locale; current: string }) {
  return (
    <nav aria-label="P/A Press" className="mt-6 border-t border-border pt-3">
      <ul className="mono flex flex-wrap gap-x-5 gap-y-2 text-xs">
        {PRESS_NAV.map(([href, en, ja]) => (
          <li key={href}>
            <Link href={`${localePrefix(locale)}/press${href}`} aria-current={href === current ? "page" : undefined} className={href === current ? "text-foreground underline" : "text-muted"}>
              {tr(locale, en, ja)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** One work in a Press list: identifier, dates, division, edition, series; the title opens its permanent page. */
export function PressItem({ p, locale, showDivision = true }: { p: PressRecord; locale: Locale; showDivision?: boolean }) {
  const r = p.record;
  const meta = [
    r.paid,
    r.publicationDate ?? tr(locale, "Date not recorded", "日付記録なし"),
    showDivision ? DIVISION_LABEL[p.division][locale === "ja" ? "ja" : "en"].replace(/s$/, "") : null,
    p.edition && p.edition > 1 ? `${tr(locale, "Edition", "版")} ${p.edition}` : null,
    p.representative ? tr(locale, "Representative work", "代表作") : null,
  ].filter(Boolean);
  return (
    <li className="border-b border-border py-3">
      <p className="mono mb-1 text-xs text-muted">{meta.join(" · ")}</p>
      <p className="serif text-base leading-snug md:text-lg" lang="en">
        <WorkLink id={r.id} locale={locale} className="text-foreground">{fullTitle(r)}</WorkLink>
      </p>
      {p.series.length > 0 && (
        <p className="mono mt-1 flex flex-wrap gap-x-3 text-xs">
          {p.series.map((s) => (
            <Link key={s} href={`${localePrefix(locale)}/press/series/${s}`} className="text-muted">{seriesById.get(s)?.title}</Link>
          ))}
        </p>
      )}
    </li>
  );
}

export function PressList({ items, locale, showDivision }: { items: PressRecord[]; locale: Locale; showDivision?: boolean }) {
  if (!items.length) return <p className="text-sm text-muted">{tr(locale, "No works.", "該当する出版物はありません。")}</p>;
  return <ul>{items.map((p) => <PressItem key={p.id} p={p} locale={locale} showDivision={showDivision} />)}</ul>;
}

/** Works grouped by year of publication, newest first; undated works last. */
export function PressByYear({ items, locale, showDivision }: { items: PressRecord[]; locale: Locale; showDivision?: boolean }) {
  const years = new Map<string, PressRecord[]>();
  const sorted = [...items].sort((a, b) => (b.record.publicationDate ?? "").localeCompare(a.record.publicationDate ?? ""));
  for (const p of sorted) {
    const y = p.record.publicationDate?.slice(0, 7) ?? tr(locale, "Undated", "日付なし");
    years.set(y, [...(years.get(y) ?? []), p]);
  }
  return (
    <>
      {[...years].map(([y, ps]) => (
        <section key={y} className="mt-8">
          <h3 className="mono mb-1 text-xs text-muted">{y} · {ps.length}</h3>
          <PressList items={ps} locale={locale} showDivision={showDivision} />
        </section>
      ))}
    </>
  );
}

export function Dl({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid max-w-[860px] grid-cols-[minmax(0,1fr)] gap-y-2 text-sm sm:grid-cols-[220px_minmax(0,1fr)]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="mono text-xs text-muted sm:pt-0.5">{k}</dt>
          <dd className="mb-2 break-words sm:mb-0">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
