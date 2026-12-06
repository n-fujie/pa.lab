import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { PageHeader, Section, SourceList, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { NodeCard } from "@/components/research/blocks";
import { VisualFigure } from "@/components/research/VisualFigure";
import { deployments, simulatorViews } from "@/data/laboratory";
import { nodeById } from "@/data/research/nodes";
import { visuals } from "@/data/visuals";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel } from "@/types/experiment";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/systems", "Experimental Systems", "Experimental systems of P/A Institute: the Ziran System, simulators and runtime, identifier infrastructure, and experiment records classified by kind of evidence.");
}

const systemIds = ["ziran-system", "xz-simulator", "xz-runtime", "tii", "xb-tro", "zoitpcs", "autonomous-rd", "robotics"];
const repos = [
  { name: "ziran-xeno-simulator", url: "https://github.com/n-fujie/ziran-xeno-simulator", language: "TypeScript", description: "Ziran / Xeno Operational World Simulator — open research prototype (synthetic benchmarks; not empirical validation)." },
  { name: "xeno-ziran-runtime", url: "https://github.com/n-fujie/xeno-ziran-runtime", language: "Python", description: "XENO ZIRAN SIMULATOR runtime: simulator, xzr research toolkit, iOS app, and the pre-registered Post-Active-Inference benchmark." },
  { name: "TII", url: "https://github.com/n-fujie/TII", language: "TypeScript", description: "Transition-Ignition Identifier — experimental reference and audit infrastructure." },
];

export default async function Systems({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const en = locale === "ja" ? "en" : undefined;
  const code = repos.map((r) => ({
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: r.name,
    codeRepository: r.url,
    programmingLanguage: r.language,
    description: r.description,
    author: { "@type": "Person", name: "Naoto Fujie" },
  }));
  return (
    <>
      <JsonLd data={code} />
      <PageHeader
        eyebrow={locale === "ja" ? "実験システム" : "Experimental Systems"}
        title={locale === "ja" ? "実験システム" : "Experimental Systems"}
        lead={locale === "ja"
          ? "自然システムのアーキテクチャ、シミュレーターとランタイム、識別子基盤、関連システム、および実験記録。提案段階の機能と実装済みの機能、シミュレーションと実証結果を区別しています。"
          : "The Ziran System architecture, its simulators and runtime, identifier infrastructure, related systems, and the experiment records. Proposed and implemented capabilities, and simulations and empirical results, are distinguished."}
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <div lang={en}>
        <Section title="Experiment records" note="Each record is classified by kind of evidence. A simulation or computational experiment is not an empirical result about the world.">
          <ul className="list-dash text-sm">
            {experiments.map((e) => (
              <li key={e.id}>
                <Link href={`${localePrefix(locale)}/experiments#${e.id}`}>{e.title}</Link> <span className="mono text-xs text-muted">{evidenceClassLabel[e.evidenceClass]} · {e.experimentalState}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-sm"><Link href={`${localePrefix(locale)}/experiments`}>Full experiment records, with negative and conditional results →</Link></p>
        </Section>
        <Section title="Systems">
          <ul className="grid gap-4 md:grid-cols-2">
            {systemIds.map((id) => { const n = nodeById.get(id); return n ? <li key={id}><NodeCard node={n} locale={locale} /></li> : null; })}
          </ul>
        </Section>
        <Section title="Deployments">
          <ul className="grid gap-4 md:grid-cols-2">
            {deployments.map((d) => (
              <li key={d.id} className="panel p-5">
                <p className="mono mb-2 text-xs text-muted">{d.state}</p>
                <h3 className="font-semibold">{d.url ? <a href={d.url} rel="noopener noreferrer">{d.title} ↗</a> : d.title}</h3>
                <p className="mt-2 text-sm">{d.note}</p>
                <SourceList ids={d.sources} locale={locale} />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">Research-result views confirmed in the public deployment: {simulatorViews.join(" · ")}.</p>
        </Section>
        <Section title="Source code">
          <ul className="list-dash text-sm">
            {repos.map((r) => <li key={r.name}><a href={r.url} rel="noopener noreferrer">{r.name} ↗</a> — <span className="text-muted">{r.description}</span></li>)}
          </ul>
        </Section>
        <Section title="Visual materials">
          <div className="space-y-6">{visuals.filter((v) => v.nodeId === "xz-runtime").map((v) => <VisualFigure key={v.id} v={v} locale={locale} />)}</div>
          <p className="mt-4 text-sm"><Link href={`${localePrefix(locale)}/laboratory/robotics`}>Robotics visual materials →</Link></p>
        </Section>
      </div>
    </>
  );
}
