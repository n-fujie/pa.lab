import Link from "next/link";
import { ArrowLink, Section, UntranslatedNotice } from "@/components/ui";
import { BookItem, JsonLd, PubItem } from "@/components/catalog";
import { bookById, books, records, recordById, researchInProgress, selectedWorks } from "@/lib/catalog";
import { recentPublications } from "@/lib/recent";
import { identity, programmes } from "@/data/programmes";
import { experiments } from "@/data/experiments/experiments";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export const revalidate = 86400;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "", "p/A — Philosophical AI · Naoto Fujie", identity.description[0]);
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => `/${locale}${p}`;
  const recent = await recentPublications(8);
  const en = locale === "ja" ? "en" : undefined;

  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: identity.person,
    jobTitle: identity.role,
    description: identity.description[0],
    url: `${site.url}/en`,
    sameAs: [site.orcid, site.philpapers, site.github, ...site.social.map((s) => s.url)],
    identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0003-0435-181X" },
  };

  return (
    <>
      <JsonLd data={person} />
      <section className="border-b border-border pb-12 pt-14 md:pt-20" lang={en}>
        <p className="eyebrow mb-4">{identity.method}</p>
        <h1 className="serif text-4xl leading-tight md:text-6xl">p/A — Philosophical AI</h1>
        <p className="mt-4 text-lg">
          {identity.person} · <span className="text-muted">{identity.role}</span>
        </p>
        <div className="prose-block mt-8 space-y-3 text-muted">
          {identity.description.map((p) => <p key={p}>{p}</p>)}
        </div>
        <UntranslatedNotice locale={locale} />
      </section>

      <Section id="selected" title="Selected Works" note="Publicly verified works. Each links to its record; titles with no public record are listed separately under Research in Progress.">
        <ol className="grid gap-x-10 md:grid-cols-2" lang={en}>
          {selectedWorks.map((w) => {
            const pub = w.refs.find((x) => x.kind === "pub");
            const book = w.refs.find((x) => x.kind === "book");
            const r = pub ? recordById.get(pub.id) : undefined;
            const b = book ? bookById.get(book.id) : undefined;
            return (
              <li key={w.title} className="border-b border-border py-4">
                <h3 className="serif text-lg leading-snug">
                  <Link href={r ? l(`/publications/${r.id}`) : l(`/books/${b!.id}`)} className="text-foreground">{w.title}</Link>
                </h3>
                <p className="mono mt-1 text-xs text-muted">
                  {r?.publicationDate ?? b?.date ?? b?.year ?? ""}
                  {r?.doi ? ` · DOI ${r.doi}` : ""}
                  {b ? <> · <Link href={l(`/books/${b.id}`)}>Book</Link></> : null}
                </p>
              </li>
            );
          })}
        </ol>
      </Section>

      <Section id="recent" title="Recent Publications" note={`Sorted by each record's own publication date. ${recent.live ? "Updated daily from Zenodo." : "Showing the last verified dataset; the live source was unavailable."}`}>
        <ul>{recent.items.map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/publications")}>All {records.length} publications</ArrowLink></p>
      </Section>

      <Section id="research" title="Research" note="Interconnected programmes. They do not form a closed philosophical system or a developmental hierarchy.">
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3" lang={en}>
          {programmes.map((p) => (
            <li key={p.id} className="bg-background p-5">
              <h3 className="serif text-lg"><Link href={l(`/research/programmes/${p.id}`)} className="text-foreground">{p.title}</Link></h3>
              <p className="mt-2 text-sm text-muted">{p.scope.slice(0, 4).join(" · ")}</p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="grid gap-12 md:grid-cols-2">
        <Section id="books" title="Books">
          <ul>{books.slice(0, 4).map((b) => <BookItem key={b.id} b={b} locale={locale} />)}</ul>
          <p className="mt-4 text-sm"><ArrowLink href={l("/books")}>All {books.length} books</ArrowLink></p>
        </Section>
        <Section id="experiments" title="Experiments and Systems">
          <p className="text-sm text-muted">
            {experiments.length} experiment records, each classified by kind of evidence. Negative and conditional results are kept with the records.
          </p>
          <ul className="list-dash mt-4 text-sm" lang={en}>
            {experiments.slice(0, 4).map((e) => <li key={e.id}><Link href={l(`/experiments#${e.id}`)}>{e.title}</Link></li>)}
          </ul>
          <p className="mt-4 text-sm"><ArrowLink href={l("/experiments")}>Experiments</ArrowLink> · <ArrowLink href={l("/systems")}>Systems</ArrowLink></p>
        </Section>
      </div>

      <Section id="in-progress" title="Research in Progress" note="Titles named as priority works for which no public record was found. Nothing about them is published here until a record exists.">
        <ul className="list-dash text-sm" lang={en}>
          {researchInProgress.map((w) => <li key={w.title}><span className="text-foreground">{w.title}</span> — <span className="text-muted">{w.note}</span></li>)}
        </ul>
      </Section>
    </>
  );
}
