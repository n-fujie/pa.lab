import Link from "next/link";
import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { JsonLd } from "@/components/catalog";
import { HAUPT_URL, hyperagency as h } from "@/data/hyperagency";
import { crossProgrammeById } from "@/data/cross-programmes";
import { programmeById } from "@/data/programmes";
import { localeHref, localePrefix, locales, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

const path = `/research/programmes/${h.id}`;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, path, `${h.title}: ${h.subtitle}`, h.statement[0]);
}

export default async function HyperagencyPage({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const k = ja ? "ja" : "en";
  const en = ja ? "en" : undefined;
  const t = (e: string, j: string) => (ja ? j : e);
  const l = (s: string) => `${localePrefix(locale)}${s}`;
  const areas = crossProgrammeById.get(h.id)!.areas;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ResearchProject",
          name: h.title,
          alternateName: h.titleJa,
          description: h.statement.join(" "),
          url: localeHref(locale, path),
          parentOrganization: { "@type": "ResearchOrganization", name: "P/A Institute" },
          founder: { "@type": "Person", name: "Naoto Fujie" },
        }}
      />
      <PageHeader
        eyebrow={t("Long-Term Research Direction", "長期的な研究方向")}
        title={ja ? h.titleJa : h.title}
        lead={<p>{ja ? h.subtitleJa : h.subtitle}</p>}
      >
        {ja && <p className="mt-1 text-sm text-muted" lang="en">{h.title}: {h.subtitle}</p>}
        <UntranslatedNotice locale={locale} />
      </PageHeader>

      <Section id="statement" title={t("Programme Statement", "プログラムの趣旨")}>
        <div className="prose-block space-y-3" lang={en}>{h.statement.map((s) => <p key={s}>{s}</p>)}</div>
        <p className="mt-5 max-w-[72ch] text-sm text-muted">{h.status[k]}</p>
      </Section>

      <Section id="areas" title={t("Research Areas", "研究領域")}>
        <ul className="grid gap-px border border-border bg-border sm:grid-cols-2" lang={en}>
          {h.areas.map((a) => <li key={a} className="bg-background px-5 py-4">{a}</li>)}
        </ul>
      </Section>

      <Section id="indicators" title={t("What Is Examined", "研究指標")} note={h.indicatorsNote[k]}>
        <dl className="border-t border-border">
          {h.indicators.map((i) => (
            <div key={i.en} className="grid gap-1 border-b border-border py-4 md:grid-cols-[18rem_1fr]">
              <dt className="font-medium">{i[k]}</dt>
              <dd className="text-sm text-muted">{i.q[k]}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section id="haupt-operation" title={h.haupt.title}>
        <p className="max-w-[72ch]">{h.haupt[k]}</p>
        <p className="mt-3 text-sm"><a href={HAUPT_URL} rel="noopener">{t("Read Haupt Operation on Substack ↗", "Haupt OperationをSubstackで読む ↗")}</a> · <Link href={l("/community")}>{t("The P/A community and its programmes", "P/Aの共同体とプログラム")} →</Link> · <Link href={l("/join")}>Join P/A →</Link></p>
      </Section>

      <Section id="runs-across" title={t("Connected Research Programmes", "接続する研究プログラム")}>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          {areas.map((a) => {
            const p = programmeById.get(a)!;
            return <li key={a}><Link href={l(`/research/programmes/${a}`)}>{ja ? p.titleJa : p.title}</Link></li>;
          })}
          <li><a href="https://cscs.painstitute.io/#self-revision" rel="noopener">{t("CSCS: self-revision of institutions ↗", "CSCS：制度の自己改訂 ↗")}</a></li>
        </ul>
      </Section>

      <Section id="references" title={t("References", "参考文献")}>
        <ul className="space-y-3 text-sm" lang={en}>
          {h.references.map((r) => (
            <li key={r.href}>{r.authors} ({r.year}). <a href={r.href} rel="noopener noreferrer"><cite>{r.title}</cite></a>. {r.where}.</li>
          ))}
          <li>
            Naoto Fujie (2026).{" "}
            {h.works.map((w, i) => (
              <span key={w.title}>
                {i > 0 && "; "}
                {w.record ? <Link href={l(`/publications/${w.record}`)}><cite>{w.title}</cite></Link> : w.url ? <><a href={w.url} rel="noopener"><cite>{w.title}</cite> ↗</a> <span className="text-muted">(Substack, for subscribers)</span></> : <><cite>{w.title}</cite> <span className="text-muted">(text not yet public)</span></>}
              </span>
            ))}
            .
          </li>
        </ul>
        <p className="mt-4 max-w-[72ch] text-xs text-muted">
          {t(
            "In Zhang et al., a hyperagent is an AI program that can edit its own procedure for improving itself. This programme uses the word more widely, for bodies, minds and organizations as well.",
            "Zhangらの論文でのhyperagentは、自分を改良する手順そのものを書き換えられるAIプログラムを指します。本プログラムでは、身体、認知、組織も含む、より広い意味で使います。",
          )}
        </p>
      </Section>
    </>
  );
}
