import { Suspense } from "react";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { PublicationSearch, type SearchRow } from "@/components/PublicationSearch";
import { catalog, records } from "@/lib/catalog";
import { programmes } from "@/data/programmes";
import { fetchArchiveListing } from "@/lib/archive/client";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/publications", "Publications", `Searchable database of ${records.length} publication records by Naoto Fujie.`);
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
    k: r.publicationType === "repository-deposit" ? "zenodo" : "philpapers",
    doi: r.doi,
    o: r.authorship === "orcid-claimed",
  }));
  const src = catalog.sources as { zenodo: { records: number }; orcid: { worksWithDoi: number }; authorSite: { philpapersAndPhilarchiveUrls: number } };
  const unverified = catalog.suppliedIdCheck.filter((s) => !s.authorshipVerified);

  return (
    <>
      <PageHeader
        eyebrow="Publications"
        title={locale === "ja" ? "出版物" : "Publications"}
        lead={
          <p>
            {records.length} records from Zenodo, ORCID and the author&apos;s PhilPapers / PhilArchive list, deduplicated by DOI and title. A deposit on
            Zenodo or PhilArchive is not peer-reviewed publication; no record here is marked as peer reviewed.
          </p>
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>

      <div className="mt-8">
        <Suspense fallback={<p className="text-sm text-muted">Loading search…</p>}>
          <PublicationSearch rows={rows} programmes={programmes.map((p) => ({ id: p.id, title: p.title }))} locale={locale} />
        </Suspense>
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
          <li>PhilPapers and PhilArchive refuse automated requests, so their record links could not be machine-checked; they are taken from the author&apos;s website.</li>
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
