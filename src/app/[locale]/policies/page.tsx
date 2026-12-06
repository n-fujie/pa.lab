import Link from "next/link";
import { localePrefix } from "@/lib/i18n/config";
import { PageHeader, Section } from "@/components/ui";
import { policies } from "@/data/policies";
import type { Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/policies", locale === "ja" ? "方針" : "Policies");
}

export default async function Policies({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  return (
    <>
      <PageHeader eyebrow={ja ? "方針" : "Policies"} title={ja ? "研究所の方針" : "Institute Policies"} lead={<p>{ja ? "暫定版です。正式に採択された方針に置き換えられます。" : "Provisional wording, to be replaced by the formally adopted policies."}</p>} />
      <Section title={ja ? "一覧" : "All policies"}>
        <ul className="list-dash">
          {policies.map((p) => (
            <li key={p.id}>
              <Link href={`${localePrefix(locale)}/policies/${p.id}`}>{ja ? p.titleJa : p.title}</Link>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
