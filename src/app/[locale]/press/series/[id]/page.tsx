import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/ui";
import { BookItem } from "@/components/catalog";
import { Dl, PressByYear, PressNav, tr } from "@/components/press";
import { locales, localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { programmeById } from "@/data/programmes";
import { series, seriesById, seriesSummary } from "@/lib/press";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((locale) => series.map((s) => ({ locale, id: s.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const s = seriesById.get(id);
  return s ? pageMetadata(locale as Locale, `/press/series/${id}`, `${s.title} — P/A Press`, `Works of the ${s.title} lineage published by P/A Press.`) : {};
}

export default async function SeriesPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params;
  const locale = l as Locale;
  const s = seriesById.get(id);
  if (!s) notFound();
  const x = seriesSummary(s);
  const L = localePrefix(locale);
  const parent = s.parent ? seriesById.get(s.parent) : null;
  const programme = s.programme ? programmeById.get(s.programme as never) : null;
  return (
    <>
      <PageHeader eyebrow={tr(locale, "P/A Press · Theory lineage", "P/A Press · 理論系列")} title={s.title}>
        <PressNav locale={locale} current="/series" />
      </PageHeader>
      <Section title={tr(locale, "Lineage", "系列")}>
        <Dl
          rows={[
            [tr(locale, "Theory formed", "理論の成立"), s.formation ? `${s.formation.date} — ${s.formation.basis} (${s.formation.source})` : tr(locale, "Not recorded. A formation date is entered only by the author, with its source; it is never inferred from publication dates.", "未記録。成立日は著者が典拠とともに記録した場合のみ登録し、出版日から推定しません。")],
            [tr(locale, "First published work", "初出の著作"), x.firstPublication ?? tr(locale, "No dated work in the catalogue", "目録に日付のある著作なし")],
            [tr(locale, "Latest published work", "最新の著作"), x.latestPublication ?? "—"],
            [tr(locale, "Works", "件数"), `${x.works.length} ${tr(locale, "catalogued works", "件")}${x.books.length ? ` · ${x.books.length} ${tr(locale, "books", "冊")}` : ""}`],
            ...(parent ? ([[tr(locale, "Part of", "上位系列"), <Link key="p" href={`${L}/press/series/${parent.id}`}>{parent.title}</Link>]] as [string, React.ReactNode][]) : []),
            ...(x.children.length ? ([[tr(locale, "Derived lineages", "派生系列"), <span key="c">{x.children.map((c, i) => <span key={c.id}>{i ? " · " : ""}<Link href={`${L}/press/series/${c.id}`}>{c.title}</Link></span>)}</span>]] as [string, React.ReactNode][]) : []),
            ...(programme ? ([[tr(locale, "Research programme", "研究プログラム"), <Link key="g" href={`${L}/research/programmes/${programme.id}`}>{programme.title}</Link>]] as [string, React.ReactNode][]) : []),
            [tr(locale, "Assignment", "分類方法"), tr(locale, `Works whose title or keywords match: /${s.pattern}/i`, `題名・キーワードが次に一致する著作: /${s.pattern}/i`)],
          ]}
        />
      </Section>
      {x.books.length > 0 && (
        <Section title={tr(locale, "Books", "書籍")}>
          <ul>{x.books.map((b) => <BookItem key={b.book.id} b={b.book} locale={locale} />)}</ul>
        </Section>
      )}
      <Section title={tr(locale, "Works", "著作")}>
        {x.works.length ? <PressByYear items={x.works} locale={locale} /> : <p className="text-sm text-muted">{tr(locale, "No work of this lineage is in the catalogue yet.", "この系列の著作はまだ目録にありません。")}</p>}
      </Section>
    </>
  );
}
