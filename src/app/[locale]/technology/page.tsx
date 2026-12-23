import { WorkLink } from "@/components/catalog";
import Link from "next/link";
import { ArrowLink, PageHeader, Section } from "@/components/ui";
import { localeHref, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { fullTitle, records, recordById } from "@/lib/catalog";
import { STAGE, apps, techSystems } from "@/data/technology";
import { areasOf, RESEARCH_TYPE, typeOf, type ResearchType } from "@/data/areas";
import { experiments } from "@/data/experiments/experiments";
import { evidenceClassLabel } from "@/types/experiment";
import { roleSeparation } from "@/data/programmes";
import { xenoneuralStateLabel, xenoneuralStatus } from "@/data/xenoneural";
import { isSuperseded } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/technology", "Technology & Engineering", "Systems, simulators, apps and experiments of P/A Institute — implemented systems shown apart from designs that have not been built.");
}

export default async function Technology({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const t = (e: string, j: string) => (ja ? j : e);
  const l = (p: string) => localeHref(locale, p);
  const en = ja ? "en" : undefined;
  const byClass = experiments.reduce<Record<string, number>>((acc, e) => ((acc[e.evidenceClass] = (acc[e.evidenceClass] ?? 0) + 1), acc), {});
  const groups: ResearchType[] = ["simulation-study", "technology-concept", "hypothesis-proposal"];
  const papers = (k: ResearchType) =>
    records
      .filter((r) => !isSuperseded(r) && typeOf(r.id) === k && (k !== "hypothesis-proposal" || areasOf(r.id).some((a) => a === "technology-engineering" || a === "ai-autonomous-science" || a === "neurotechnology-embodied-control")))
      .sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? ""));

  return (
    <>
      <PageHeader
        eyebrow={t("Technology", "技術")}
        title={t("Technology & Engineering", "テクノロジーと工学")}
        lead={<p>{t("The systems the institute has built or designed, its public apps, and its experiment records. Each system is labelled by how far it exists: a design is never shown as built, and a local build is never shown as deployed.", "研究所が開発・設計したシステム、公開中のアプリ、実験記録。各システムには実在の程度を表示しています。設計段階のものを完成品として、ローカルの試作を公開中として示すことはありません。")}</p>}
      />

      <Section id="systems" title={t("Systems", "システム")}>
        <ul className="border-t border-border" lang={en}>
          {techSystems.map((s) => (
            <li key={s.id} id={s.id} className="grid scroll-mt-24 gap-2 border-b border-border py-5 md:grid-cols-[14rem_1fr]">
              <p className="nav-mono text-blue">{STAGE[s.stage][ja ? "ja" : "en"]}</p>
              <div>
                <h3 className="serif text-xl leading-snug">{s.url ? <a href={s.url} rel="noopener noreferrer" className="text-foreground">{s.title} ↗</a> : s.title}</h3>
                {s.subtitle && <p className="text-sm text-muted">{s.subtitle}</p>}
                <p className="mt-2 max-w-[80ch] text-sm">{s.summary}</p>
                {s.code && <p className="mono mt-2 text-xs"><a href={s.code} rel="noopener noreferrer">{t("Source code", "ソースコード")} ↗</a></p>}
                {s.status && <p className="mono mt-2 text-xs text-muted">{t("Recorded status", "記録上の状態")}: {s.status}</p>}
                {s.notClaimed.length > 0 && (
                  <ul className="list-dash mt-2 max-w-[80ch] text-xs text-muted">
                    {s.notClaimed.map((x) => <li key={x}>{x}</li>)}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/systems")}>{t("Experimental systems in detail", "実験システムの詳細")}</ArrowLink> · <Link href={l("/laboratory")}>{t("Laboratory", "実験環境")}</Link> · <Link href={l("/infrastructure")}>{t("Infrastructure", "研究基盤")}</Link> · <Link href={l("/projects")}>{t("Projects", "プロジェクト")}</Link></p>
      </Section>

      <Section id="apps" title={t("Apps and public deployments", "アプリと公開環境")}>
        <ul className="border-t border-border" lang={en}>
          {apps.map((a) => (
            <li key={a.id} className="border-b border-border py-4">
              <p className="mono text-xs text-muted">{a.state}</p>
              <h3 className="serif text-lg"><a href={a.url!} rel="noopener noreferrer" className="text-foreground">{a.title} ↗</a></h3>
              <p className="mt-1 max-w-[80ch] text-sm text-muted">{a.note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="experiments" title={t("Experiment records", "実験記録")} note={t(`${experiments.length} records, classified by kind of evidence. Negative and conditional results are kept.`, `${experiments.length}件の記録を証拠の種類ごとに分類しています。否定的・条件付きの結果も残しています。`)}>
        <ul className="mono text-xs text-muted">
          {Object.entries(byClass).map(([k, n]) => <li key={k}>{evidenceClassLabel[k as keyof typeof evidenceClassLabel]} · {n}</li>)}
        </ul>
        <ul className="list-dash mt-4 text-sm" lang={en}>
          {experiments.slice(0, 6).map((e) => <li key={e.id}><Link href={l(`/experiments#${e.id}`)}>{e.title}</Link></li>)}
        </ul>
        <p className="mt-4 text-sm"><ArrowLink href={l("/experiments")}>{t("All experiment records", "すべての実験記録")}</ArrowLink></p>
      </Section>

      <Section
        id="xenoneural"
        title={t("Xenoneural research: what it is and where it stands", "ゼノ神経研究の位置づけ")}
        note={t(
          "Xenoneural research is not a new standalone system. It implements and tests Operational-Shape Realism, Operational Nihilism, Alien Sensor Realism and Xenoscience in neurobiophysics, spiking neural networks, neuromorphic engineering and heterogeneous substrates. Work that has not been carried out is never shown as done.",
          "ゼノ神経研究は新しい独立体系ではなく、作動形状実在論・作動的ニヒリズム・異星センサー実在論・ゼノサイエンスを、神経生物物理学・SNN・ニューロモルフィック工学・異種物質基盤において実装し検証するものです。未実施の作業を実施済みとして示すことはありません。",
        )}
      >
        <dl className="grid max-w-[90ch] gap-x-8 gap-y-4 md:grid-cols-2">
          {xenoneuralStatus.map((x) => (
            <div key={x.kind.en} className="border-t border-border pt-3">
              <dt className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-medium">{x.kind[ja ? "ja" : "en"]}</span>
                <span className={`nav-mono ${x.state === "done" ? "text-blue" : "text-muted"}`}>[ {xenoneuralStateLabel[x.state][ja ? "ja" : "en"]} ]</span>
              </dt>
              <dd className="mt-1 text-sm text-muted">
                {x.text[ja ? "ja" : "en"]}
                {x.sources.length > 0 && (
                  <span className="mt-1 block text-xs" lang="en">
                    {x.sources.map((id, i) => { const r = recordById.get(id); return r ? <span key={id}>{i > 0 ? " · " : ""}<WorkLink id={id} locale={locale}>{r.title}</WorkLink></span> : null; })}
                  </span>
                )}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-8 max-w-[80ch] border-t border-border pt-4 text-sm">
          <h3 className="eyebrow mb-2">{t("Division of roles", "役割の区分")}</h3>
          <p>{roleSeparation.pa[ja ? "ja" : "en"]}</p>
          <p className="mt-1">{roleSeparation.fujieDenko[ja ? "ja" : "en"]}</p>
          <p className="mt-2 text-xs text-muted">{roleSeparation.note[ja ? "ja" : "en"]}</p>
        </div>
      </Section>

      {groups.map((k) => {
        const list = papers(k);
        if (!list.length) return null;
        return (
          <Section key={k} id={k} title={`${RESEARCH_TYPE[k][ja ? "ja" : "en"]} (${list.length})`} note={RESEARCH_TYPE[k].note[ja ? "ja" : "en"]}>
            <ul lang={en}>
              {list.map((r) => (
                <li key={r.id} className="border-b border-border py-2 text-sm">
                  <span className="mono mr-3 text-xs text-muted">{r.publicationDate ?? "—"}</span>
                  <WorkLink id={r.id} locale={locale} className="text-foreground">{fullTitle(r)}</WorkLink>
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
      <p className="mt-10 text-sm"><ArrowLink href={`${l("/publications")}?area=technology-engineering`}>{t("All works in Technology & Engineering", "テクノロジーと工学の全論文")}</ArrowLink></p>
    </>
  );
}
