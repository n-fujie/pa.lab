import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { BookItem } from "@/components/catalog";
import { PressList, PressNav, tr } from "@/components/press";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { byDivision, currentWorks, DIVISION_LABEL, monographBooks, pastEditions, PRESS_PROFILE, pressRecords, series, seriesSummary } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press", "P/A Press", PRESS_PROFILE);
}

export default async function Press({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const L = localePrefix(locale);
  const recent = [...currentWorks].sort((a, b) => (b.record.publicationDate ?? "").localeCompare(a.record.publicationDate ?? "")).slice(0, 8);
  const representative = currentWorks.filter((p) => p.representative);
  return (
    <>
      <PageHeader eyebrow="P/A Institute" title="P/A Press" lead={<p>{PRESS_PROFILE}</p>}>
        <p className="mt-4 max-w-[72ch] text-sm">
          {tr(
            locale,
            "The independent academic publishing division of P/A Institute. It publishes, revises, distributes and preserves the Institute's research: every work has a permanent URL and identifier, every edition is kept with its SHA-256, and the whole catalogue can be exported and rebuilt on any host.",
            "P/A Instituteの独立学術出版部門。研究成果の公開・改訂・流通・保存を担い、全著作に恒久URLと識別子を付け、各版をSHA-256とともに保存し、出版目録全体をどのホスティング環境でも書き出し・再構築できるようにしています。",
          )}
        </p>
        <PressNav locale={locale} current="" />
      </PageHeader>

      <Section title={tr(locale, "Divisions", "部門")}>
        <ul className="grid gap-4 sm:grid-cols-3">
          {(["monograph", "paper", "technical"] as const).map((d) => (
            <li key={d} className="border-t border-border pt-3">
              <Link href={`${L}/press/${DIVISION_LABEL[d].path}`} className="serif text-lg text-foreground">{DIVISION_LABEL[d][locale === "ja" ? "ja" : "en"]}</Link>
              <p className="mono mt-1 text-xs text-muted">
                {d === "monograph" ? `${monographBooks.length} ${tr(locale, "books", "冊")} · ` : ""}
                {byDivision(d).length} {tr(locale, "catalogued works", "件")}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted">
          {pressRecords.length} {tr(locale, "records in the catalogue", "件の書誌記録")} · {pastEditions.length} {tr(locale, "past editions kept in the Archive", "件の過去版をアーカイブに保存")}.{" "}
          <Link href={`${L}/press/publications`}>{tr(locale, "All publications", "全出版物")}</Link>
        </p>
      </Section>

      <Section title={tr(locale, "Representative works", "代表作")} note={tr(locale, "The principal work of each research system. Individual papers are listed separately.", "各研究体系の代表的著作。個別論文とは区別して掲載しています。")}>
        <ul>{monographBooks.filter((b) => b.representative).map((b) => <BookItem key={b.book.id} b={b.book} locale={locale} />)}</ul>
        <PressList items={representative} locale={locale} />
      </Section>

      <Section title={tr(locale, "Theory lineages", "理論系列")}>
        <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {series.filter((s) => !s.parent).map((s) => {
            const x = seriesSummary(s);
            return (
              <li key={s.id}>
                <Link href={`${L}/press/series/${s.id}`}>{s.title}</Link>{" "}
                <span className="mono text-xs text-muted">{x.works.length + x.books.length}{x.firstPublication ? ` · ${x.firstPublication.slice(0, 7)}–` : ""}</span>
              </li>
            );
          })}
        </ul>
      </Section>

      <Section title={tr(locale, "Recently published", "最近の出版")}>
        <PressList items={recent} locale={locale} />
      </Section>
    </>
  );
}
