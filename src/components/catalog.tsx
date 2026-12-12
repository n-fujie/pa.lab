import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { bookCover, publicationLinks, type Book, type CatalogRecord } from "@/lib/catalog";
import type { Locale } from "@/lib/i18n/config";

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

type PubLike = Pick<CatalogRecord, "id" | "title" | "subtitle" | "publicationDate" | "doi" | "philpapersRecord" | "philarchiveRecord" | "zenodoRecord"> & { inCatalog?: boolean };

/** Source links for one work, as plain anchors. */
export function PubLinks({ r, locale, details = true }: { r: PubLike; locale: Locale; details?: boolean }) {
  const links = publicationLinks(r);
  return (
    <p className="mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {links.map((x) => (
        <a key={x.label} href={x.url} rel="noopener noreferrer">
          {x.label}
        </a>
      ))}
      {details && r.inCatalog !== false && (
        <Link href={`${localePrefix(locale)}/publications/${r.id}`}>{locale === "ja" ? "書誌情報" : "Record details"}</Link>
      )}
    </p>
  );
}

/** One line in a publication list. The title opens the work's page on this site; DOI and PhilPapers links are listed under it. */
export function PubItem({ r, locale, note }: { r: PubLike; locale: Locale; note?: string }) {
  const href = `${localePrefix(locale)}/publications/${r.id}`;
  const external = href.startsWith("http");
  return (
    <li className="border-b border-border py-4">
      <p className="mono mb-1 text-xs text-muted">
        {r.publicationDate ?? (locale === "ja" ? "日付記録なし" : "Date not recorded")}
        {r.doi ? ` · DOI ${r.doi}` : ""}
        {note ? ` · ${note}` : ""}
      </p>
      <h3 className="serif text-lg leading-snug" lang={locale === "ja" ? "en" : undefined}>
        {external ? (
          <a href={href} rel="noopener noreferrer" className="text-foreground">{r.title}</a>
        ) : (
          <Link href={href} className="text-foreground">{r.title}</Link>
        )}
      </h3>
      {r.subtitle && <p className="mt-0.5 text-sm text-muted" lang={locale === "ja" ? "en" : undefined}>{r.subtitle}</p>}
      <PubLinks r={r} locale={locale} />
    </li>
  );
}

export function BookItem({ b, locale }: { b: Book; locale: Locale }) {
  const cover = bookCover(b);
  const href = `${localePrefix(locale)}/books/${b.id}`;
  return (
    <li className="flex gap-4 border-b border-border py-4">
      {cover && (
        <a href={b.amazonUrl} rel="noopener noreferrer" className="shrink-0" tabIndex={-1} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={cover} alt="" width={72} height={108} loading="lazy" className="h-[108px] w-[72px] border border-border object-cover" />
        </a>
      )}
      <div className="min-w-0">
        <p className="mono mb-1 text-xs text-muted">
          {b.date ?? b.year ?? "Date not recorded"} · Amazon KDP · ASIN {b.asin}
        </p>
        <h3 className="serif text-lg leading-snug" lang={locale === "ja" ? "en" : undefined}>
          <a href={b.amazonUrl} rel="noopener noreferrer" className="text-foreground">{b.title}</a>
        </h3>
        {b.subtitle && <p className="mt-0.5 text-sm text-muted" lang={locale === "ja" ? "en" : undefined}>{b.subtitle}</p>}
        <p className="mono mt-1 text-xs"><a href={b.amazonUrl} rel="noopener noreferrer">Amazon</a> · <Link href={href}>{locale === "ja" ? "書誌情報" : "Record"}</Link></p>
      </div>
    </li>
  );
}
