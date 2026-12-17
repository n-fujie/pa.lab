import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, Section } from "@/components/ui";
import { policies, policyById } from "@/data/policies";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

// true: on Cloudflare (OpenNext) prerendered /ja pages were answered 404 with false; unknown ids still 404 via notFound().
export const dynamicParams = true;

export function generateStaticParams() {
  return locales.flatMap((locale) => policies.map((p) => ({ locale, id: p.id })));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const p = policyById[id];
  return pageMetadata(locale as Locale, `/policies/${id}`, p ? (locale === "ja" ? p.titleJa : p.title) : "Policy");
}

export default async function PolicyPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const p = policyById[id];
  if (!p) notFound();
  const ja = locale === "ja";
  return (
    <>
      <PageHeader eyebrow={ja ? "方針" : "Policy"} title={ja ? p.titleJa : p.title} />
      <Section title={ja ? "本文" : "Policy"}>
        <div className="prose-block space-y-3" lang={ja ? "ja" : "en"}>
          {(ja ? p.bodyJa : p.body).map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">
          {ja ? "暫定版です。正式に採択された方針に置き換えられます。" : "Provisional wording, to be replaced by the formally adopted policy."}{" "}
          <Link href={`${localePrefix(locale as Locale)}/policies`}>{ja ? "方針一覧 →" : "All policies →"}</Link>
        </p>
      </Section>
    </>
  );
}
