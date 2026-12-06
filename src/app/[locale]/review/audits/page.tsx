import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { audits, multiscaleScales, reviewPrinciple } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/review/audits", "The Twelve Audits — P/A Research Review", "Purpose, object, required materials, criteria, deliverables, and limits of each P/A research audit.");
}

const rows: [keyof (typeof audits)[number], string][] = [
  ["purpose", "Purpose"],
  ["object", "Object"],
  ["materials", "Required materials"],
  ["criteria", "Criteria"],
  ["deliverables", "Deliverables"],
  ["limits", "Limits of verification"],
];

export default async function Audits({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  return (
    <div lang="en">
      <PageHeader eyebrow="Research Review" title="The Twelve Audits" lead={reviewPrinciple}>
        <nav aria-label="Audits" className="mt-6">
          <ol className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {audits.map((a, i) => (
              <li key={a.id}><a href={`#${a.id}`}><span className="mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span> {a.name}</a></li>
            ))}
          </ol>
        </nav>
      </PageHeader>
      {audits.map((a, i) => (
        <Section key={a.id} id={a.id} title={`${String(i + 1).padStart(2, "0")} · ${a.name}`}>
          <dl className="max-w-[90ch] text-sm">
            {rows.map(([k, label]) => {
              const v = a[k];
              return (
                <div key={k} className="grid gap-1 border-b border-border py-3 md:grid-cols-[12rem_1fr]">
                  <dt className="text-muted">{label}</dt>
                  <dd>{Array.isArray(v) ? <ul className="list-dash">{v.map((x) => <li key={x}>{x}</li>)}</ul> : v}</dd>
                </div>
              );
            })}
          </dl>
          {a.id === "multiscale-operational-shape" && (
            <div className="mt-4 max-w-[90ch]">
              <p className="eyebrow mb-2">Scales available to the analysis</p>
              <ul className="flex flex-wrap gap-2">{multiscaleScales.map((s) => <li key={s} className="tag text-muted">{s}</li>)}</ul>
              <p className="mt-2 text-sm text-muted">Each report states which scales were analysed and why the others were not. A study of an institution is not given a molecular analysis it does not need.</p>
            </div>
          )}
        </Section>
      ))}
      <Section title="Requesting an audit">
        <p className="text-sm"><Link href={l("/review#services")}>Services and provisional prices →</Link> · <Link href={l("/review/submit")}>Submit Your Research →</Link></p>
      </Section>
    </div>
  );
}
