import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { locales, type Locale, localePrefix } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { site } from "@/lib/site";
import { offeredLinks, support } from "@/data/support";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(
    locale,
    "/support",
    locale === "ja" ? "P/A Institute を支援する" : "Support P/A Institute",
    "Voluntary support for the open archive and free publication of P/A Institute's research.",
  );
}

const USES: { en: [string, string]; ja: [string, string] }[] = [
  {
    en: ["Independent philosophical research", "Research free of institutional or commercial direction: reading, writing, and the philosophical work behind each paper."],
    ja: ["独立した哲学研究", "制度や商業的な方向づけを受けない研究。文献の調査、執筆、各論文の背後にある哲学的作業。"],
  },
  {
    en: ["Xenoneural research", "Theory and experimental design for testing operational shapes in neurobiophysics, spiking neural networks and heterogeneous substrates."],
    ja: ["ゼノ神経研究", "神経生物物理学・スパイキングニューラルネットワーク・異種物質基盤において作動形状を検証するための理論と実験設計。"],
  },
  {
    en: ["Scientific simulation", "Computing resources for simulations and computational experiments, including reruns and negative results."],
    ja: ["科学シミュレーション", "シミュレーションと計算実験のための計算資源（再実行や否定的結果の検証を含む）。"],
  },
  {
    en: ["Experimental apparatus development", "Design and development of apparatus for future physical experiments. No such experiment has been carried out yet."],
    ja: ["実験装置の開発", "今後の物理実験のための装置の設計・開発。現時点で物理実験は実施していません。"],
  },
  {
    en: ["Open-access publishing", "Publishing papers, PDFs and their versions free of charge to readers, without paywalls, with translation and editing between English and Japanese."],
    ja: ["オープンアクセス出版", "論文・PDF・各版を読者の費用負担なく公開すること。英語・日本語間の翻訳と編集を含みます。"],
  },
  {
    en: ["Archive maintenance", "Keeping P/A Institute and P/A Archive online: storage of papers and original files, permanent URLs and bibliographic records."],
    ja: ["アーカイブの維持", "P/A Institute と P/A Archive の運用。論文と原本ファイルの保存、恒久URL、書誌情報の維持。"],
  },
];

export default async function Support({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  const ja = locale === "ja";
  const k = ja ? "ja" : "en";
  const links = offeredLinks();
  const mail = `mailto:${site.contactEmail}?subject=${encodeURIComponent("Support P/A Institute")}`;
  const button = "inline-block border border-foreground px-5 py-2 text-sm no-underline hover:bg-foreground hover:text-background";

  return (
    <>
      <PageHeader
        eyebrow={ja ? "支援する" : "Support"}
        title="Support P/A Institute"
        lead={
          ja
            ? "P/A Institute の研究と、それを誰でも読めるかたちで公開する基盤は、任意のご支援によって支えられています。"
            : "The research of P/A Institute, and the infrastructure that keeps it openly readable, are supported by voluntary contributions."
        }
      />

      <Section title={ja ? "支援の対象となる活動" : "What support is used for"}>
        <dl className="grid max-w-[72ch] gap-4 sm:grid-cols-2">
          {USES.map((u) => (
            <div key={u.en[0]} className="border-t border-border pt-3">
              <dt className="font-medium">{u[k][0]}</dt>
              <dd className="mt-1 text-sm text-muted">{u[k][1]}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title={ja ? "独立性" : "Independence"}>
        <p className="prose-block">
          {ja
            ? "支援は任意です。P/Aの活動への参加とは別のもので、支援しなくても参加でき、支援によって参加者になることもありません。支援の有無や金額によって、研究の内容や結論、論文を公開するかどうかの判断が左右されることはありません。"
            : "Support is entirely voluntary. It is separate from taking part in P/A: you can join without giving, and giving does not make anyone a participant. Whether or how much anyone contributes has no influence on the content or conclusions of the research, or on decisions about what is published."}
        </p>
      </Section>

      <Section title={ja ? "支援の方法" : "How to support"}>
        {links.any ? (
          <div className="grid max-w-[72ch] gap-6 sm:grid-cols-2">
            {links.oneTime && (
              <div className="border-t border-border pt-3">
                <p className="font-medium">{ja ? "単発の支援" : "One-time support"}</p>
                <p className="mt-1 text-sm text-muted">{links.oneTime.amount[k]}</p>
                <p className="mt-3">
                  <a href={links.oneTime.url} rel="noopener noreferrer" className={button}>{ja ? "単発で支援する ↗" : "Give once ↗"}</a>
                </p>
              </div>
            )}
            {links.monthly && (
              <div className="border-t border-border pt-3">
                <p className="font-medium">{ja ? "毎月の支援" : "Monthly support"}</p>
                <p className="mt-1 text-sm text-muted">{links.monthly.amount[k]}</p>
                <p className="mt-1 text-sm text-muted">{links.monthly.cancellation[k]}</p>
                <p className="mt-3">
                  <a href={links.monthly.url} rel="noopener noreferrer" className={button}>{ja ? "毎月支援する ↗" : "Give monthly ↗"}</a>
                </p>
              </div>
            )}
            <p className="text-xs text-muted sm:col-span-2">
              {ja ? "お支払いは Stripe の決済ページで行われます。本サイトはカード情報を受け取りません。" : "Payment is made on Stripe's checkout page. This site never receives card details."}
              {support.checkoutName ? (ja ? ` 決済画面には、Stripe のアカウント名「${support.checkoutName}」が表示されます。` : ` The checkout page shows the Stripe account name "${support.checkoutName}".`) : ""}
              {support.fees ? ` ${support.fees[k]}` : ""}
            </p>
          </div>
        ) : (
          <p className="prose-block">
            <strong>{ja ? "支援方法は準備中です。" : "Support options are in preparation."}</strong>{" "}
            <span className="text-muted">
              {ja ? "決済の準備が整い次第、このページでご案内します。" : "They will be announced on this page once payment is set up."}
            </span>
          </p>
        )}
      </Section>

      <Section title={ja ? "受取人・お問い合わせ" : "Recipient and contact"}>
        <dl className="max-w-[72ch] space-y-3 text-sm">
          <div>
            <dt className="eyebrow">{ja ? "支援金の受取人" : "Recipient of support"}</dt>
            <dd className="mt-1" lang="en">{support.recipient[k]}</dd>
          </div>
          <div>
            <dt className="eyebrow">{ja ? "お問い合わせ" : "Contact"}</dt>
            <dd className="mt-1">
              <a href={mail} className="mono">{site.contactEmail}</a>
              <span className="block text-muted">
                {ja ? "支援、領収、継続支援の変更・解約に関するお問い合わせもこちらへ。" : "Including questions about receipts, and changing or cancelling monthly support."}
              </span>
            </dd>
          </div>
        </dl>
        <p className="mt-6 text-sm">
          <Link href={`${localePrefix(locale)}/policies`}>{ja ? "運営方針 →" : "Policies →"}</Link>
        </p>
      </Section>
    </>
  );
}
