import Link from "next/link";
import { PageHeader, Section } from "@/components/ui";
import { PressNav, tr } from "@/components/press";
import { localePrefix, type Locale } from "@/lib/i18n/config";
import { pageMetadata } from "@/lib/metadata";
import { press } from "@/lib/press";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return pageMetadata(locale, "/press/submissions", "Submissions — P/A Press", "How external researchers can propose a work for publication by P/A Press. Inquiries via DM.");
}

const CHECKS: [string, string, string, string][] = [
  ["Authorship", "著者性", "Who wrote the work, and that the submitting person is its author or acts for all authors.", "誰が執筆したか、依頼者が著者本人または全著者の代理であること。"],
  ["Permission to publish", "出版許諾", "That the authors may grant P/A Press a non-exclusive licence to publish (and are not bound by an exclusive contract elsewhere).", "著者がP/A Pressに非独占的な出版許諾を与えられること（他所との独占契約がないこと）。"],
  ["Third-party rights", "第三者著作権", "Quotations, translations, figures, photographs, data and code by others: their source and the basis for using them. Attribution alone is not treated as permission.", "他者の引用・翻訳・図版・写真・データ・コードの出典と利用根拠。出典表示だけを許諾とはみなしません。"],
  ["Conflicts of interest", "利益相反", "Funding, affiliations and any interest in the outcome.", "資金・所属・結果への利害関係。"],
  ["Research integrity", "研究上の問題", "Data and method availability, prior publication of the same work, and any known errors.", "データと方法の公開可能性、同一著作の既発表の有無、既知の誤り。"],
  ["Use of AI", "AIの利用", "Which parts were generated or assisted by AI tools, stated plainly.", "AIツールが生成・補助した部分の明示。"],
];

export default async function Submissions({ params }: { params: Promise<{ locale: string }> }) {
  const locale = (await params).locale as Locale;
  return (
    <>
      <PageHeader
        eyebrow="P/A Press"
        title={tr(locale, "Submissions", "出版依頼")}
        lead={tr(locale, "P/A Press considers works by external researchers. For now, publishing inquiries are taken by direct message; there is no submission system, registration or fee.", "P/A Pressは外部研究者の著作の出版を検討します。当面、出版依頼はDMで受け付けます。投稿システム・利用者登録・料金はありません。")}
      >
        <PressNav locale={locale} current="/submissions" />
      </PageHeader>
      <Section title={tr(locale, "How to inquire", "依頼の方法")}>
        <p className="max-w-[72ch] text-sm">{press.contact.note}</p>
        <ul className="list-dash mt-3 text-sm">
          {press.contact.channels.map((c) => <li key={c.url}><a href={c.url} rel="noopener noreferrer">{c.label}</a></li>)}
        </ul>
        <p className="mt-3 max-w-[72ch] text-sm text-muted">{tr(locale, "Send the title, the authors, a short abstract and a link to the manuscript (PDF). Do not send files containing personal data of others.", "題名・著者・短い要旨・原稿（PDF）へのリンクをお送りください。他者の個人情報を含むファイルは送らないでください。")}</p>
      </Section>
      <Section title={tr(locale, "What is checked before publication", "出版前に確認すること")}>
        <dl className="grid max-w-[860px] gap-y-3 text-sm sm:grid-cols-[200px_minmax(0,1fr)]">
          {CHECKS.map(([en, ja, den, dja]) => (
            <div key={en} className="contents">
              <dt className="mono text-xs text-muted">{tr(locale, en, ja)}</dt>
              <dd className="mb-2 sm:mb-0">{tr(locale, den, dja)}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title={tr(locale, "Internal audit is not peer review", "内部監査と査読の区別")}>
        <p className="max-w-[72ch] text-sm">
          {tr(
            locale,
            "Every work passes P/A Press's internal publication audit (see the Editorial Policy). That audit checks rights, integrity and coherence; it is not independent peer review. A work is described as peer reviewed only when reviewers independent of the author and of P/A Press have reviewed it, and the review is recorded.",
            "すべての著作はP/A Pressの内部出版監査（出版方針参照）を経ます。これは権利・整合性・一貫性の確認であり、独立した査読ではありません。著者およびP/A Pressから独立した査読者が審査し、その記録がある場合に限り「査読済み」と表示します。",
          )}
        </p>
        <p className="mt-3 text-sm">
          <Link href={`${localePrefix(locale)}/review/submit`}>{tr(locale, "Research Review (a separate service: audits of existing work)", "Research Review（既存研究の監査。別のサービス）")}</Link>
        </p>
      </Section>
    </>
  );
}
