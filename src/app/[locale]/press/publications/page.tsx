import { PageHeader, Section } from "@/components/ui";
import { PressByYear, PressNav, tr } from "@/components/press";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { currentWorks, pastEditions } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/publications", "Publications — P/A Press", "All publications of P/A Press, from the single catalogue of P/A Institute.");
}

export default async function PressPublications({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader
        eyebrow="P/A Press"
        title={tr(locale, "Publications", "全出版物")}
        lead={tr(
          locale,
          `${currentWorks.length} works, newest first. Generated from the same catalogue as the Institute's publication list; past editions (${pastEditions.length}) are in the Archive.`,
          `${currentWorks.length}件（新しい順）。研究所の論文一覧と同じ目録から生成しています。過去版（${pastEditions.length}件）はアーカイブに掲載。`,
        )}
      >
        <PressNav locale={locale} current="/publications" />
      </PageHeader>
      <Section title={tr(locale, "By month of publication", "公開月別")}>
        <PressByYear items={currentWorks} locale={locale} />
      </Section>
    </>
  );
}
