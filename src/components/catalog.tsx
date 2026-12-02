import Link from "next/link";
import type { Book, CatalogRecord } from "@/lib/catalog";
import type { Locale } from "@/lib/i18n/config";

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

type PubLike = Pick<CatalogRecord, "id" | "title" | "subtitle" | "publicationDate" | "doi"> & { inCatalog?: boolean; zenodoRecord?: string | null };

/** One line in a publication list: date, title, subtitle, DOI. */
export function PubItem({ r, locale, note }: { r: PubLike; locale: Locale; note?: string }) {
  const href = r.inCatalog === false ? r.zenodoRecord ?? "#" : `/${locale}/publications/${r.id}`;
  const TitleLink = r.inCatalog === false ? "a" : Link;
  return (
    <li className="border-b border-border py-4">
      <p className="mono mb-1 text-xs text-muted">
        {r.publicationDate ?? "Date not recorded"}
        {r.doi ? ` · DOI ${r.doi}` : ""}
        {note ? ` · ${note}` : ""}
      </p>
      <h3 className="serif text-lg leading-snug" lang={locale === "ja" ? "en" : undefined}>
        <TitleLink href={href} className="text-foreground">
          {r.title}
        </TitleLink>
      </h3>
      {r.subtitle && <p className="mt-0.5 text-sm text-muted" lang={locale === "ja" ? "en" : undefined}>{r.subtitle}</p>}
    </li>
  );
}

export function BookItem({ b, locale }: { b: Book; locale: Locale }) {
  return (
    <li className="border-b border-border py-4">
      <p className="mono mb-1 text-xs text-muted">
        {b.date ?? b.year ?? "Date not recorded"} · Amazon KDP · ASIN {b.asin}
      </p>
      <h3 className="serif text-lg leading-snug" lang={locale === "ja" ? "en" : undefined}>
        <Link href={`/${locale}/books/${b.id}`} className="text-foreground">{b.title}</Link>
      </h3>
      {b.subtitle && <p className="mt-0.5 text-sm text-muted" lang={locale === "ja" ? "en" : undefined}>{b.subtitle}</p>}
    </li>
  );
}
