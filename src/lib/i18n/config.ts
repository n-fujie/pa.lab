/** Interface languages the code knows. Only `locales` are published. */
export type Locale = "en" | "ja";
/** Published languages. Japanese pages were withdrawn on 2026-12-18: /ja/... redirects to the English page. */
export const locales: readonly Locale[] = ["en"];
export const defaultLocale: Locale = "en";

/** English is served at the root (/research); every other language under its own prefix (/ja/research). */
export const localePrefix = (l: Locale) => (l === defaultLocale ? "" : `/${l}`);
/** Site path for a locale. `path` starts with "/" or is empty (home). */
export const localeHref = (l: Locale, path = "") => `${localePrefix(l)}${path}` || "/";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/**
 * Interface strings only. Research content is published in English; Japanese pages show
 * the English original with an explicit notice instead of an unreviewed translation.
 */
const en = {
  siteName: "P/A Institute",
  skip: "Skip to content",
  nav: {
    home: "Home",
    community: "Community",
    join: "Join P/A",
    books: "Books",
    press: "P/A Press",
    experiments: "Experiments",
    systems: "Systems",
    experimentalSystems: "Experimental Systems",
    essays: "Essays",
    about: "About",
    research: "Research",
    technology: "Technology",
    theories: "Theories",
    projects: "Projects",
    laboratory: "Laboratory",
    publications: "Publications",
    researchMap: "Research Map",
    methods: "Methods",
    history: "Research History",
    institute: "Institute",
    contact: "Contact",
    support: "Support",
    review: "Research Review",
    submit: "Submit Your Research",
    editorial: "Editorial",
    policies: "Policies",
  },
  language: "Language",
  untranslated: "",
  sources: "Sources",
  retrieved: "retrieved",
  notClaimed: "Not claimed",
  distinctions: "Distinctions maintained",
  notRecovered: "Source not recovered",
  notRecoveredBody:
    "This topic is named in the site's development directive, but no public source describing it was found during recovery. No content is published until a primary source is supplied.",
  related: "Related research",
  experiments: "Experiments",
  publications: "Publications",
  repository: "Repository",
  status: "Status",
  footerNote: "Philosophical hypotheses, research plans, simulations, implemented systems and empirical results are distinguished on every page.",
  personalSite: "Personal research website",
  archive: "P/A Archive",
} as const;

type Dict = { [K in keyof typeof en]: (typeof en)[K] extends string ? string : { [P in keyof (typeof en)[K]]: string } };

const ja: Dict = {
  siteName: "P/A Institute",
  skip: "本文へ移動",
  nav: {
    home: "ホーム",
    community: "共同体",
    join: "P/Aに参加",
    books: "書籍",
    press: "P/A Press",
    experiments: "実験",
    systems: "システム",
    experimentalSystems: "実験システム",
    essays: "エッセイ",
    about: "概要",
    research: "研究",
    technology: "技術",
    theories: "理論",
    projects: "プロジェクト",
    laboratory: "実験環境",
    publications: "出版物",
    researchMap: "研究マップ",
    methods: "方法",
    history: "研究履歴",
    institute: "研究所について",
    contact: "連絡先",
    support: "支援する",
    review: "研究審査",
    submit: "研究を投稿",
    editorial: "編集",
    policies: "方針",
  },
  language: "言語",
  untranslated: "研究本文と論文題名は英語原文で表示しています（未翻訳）。",
  sources: "出典",
  retrieved: "取得日",
  notClaimed: "主張しないこと",
  distinctions: "保持される区別",
  notRecovered: "一次資料未回収",
  notRecoveredBody:
    "この項目はサイト開発指示書で言及されていますが、回収時に内容を記述した公開資料を確認できませんでした。一次資料が提供されるまで内容は掲載しません。",
  related: "関連研究",
  experiments: "実験",
  publications: "出版物",
  repository: "リポジトリ",
  status: "状態",
  footerNote: "各ページで、哲学的仮説・研究計画・シミュレーション・実装済みシステム・実証結果を区別しています。",
  personalSite: "個人研究サイト",
  archive: "P/A Archive",
};

const dictionaries: Record<Locale, Dict> = { en, ja };

export function getDictionary(locale: Locale): Dict {
  return dictionaries[locale];
}

export type Dictionary = Dict;
