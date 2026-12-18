import { PageHeader, Section } from "@/components/ui";
import { PressByYear, PressNav, tr } from "@/components/press";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { byDivision } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/technical", "Technical Publications — P/A Press", "Specifications, implementations, protocols, simulators, software and experimental reports. Classified from the title; the author can reassign any work.");
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const works = byDivision("technical");
  return (
    <>
      <PageHeader eyebrow="P/A Press" title={tr(locale, "Technical Publications", "技術文書・実験研究")} lead={tr(locale, "Specifications, implementations, protocols, simulators, software and experimental reports. Classified from the title; the author can reassign any work.", "仕様・実装・プロトコル・シミュレータ・ソフトウェア・実験報告。題名から分類し、著者が個別に変更できます。")}>
        <PressNav locale={locale} current="/technical" />
      </PageHeader>
      <Section title={tr(locale, `${works.length} works`, `${works.length}件`)}>
        <PressByYear items={works} locale={locale} showDivision={false} />
      </Section>
    </>
  );
}
