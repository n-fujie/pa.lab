import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { PhilPapersCopy } from "@/components/PhilPapersCopy";
import { authorshipLabel, bookById, citationName, fullTitle, recordById, records, typeLabel, publicationLinks } from "@/lib/catalog";
import { legacyPublicationTargets } from "@/lib/legacy";
import { programmeById } from "@/data/programmes";
import { locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import validation from "@/data/catalog/validation.json";
import { CARD_HEIGHT, CARD_WIDTH, cardPath, reviewText } from "@/lib/social/card-meta";
import { DOI_STATUS_LABEL } from "@/lib/site-papers";

export const dynamicParams = false;

export function generateStaticParams() {
  const slugs = [...records.map((r) => r.id), ...Object.keys(legacyPublicationTargets)];
  return locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  const r = recordById.get(slug);
  if (!r) return {};
  const base = pageMetadata(locale as Locale, `/publications/${slug}`, fullTitle(r), r.abstract?.slice(0, 300) ?? undefined);
  // Highwire/Google Scholar citation tags, limited to verified fields.
  const other: Record<string, string | string[]> = {
    citation_title: fullTitle(r),
    citation_author: r.authors.map(citationName),
  };
  if (r.publicationDate) other.citation_publication_date = r.publicationDate.replace(/-/g, "/");
  if (r.doi) other.citation_doi = r.doi;
  if (r.pdf) other.citation_pdf_url = r.pdf;
  if (r.zenodoRecord) other.citation_publisher = "Zenodo";
  if (r.sitePaper) {
    other.citation_publisher = "P/A Institute";
    if (r.sitePaper.keywords.length) other.citation_keywords = r.sitePaper.keywords.join("; ");
  }
  // Per-publication share card (Open Graph / X), readable without JavaScript.
  const image = { url: cardPath(r.id), width: CARD_WIDTH, height: CARD_HEIGHT, alt: fullTitle(r) };
  const description = `${reviewText(r)}. ${r.abstract ?? ""}`.trim().slice(0, 300);
  return {
    ...base,
    description,
    openGraph: { ...base.openGraph, description, type: "article", images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle(r), description, images: [image.url] },
    other,
  };
}

export default async function PublicationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const legacy = legacyPublicationTargets[slug];
  if (legacy && !recordById.has(slug)) permanentRedirect(`/${locale}${legacy}`);
  const r = recordById.get(slug);
  if (!r) notFound();
  const book = r.relatedBook ? bookById.get(r.relatedBook) : undefined;
  const en = locale === "ja" ? "en" : undefined;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: r.title,
    name: fullTitle(r),
    alternativeHeadline: r.subtitle ?? undefined,
    author: [{ "@type": "Person", name: "Naoto Fujie", identifier: "https://orcid.org/0009-0003-0435-181X" }],
    datePublished: r.publicationDate ?? undefined,
    abstract: r.abstract ?? undefined,
    identifier: r.doi ? { "@type": "PropertyValue", propertyID: "DOI", value: r.doi } : undefined,
    sameAs: [r.doi ? `https://doi.org/${r.doi}` : null, r.zenodoRecord, r.philpapersRecord, r.philarchiveRecord].filter(Boolean),
    publisher: r.zenodoRecord ? { "@type": "Organization", name: "Zenodo" } : undefined,
    url: `${site.url}/en/publications/${r.id}`,
  };

  const sp = r.sitePaper;
  const ja = locale === "ja";
  const rows: [string, React.ReactNode][] = [
    ...(sp ? ([["Identifier", <span key="paid" className="mono">{sp.paid}</span>]] as [string, React.ReactNode][]) : []),
    ["Author", r.authors.join("; ")],
    ["Publication date", r.publicationDate ?? "Not recorded"],
    ["Publication type", typeLabel(r)],
    ["Status", r.publicationStatus],
    ["Peer review", sp ? (ja ? "プレプリント・未査読 (Preprint, not peer reviewed)" : "Preprint — not peer reviewed") : r.peerReviewed === false ? "Not peer reviewed" : "Not stated"],
    ...(sp ? ([["Keywords", sp.keywords.length ? sp.keywords.join("; ") : "None"]] as [string, React.ReactNode][]) : []),
    [
      "DOI",
      sp && !r.doi ? DOI_STATUS_LABEL[sp.doiStatus][ja ? "ja" : "en"] : !r.doi ? "None" : validation.doiUnresolved.includes(r.doi) ? (
        <span>{r.doi} <span className="text-muted">— shown on Zenodo but did not resolve at doi.org when checked on {validation.checkedAt}</span></span>
      ) : (
        <a href={`https://doi.org/${r.doi}`} rel="noopener noreferrer">{r.doi}</a>
      ),
    ],
    ["Zenodo record", r.zenodoRecord ? <a href={r.zenodoRecord} rel="noopener noreferrer">{r.zenodoRecord.replace("https://", "")}</a> : "None"],
    ["PhilPapers record", r.philpapersRecord ? <a href={r.philpapersRecord} rel="noopener noreferrer">{r.philpapersRecord.replace("https://", "")}</a> : "None recorded"],
    ["PhilArchive record", r.philarchiveRecord ? <a href={r.philarchiveRecord} rel="noopener noreferrer">{r.philarchiveRecord.replace("https://", "")}</a> : "None recorded"],
    ["PDF", r.pdf ? <a href={r.pdf} rel="noopener noreferrer">Download PDF</a> : "None"],
    ["Files", r.files.length ? r.files.map((f) => <a key={f.url} href={f.url} rel="noopener noreferrer" className="mr-3 block">{f.name}</a>) : "None"],
    ["Associated dataset", r.associatedDataset ?? "None recorded"],
    ["Associated source code", r.associatedSourceCode ?? "None recorded"],
    ["Version relationship", r.versionRelationship ?? "None recorded"],
    ["Related book", book ? <Link href={`/${locale}/books/${book.id}`}>{book.title}</Link> : "None recorded"],
    ["Licence", r.license ?? "Not recorded"],
    ["Authorship basis", authorshipLabel[r.authorship]],
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader eyebrow={locale === "ja" ? "論文" : "Publication"} title={r.title}>
        {r.subtitle && <p className="serif mt-3 text-lg text-muted md:text-xl" lang={en}>{r.subtitle}</p>}
        {publicationLinks(r).length > 0 && (
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-base">
            <span className="eyebrow self-center">{locale === "ja" ? "論文ページ" : "Open the work"}</span>
            {publicationLinks(r).map((x) => <a key={x.label} href={x.url} rel="noopener noreferrer">{x.label}{x.verified ? "" : locale === "ja" ? "（未確認）" : " (unverified)"} ↗</a>)}
          </p>
        )}
        <p className="mt-4 flex flex-wrap gap-x-4 text-sm">
          {r.programmes.map((p) => <Link key={p} href={`/${locale}/research/programmes/${p}`}>{programmeById.get(p)?.title}</Link>)}
        </p>
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <div lang={en}>
        {r.abstract && (
          <Section title="Abstract" note={r.zenodoRecord ? "As deposited on Zenodo." : sp ? (ja ? "プレプリント・未査読。" : "Preprint, not peer reviewed.") : undefined}>
            <p className="prose-block whitespace-pre-line">{r.abstract}</p>
          </Section>
        )}
        <Section title="Record">
          <dl className="grid grid-cols-[minmax(0,1fr)] max-w-[860px] gap-y-2 text-sm sm:grid-cols-[200px_minmax(0,1fr)]">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="mono text-xs text-muted sm:pt-0.5">{k}</dt>
                <dd className="mb-2 break-words sm:mb-0">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>
        {sp && (
          <Section title={ja ? "版" : "Versions"} note={ja ? "公開した各版のPDFと書誌情報を保存しています。URLは版やDOIの追加で変わりません。" : "Every published version is kept with its PDF and bibliographic data. The page URL does not change when a version or a DOI is added."}>
            <ol className="space-y-3 text-sm">
              {[...sp.versions].reverse().map((v) => (
                <li key={v.version} className="border-b border-border pb-3">
                  <p className="mono text-xs text-muted">
                    v{v.version} · {v.publishedAt.slice(0, 10)} · {v.license} · sha256 {v.sha256.slice(0, 12)}…
                  </p>
                  <p>
                    {v.title}{v.subtitle ? `: ${v.subtitle}` : ""} — {v.authors.join("; ")} ·{" "}
                    <a href={v.pdf} rel="noopener">PDF</a>
                  </p>
                  {v.note && <p className="text-muted">{v.note}</p>}
                </li>
              ))}
            </ol>
          </Section>
        )}
        <Section title="Cite">
          <p className="text-sm">
            <a href={`/cite/${r.id}?format=bibtex`}>BibTeX</a> · <a href={`/cite/${r.id}?format=ris`}>RIS</a> · <a href="/feed.xml">RSS</a>
          </p>
          <div className="mt-4">
            <PhilPapersCopy
              fields={{
                title: fullTitle(r),
                authors: r.authors.map(citationName).join("; "),
                abstract: r.abstract,
                doiUrl: r.doi ? `https://doi.org/${r.doi}` : null,
                pdfUrl: r.pdf,
                publicationDate: r.publicationDate,
                landingPage: `${site.url}/en/publications/${r.id}`,
              }}
            />
          </div>
        </Section>
      </div>
    </>
  );
}
