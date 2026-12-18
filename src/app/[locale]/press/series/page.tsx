import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { PressNav, tr } from "@/components/press";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { series, seriesSummary, type Series } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/series", "Theory Lineages — P/A Press", "The research systems of P/A Institute and the works published in each, with formation dates kept apart from publication dates.");
}

function Row({ s, locale, depth }: { s: Series; locale: Locale; depth: number }) {
  const x = seriesSummary(s);
  return (
    <>
      <tr className="border-b border-border align-top">
        <td className="py-2 pr-4" style={{ paddingLeft: depth * 20 }}>
          <Link href={`${localePrefix(locale)}/press/series/${s.id}`}>{s.title}</Link>
        </td>
        <td className="mono py-2 pr-4 text-xs">{s.formation ? s.formation.date : <span className="text-muted">{tr(locale, "not recorded", "未記録")}</span>}</td>
        <td className="mono py-2 pr-4 text-xs">{x.firstPublication ?? "—"}</td>
        <td className="mono py-2 pr-4 text-xs">{x.latestPublication ?? "—"}</td>
        <td className="mono py-2 text-xs">{x.works.length + x.books.length}</td>
      </tr>
      {x.children.map((c) => <Row key={c.id} s={c} locale={locale} depth={depth + 1} />)}
    </>
  );
}

export default async function SeriesIndex({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader
        eyebrow="P/A Press"
        title={tr(locale, "Theory Lineages", "理論系列")}
        lead={tr(
          locale,
          "Works are connected to the research systems they belong to, not only ordered by date. The date a theory was formed and the dates its works were published are kept separately: a formation date is shown only when the author has recorded it with a source; the first and latest publication dates are computed from the catalogue.",
          "出版物を日付順に並べるだけでなく、属する研究体系と接続して管理します。理論の成立日と著作の出版日は別々に管理し、成立日は著者が典拠とともに記録した場合のみ表示します。初出・最新の出版日は目録から算出しています。",
        )}
      >
        <PressNav locale={locale} current="/series" />
      </PageHeader>
      <Section title={tr(locale, "Lineages", "系列")} note={tr(locale, "Works are assigned to a lineage when its name appears in the title or keywords; one work can belong to several. The list of lineages is not closed: new ones are added as the research develops.", "題名またはキーワードに系列名が現れる著作を、その系列に含めています（複数の系列に属する場合があります）。系列の一覧は固定ではなく、研究の展開に応じて追加します。")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="mono border-b border-border text-left text-xs text-muted">
                <th className="py-2 pr-4 font-normal">{tr(locale, "Lineage", "系列")}</th>
                <th className="py-2 pr-4 font-normal">{tr(locale, "Theory formed", "理論の成立")}</th>
                <th className="py-2 pr-4 font-normal">{tr(locale, "First published", "初出")}</th>
                <th className="py-2 pr-4 font-normal">{tr(locale, "Latest", "最新")}</th>
                <th className="py-2 font-normal">{tr(locale, "Works", "件数")}</th>
              </tr>
            </thead>
            <tbody>{series.filter((s) => !s.parent).map((s) => <Row key={s.id} s={s} locale={locale} depth={0} />)}</tbody>
          </table>
        </div>
      </Section>
    </>
  );
}
