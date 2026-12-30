import Link from "next/link";
import Image from "next/image";
import { publicationImages } from "@/data/publication-images";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd, WorkLink } from "@/components/catalog";
import { PhilPapersCopy } from "@/components/PhilPapersCopy";
import { verifiedExternal, authorshipLabel, bookById, citationName, citationText, fullTitle, recordById, records, typeLabel, publicationLinks, isLegacyZenodoDoi, fullTextElsewhere, philarchiveCheckedAt, recordKeywords } from "@/lib/catalog";
import { legacyPublicationTargets } from "@/lib/legacy";
import { programmeById } from "@/data/programmes";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import validation from "@/data/catalog/validation.json";
import linkCheck from "@/data/catalog/link-verification.json";
import { CARD_HEIGHT, CARD_WIDTH, cardPath } from "@/lib/social/card-meta";
import { DOI_STATUS_LABEL, versionPdfPath } from "@/lib/site-papers";
import { coverOf, editions, fileFacts, servedPdfPath } from "@/lib/pdf-store";
import { DIVISION_BASIS_LABEL, DIVISION_LABEL, editionsOf, pressById, relatedWorks, seriesById } from "@/lib/press";
import { Dl } from "@/components/press";
import { areaById, areasOf, BASIS_LABEL, classificationOf, RESEARCH_TYPE, typeOf } from "@/data/areas";
import { theoriesOf } from "@/data/theories";
import { searchDescription, searchTitle } from "@/lib/search-meta";
import { authorName, fullTextLink, hasReadingPage, latestRevision, readingPath } from "@/lib/research-index";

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
  if (r.sitePaper) {
    // Full text on this site: every version, latest first, inside this page's directory (Google Scholar rule).
    other.citation_pdf_url = [...r.sitePaper.versions].reverse().map((v) => `${site.url}${versionPdfPath(r.id, v.version, locale === "ja" ? "ja" : "en")}`);
    other.citation_online_date = r.sitePaper.versions[0].publishedAt.slice(0, 10).replace(/-/g, "/");
    other.citation_publisher = "P/A Institute";
    other.citation_technical_report_institution = "P/A Institute";
    if (r.paid) other.citation_technical_report_number = r.paid;
    if (r.sitePaper.keywords.length) other.citation_keywords = r.sitePaper.keywords.join("; ");
    other.citation_language = /[\u3040-\u30ff\u4e00-\u9fff]/.test(r.title) ? "ja" : "en";
  } else if (r.hostedPdfs?.length) {
    // Recovered deposit PDF(s), served from this page's directory.
    other.citation_pdf_url = r.hostedPdfs.map((f) => `${site.url}${servedPdfPath(r.id, f.name, locale === "ja" ? "ja" : "en")}`);
  } else if (r.pdf) other.citation_pdf_url = r.pdf;
  if (!r.sitePaper && recordKeywords(r).length) other.citation_keywords = recordKeywords(r).join("; ");
  const reading = r.originalFiles?.findIndex(hasReadingPage) ?? -1;
  if (reading >= 0) other.citation_fulltext_html_url = `${site.url}${readingPath(r.id, reading)}`;
  other.citation_abstract_html_url = `${site.url}/publications/${r.id}`;
  // Per-publication share card (Open Graph / X), readable without JavaScript.
  const image = { url: cardPath(r.id), width: CARD_WIDTH, height: CARD_HEIGHT, alt: fullTitle(r) };
  const description = searchDescription(r);
  // One canonical URL per work (the page is not translated): /publications/<id>, in English.
  const canonical = `/publications/${r.id}`;
  return {
    ...base,
    title: searchTitle(r),
    alternates: { ...base.alternates, canonical },
    description,
    openGraph: { ...base.openGraph, url: canonical, description, type: "article", images: [image] },
    twitter: { card: "summary_large_image", title: fullTitle(r), description, images: [image.url] },
    other,
  };
}

export default async function PublicationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: raw, slug } = await params;
  const locale = raw as Locale;
  const legacy = legacyPublicationTargets[slug];
  if (legacy && !recordById.has(slug)) permanentRedirect(`${localePrefix(locale)}${legacy}`);
  const r = recordById.get(slug);
  if (!r) notFound();
  const book = r.relatedBook ? bookById.get(r.relatedBook) : undefined;
  const en = locale === "ja" ? "en" : undefined;

  const sp = r.sitePaper;
  const ja = locale === "ja";
  const edition = editions.get(r.id);
  const editionRights = edition?.rights ?? null;
  const mainPdf = sp
    ? { url: versionPdfPath(r.id, sp.versions.at(-1)!.version), bytes: sp.versions.at(-1)!.bytes, sha256: sp.versions.at(-1)!.sha256 }
    : r.hostedPdfs?.length ? { url: servedPdfPath(r.id, r.hostedPdfs[0].name), bytes: r.hostedPdfs[0].bytes, sha256: r.hostedPdfs[0].sha256 }
    : r.renderedPdfs?.length ? { url: servedPdfPath(r.id, r.renderedPdfs[0].name), bytes: r.renderedPdfs[0].bytes, sha256: r.renderedPdfs[0].sha256 } : null;
  const mainFacts = fileFacts(mainPdf?.sha256) ?? fileFacts(r.originalFiles?.[0]?.sha256);
  const cover = coverOf(r.id);
  const shownDoi = edition?.doi ?? r.doi;
  const doiUrl = shownDoi && !isLegacyZenodoDoi(shownDoi) ? `https://doi.org/${shownDoi}` : null;
  // Only what exists: each button opens a file served by this site or a record checked for this work.
  // The current edition's own file comes first; a file of an earlier edition says so.
  const file = (re: RegExp) => r.originalFiles?.find((f) => re.test(f.format));
  const old = (f: { source?: string }) => (f.source === "earlier-edition" || (edition && f.source !== "press-edition") ? (ja ? "・旧版" : ", earlier edition") : "");
  const epub = file(/^epub$/i), manuscript = file(/^(docx?|tex|odt|rtf|md|txt|pages)$/i), zip = file(/^zip$/i);
  const size = (n: number) => `${(n / 1048576).toFixed(n < 1048576 ? 2 : 1)} MB`;
  const actions: { label: string; url: string; primary?: boolean; download?: boolean; external?: boolean }[] = [
    ...(mainPdf ? [{ label: ja ? "PDFを読む" : "Read PDF", url: mainPdf.url, primary: true }, { label: `${ja ? "PDFをダウンロード" : "Download PDF"} (${size(mainPdf.bytes)})`, url: `${mainPdf.url}?download=1`, download: true }]
      : fullTextLink(r) ? [{ label: `${ja ? "本文を読む" : "Read the paper"} (${fullTextLink(r)!.label})`, url: fullTextLink(r)!.url, primary: true }] : []),
    ...(epub ? [{ label: `${ja ? "EPUBをダウンロード" : "Download EPUB"} (${size(epub.bytes)}${old(epub)})`, url: servedPdfPath(r.id, epub.name), download: true }] : []),
    ...(manuscript ? [{ label: `${ja ? "原稿をダウンロード" : "Download Original Manuscript"} (${manuscript.format.toUpperCase()}, ${size(manuscript.bytes)}${old(manuscript)})`, url: servedPdfPath(r.id, manuscript.name), download: true }] : []),
    ...(zip ? [{ label: `${ja ? "研究資料・再現用ファイル" : "Research Materials and Reproduction Files"} (ZIP, ${size(zip.bytes)}${old(zip)})`, url: servedPdfPath(r.id, zip.name), download: true }] : []),
    ...publicationLinks(r).filter((x) => x.label !== "DOI" && x.url !== fullTextLink(r)?.url).map((x) => ({ label: x.label.replace(" (bibliographic record)", ""), url: x.url, external: true })),
    ...(book ? [{ label: "Amazon", url: book.amazonUrl, external: true }] : []),
    ...(doiUrl ? [{ label: "DOI", url: doiUrl, external: true }] : []),
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ScholarlyArticle",
    headline: r.title,
    name: fullTitle(r),
    alternativeHeadline: r.subtitle ?? undefined,
    author: [{ "@type": "Person", name: "Naoto Fujie", identifier: "https://orcid.org/0009-0003-0435-181X" }],
    datePublished: r.publicationDate ?? undefined,
    dateModified: latestRevision(r) ?? undefined,
    version: edition?.label ?? undefined,
    numberOfPages: mainFacts?.pages ?? undefined,
    inLanguage: mainFacts?.language ?? undefined,
    image: cover ? `${site.url}${cover.src}` : undefined,
    abstract: r.abstract ?? undefined,
    identifier: [
      r.paid ? { "@type": "PropertyValue", propertyID: "PAID", value: r.paid } : null,
      r.doi ? { "@type": "PropertyValue", propertyID: "DOI", value: r.doi } : null,
    ].filter(Boolean),
    sameAs: [doiUrl, book?.amazonUrl, verifiedExternal(r.id, "philpapers"), verifiedExternal(r.id, "philarchive")].filter(Boolean),
    publisher: r.sitePaper ? { "@type": "Organization", name: "P/A Institute", url: site.url } : undefined,
    keywords: recordKeywords(r).length ? recordKeywords(r).join(", ") : undefined,
    license: r.license ?? undefined,
    isAccessibleForFree: true,
    encoding: r.files.filter((f) => f.url.startsWith(site.url)).map((f) => ({ "@type": "MediaObject", contentUrl: f.url, encodingFormat: /\.pdf$/i.test(f.url) ? "application/pdf" : /\.zip$/i.test(f.url) ? "application/zip" : /\.epub$/i.test(f.url) ? "application/epub+zip" : undefined, contentSize: f.size ?? undefined })),
    url: `${site.url}/publications/${r.id}`,
  };

  const rows: [string, React.ReactNode][] = [
    ...(r.paid ? ([["PAID", <span key="paid" className="mono">{r.paid} <a href={`/paid/${r.paid.slice(5).replace(":", "-")}`} className="text-muted">(permanent link)</a></span>]] as [string, React.ReactNode][]) : []),
    ["Permanent URL", <span key="url" className="mono break-all">{`${site.url}/publications/${r.id}`}</span>],
    ["Author", [...new Set(r.authors.map(authorName))].join("; ")],
    ["Affiliation", "P/A Institute"],
    ...(r.firstTitle ? ([["First published as", r.firstTitle]] as [string, React.ReactNode][]) : []),
    ["First publication date", sp ? sp.versions[0].publishedAt.slice(0, 10) : r.publicationDate ?? "Not recorded"],
    ["Current edition date", (sp ? sp.versions.at(-1)!.publicationDate : edition?.date ?? latestRevision(r) ?? r.publicationDate) ?? "Not recorded"],
    ["Edition / revision", edition?.label ?? (sp ? `Version ${sp.versions.at(-1)!.version}` : latestRevision(r) ? "Revised edition" : "First edition")],
    ...(mainFacts?.pages ? ([["Pages", String(mainFacts.pages)]] as [string, React.ReactNode][]) : []),
    ...(mainFacts?.language ? ([["Language", mainFacts.language === "ja" ? "Japanese" : "English"]] as [string, React.ReactNode][]) : []),
    [
      "Research area",
      <span key="area">
        {areasOf(r.id).map((a, i) => <span key={a}>{i ? "; " : ""}<Link href={`${localePrefix(locale)}/research/areas/${a}`}>{areaById.get(a)!.title}</Link></span>)}
        {classificationOf(r.id) && <span className="block text-xs text-muted">{BASIS_LABEL[classificationOf(r.id)!.basis].en}{classificationOf(r.id)!.reviewed ? "; checked by reading the work" : ""}. An index aid, not the author&apos;s classification.</span>}
      </span>,
    ],
    ["Research type", <span key="type">{RESEARCH_TYPE[typeOf(r.id)].en} <span className="text-xs text-muted">— {RESEARCH_TYPE[typeOf(r.id)].note.en}</span></span>],
    ["Research programme", r.programmes.length ? r.programmes.map((x) => programmeById.get(x)?.title).filter(Boolean).join("; ") : "Not categorised"],
    ["Publication type", typeLabel(r)],
    ["Status", r.publicationStatus],
    ["Peer review", sp ? (ja ? "プレプリント・未査読 (Preprint, not peer reviewed)" : "Preprint — not peer reviewed") : r.peerReviewed === false ? "Not peer reviewed" : "Not stated"],
    ...(sp || r.keywords ? ([["Keywords", recordKeywords(r).length ? recordKeywords(r).join("; ") : "None given on the record"]] as [string, React.ReactNode][]) : []),
    [
      "DOI",
      // The number is kept as a bibliographic record only; it is never a link (the deposit it resolved to was removed).
      sp && !r.doi ? DOI_STATUS_LABEL[sp.doiStatus][ja ? "ja" : "en"] : !r.doi ? "None" : !isLegacyZenodoDoi(r.doi) ? (
        <span><a href={`https://doi.org/${r.doi}`} rel="noopener noreferrer">{r.doi}</a>{edition?.doi && edition.doi !== r.doi ? <span className="block">Current edition: <a href={`https://doi.org/${edition.doi}`} rel="noopener noreferrer">{edition.doi}</a></span> : null}</span>
      ) : (
        <span>{edition?.doi && !isLegacyZenodoDoi(edition.doi) ? <span className="block">Current edition: <a href={`https://doi.org/${edition.doi}`} rel="noopener noreferrer">{edition.doi}</a></span> : null}{r.doi} <span className="text-muted">{ja ? "— 旧登録時の番号（書誌履歴。リンクしていません）" : "— number from the original deposit (bibliographic record; not linked)"}</span></span>
      ),
    ],
    ["DOI registration", sp ? DOI_STATUS_LABEL[sp.doiStatus][ja ? "ja" : "en"] : !r.doi ? "Not registered" : validation.doiUnresolved.includes(r.doi) ? "Registered elsewhere, not resolving" : linkCheck.doi.depositRemoved.includes(r.id) ? `Registered (DataCite, at the original repository deposit). The repository has since removed the deposit (checked ${linkCheck.checkedAt}). The work, its record and the DOI number are kept here.` : `Registered (DataCite, at the original repository deposit); resolves to the deposit (checked ${linkCheck.checkedAt})`],
    ...(["philpapers", "philarchive"] as const).flatMap((svc) => {
      const url = verifiedExternal(r.id, svc);
      return url ? ([[svc === "philpapers" ? "PhilPapers record" : "PhilArchive record", <a key={svc} href={url} rel="noopener noreferrer">{url.replace("https://", "")}</a>]] as [string, React.ReactNode][]) : [];
    }),
    [
      "PDF",
      r.hostedPdfs?.length ? (
        <span key="pdf">
          {r.hostedPdfs.map((f) => (
            <span key={f.name} className="block">
              <a href={servedPdfPath(r.id, f.name, ja ? "ja" : "en")} target="_blank" rel="noopener">{f.originalName}</a> <span className="text-muted">· {(f.bytes / 1048576).toFixed(1)} MB{f.source === "homepage" ? (ja ? " · 著者の個人ホームページで公開された版" : " · as published on the author's homepage") : f.source === "press-edition" ? " · current edition" : f.source === "earlier-edition" ? " · earlier edition, kept" : f.source === "philarchive" ? (ja ? " · PhilArchiveで公開された版" : " · as published on PhilArchive") : ""}</span>
              <span className="mono block break-all text-xs text-muted">SHA-256 {f.sha256}</span>
            </span>
          ))}
          {editions.get(r.id) ? (
            <span className="block text-xs text-muted">
              Current edition: {editions.get(r.id)!.title}{editions.get(r.id)!.subtitle ? `: ${editions.get(r.id)!.subtitle}` : ""}{editions.get(r.id)!.date ? ` (${editions.get(r.id)!.date})` : ""}. {editions.get(r.id)!.replaces.length ? "It replaces the file first published with this record" : "Files published earlier with this record are kept at their own addresses"}{r.doi ? `; the DOI ${r.doi} identifies the version deposited on ${r.publicationDate ?? "the record date"}` : ""}.
            </span>
          ) : (
            <span className="block text-xs text-muted">{r.hostedPdfs.every((f) => f.source === "philarchive") ? (ja ? "著者がPhilArchiveで公開しているPDFと同じファイルです。" : "The same PDF file the author published on PhilArchive.") : ja ? "原リポジトリ登録時のPDF（チェックサム照合済み）を本サイトで公開しています。" : "The PDF as originally deposited, checked against the repository checksum, published on this site."}</span>
          )}
          <a href={servedPdfPath(r.id, r.hostedPdfs[0].name, ja ? "ja" : "en")} download className="block text-xs">{ja ? "ダウンロード" : "Download"}</a>
        </span>
      ) : sp ? (
        <a href={versionPdfPath(r.id, sp.versions[sp.versions.length - 1].version, ja ? "ja" : "en")}>PDF v{sp.versions[sp.versions.length - 1].version}</a>
      ) : r.homepagePdfs?.length ? (
        <span key="hpdf">
          {r.homepagePdfs.map((f) => (
            <span key={f.url} className="block">
              <a href={f.url} target="_blank" rel="noopener">{f.name}</a> <span className="text-muted">· {(f.bytes / 1048576).toFixed(1)} MB</span>
              <span className="mono block break-all text-xs text-muted">SHA-256 {f.sha256}</span>
            </span>
          ))}
          <span className="block text-xs text-muted">{ja ? "著者の個人ホームページで公開しているPDFです。" : "The PDF as published on the author's homepage."}</span>
        </span>
      ) : r.pdf ? (
        <a href={r.pdf} rel="noopener noreferrer">Download PDF</a>
      ) : r.renderedPdfs?.length ? (
        <span key="rpdf">
          {r.renderedPdfs.map((f) => (
            <span key={f.name} className="block">
              <a href={servedPdfPath(r.id, f.name, ja ? "ja" : "en")} target="_blank" rel="noopener">{ja ? "PDFで読む" : "Read as PDF"}</a>{" "}
              <span className="text-muted">· {(f.bytes / 1048576).toFixed(1)} MB</span>{" "}
              <a href={servedPdfPath(r.id, f.name, ja ? "ja" : "en")} download className="text-xs">{ja ? "ダウンロード" : "Download"}</a>
            </span>
          ))}
          <span className="block text-xs text-muted">{ja ? "この作品はPDFではなくDOCX・TXTで登録されました。閲覧用に、原本ファイルの本文をそのままPDFに組版したものです（内容の変更なし）。原本ファイルは下記。" : "This work was deposited as DOCX or TXT, not as PDF. This PDF is the text of the original file laid out for reading, without changes to its content. The original file is below."}</span>
        </span>
      ) : r.originalFiles?.length ? (
        ja ? "PDFはありません。本文はオンラインで読めます（下記）。" : "No PDF. The full text can be read online; the original file is below."
      ) : fullTextElsewhere(r.id) ? (
        <span key="phil">
          <a href={fullTextElsewhere(r.id)!.url} rel="noopener noreferrer">
            {ja ? `${fullTextElsewhere(r.id)!.url.includes("philarchive.org") ? "PhilArchive" : "PhilPapers"}で本文を読む（${fullTextElsewhere(r.id)!.format.toUpperCase()}）` : `Full text on ${fullTextElsewhere(r.id)!.url.includes("philarchive.org") ? "PhilArchive" : "PhilPapers"} (${fullTextElsewhere(r.id)!.format.toUpperCase()})`} ↗
          </a>
          <span className="block text-xs text-muted">{ja ? `PhilArchiveで本文ファイルが公開されていることを確認済み（${philarchiveCheckedAt}）。` : `Full-text file on PhilArchive, checked ${philarchiveCheckedAt}.`}{fullTextElsewhere(r.id)!.format !== "pdf" ? (ja ? " 本文はPDFではなくDOCXで公開されています（ダウンロードして開きます）。" : " The full text is published as DOCX, not PDF (it downloads).") : ""}</span>
        </span>
      ) : (
        <span key="na">
          <strong>Full Text Currently Unavailable</strong>
          <span className="block text-xs text-muted">{ja ? "本文は現在公開されていません。書誌情報のみ掲載しています。" : "The full text is not currently published. Only the bibliographic record is shown."}</span>
        </span>
      ),
    ],
    ...(r.originalFiles?.length
      ? ([[
          ja ? "原本ファイル" : "Original file",
          <span key="orig">
            {r.originalFiles.map((f, i) => (
              <span key={f.name} className="block">
                {hasReadingPage(f) && <><a href={readingPath(r.id, i)}>{ja ? "オンラインで読む" : "Read online"}</a> · </>}
                <a href={servedPdfPath(r.id, f.name, ja ? "ja" : "en")} {...(f.format === "txt" ? { target: "_blank", rel: "noopener" } : { download: f.originalName })}>{f.originalName}</a>{" "}
                <span className="text-muted">· {f.format.toUpperCase()} · {(f.bytes / 1048576).toFixed(2)} MB{f.source === "earlier-edition" ? " · earlier edition, kept" : ""}</span>
                <span className="mono block break-all text-xs text-muted">SHA-256 {f.sha256}</span>
              </span>
            ))}
            <span className="block text-xs text-muted">{r.originalFiles.every((f) => f.source === "press-edition") ? (ja ? "現行版の原稿と研究資料です。" : "Manuscript source and research materials of the current edition.") : r.originalFiles.every((f) => f.source === "philarchive") ? (ja ? "著者がPhilArchiveで公開しているファイルそのもの（無変換）です。" : "The same file the author published on PhilArchive, not converted.") : ja ? "原リポジトリに登録されたファイルそのもの（チェックサム照合済み・無変換）です。" : "The file exactly as deposited in the original repository, checked against its checksum and not converted."}</span>
          </span>,
        ]] as [string, React.ReactNode][])
      : []),
    ["Associated dataset", r.associatedDataset ?? "None recorded"],
    ["Associated source code", r.associatedSourceCode ?? "None recorded"],
    ["Version relationship", r.versionRelationship ?? "None recorded"],
    ["Related book", book ? <a href={book.amazonUrl} rel="noopener noreferrer">{book.title}</a> : "None recorded"],
    ["Licence", editionRights ? <span key="licence">Current edition: {editionRights}{r.depositLicense ? <span className="block text-xs text-muted">The version deposited on {r.publicationDate} was released under {r.depositLicense}.</span> : null}</span> : r.license ?? "Not recorded"],
    ["Copyright", `© ${r.publicationDate?.slice(0, 4) ?? ""} ${r.authors.join("; ")}`.replace("©  ", "© ")],
    ["Authorship basis", authorshipLabel[r.authorship]],
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <PageHeader eyebrow={locale === "ja" ? "論文" : "Publication"} title={r.title}>
        {r.subtitle && <p className="serif mt-3 text-lg text-muted md:text-xl" lang={en}>{r.subtitle}</p>}
        <p className="mono mt-4 text-xs text-muted">
          {[...new Set(r.authors.map(authorName))].join("; ")} · {r.publicationDate ?? "Date not recorded"}
          {latestRevision(r) ? ` · revised ${latestRevision(r)}` : ""} · {RESEARCH_TYPE[typeOf(r.id)].en}
        </p>
        {!fullTextLink(r) && (
          <p className="mt-6 max-w-[68ch] border border-border bg-surface px-4 py-3 text-sm">
            {ja ? "この著作の本文は現在公開されていません。このページは書誌情報のみです。" : "The full text of this work is not currently published. This page is its record."}
            {editionsOf(r.id).filter((e) => recordById.get(e.id) && fullTextLink(recordById.get(e.id)!)).map((e) => (
              <span key={e.id} className="block"><a href={fullTextLink(recordById.get(e.id)!)!.url} rel="noopener">{ja ? "同じ著作の別の版を読む" : "Read another edition of this work"} ({e.publicationDate ?? e.id})</a></span>
            ))}
          </p>
        )}
        <div className="mt-6 flex flex-wrap items-start gap-6">
          {cover && <Image src={cover.src} alt={`${ja ? "表紙" : "Cover"}: ${r.title}`} width={cover.width} height={cover.height} unoptimized className="block h-auto w-[132px] border border-border" />}
          {actions.length > 0 && (
            <ul className="flex min-w-0 max-w-[720px] flex-1 basis-[260px] flex-wrap gap-2" aria-label={ja ? "本文と関連資料" : "Text and materials"}>
              {actions.map((a) => (
                <li key={a.label}>
                  <a href={a.url} rel={a.external ? "noopener noreferrer" : "noopener"} {...(a.download ? { download: "" } : {})} className={`inline-flex min-h-11 items-center border px-4 text-sm ${a.primary ? "border-blue font-medium" : "border-border"}`}>{a.label}{a.external ? " ↗" : a.primary ? " →" : ""}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="mt-4 flex flex-wrap gap-x-4 text-sm">
          {r.programmes.map((p) => <Link key={p} href={`${localePrefix(locale)}/research/programmes/${p}`}>{programmeById.get(p)?.title}</Link>)}
        </p>
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <div lang={en}>
        {r.abstract && (
          <Section title="Abstract" note={editions.get(r.id)?.abstract ? "As printed in the current edition." : r.publicationType === "repository-deposit" ? "As given in the original repository deposit." : sp ? (ja ? "プレプリント・未査読。" : "Preprint, not peer reviewed.") : undefined}>
            {r.abstract.length > 900 ? (
              <details className="prose-block">
                <summary className="cursor-pointer">
                  <span className="whitespace-pre-line">{r.abstract.slice(0, 600).replace(/\s+\S*$/, "")}…</span>{" "}
                  <span className="text-sm text-blue underline">{ja ? "全文を表示" : "Show the full abstract"}</span>
                </summary>
                <p className="mt-3 whitespace-pre-line">{r.abstract}</p>
              </details>
            ) : (
              <p className="prose-block whitespace-pre-line">{r.abstract}</p>
            )}
          </Section>
        )}
        {publicationImages[r.id]?.filter((im) => im.video).map((im) => (
          <figure key={im.video} className="mt-10 max-w-[960px]">
            <video src={im.video} poster={im.src} aria-label={im.alt} autoPlay muted loop playsInline preload="metadata" width={im.width} height={im.height} className="block h-auto w-full" />
            {im.caption && <figcaption className="mt-2 text-sm leading-relaxed text-muted">{im.caption}</figcaption>}
          </figure>
        ))}
        {(() => {
          // At most one image per work: the first still image chosen for it (figures inside the full text are untouched).
          const im = publicationImages[r.id]?.find((x) => !x.video);
          return im ? (
            <figure className="mt-10 max-w-[960px]">
              <Image src={im.src} alt={im.alt} width={im.width} height={im.height} sizes="(min-width: 1024px) 960px, 100vw" className="block h-auto w-full" />
              {im.caption && <figcaption className="mt-2 text-sm leading-relaxed text-muted">{im.caption}</figcaption>}
            </figure>
          ) : null;
        })()}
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
              {[...sp.versions].reverse().map((v, i) => (
                <li key={v.version} className="border-b border-border pb-3">
                  <p className="mono text-xs text-muted">
                    v{v.version} · {i === 0 ? (ja ? "最新版" : "latest") : ja ? "旧版（保存）" : "superseded, kept"} · {v.publishedAt.slice(0, 10)} · {v.license} · {(v.bytes / 1048576).toFixed(1)} MB
                  </p>
                  <p>
                    {v.title}{v.subtitle ? `: ${v.subtitle}` : ""} — {v.authors.join("; ")} ·{" "}
                    <a href={versionPdfPath(r.id, v.version, locale === "ja" ? "ja" : "en")} rel="noopener">PDF v{v.version}</a>
                  </p>
                  <p className="mono break-all text-xs text-muted">SHA-256 {v.sha256}</p>
                  {v.note && <p className="text-muted">{v.note}</p>}
                </li>
              ))}
            </ol>
          </Section>
        )}
        {pressById.get(r.id) && (() => {
          const pr = pressById.get(r.id)!;
          const L = localePrefix(locale);
          const eds = editionsOf(r.id);
          return (
            <Section title="P/A Press" note={ja ? "出版部門P/A Pressによる管理情報。内部監査は査読ではありません。" : "Managed by P/A Press, the publishing division of P/A Institute. An internal audit is not peer review."}>
              <Dl
                rows={[
                  ["Division", <span key="d"><Link href={`${L}/press/${DIVISION_LABEL[pr.division].path}`}>{DIVISION_LABEL[pr.division].en}</Link> <span className="text-xs text-muted">— {DIVISION_BASIS_LABEL[pr.divisionBasis]}</span></span>],
                  ...(pr.representative ? ([["Representative work", "Representative work of a research system"]] as [string, React.ReactNode][]) : []),
                  ["Theory lineage", pr.series.length ? <span key="s">{pr.series.map((x, i) => <span key={x}>{i ? " · " : ""}<Link href={`${L}/press/series/${x}`}>{seriesById.get(x)?.title}</Link></span>)}</span> : "None assigned"],
                  ["Identifier", r.paid ? `${r.paid} · ${site.url}/publications/${r.id}` : `${site.url}/publications/${r.id}`],
                  ["First published", pr.firstPublished ?? "Not recorded"],
                  ["Latest revision", latestRevision(r) ?? "None (first edition)"],
                  ["Edition", pr.edition ? `Version ${pr.edition}` : pr.editions > 1 ? `One of ${pr.editions} records of this work` : "Single edition"],
                  ...(pr.epub ? ([["EPUB", `${pr.epub.name} · SHA-256 ${pr.epub.sha256}`]] as [string, React.ReactNode][]) : []),
                  ["Peer review", pr.peerReview],
                  ["Internal audit", pr.audit ? `${pr.audit.decision} ${pr.audit.decidedAt.slice(0, 10)} · bound to SHA-256 ${pr.audit.sha256.slice(0, 16)}…` : "No P/A Press audit record (published before P/A Press audits were recorded)"],
                  ...(eds.length ? ([["Other editions", <span key="e">{eds.map((e) => <span key={e.id} className="block"><Link href={`${L}/publications/${e.id}`}>{e.publicationDate ?? e.id}</Link> <span className="text-xs text-muted">{e.paid ?? ""}</span></span>)}</span>]] as [string, React.ReactNode][]) : []),
                ]}
              />
            </Section>
          );
        })()}
        {(() => {
          const pr = pressById.get(r.id);
          const rel = pr ? relatedWorks(pr, 6) : [];
          const ths = theoriesOf(r);
          if (!rel.length && !ths.length) return null;
          const L = localePrefix(locale);
          return (
            <Section title={ja ? "関連研究" : "Related Research"}>
              {ths.length > 0 && (
                <p className="mb-3 text-sm">
                  <span className="eyebrow mr-2">{ja ? "理論" : "Theories"}</span>
                  {ths.map((x, i) => <span key={x.id}>{i ? " · " : ""}<Link href={`${L}/theories#${x.id}`}>{x.title}</Link></span>)}
                </p>
              )}
              {rel.length > 0 && (
                <ul className="text-sm">
                  {rel.map((q) => (
                    <li key={q.id} className="border-b border-border py-2">
                      <span className="mono mr-3 text-xs text-muted">{q.record.publicationDate ?? "—"}</span>
                      <WorkLink id={q.id} locale={locale}>{fullTitle(q.record)}</WorkLink>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          );
        })()}
        <Section title={ja ? "引用" : "Cite"}>
          <p className="eyebrow mb-1">{ja ? "推奨引用形式" : "Recommended citation"}</p>
          <p className="prose-block max-w-[860px] text-sm" lang="en">{citationText(r)}</p>
          <p className="mt-3 text-sm">
            <a href={`/cite/${r.id}?format=bibtex`}>BibTeX</a> · <a href={`/cite/${r.id}?format=ris`}>RIS</a> · <a href={`/cite/${r.id}?format=csl`}>CSL JSON</a> · <a href="/feed.xml">RSS</a>
          </p>
          <div className="mt-4">
            <PhilPapersCopy
              fields={{
                title: fullTitle(r),
                authors: r.authors.map(citationName).join("; "),
                abstract: r.abstract,
                pdfUrl: r.pdf,
                publicationDate: r.publicationDate,
                landingPage: `${site.url}/publications/${r.id}`,
              }}
            />
          </div>
        </Section>
      </div>
    </>
  );
}
