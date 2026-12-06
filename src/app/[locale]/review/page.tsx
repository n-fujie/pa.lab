import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { assessmentDimensions, auditById, audits, formatPrice, reviewAreas, reviewBrand, reviewOperations, reviewPosition, reviewPrinciple, reviewServices, verdictDisclaimer, verdicts } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/review", "P/A Research Review — Independent Evaluation of Frontier Research", "Independent, AI-assisted research assessment, theoretical criticism, evidence auditing, and publication-readiness evaluation for established and emerging fields of inquiry.");
}

export default async function Review({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  const quote = (name: string) => `mailto:${site.contactEmail}?subject=${encodeURIComponent(`P/A Research Review — quotation request: ${name}`)}`;
  const button = "inline-block border border-foreground px-4 py-2 text-sm text-foreground no-underline hover:bg-foreground hover:text-background";

  return (
    <div lang="en">
      <PageHeader eyebrow="Research Review" title="P/A Research Review" lead={<p className="display text-[22px] text-blue md:text-[28px]">Independent Evaluation of Frontier Research</p>}>
        <p className="prose-block serif mt-8 text-xl leading-snug md:text-2xl">
          We Do Not Merely Evaluate Research Within Existing Disciplines. We Evaluate the Formation of New Disciplines.
        </p>
        <p className="prose-block mt-6 border-l-2 border-blue pl-4 font-medium">{reviewPrinciple}</p>
        <div className="prose-block mt-6 space-y-3">
          <p>{reviewPosition}</p>
          <p>P/A Research Review provides independent, AI-assisted research assessment, theoretical criticism, evidence auditing, and publication-readiness evaluation for established and emerging fields of inquiry.</p>
          <p>Institutional affiliation, academic credentials, ideological alignment, and DOI registration are not prerequisites for submission.</p>
        </div>
        <p className="mt-8 flex flex-wrap gap-3">
          <Link href={l("/review/submit")} className={button}>Submit Your Research →</Link>
          <Link href={l("/review/integrity")} className={button}>Integrity and independence →</Link>
        </p>
      </PageHeader>

      <Section id="areas" title="Research Areas" note="Agreement with P/A Institute's own positions is not a condition of submission. Critical research, dissenting views, and new theoretical systems are welcome.">
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {reviewAreas.map((a, i) => (
            <li key={a} className="bg-background p-4">
              <span className="nav-mono text-blue">{String(i + 1).padStart(2, "0")}</span>
              <span className="mt-1 block">{a}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="framework" title="Research Evaluation Framework: Twelve Audits" note="Each audit has a stated purpose, object, required materials, criteria, deliverables, and limits of verification.">
        <ol className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {audits.map((a, i) => (
            <li key={a.id} className="bg-background p-5">
              <p className="nav-mono text-blue">{String(i + 1).padStart(2, "0")} / {audits.length}</p>
              <h3 className="mt-2 font-medium"><Link href={l(`/review/audits#${a.id}`)} className="text-foreground">{a.name}</Link></h3>
              <p className="mt-1 text-sm text-muted">{a.purpose}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm"><Link href={l("/review/audits")}>Full description of every audit →</Link></p>

        <h3 className="eyebrow mt-12 mb-3">Verdicts</h3>
        <dl className="grid gap-4 sm:grid-cols-3">
          {verdicts.map((v) => (
            <div key={v.code} className="brackets p-4">
              <dt className="nav-mono text-blue">[ {v.code} ]</dt>
              <dd className="mt-2">{v.meaning}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 grid max-w-[90ch] gap-6 md:grid-cols-2">
          <div>
            <p className="font-medium">Every verdict states</p>
            <ul className="list-dash mt-1 text-sm text-muted">
              <li>its grounds</li><li>unresolved issues</li><li>required revisions</li><li>the limits of the evidence</li><li>the conditions for reassessment</li>
            </ul>
          </div>
          <div>
            <p className="font-medium">Four questions are never merged</p>
            <ul className="list-dash mt-1 text-sm text-muted">
              {assessmentDimensions.map((d) => <li key={d.id}>{d.name}: {d.question}</li>)}
            </ul>
          </div>
        </div>
        <p role="note" className="mt-6 max-w-[72ch] border-l-2 border-brown bg-surface px-4 py-3 text-sm">{verdictDisclaimer} Payment has no bearing on a verdict: the criteria of an audit are the same whatever service it is part of.</p>
      </Section>

      <Section
        id="services"
        title="Research Review Services"
        note={`Prices are provisional and may change; the price confirmed in your quotation applies. ${reviewOperations.payment.connected ? "" : "Online payment is not connected: every service starts with a quotation request by email."}`}
      >
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviewServices.map((s) => (
            <li key={s.id} className="flex flex-col border border-border bg-surface p-5">
              <h3 className="serif text-lg leading-snug">{s.name}</h3>
              <p className="mono mt-2 text-sm">{formatPrice(s)}</p>
              <p className="mt-3 flex-1 text-sm text-muted">{s.description}</p>
              {s.audits.length > 0 && <p className="mt-2 text-xs text-muted">Audits: {s.audits.map((id) => auditById.get(id)?.name).join(" · ")}</p>}
              {s.available ? (
                <p className="mt-4">
                  <a href={quote(s.name)} className={button}>Request a quotation</a>
                </p>
              ) : (
                <p className="mt-4 text-xs text-red">{s.unavailableReason}</p>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-[72ch] text-xs text-muted">
          Research audits are AI-assisted and are not formal peer review. Formal peer review is offered only as External Expert Review, by an independent specialist.
          Paying for a service does not secure a favourable verdict, a citation, or a feature.
        </p>
      </Section>

      <Section id="more" title="Circulation, Archive, and Integrity">
        <ul className="list-dash">
          <li><Link href={l("/editorial")}>P/A Editorial — review, critique, cite, and circulate</Link></li>
          <li><Link href={l("/review/archive")}>Research Archive — reviewed works published with their authors&apos; permission</Link></li>
          <li><Link href={l("/review/integrity")}>Research Integrity and Editorial Independence</Link></li>
          <li><Link href={l("/infrastructure")}>Research Infrastructure — how P/A Institute, Archive, Review, Editorial, CSCS, and Fujie Denko relate</Link></li>
        </ul>
      </Section>

      <Section id="core" title="Core Statement">
        <p className="display text-[26px] md:text-[36px]">{reviewBrand.core}</p>
        <p className="prose-block mt-4 text-muted">{reviewBrand.coreBody}</p>
      </Section>
    </div>
  );
}
