import { PageHeader, Section } from "@/components/ui";
import { BookItem } from "@/components/catalog";
import { PressList, PressNav, tr } from "@/components/press";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { byDivision, DIVISION_BASIS_LABEL, monographBooks } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/monographs", "Research Monographs — P/A Press", "Systematic, book-length research works published by P/A Press.");
}

export default async function Monographs({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const works = byDivision("monograph");
  const rep = monographBooks.filter((b) => b.representative);
  const other = monographBooks.filter((b) => !b.representative);
  return (
    <>
      <PageHeader
        eyebrow="P/A Press"
        title={tr(locale, "Research Monographs", "研究著作")}
        lead={tr(locale, "Systematic, book-length works. Representative works of each research system come first. A cover image is not a condition of publication.", "体系的な研究著作。各研究体系の代表作を先に掲載します。表紙画像は出版の条件ではありません。")}
      >
        <PressNav locale={locale} current="/monographs" />
      </PageHeader>
      <Section title={tr(locale, `Representative works (${rep.length})`, `代表作（${rep.length}）`)}>
        <ul>{rep.map((b) => <BookItem key={b.book.id} b={b.book} locale={locale} />)}</ul>
      </Section>
      <Section title={tr(locale, `Other monographs (${other.length})`, `その他の研究著作（${other.length}）`)}>
        <ul>{other.map((b) => <BookItem key={b.book.id} b={b.book} locale={locale} />)}</ul>
      </Section>
      <Section
        title={tr(locale, `Catalogued deposits of monographs (${works.length})`, `研究著作の登録版（${works.length}）`)}
        note={tr(locale, `Catalogue records classified as monographs: ${DIVISION_BASIS_LABEL["related-book"].toLowerCase()}, or ${DIVISION_BASIS_LABEL["representative-work"].toLowerCase()}.`, "書籍として刊行された著作の登録版、または研究体系の代表作として分類した書誌記録。")}
      >
        <PressList items={works} locale={locale} showDivision={false} />
      </Section>
    </>
  );
}
