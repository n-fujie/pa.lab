import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { BookItem } from "@/components/catalog";
import { books } from "@/lib/catalog";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/books", "Books");
}

export default async function Books({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader
        eyebrow="Books"
        title={locale === "ja" ? "書籍" : "Books"}
        lead="Book-length works published through Amazon KDP. Each entry links to its verified Amazon product page (ASIN). ISBNs and available formats are not recorded here unless verified."
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <Section title={`${books.length} books`}>
        <ul>{books.map((b) => <BookItem key={b.id} b={b} locale={locale} />)}</ul>
      </Section>
    </>
  );
}
