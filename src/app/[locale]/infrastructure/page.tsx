import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { localeHref, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { flows, independenceRules, units } from "@/data/infrastructure";
import { cscsRecordTypes, cscsSafeguards, cscsStatus, epistemicStatusLabel } from "@/data/cscs";
import { reviewBrand } from "@/data/review";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/infrastructure", "Research Infrastructure", "The roles of P/A Institute, P/A Archive, P/A Research Review, P/A Editorial, CSCS, and Fujie Denko, and how they relate.");
}

const statusLabel = { active: "Active", "accepting-enquiries": "Accepting enquiries", described: "Policies published", planned: "Planned", separate: "Separate" } as const;

export default async function Infrastructure({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const l = (p: string) => localeHref(locale, p);
  const name = new Map(units.map((u) => [u.id, u.name]));
  return (
    <div lang="en">
      <PageHeader eyebrow="Infrastructure" title="Research Infrastructure" lead={reviewBrand.coreBody} />

      <Section title="Units and roles" note="Each unit keeps its own role. Status lines say only what exists today.">
        <ul className="grid gap-px border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {units.map((u) => (
            <li key={u.id} className="bg-background p-5">
              <p className="nav-mono text-blue">[ {statusLabel[u.status]} ]</p>
              <h2 className="serif mt-2 text-xl">
                {u.path ? <Link href={l(u.path)} className="text-foreground">{u.name}</Link> : u.url ? <a href={u.url} rel="noopener noreferrer" className="text-foreground">{u.name} ↗</a> : u.name}
              </h2>
              <p className="mt-1 font-medium">{u.role}</p>
              <p className="mt-2 text-sm text-muted">{u.statusText}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="How work passes between units" note="Possible flows, each conditional on the author's permission where their work is concerned. None is a partnership or agreement.">
        <ul className="max-w-[90ch] divide-y divide-border border-y border-border text-sm">
          {flows.map((f) => (
            <li key={f.from + f.to} className="grid gap-1 py-3 md:grid-cols-[18rem_1fr]">
              <span className="nav-mono text-foreground">{name.get(f.from)} → {name.get(f.to)}</span>
              <span className="text-muted">{f.what}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Independence and conflicts of interest">
        <ul className="list-dash max-w-[80ch]">{independenceRules.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-4 text-sm"><Link href={l("/review/integrity")}>Research Integrity and Editorial Independence →</Link></p>
      </Section>

      <Section id="cscs" title="CSCS: prepared records (not connected)" note={cscsStatus.note}>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="eyebrow mb-2">Record types</h3>
            <dl className="space-y-2 text-sm">
              {cscsRecordTypes.map((t) => (
                <div key={t.name}><dt className="font-medium">{t.name}</dt><dd className="text-muted">{t.description}</dd></div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-muted">No records of any type exist yet.</p>
          </div>
          <div>
            <h3 className="eyebrow mb-2">Status of every claim</h3>
            <ul className="list-dash text-sm">{Object.values(epistemicStatusLabel).map((s) => <li key={s}>{s}</li>)}</ul>
            <h3 className="eyebrow mt-6 mb-2">Safeguards</h3>
            <ul className="list-dash text-sm">{cscsSafeguards.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
      </Section>
    </div>
  );
}
