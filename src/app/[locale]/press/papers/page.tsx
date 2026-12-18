import { PageHeader, Section } from "@/components/ui";
import { PressByYear, PressNav, tr } from "@/components/press";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { byDivision } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/papers", "Research Papers — P/A Press", "Individual research papers: preprints published on this site and repository deposits.");
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const works = byDivision("paper");
  return (
    <>
      <PageHeader eyebrow="P/A Press" title={tr(locale, "Research Papers", "研究論文")} lead={tr(locale, "Individual research papers: preprints published on this site and repository deposits.", "個別の研究論文（本サイト公開のプレプリントおよびリポジトリ登録論文）。")}>
        <PressNav locale={locale} current="/papers" />
      </PageHeader>
      <Section title={tr(locale, `${works.length} works`, `${works.length}件`)}>
        <PressByYear items={works} locale={locale} showDivision={false} />
      </Section>
    </>
  );
}
