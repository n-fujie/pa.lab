/**
 * Institute policies, English and Japanese. Provisional wording until formally
 * adopted. Statements of fact describe what the Institute and this site
 * actually do today; nothing here claims a membership, agreement, review
 * process or guarantee that does not exist.
 */
export type Policy = { id: string; title: string; titleJa: string; body: string[]; bodyJa: string[] };

export const policies: Policy[] = [
  {
    id: "publication",
    title: "Publication",
    titleJa: "出版",
    body: [
      "The works listed on this site are written and published by P/A Institute. They are deposited in public repositories, mainly Zenodo, and some are also listed on PhilPapers or PhilArchive. Books are published through Amazon KDP.",
      "Each publication page links to the deposited record, which holds the authoritative file, version and license.",
      "A new version of a work is published as a new deposit or version; earlier versions remain available where the repository keeps them.",
    ],
    bodyJa: [
      "本サイトに掲載している作品は、P/A Instituteが執筆・公開したものです。主にZenodoなどの公開リポジトリに登録しており、一部はPhilPapersやPhilArchiveにも掲載しています。書籍はAmazon KDPで刊行しています。",
      "各出版物のページには登録先の記録へのリンクがあり、正式なファイル、版、ライセンスはその記録に従います。",
      "作品の新しい版は新たな登録または版として公開します。以前の版は、リポジトリが保持する限り引き続き閲覧できます。",
    ],
  },
  {
    id: "peer-review",
    title: "Peer Review",
    titleJa: "査読",
    body: [
      "Works published by the Institute are not peer reviewed by the Institute, and are not presented as peer reviewed unless a journal or other venue has reviewed them; in that case the venue is named.",
      "Criticism of any work is welcome through the contact page and may lead to a correction or a new version.",
    ],
    bodyJa: [
      "研究所が公開する作品は、研究所による査読を経ていません。学術誌などの媒体で査読を受けた場合を除き、査読済みとして表示しません。その場合は媒体名を明記します。",
      "作品への批判はお問い合わせページから歓迎します。訂正や新しい版につながることがあります。",
    ],
  },
  {
    id: "research-integrity",
    title: "Research Integrity",
    titleJa: "研究公正",
    body: [
      "The Institute does not fabricate or falsify data, sources or results, and cites the work it draws on.",
      "Claims about affiliations, degrees, appointments, awards or memberships are made only where they can be verified.",
      "Reports of possible misconduct are investigated and the outcome is recorded with the work concerned.",
    ],
    bodyJa: [
      "研究所は、データ、出典、結果を捏造・改ざんせず、依拠した研究を引用します。",
      "所属、学位、役職、受賞、会員資格については、検証可能な場合にのみ記載します。",
      "不正の可能性に関する報告は調査し、その結果を該当する作品とともに記録します。",
    ],
  },
  {
    id: "corrections",
    title: "Corrections and Retractions",
    titleJa: "訂正と撤回",
    body: [
      "Errors are corrected by publishing a corrected version and noting what changed. Earlier versions are not silently replaced.",
      "A work whose conclusions are shown to be unreliable is marked as retracted, with the reason and the date. It is not deleted from this site.",
    ],
    bodyJa: [
      "誤りは訂正版を公開し、変更点を明記して訂正します。以前の版を黙って差し替えることはしません。",
      "結論の信頼性が失われたことが明らかな作品は、理由と日付を付して撤回と表示します。本サイトから削除はしません。",
    ],
  },
  {
    id: "copyright",
    title: "Copyright and Licensing",
    titleJa: "著作権とライセンス",
    body: [
      "Copyright remains with the authors. Each work is released under the license recorded on its deposit (for example CC BY 4.0), and that license governs reuse.",
      "Books published through Amazon KDP are sold under their distribution terms and are not openly licensed unless stated.",
    ],
    bodyJa: [
      "著作権は著者に帰属します。各作品は登録先に記録されたライセンス（例：CC BY 4.0）で公開され、再利用はそのライセンスに従います。",
      "Amazon KDPで刊行した書籍は、その配信条件のもとで販売しており、特に記載がない限りオープンライセンスではありません。",
    ],
  },
  {
    id: "identifiers",
    title: "Persistent Identifiers",
    titleJa: "永続識別子",
    body: [
      "DOIs shown on this site were issued by the repository where the work is deposited, mainly Zenodo. The Institute does not replace them with DOIs of its own.",
      "P/A Institute is not a member of a DOI registration agency and does not issue DOIs.",
      "Authorship is linked to the founder's ORCID iD (0009-0003-0435-181X).",
    ],
    bodyJa: [
      "本サイトに表示するDOIは、作品の登録先（主にZenodo）が発行したものです。研究所がそれを独自のDOIで置き換えることはありません。",
      "P/A InstituteはDOI登録機関の会員ではなく、DOIを発行しません。",
      "著者情報は代表者のORCID iD（0009-0003-0435-181X）に紐づけています。",
    ],
  },
  {
    id: "open-access",
    title: "Open Access",
    titleJa: "オープンアクセス",
    body: [
      "Deposited works can be read and downloaded free of charge, without an account. This site charges nothing and requires no registration.",
      "Citation metadata (BibTeX, RIS and embedded citation tags) is provided for every publication page.",
    ],
    bodyJa: [
      "登録された作品は、アカウント不要・無料で閲覧・ダウンロードできます。本サイトは料金を取らず、登録も必要ありません。",
      "すべての出版物ページで引用メタデータ（BibTeX、RIS、埋め込みの引用タグ）を提供しています。",
    ],
  },
  {
    id: "preservation",
    title: "Preservation",
    titleJa: "保存",
    body: [
      "The files of deposited works are held by the repositories they are deposited in, mainly Zenodo, and their preservation follows those repositories' policies.",
      "The Institute has no separate agreement with a digital preservation service and makes no preservation guarantee of its own.",
    ],
    bodyJa: [
      "登録された作品のファイルは登録先のリポジトリ（主にZenodo）が保持しており、その保存は各リポジトリの方針に従います。",
      "研究所は、デジタル保存サービスとの独自の契約を結んでおらず、独自の保存保証も行いません。",
    ],
  },
  {
    id: "ai-use",
    title: "Use of AI Tools",
    titleJa: "AIツールの利用",
    body: [
      "The authors are responsible for the whole content of each work. AI tools are not listed as authors.",
      "AI tools are not used to invent sources, data, DOIs, affiliations or results.",
    ],
    bodyJa: [
      "各作品の内容全体について責任を負うのは著者です。AIツールを著者として記載しません。",
      "出典、データ、DOI、所属、研究成果をAIツールで作り出すことはしません。",
    ],
  },
  {
    id: "conflicts-of-interest",
    title: "Conflicts of Interest and Funding",
    titleJa: "利益相反と資金",
    body: [
      "The Institute's research is self-directed and self-funded. Any outside funding or relationship relevant to a work will be stated in that work.",
    ],
    bodyJa: [
      "研究所の研究は自主的に行い、自己資金で運営しています。作品に関係する外部資金や利害関係がある場合は、その作品中に明記します。",
    ],
  },
  {
    id: "complaints",
    title: "Criticism, Complaints and Appeals",
    titleJa: "批判・苦情・異議申し立て",
    body: [
      "Criticism, corrections and complaints about any work or about this site can be sent through the contact page.",
      "Each message is considered, and any resulting change is recorded under the corrections policy.",
    ],
    bodyJa: [
      "作品や本サイトへの批判、訂正、苦情は、お問い合わせページからお送りください。",
      "いただいた内容は検討し、変更を行った場合は訂正方針に従って記録します。",
    ],
  },
  {
    id: "submissions",
    title: "External Submissions",
    titleJa: "外部からの投稿",
    body: [
      "The Institute publishes its own work and does not currently accept submissions from external authors.",
      "Works by other authors are never presented as the Institute's or its founder's work.",
    ],
    bodyJa: [
      "研究所は自らの研究成果を公開しており、現在、外部著者からの投稿は受け付けていません。",
      "他の著者の作品を、研究所またはその代表者の業績として表示することはありません。",
    ],
  },
];

export const policyById = Object.fromEntries(policies.map((p) => [p.id, p]));
