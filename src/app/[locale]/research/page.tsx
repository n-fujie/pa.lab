import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { programmes, traditionalFields, programmeById } from "@/data/programmes";
import { sections } from "@/data/research/sections";
import { records } from "@/lib/catalog";
import { crossProgrammes } from "@/data/cross-programmes";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/research", "Research");
}

export default async function ResearchIndex({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const en = locale === "ja" ? "en" : undefined;
  return (
    <>
      <PageHeader
        eyebrow={locale === "ja" ? "研究" : "Research"}
        title={locale === "ja" ? "研究" : "Research"}
        lead={
          locale === "ja" ? (
            <p>トランスヒューマニズムとゼノ神経研究を中心とする、相互に関連する9つの研究領域と、それらを横断する研究プログラム。閉じた哲学体系でも、必須の発展段階でもありません。各領域のページでは、哲学的仮説・研究計画・シミュレーション・実装済みシステム・実証結果を区別して示します。</p>
          ) : (
            <p>
              Nine interconnected research areas, centred on transhumanism and xenoneural research, and cross-disciplinary programmes that run across them. They are not a closed philosophical system and not a
              mandatory developmental hierarchy. Each area page separates philosophical hypotheses, research plans, simulations, implemented systems and empirical results.
            </p>
          )
        }
      >
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <ol className="mt-10 border-t border-border">
        {programmes.map((p, i) => {
          const n = records.filter((r) => r.programmes.includes(p.id)).length;
          return (
            <li key={p.id} className="grid gap-2 border-b border-border py-6 md:grid-cols-[3rem_1fr_10rem]">
              <span className="mono text-xs text-muted">{String(i + 1).padStart(2, "0")}</span>
              <div>
                <h2 className="serif text-xl md:text-2xl"><Link href={`${localePrefix(locale)}/research/programmes/${p.id}`} className="text-foreground">{locale === "ja" ? p.titleJa : p.title}</Link></h2>
                {locale === "ja" && <p className="mt-0.5 text-xs text-muted" lang="en">{p.title}</p>}
                <p className="mt-2 max-w-[80ch] text-sm">{p.summary[locale === "ja" ? "ja" : "en"]}</p>
                <p className="mt-2 max-w-[80ch] text-xs text-muted" lang={en}>{p.scope.join(" · ")}</p>
              </div>
              <p className="mono text-xs text-muted md:text-right">{locale === "ja" ? `${n}件の論文` : `${n} publications`}</p>
            </li>
          );
        })}
      </ol>
      <Section
        id="cross-disciplinary"
        title={locale === "ja" ? "分野横断研究プログラム" : "Cross-Disciplinary Research Programmes"}
        note={locale === "ja" ? "複数の研究領域にまたがる独立した研究プログラム。上の9領域を置き換えるものではありません。" : "Independent programmes that run across several of the areas above. They do not replace those areas."}
      >
        <ul className="border-t border-border">
          {crossProgrammes.map((c) => (
            <li key={c.id} className="border-b border-border py-6">
              <h2 className="serif text-xl md:text-2xl"><Link href={`${localePrefix(locale)}/research/programmes/${c.id}`} className="text-foreground">{locale === "ja" ? c.titleJa : c.title}</Link></h2>
              {locale === "ja" && <p className="mt-0.5 text-xs text-muted" lang="en">{c.title}</p>}
              <p className="mt-1 text-sm text-muted" lang={en}>{c.subtitle}</p>
              <p className="mt-3 max-w-[80ch] text-sm" lang={en}>{c.description[0]}</p>
              <p className="mt-3 max-w-[80ch] font-medium" lang={en}>{c.proposition}</p>
              <p className="mt-2 text-xs text-muted">
                {locale === "ja" ? "関連する研究領域：" : "Runs across: "}
                {c.areas.map((a) => (locale === "ja" ? programmeById.get(a)!.titleJa : programmeById.get(a)!.title)).join(locale === "ja" ? "、" : "; ")}
              </p>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="fields" title={locale === "ja" ? "伝統的分野との接続" : "Connections to traditional fields"}>
        <dl className="space-y-1 text-sm">
          {traditionalFields.map((f) => (
            <div key={f.en}>
              <dt className="inline font-medium">{locale === "ja" ? f.ja : f.en}: </dt>
              <dd className="inline text-muted">{f.areas.map((a) => (locale === "ja" ? programmeById.get(a)!.titleJa : programmeById.get(a)!.title)).join(locale === "ja" ? "、" : "; ")}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section id="earlier-areas" title={locale === "ja" ? "以前の研究区分（アーカイブ）" : "Earlier research areas (archive)"} note="The research areas from the first version of this site remain available with their recovered sources.">
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {sections.map((s) => <li key={s.id}><Link href={`${localePrefix(locale)}/research/${s.id}`}>{s.title}</Link></li>)}
        </ul>
      </Section>
    </>
  );
}
