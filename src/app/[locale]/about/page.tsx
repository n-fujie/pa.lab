import Link from "next/link";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { identity } from "@/data/programmes";
import { site } from "@/lib/site";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/about", "About");
}

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => `/${locale}${p}`;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: identity.person,
    jobTitle: identity.role,
    sameAs: [site.orcid, site.philpapers, site.github, ...site.social.map((s) => s.url)],
    identifier: { "@type": "PropertyValue", propertyID: "ORCID", value: "0009-0003-0435-181X" },
  };
  return (
    <>
      <JsonLd data={person} />
      <PageHeader eyebrow="About" title={identity.name}>
        <p className="mt-3 text-lg">{identity.person} · <span className="text-muted">{identity.role}</span></p>
        <p className="eyebrow mt-3">{identity.method}</p>
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <div lang={locale === "ja" ? "en" : undefined}>
        <Section title="Platform">
          <div className="prose-block space-y-3">{identity.description.map((p) => <p key={p}>{p}</p>)}</div>
        </Section>
        <Section title="Institutional note">
          <p className="prose-block">
            Naoto Fujie operates as an independent researcher. There is no current institutional affiliation with a university or academic department. The
            research is self-directed and self-funded. Institutional affiliations, academic degrees, appointments, or awards are not claimed beyond what is
            verifiable.
          </p>
          <p className="mt-3 text-sm"><Link href={l("/institute")}>Verification status and site separation →</Link></p>
        </Section>
        <Section title="Contact">
          <p><a href={`mailto:${site.contactEmail}`} className="mono">{site.contactEmail}</a></p>
          <p className="mt-2 text-sm"><Link href={l("/contact")}>Criticism and corrections →</Link></p>
        </Section>
        <Section title="Identifiers and profiles">
          <ul className="list-dash text-sm">
            <li><a href={site.orcid} rel="noopener noreferrer">ORCID 0009-0003-0435-181X ↗</a></li>
            <li><a href={site.philpapers} rel="noopener noreferrer">PhilPapers ↗</a></li>
            <li><a href={site.github} rel="noopener noreferrer">GitHub ↗</a></li>
            {site.social.map((s) => <li key={s.url}><a href={s.url} rel="noopener noreferrer">{s.label} ↗</a></li>)}
          </ul>
        </Section>
      </div>
    </>
  );
}
