import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { PublicationSearch, type SearchRow } from "@/components/PublicationSearch";
import { catalog, publicationLinks, records } from "@/lib/catalog";
import { programmes } from "@/data/programmes";
import { fetchArchiveListing } from "@/lib/archive/client";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications", "Publications", `Searchable database of ${records.length} publication records of P/A Institute (author: Naoto Fujie), with direct links to PhilPapers, PhilArchive and DOI.`);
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
              ? `Zenodo・ORCID・著者のPhilPapers / PhilArchive一覧から集めた${records.length}件（DOIと題名で重複を除去）。題名をクリックすると、存在を確認できた各論文のページ（確認済みのPhilPapers／PhilArchive、なければDOI、それもなければ本サイトの記録ページ）が開きます。ZenodoやPhilArchiveへの登録は査読付き出版ではありません。`
              : `${records.length} records from Zenodo, ORCID and the author's PhilPapers / PhilArchive list, deduplicated by DOI and title. Each title opens the work's own page at a verified destination — a verified PhilPapers or PhilArchive record, otherwise the DOI, otherwise this site's record page. A deposit on Zenodo or PhilArchive is not peer-reviewed publication; no record here is marked as peer reviewed.`}
          </p>
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>

      <p className="mt-6 text-sm">
        <a href={`/${locale}/publications/by-date`}>{locale === "ja" ? "全件を公開日順の一覧で見る →" : "Browse all works by date →"}</a>
      </p>
      <div className="mt-8">
        <PublicationSearch rows={rows} programmes={programmes.map((p) => ({ id: p.id, title: p.title }))} locale={locale} />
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
          <li>Programme assignment uses keywords in each title. It is an index aid, not the author&apos;s classification.</li>
          <li>{catalog.duplicateTitles.length} pairs of distinct Zenodo records share an identical title. They are kept as separate records, not merged.</li>
          <li>
            PhilPapers and PhilArchive links are the record URLs listed on the author&apos;s own website, attached to a work only where the listed title
            matches the work&apos;s title; no URL is constructed from a title. PhilPapers and PhilArchive put a Cloudflare bot check in front of every page,
            which some in-app browsers (for example X&apos;s) cannot pass, and which also prevents automated verification. Until a record page has been
            opened and its title matched, its link is marked “unverified” and the title opens the DOI or this site&apos;s record page instead.
          </li>
          <li>A DOI is linked only if it resolved at doi.org when last checked.</li>
          {unverified.map((s) => (
            <li key={s.id}>
              Zenodo record {s.id} (“{s.title.split(/\s{2,}/)[0]}”) lists the creator “{s.creators.join("; ")}”, not Naoto Fujie. It is excluded until authorship is confirmed.
            </li>
          ))}
        </ul>
      </Section>

      <Section id="archive" title="P/A Archive">
        <p className="text-sm text-muted">
          {archive.ok ? `${archive.total} public records at last fetch.` : `Archive listing unavailable (${archive.error}).`}{" "}
          <a href={site.archiveUrl} rel="noopener">Open the Archive ↗</a>
        </p>
      </Section>
    </>
  );
}
