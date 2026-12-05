import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { ExperimentCard } from "@/components/research/blocks";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel, type EvidenceClass } from "@/types/experiment";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/experiments", "Experiments");
}

export default async function Experiments({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const classes = Object.keys(evidenceClassLabel) as EvidenceClass[];
  return (
    <>
      <PageHeader
        eyebrow={locale === "ja" ? "実験" : "Experiments"}
        title={locale === "ja" ? "実験" : "Experiments"}
        lead="Experimental and computational research records. Each study is set out in the same order — proposition, operated object, intervention (before / after), control, measurement, verdict (supported / refuted / undetermined), consequence — and states its kind of evidence separately from its implementation state and outcome. Negative results are shown. Theoretical objectives are never shown as completed implementations."
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <Section title="Evidence classification">
        <ul className="mono grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {classes.map((c) => {
            const n = experiments.filter((e) => e.evidenceClass === c).length;
            return <li key={c} className="border border-border px-3 py-2"><span className="text-foreground">{evidenceClassLabel[c]}</span> <span className="text-muted">· {n} record{n === 1 ? "" : "s"}</span></li>;
          })}
        </ul>
        <p className="mt-3 max-w-[80ch] text-sm text-muted">No physical experiment and no proposed-experiment protocol has been recorded on this site. All current records are computational experiments or simulations; none is measured data from a physical system. Images elsewhere on the site are labelled as measured data, executed simulation, concept diagram or design drawing.</p>
      </Section>
      {classes.filter((c) => experiments.some((e) => e.evidenceClass === c)).map((c) => (
        <Section key={c} id={c} title={evidenceClassLabel[c]}>
          <div className="space-y-6">{experiments.filter((e) => e.evidenceClass === c).map((e) => <ExperimentCard key={e.id} e={e} locale={locale} />)}</div>
        </Section>
      ))}
    </>
  );
}
