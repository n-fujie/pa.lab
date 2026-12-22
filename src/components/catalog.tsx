import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { bookCover, publicationLinks, recordById, type Book, type CatalogRecord } from "@/lib/catalog";
import { fullTextLink } from "@/lib/research-index";
import type { Locale } from "@/lib/i18n/config";

export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

type PubLike = Pick<CatalogRecord, "id" | "title" | "subtitle" | "publicationDate" | "doi" | "philpapersRecord" | "philarchiveRecord" | "zenodoRecord"> & { inCatalog?: boolean };

/**
 * A work's title in a list. It opens the paper itself (PDF, reading page, or PhilArchive copy); the record page is a separate
 * "Details" link. A work whose full text is not published opens its record page and says so.
 */
export function WorkLink({ id, locale, children, className, details = true }: { id: string; locale: Locale; children: React.ReactNode; className?: string; details?: boolean }) {
  const r = recordById.get(id);
  const text = r ? fullTextLink(r) : null;
  const record = `${localePrefix(locale)}/publications/${id}`;
  const ja = locale === "ja";
  return (
    <>
      {text ? <a href={text.url} rel="noopener" className={className}>{children}</a> : <Link href={record} className={className}>{children}</Link>}
      {details && (
        <span className="mono whitespace-nowrap text-xs text-muted">
          {" "}{text ? <Link href={record} className="text-muted">{ja ? "書誌" : "Details"}</Link> : ja ? "（本文未公開）" : "(record only)"}
        </span>
      )}
    </>
  );
}

/** Source links for one work, as plain anchors. */
export function PubLinks({ r, locale, details = true }: { r: PubLike; locale: Locale; details?: boolean }) {
  const links = publicationLinks(r);
  const rec = recordById.get(r.id);
  const text = rec ? fullTextLink(rec) : null;
  return (
    <p className="mono mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs">
      {text ? <a href={text.url} rel="noopener">{locale === "ja" ? "本文を読む" : "Read the paper"}</a> : <span className="text-muted">{locale === "ja" ? "本文未公開" : "Full text not published"}</span>}
      {links.filter((x) => x.url !== text?.url).map((x) => (
        <a key={x.label} href={x.url} rel="noopener noreferrer">
          {x.label}
        </a>
      ))}
      {details && r.inCatalog !== false && (
        <Link href={`${localePrefix(locale)}/publications/${r.id}`}>{locale === "ja" ? "書誌情報" : "Details"}</Link>
      )}
    </p>
  );
}

/** One line in a publication list. The title opens the paper itself; DOI and PhilPapers links are listed under it. */
export function PubItem({ r, locale, note }: { r: PubLike; locale: Locale; note?: string }) {
  return (
    <li className="border-b border-border py-4">
      <p className="mono mb-1 text-xs text-muted">
        {r.publicationDate ?? (locale === "ja" ? "日付記録なし" : "Date not recorded")}
        {r.doi ? ` · DOI ${r.doi}` : ""}
        {note ? ` · ${note}` : ""}
      </p>
      <h3 className="serif text-lg leading-snug" lang={locale === "ja" ? "en" : undefined}>
        <WorkLink id={r.id} locale={locale} className="text-foreground" details={false}>{r.title}</WorkLink>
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
