import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { Dl, PressNav, tr } from "@/components/press";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { PRESS_PROFILE } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/about", "About — P/A Press", PRESS_PROFILE);
}

export default async function PressAbout({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const L = localePrefix(locale);
  return (
    <>
      <PageHeader eyebrow="P/A Press" title={tr(locale, "About P/A Press", "P/A Pressについて")} lead={<p>{PRESS_PROFILE}</p>}>
        <PressNav locale={locale} current="/about" />
      </PageHeader>
      <Section title={tr(locale, "Organisation", "組織")}>
        <Dl
          rows={[
            ["P/A Institute", <span key="i">{tr(locale, "Research institute", "研究機関")} — <Link href={`${L}/institute`}>{tr(locale, "Institute", "研究所")}</Link></span>],
            ["P/A Press", tr(locale, "Independent academic publishing division", "独立学術出版部門")],
            ["CSCS Network", <span key="c">{tr(locale, "Technology development, experimentation and implementation", "技術開発・実験・実装部門")} — <a href="https://cscs.painstitute.io" rel="noopener noreferrer">cscs.painstitute.io</a></span>],
          ]}
        />
      </Section>
      <Section title={tr(locale, "Open Access", "オープンアクセス")}>
        <p className="max-w-[72ch] text-sm">{tr(locale, "Research published by P/A Press can be read and downloaded without charge or registration, as the PDF of record, with its citation and its full version history.", "P/A Pressの出版物は、正規版PDF・引用情報・全改訂履歴とともに、無料・登録不要で閲覧・ダウンロードできます。")}</p>
      </Section>
      <Section title={tr(locale, "Data Immortalism", "データ不滅主義")}>
        <p className="max-w-[72ch] text-sm">{tr(locale, "Research should outlive the services that host it. P/A Press keeps every version, verifies every file by its SHA-256, holds copies in independent places and can rebuild its whole catalogue on another host, so that the suspension of any single company's account cannot erase the work.", "研究成果は、それを載せるサービスより長く残るべきです。P/A Pressは全版を保存し、全ファイルをSHA-256で検証し、独立した複数の場所に複製を保持し、出版目録全体を別の環境で再構築できるようにしています。特定企業のアカウント停止によって研究成果が失われることのない構造です。")}</p>
      </Section>
      <Section title={tr(locale, "What P/A Press is not", "P/A Pressでないもの")}>
        <p className="max-w-[72ch] text-sm">{tr(locale, "It is not an e-book shop. Books published through other channels are listed with their verified listings, but the catalogue is that of a research institute: works are ordered by research system and edition, not by sales.", "電子書籍販売サイトではありません。他の経路で刊行された書籍は確認済みの商品ページとともに掲載しますが、目録は研究機関のものであり、販売ではなく研究体系と版によって整理しています。")}</p>
      </Section>
    </>
  );
}
