import Link from "next/link";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { BookItem, JsonLd, PubItem } from "@/components/catalog";
import { ProgrammeConnectionDiagram, ProgrammeConnectionList } from "@/components/programme-connections";
import { featuredProgramme as p } from "@/data/cross-programmes";
import { programmeById } from "@/data/programmes";
import { bookById, recordById } from "@/lib/catalog";
import { localeHref, localePrefix, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

const path = `/research/programmes/${p.id}`;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, path, p.title, `${p.proposition} ${p.description[0]}`);
}

export default async function CrossProgrammePage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const l = (s: string) => `${localePrefix(locale)}${s}`;
  const pubs = p.records
    .map((id) => recordById.get(id))
    .filter((r) => r !== undefined)
    .sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));
  const books = p.books.map((id) => bookById.get(id)).filter((b) => b !== undefined);

  const ld = {
    "@context": "https://schema.org",
    "@type": "ResearchProject",
    name: p.title,
    alternateName: p.titleJa,
    description: p.description.join(" "),
    url: localeHref(locale, path),
    parentOrganization: { "@type": "ResearchOrganization", name: "P/A Institute" },
    founder: { "@type": "Person", name: "Naoto Fujie" },
  };

  return (
    <>
      <JsonLd data={ld} />
      <PageHeader
        eyebrow={ja ? "分野横断研究プログラム" : "Cross-Disciplinary Research Programme"}
        title={ja ? p.titleJa : p.title}
        lead={<p lang={ja ? "en" : undefined}>{p.subtitle}</p>}
      >
        {ja && <p className="mt-1 text-sm text-muted" lang="en">{p.title}</p>}
        <UntranslatedNotice locale={locale} />
      </PageHeader>

      <div lang={ja ? "en" : undefined}>
        <section className="mt-10 border-y border-border py-8">
          <p className="eyebrow mb-3">Central Proposition</p>
          <p className="display max-w-[40ch] text-[26px] leading-tight md:text-[34px]">{p.proposition}</p>
        </section>

        <Section title="Programme Statement">
          <div className="prose-block space-y-3">{p.description.map((t) => <p key={t}>{t}</p>)}</div>
        </Section>

        <Section title="Research Questions">
          <ol className="prose-block list-decimal space-y-1 pl-6">{p.questions.map((q) => <li key={q}>{q}</li>)}</ol>
        </Section>

        <Section
          id="areas"
          title="Research Areas This Programme Runs Across"
          note="A cross-disciplinary programme, not a tenth area: it draws on these areas without replacing them."
        >
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {p.areas.map((a) => <li key={a}><Link href={l(`/research/programmes/${a}`)}>{programmeById.get(a)?.title}</Link></li>)}
          </ul>
        </Section>

        <Section id="map" title="Connected Research" note="Each connection is labelled by the kind of relation the author states. Conceptual similarity alone is not recorded as a dependency.">
          <ProgrammeConnectionDiagram programme={p} />
          <div className="mt-8">
            <ProgrammeConnectionList programme={p} locale={locale} />
          </div>
          <p className="mt-6 text-sm"><Link href={l("/research-map#programme-connections")}>See this programme on the Research Map →</Link></p>
        </Section>

        <Section id="status" title="Status of Claims" note="Philosophical hypotheses, mathematical models, numerical simulations, empirical research and implemented systems are kept apart.">
          <ul className="list-dash prose-block">{p.status.map((s) => <li key={s}>{s}</li>)}</ul>
        </Section>

        <Section id="publications" title={`Published Works (${pubs.length})`} note="Works with a public record on Zenodo or PhilArchive that bear on this programme. Not peer reviewed.">
          <ul>{pubs.map((r) => <PubItem key={r.id} r={r} locale={locale} />)}</ul>
        </Section>

        <Section
          id="manuscripts"
          title={`Completed Manuscripts (${p.manuscripts.length})`}
          note="Titles as given by the author. The date is the manuscript completion date stated by the author, not a publication date. Where the author has made the text public, its title opens that record."
        >
          <ul>
            {p.manuscripts.map((m) => (
              <li key={m.id} className="border-b border-border py-4">
                <p className="mono mb-1 text-xs text-muted">Manuscript completed {m.completed} · {m.publicAt ? `public on ${m.publicAt.label}` : "no public record identified yet"}</p>
                <h3 className="serif text-lg leading-snug">{m.publicAt ? <a href={m.publicAt.url} rel="noopener noreferrer" className="text-foreground">{m.title} ↗</a> : m.title}</h3>
                {m.subtitle && <p className="mt-0.5 text-sm text-muted">{m.subtitle}</p>}
                {m.note && <p className="mt-1 text-xs text-muted">{m.note}</p>}
              </li>
            ))}
          </ul>
        </Section>

        {books.length > 0 && (
          <Section title={`Related Books (${books.length})`}>
            <ul>{books.map((b) => <BookItem key={b.id} b={b} locale={locale} />)}</ul>
          </Section>
        )}

        <p className="mt-10 text-xs text-muted">Programme statement: {p.source}.</p>
      </div>
    </>
  );
}
