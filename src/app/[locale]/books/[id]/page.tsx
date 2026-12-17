import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { bookById, bookCover, books, records } from "@/lib/catalog";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

// true: on Cloudflare (OpenNext) prerendered /ja pages were answered 404 with false; unknown ids still 404 via notFound().
export const dynamicParams = true;

export function generateStaticParams() {
  return locales.flatMap((locale) => books.map((b) => ({ locale, id: b.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const b = bookById.get(id);
  return pageMetadata(locale as Locale, `/books/${id}`, b?.title ?? "Book", b?.subtitle ?? undefined);
}

export default async function BookPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  const locale = raw as Locale;
  const b = bookById.get(id);
  if (!b) notFound();
  const related = records.filter((r) => r.relatedBook === b.id);
  const cover = bookCover(b);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: b.title,
    alternativeHeadline: b.subtitle ?? undefined,
    author: { "@type": "Person", name: "Naoto Fujie", identifier: "https://orcid.org/0009-0003-0435-181X" },
    datePublished: b.date ?? b.year ?? undefined,
    url: b.amazonUrl,
    identifier: { "@type": "PropertyValue", propertyID: "ASIN", value: b.asin },
  };
  const rows: [string, React.ReactNode][] = [
    ["Author", "Naoto Fujie"],
    ["Published", b.date ?? b.year ?? "Not recorded"],
    ["Publisher", b.publisher],
    ["ASIN", b.asin],
    ["Amazon", <a key="a" href={b.amazonUrl} rel="noopener noreferrer">{b.amazonUrl.replace("https://www.", "")}</a>],
    ["ISBN", b.isbn ?? "Not recorded"],
    ["Formats", b.formats?.join(", ") ?? "Not recorded"],
    ["Title as recorded", b.titleVariants.join(" / ")],
    ["Sources", b.sources.join("; ")],
  ];
  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader eyebrow={locale === "ja" ? "書籍" : "Book"} title={b.title}>
        {b.subtitle && <p className="serif mt-3 text-xl text-muted">{b.subtitle}</p>}
        {cover && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt={`Cover of ${b.title}`} width={220} height={330} className="mt-6 h-auto w-[180px] border border-border sm:w-[220px]" />
        )}
        <p className="mt-4 text-sm"><a href={b.amazonUrl} rel="noopener noreferrer">Amazon ↗</a></p>
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <Section title="Record">
        <dl className="grid grid-cols-[minmax(0,1fr)] max-w-[860px] gap-y-2 text-sm sm:grid-cols-[200px_minmax(0,1fr)]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="mono text-xs text-muted">{k}</dt>
              <dd className="mb-2 break-words sm:mb-0">{v}</dd>
            </div>
          ))}
        </dl>
      </Section>
      {related.length > 0 && (
        <Section title="Related deposits">
          <ul className="list-dash text-sm">{related.map((r) => <li key={r.id}><Link href={`${localePrefix(locale)}/publications/${r.id}`}>{r.title}</Link> <span className="mono text-xs text-muted">{r.publicationDate}</span></li>)}</ul>
        </Section>
      )}
    </>
  );
}
