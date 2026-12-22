import { WorkLink } from "@/components/catalog";
import Link from "next/link";
import { ArrowLink, PageHeader, Section } from "@/components/ui";
import { localeHref, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { fullTitle } from "@/lib/catalog";
import { theories, theoryById } from "@/data/theories";
import { areaById } from "@/data/areas";
import { programmeById } from "@/data/programmes";
import { seriesById } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/theories", "Theories", "The major theories of P/A Institute in order of first appearance: core proposition, role in the research, related theories and source works.");
}

export default async function Theories({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const t = (e: string, j: string) => (ja ? j : e);
  const l = (p: string) => localeHref(locale, p);
  const en = ja ? "en" : undefined;

  return (
    <>
      <PageHeader
        eyebrow={t("Theories", "理論")}
        title={t("Major Theories", "主要理論")}
        lead={
          <p>
            {t(
              "The theories developed at P/A Institute, in the order in which they first appear in the catalogue of published works. Each entry gives its core proposition, its place in the research areas and programmes, the theories it shares works with, and its source works.",
              "P/A Instituteで展開されてきた理論を、公開著作の目録に初めて現れた順に並べています。各項目に、基本命題、研究領域・研究プログラムでの位置、著作を共有する関連理論、原典となる著作を示します。",
            )}
          </p>
        }
      />
      <Section id="method" title={t("How this page is built", "このページの作り方")}>
        <ul className="list-dash max-w-[80ch] text-sm text-muted">
          <li>{t("First appearance is the earliest dated catalogue record whose title, subtitle or keywords name the theory. It is not a formation date: a theory may have been formed earlier, and a formation date is recorded only by the author, with its source.", "初出は、題名・副題・キーワードで理論名を挙げている最も古い日付の目録記録です。成立日ではありません。理論はそれ以前に形成されている場合があり、成立日は著者が典拠とともに記録した場合にのみ登録します。")}</li>
          <li>{t("The core proposition is quoted from a recovered research summary or programme description; where neither exists, from the opening of a work's own abstract, which is named.", "基本命題は、回収済みの研究要約または研究プログラムの説明から引用しています。どちらもない場合は、著作自身の要旨の冒頭から引用し、その著作を明記しています。")}</li>
          <li>{t("Works are counted once: past editions of the same work are not counted again.", "著作は1作につき1件と数え、同じ著作の過去の版は重ねて数えません。")}</li>
        </ul>
        <p className="mt-4 text-sm">
          <Link href={l("/research-history")}>{t("Research history", "研究履歴")}</Link> · <Link href={l("/research-map")}>{t("Research map", "研究マップ")}</Link> · <Link href={l("/methods")}>{t("Methods", "方法")}</Link> · <Link href={l("/press/series")}>{t("P/A Press theory lineages", "P/A Press 理論系列")}</Link> · <Link href={l("/capital")}>{t("Capital, Volume I in plates", "図解・資本論")}</Link>
        </p>
      </Section>

      <Section id="index" title={t("Index", "一覧")}>
        <ol className="grid gap-x-8 text-sm sm:grid-cols-2 lg:grid-cols-3" lang={en}>
          {theories.map((x) => (
            <li key={x.id} className="flex gap-3 border-b border-border py-2">
              <span className="mono w-6 shrink-0 text-xs text-muted">{x.order}</span>
              <a href={`#${x.id}`} className="text-foreground">{x.title}</a>
              <span className="mono ml-auto shrink-0 text-xs text-muted">{x.first?.publicationDate?.slice(0, 7) ?? "—"}</span>
            </li>
          ))}
        </ol>
      </Section>

      <div className="mt-6" lang={en}>
        {theories.map((x) => {
          const prog = x.programme ? programmeById.get(x.programme) : null;
          const ser = x.series ? seriesById.get(x.series) : null;
          const rows: [string, React.ReactNode][] = [
            [t("First appearance", "初出"), x.first ? <span key="f">{x.first.publicationDate} — <WorkLink id={x.first.id} locale={locale}>{fullTitle(x.first)}</WorkLink></span> : t("No dated work in the catalogue", "日付のある著作なし")],
            [t("Order", "成立順"), t(`${x.order} of ${theories.length}, by first appearance`, `初出順で${theories.length}中${x.order}番目`)],
            [t("Latest work", "最新の著作"), x.latest && x.latest.id !== x.first?.id ? <span key="la">{x.latest.publicationDate} — <WorkLink id={x.latest.id} locale={locale}>{fullTitle(x.latest)}</WorkLink></span> : "—"],
            [
              t("Core proposition", "基本命題"),
              x.proposition ? (
                <span key="p">
                  <span className="block">{x.proposition.text}</span>
                  <span className="block text-xs text-muted">
                    {x.proposition.source}
                    {x.proposition.sourceWork && <> <WorkLink id={x.proposition.sourceWork.id} locale={locale}>{fullTitle(x.proposition.sourceWork)}</WorkLink></>}
                  </span>
                </span>
              ) : (
                t("No recorded summary. See the source works.", "記録された要約はありません。原典をご覧ください。")
              ),
            ],
            [
              t("Role in the research", "研究上の役割"),
              <span key="r">
                {x.areas.map((a, i) => <span key={a}>{i ? " · " : ""}<Link href={l(`/research/areas/${a}`)}>{ja ? areaById.get(a)!.titleJa : areaById.get(a)!.title}</Link></span>)}
                {prog && <span className="block text-xs">{t("Research programme", "研究プログラム")}: <Link href={l(`/research/programmes/${prog.id}`)}>{prog.title}</Link></span>}
                {x.page && <span className="block text-xs"><Link href={l(x.page)}>{t("Dedicated page", "専用ページ")}</Link></span>}
              </span>,
            ],
            [t("Related theories", "関連理論"), x.related.length ? <span key="rel">{x.related.map((id, i) => <span key={id}>{i ? " · " : ""}<a href={`#${id}`}>{theoryById.get(id)!.title}</a></span>)}</span> : "—"],
            [
              t("Source works", "原典"),
              <span key="w">
                {x.works.length} {t("works", "件")}
                {ser && <> · <Link href={l(`/press/series/${ser.id}`)}>{t("all works in the P/A Press lineage", "P/A Press 理論系列の全著作")}</Link></>}
                <span className="mt-1 block">
                  {[...x.works].reverse().slice(0, 5).map((r) => <span key={r.id} className="block text-xs"><span className="mono text-muted">{r.publicationDate ?? "—"}</span> <WorkLink id={r.id} locale={locale}>{fullTitle(r)}</WorkLink></span>)}
                </span>
              </span>,
            ],
          ];
          return (
            <section key={x.id} id={x.id} className="scroll-mt-24 border-t border-border py-8">
              <p className="mono text-xs text-muted">{String(x.order).padStart(2, "0")}</p>
              <h2 className="serif mt-1 text-2xl md:text-3xl">{x.title}</h2>
              <dl className="mt-4 grid max-w-[920px] gap-y-2 text-sm sm:grid-cols-[180px_minmax(0,1fr)]">
                {rows.map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="mono text-xs text-muted sm:pt-0.5">{k}</dt>
                    <dd className="mb-2 break-words sm:mb-0">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-sm"><ArrowLink href={l("/publications")}>{t("Search all publications", "すべての論文を検索")}</ArrowLink></p>
    </>
  );
}
