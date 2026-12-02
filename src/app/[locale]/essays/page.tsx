import { PageHeader, Section, UntranslatedNotice } from "@/components/ui";
import { historicalEssays } from "@/data/programmes";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/essays", "Essays");
}

export default async function Essays({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader eyebrow={locale === "ja" ? "エッセイ" : "Essays"} title={locale === "ja" ? "エッセイ" : "Essays"} lead="Shorter writing. No essay text has been published on this site yet.">
        <UntranslatedNotice locale={locale} />
      </PageHeader>
      <Section title="Earlier essays (titles only)" note="Essay titles listed on platodesignlab.com in the earlier Audit Philosophy period. Their texts are not reproduced here.">
        <ul className="list-dash text-sm" lang={locale === "ja" ? "en" : undefined}>{historicalEssays.map((t) => <li key={t}>{t}</li>)}</ul>
      </Section>
    </>
  );
}
