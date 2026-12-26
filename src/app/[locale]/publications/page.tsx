import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { localePrefix } from "@/lib/i18n/config";
import { PublicationSearch, type SearchRow } from "@/components/PublicationSearch";
import { catalog, publicationLinks, records } from "@/lib/catalog";
import { programmes } from "@/data/programmes";
import { areas, areasOf, typeOf, RESEARCH_TYPE } from "@/data/areas";
import { theoriesOf } from "@/data/theories";
import { authorName, fullTextLink, latestRevision } from "@/lib/research-index";
import { fetchArchiveListing } from "@/lib/archive/client";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications", "Publications", `Searchable database of ${records.length} research publications of P/A Institute (author: Naoto Fujie) on artificial intelligence, autonomous science, technology, neurotechnology, philosophy of science, consciousness and political economy — filter by research area, type, author and date, with direct links to full texts.`);
}

export default async function Publications({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const archive = await fetchArchiveListing();
  const rows: SearchRow[] = records.map((r) => ({
    id: r.id,
    t: r.title,
    s: r.subtitle,
    d: r.publicationDate,
    p: r.programmes,
    k: r.publicationType === "site-preprint" ? "site" : r.publicationType === "repository-deposit" ? "zenodo" : "philpapers",
    doi: r.doi,
    o: r.authorship === "orcid-claimed",
    l: publicationLinks(r).map((x) => [x.label, x.url, x.verified] as [string, string, boolean]),
    a: areasOf(r.id),
    ty: typeOf(r.id),
    au: [...new Set(r.authors.map(authorName))],
    rv: latestRevision(r),
    f: fullTextLink(r),
    th: theoriesOf(r).map((x) => [x.id, x.title] as [string, string]),
  }));
  const src = catalog.sources as { zenodo: { records: number }; orcid: { worksWithDoi: number }; authorSite: { philpapersAndPhilarchiveUrls: number } };
  const unverified = catalog.suppliedIdCheck.filter((s) => !s.authorshipVerified);

  return (
    <>
      <PageHeader
        eyebrow={locale === "ja" ? "出版物" : "Publications"}
        title={locale === "ja" ? "出版物" : "Publications"}
        lead={
          <p>
            {locale === "ja"
              ? `Zenodo・ORCID・著者のPhilPapers / PhilArchive一覧から集めた${records.length}件（DOIと題名で重複を除去）。題名をクリックすると本文が開きます。リポジトリやPhilArchiveへの登録は査読付き出版ではありません。`
              : `${records.length} records from Zenodo, ORCID and the author's PhilPapers / PhilArchive list, deduplicated by DOI and title. Each title opens the paper itself; Details opens its record. Works whose full text is not published are marked. A repository or PhilArchive deposit is not peer-reviewed publication; no record here is marked as peer reviewed.`}
          </p>
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>

      <p className="mt-6 text-sm">
        <a href={`${localePrefix(locale)}/publications/by-date`}>{locale === "ja" ? "全件を公開日順の一覧で見る →" : "Browse all works by date →"}</a> · <a href={`${localePrefix(locale)}/publications/pdf-status`}>{locale === "ja" ? "PDFの公開状況 →" : "PDF availability →"}</a>
      </p>
      <div className="mt-8">
        <PublicationSearch
          rows={rows}
          programmes={programmes.map((p) => ({ id: p.id, title: p.title }))}
          areas={areas.map((a) => ({ id: a.id, title: locale === "ja" ? a.titleJa : a.title }))}
          types={Object.entries(RESEARCH_TYPE).map(([id, x]) => ({ id, title: locale === "ja" ? x.ja : x.en }))}
          locale={locale}
        />
      </div>

      <Section id="provenance" title="Sources and verification">
        <dl className="mono grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="text-muted">Zenodo (creator “Naoto, Fujie”)</dt><dd className="text-xl">{src.zenodo.records}</dd></div>
          <div><dt className="text-muted">ORCID works with DOI</dt><dd className="text-xl">{src.orcid.worksWithDoi}</dd></div>
          <div><dt className="text-muted">PhilPapers / PhilArchive links (author&apos;s site)</dt><dd className="text-xl">{src.authorSite.philpapersAndPhilarchiveUrls}</dd></div>
          <div><dt className="text-muted">Last synchronized</dt><dd>{catalog.generatedAt.slice(0, 10)}</dd></div>
        </dl>
        <ul className="list-dash mt-4 max-w-[80ch] text-sm text-muted">
          <li>Authorship is established by the ORCID record where the work is claimed there, otherwise by the creator name on Zenodo, or by the author&apos;s own website for PhilPapers-only records.</li>
          <li>Zenodo lists most of these deposits with the resource type “Dataset”; that type is shown as recorded and is not reinterpreted.</li>
          <li>Research areas and research types are read from each work&apos;s abstract and full text (scripts/classify.mjs), with corrections made after reading the work; works with neither abstract nor full text on record are classified from the title only, and their pages say so. Programme assignment uses keywords in each title. Both are index aids, not the author&apos;s classification.</li>
          <li>{catalog.duplicateTitles.length} pairs of distinct Zenodo records share an identical title. They are kept as separate records, not merged.</li>
          <li>
            Each work&apos;s page on this site is its primary publication. PhilPapers and PhilArchive are secondary channels: their links are
            shown only after the record was matched to the work (title, author, record ID).
          </li>
          <li>DOI numbers from the original deposits are kept as bibliographic records and are not linked.</li>
          {unverified.map((s) => (
            <li key={s.id}>
              Zenodo record {s.id} (“{s.title.split(/\s{2,}/)[0]}”) lists the creator “{s.creators.join("; ")}”, not Naoto Fujie. It is excluded until authorship is confirmed.
            </li>
          ))}
        </ul>
      </Section>

      <Section id="archive" title="P/A Archive">
        <p className="text-sm text-muted">
          {archive.ok ? `${archive.total} public records at last fetch.` : "The separate archive site is offline at present. The papers and files listed on this page are kept and served here."}
          {archive.ok && <>{" "}<a href={site.archiveUrl} rel="noopener">Open the Archive ↗</a></>}
        </p>
      </Section>
    </>
  );
}
