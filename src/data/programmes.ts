import type { ProgrammeId } from "@/lib/catalog";

export type Programme = {
  id: ProgrammeId;
  title: string;
  titleJa: string;
  /** One-paragraph statement of the area (author's directive of 5 December 2026), English and Japanese. */
  summary: { en: string; ja: string };
  /** Scope as stated by the author. Empty when no scope statement has been supplied. */
  scope: string[];
  /** Where the scope statement comes from. */
  scopeSource: string | null;
  /** Distinctions the author asked to be kept explicit. */
  distinctions?: string[];
  /** Traditional fields this area is connected to (political philosophy, philosophy of science, epistemology, ethics, ...). */
  connections: { en: string; ja: string }[];
  /** Research records on this site (programmes, concepts, systems) that belong to this programme. */
  relatedNodes: string[];
  /** Public tools for this area (ids in laboratory deployments). */
  tools?: string[];
};

const brief = "Author's site brief, 1 December 2026";
const brief5 = "Author's directive, 5 December 2026";

const F = {
  pos: { en: "Philosophy of science", ja: "科学哲学" },
  epi: { en: "Epistemology", ja: "認識論" },
  pol: { en: "Political philosophy", ja: "政治哲学" },
  eth: { en: "Ethics", ja: "倫理学" },
  mind: { en: "Philosophy of mind", ja: "心の哲学" },
  meta: { en: "Metaphysics and ontology", ja: "形而上学・存在論" },
  pe: { en: "Political economy", ja: "政治経済学" },
  law: { en: "Philosophy of law", ja: "法哲学" },
  neuro: { en: "Neurobiophysics", ja: "神経生物物理学" },
  eng: { en: "Neuromorphic engineering", ja: "ニューロモルフィック工学" },
  math: { en: "Philosophy of mathematics", ja: "数学の哲学" },
  qm: { en: "Philosophy of physics", ja: "物理学の哲学" },
};

/**
 * The nine research areas of P/A Institute (author's directive, 5 December 2026), centred on transhumanism and
 * xenoneural research. Interconnected areas — not a closed philosophical system and not a developmental hierarchy.
 * Ids are kept from the earlier programme list so that existing URLs stay stable.
 */
export const programmes: Programme[] = [
  {
    id: "transhumanism-posthumanism",
    title: "Transhumanism and Heterogeneous Embodiment",
    titleJa: "トランスヒューマニズムと異種身体化",
    summary: {
      en: "How bodies are transformed, extended, subtracted from and redesigned, and under which material and institutional conditions such transformations remain reversible, available, or valuable.",
      ja: "身体がどのように変容・拡張・減算・再設計されるのか、そしてその変容がどの物質的・制度的条件のもとで可逆的・利用可能・価値あるものであり続けるのかを研究する。",
    },
    scope: [
      "Heterogeneous embodiment",
      "Reversible and irreversible bodily transformations",
      "Successor bodies and the inheritance of criteria for improvement",
      "Asian Transhumanism",
      "Industrial anatomy",
      "Technological dependence",
      "The material conditions of effective freedom",
      "The transformation of collective agency",
    ],
    scopeSource: `${brief}; ${brief5}`,
    connections: [F.eth, F.pol, F.mind],
    relatedNodes: ["ext-roden", "xenobody", "xeno-14"],
  },
  {
    id: "embodied-intelligence",
    title: "Xenoneural Research and Neurobiophysics",
    titleJa: "ゼノ神経研究と神経生物物理学",
    summary: {
      en: "The implementation and test of Operational-Shape Realism, Operational Nihilism, Alien Sensor Realism and Xenoscience in neurobiophysics, spiking neural networks, neuromorphic engineering and heterogeneous material substrates. It is not a new standalone system.",
      ja: "作動形状実在論・作動的ニヒリズム・異星センサー実在論・ゼノサイエンスを、神経生物物理学、スパイキングニューラルネットワーク、ニューロモルフィック工学、異種物質基盤において実装し検証する研究。新たな独立体系ではない。",
    },
    scope: [
      "Xenoneural Engineering",
      "Neural operational shapes: formation, retention, transformation, expiration and reconstruction",
      "Embodied Spiking Neural Networks",
      "Membrane conductance and synaptic subtraction",
      "Neuromorphic iontronics and biohybrid systems",
      "Heterogeneous sensory discrimination",
      "Physical AI and sensorimotor learning",
    ],
    scopeSource: `${brief}; ${brief5}`,
    distinctions: [
      "Theoretical propositions, executed computational experiments, simulation results, implemented software, hardware designs, future physical experiments, and collaboration or product plans are listed separately. Work that has not been carried out is not presented as done.",
    ],
    connections: [F.neuro, F.eng, F.pos, F.mind],
    relatedNodes: ["philosophical-ai", "zoitpcs", "body-without-commands", "xenosnn"],
  },
  {
    id: "operational-shape-realism",
    title: "Operational-Shape Realism",
    titleJa: "作動形状実在論",
    summary: {
      en: "A realism about multiscale operational shapes: how operations emerge, are retained, transform and expire across physical, biological, computational and institutional configurations, without closure into a final ontology.",
      ja: "多スケールの作動形状についての実在論。物理的・生物的・計算的・制度的配置にわたって作動がどのように発生・保持・変容・消滅するかを、最終的な存在論へ閉じることなく研究する。",
    },
    scope: ["Multiscale operational shapes", "Heterogeneous material relations", "Operational transitions", "Retention", "Extinction", "Non-Closure Realism"],
    scopeSource: brief,
    connections: [F.meta, F.pos, F.epi],
    relatedNodes: ["osr", "non-closure", "tosm"],
  },
  {
    id: "operational-nihilism",
    title: "Operational Nihilism and Subtractive Bodily Practice",
    titleJa: "作動的ニヒリズムと減算的身体実践",
    summary: {
      en: "The Non-Guaranteed Life and subtractive bodily practice: what remains, ceases or is generated when operations are withdrawn from a body, and under which conditions such practices remain available or become invalid.",
      ja: "保証されない生と減算的身体実践。身体から作動を取り去るとき何が残り、何が止み、何が生じるのか、そしてその実践がどの条件で利用可能であり続け、あるいは無効になるのかを研究する。",
    },
    scope: [
      "The Non-Guaranteed Life",
      "Subtractive bodily practice",
      "Non-teleological transformation",
      "Laoist operational shapes",
      "The ten current bodily practices (ON10)",
      "XenoBody-14",
      "The material and institutional conditions under which these practices remain available or become invalidated",
    ],
    scopeSource: brief,
    tools: ["on14"],
    distinctions: ["Philosophical proposals, bodily-practice instructions, and empirically supported physiological claims are distinguished. No physiological claim on this site is presented as empirically supported unless a source is cited for it."],
    connections: [F.eth, F.mind, F.epi],
    relatedNodes: ["nihilistic-operationalism", "xenobody", "xeno-14"],
  },
  {
    id: "alien-realism",
    title: "Alien Sensor Realism",
    titleJa: "異星センサー実在論",
    summary: {
      en: "How observational discriminators fix what can be detected, formulated and questioned, and how heterogeneous sensors and bodies could transform the distinctions, problems and domains available to inquiry.",
      ja: "観測の弁別器が、検出・定式化・問いの可能な範囲をどのように定めるのか、そして異種のセンサーや身体が探究に利用可能な区別・問題・領域をどのように変えうるのかを研究する。",
    },
    scope: [
      "Observational discriminators",
      "Heterogeneous sensors and bodies",
      "Unsolved, unformulated and unformulable problems",
      "The material genesis of unknown philosophical domains",
      "Numerical exteriority and nonhuman forms of discrimination",
    ],
    scopeSource: `${brief5}; terms from the author's papers in this area`,
    connections: [F.epi, F.pos, F.math],
    relatedNodes: [],
  },
  {
    id: "xenoscience",
    title: "Xenoscience and Autonomous Scientific Inquiry",
    titleJa: "ゼノサイエンスと自律的科学探究",
    summary: {
      en: "Scientific operations beyond inherited epistemic architectures: automated and autonomous science, heterogeneous scientific operations, and the observational and computational infrastructure (Total Observation, the Ziran System) through which they are tested.",
      ja: "継承された認識論的構造を超える科学的作動。自動化・自律化された科学、異種的な科学的作動、それを検証する観測・計算基盤（全観測、Ziran System）を研究する。",
    },
    scope: [
      "Automated Physics",
      "Heterogeneous scientific operations",
      "Alien sensor systems",
      "Observational discrimination",
      "Scientific autonomy",
      "The absence of universal governing laws, as a philosophical hypothesis",
      "The revisability of scientific configurations",
      "Total Observation: multiscale observation, address domains, acquisition, recording, retention, replay, intervention",
      "Ziran System, Xeno Ziran Simulator and computational research infrastructure",
      "Experimental reproducibility",
    ],
    scopeSource: `${brief} (including the scope of the former Total Observation and Ziran System programme)`,
    distinctions: ["The unrestricted ambition of Total Observation is distinct from technically achievable, finite observational coverage."],
    connections: [F.pos, F.epi, F.qm],
    relatedNodes: ["xenoscience", "anescire", "hrgi", "cicgi", "stellarization", "ziran-system", "xz-simulator", "xz-runtime", "tii", "xb-tro", "autonomous-rd"],
  },
  {
    id: "transcendental-dissolution",
    title: "Transcendental Dissolution",
    titleJa: "超越論的解体",
    summary: {
      en: "The dissolution and transformation of self-boundaries and of the observer, distinguished from the operations through which such dissolution is recognized, justified or valued as knowledge or transcendence.",
      ja: "自己境界と観測者の解体・変容を、その解体が知識や超越として認識・正当化・評価される作動から区別して研究する。",
    },
    scope: [
      "Ontological dissolution and material transcendental dissolution",
      "Self-boundary dissolution and the Myth of the Given",
      "The dissolution and transformation of the observer",
      "Cartesian radical doubt and neurobiophysical subtraction",
      "The Transcendental Clues series",
    ],
    scopeSource: `${brief5}; terms from the author's papers in this area`,
    connections: [F.epi, F.mind, F.qm],
    relatedNodes: [],
  },
  {
    id: "marxian-political-economy",
    title: "Political Economy and Collective Intervention",
    titleJa: "政治経済学と集団的介入",
    summary: {
      en: "The political economy of technological transformation, and institutional designs through which affected people can contest, intervene in and change the rules of AI scoring and other technical authorities.",
      ja: "技術的変容の政治経済学と、影響を受ける人々がAIスコアリングなどの技術的権威に異議を申し立て、介入し、そのルールを変えるための制度設計を研究する。",
    },
    scope: [
      "Capital accumulation",
      "AI credit scoring",
      "Credit Score Communism System (CSCS): collective intervention in AI scoring",
      "Intellectual labour and data workers",
      "Bodily augmentation",
      "Institutional authority and contestability",
      "Technological reproduction",
      "Non-teleological institutional design",
    ],
    scopeSource: `${brief}; ${brief5}`,
    connections: [F.pol, F.pe, F.law],
    relatedNodes: ["audit-philosophy"],
  },
  {
    id: "ethics-intelligence",
    title: "Ethics and the Transformation of Intelligence",
    titleJa: "倫理と知性の変容",
    summary: {
      en: "What changes in ethical and normative participation when intelligence, rationality and the bodies that bear them are transformed: criteria of improvement, routes of refusal, human dignity, and the limits of attributing knowledge or consciousness to artificial systems.",
      ja: "知性・合理性とそれを担う身体が変容するとき、倫理的・規範的参加の何が変わるのか。改良の基準、拒否の経路、人間の尊厳、人工システムへの知識や意識の帰属の限界を研究する。",
    },
    scope: [
      "Criteria for improvement and their inheritance",
      "Routes of refusal and ethical synchronization",
      "Human dignity under technological acceleration",
      "Finite artificial cognition and institutional audit",
      "The limits of attributing knowledge or consciousness to artificial systems",
    ],
    scopeSource: `${brief5}; terms from the author's papers in this area`,
    connections: [F.eth, F.pol, F.mind],
    relatedNodes: ["post-brassier", "xenoantiphilosophy", "ext-pittsburgh", "ext-hegel", "ext-simondon"],
  },
];

export const programmeById = new Map(programmes.map((p) => [p.id, p]));

/** Programme ids used before, mapped to their current area (their URLs redirect there). */
export const formerProgrammeIds: Record<string, ProgrammeId> = {
  xenophysics: "xenoscience",
  "research-engineering": "xenoscience",
  "philosophical-research": "xenoscience",
  "total-observation-ziran": "xenoscience",
  "philosophy-of-science": "xenoscience",
};

/**
 * Traditional fields kept explicit (author's directive, 5 December 2026): each is listed with the areas
 * through which P/A's research connects to it.
 */
export const traditionalFields: { en: string; ja: string; areas: ProgrammeId[] }[] = [
  { en: "Political philosophy", ja: "政治哲学", areas: ["marxian-political-economy", "ethics-intelligence", "transhumanism-posthumanism"] },
  { en: "Philosophy of science", ja: "科学哲学", areas: ["xenoscience", "operational-shape-realism", "embodied-intelligence", "alien-realism"] },
  { en: "Epistemology", ja: "認識論", areas: ["alien-realism", "transcendental-dissolution", "xenoscience", "operational-shape-realism"] },
  { en: "Ethics", ja: "倫理学", areas: ["ethics-intelligence", "transhumanism-posthumanism", "operational-nihilism"] },
];

export const identity = {
  name: "P/A Institute",
  /** What P/A stands for (author's directive, 26 December 2026). */
  expansion: "Praxis / Agency",
  tagline: "AI, Technology & Philosophy Lab",
  taglineJa: "AI・テクノロジー・哲学ラボ",
  theme: "Independent research lab",
  themeJa: "独立研究所",
  description: [
    "A community for research, education, engineering, bodily practice and organizational experiment.",
    "An independent research lab exploring artificial intelligence, emerging technologies, human transformation, and the future of scientific inquiry.",
    "We develop philosophical theories, computational systems, experimental methodologies, and critical investigations into the technological transformation of civilization.",
  ],
  descriptionJa: [
    "研究、教育、技術開発、身体実践、組織実験を行う共同体です。",
    "人工知能、新興技術、人間の変容、そして科学的探究の未来を研究する独立研究所です。",
    "哲学理論、計算システム、実験方法論を開発し、文明の技術的変容を批判的に研究しています。",
  ],
  founderRole: "Founder · Researcher · Developer · Theorist",
  founderRoleJa: "創設者・研究者・開発者・理論家",
  person: "Naoto Fujie",
  role: "Researcher · Developer · Theorist",
  /** Former identity text, kept for the About page. */
  formerName: "p/A — Philosophical AI",
  formerTagline: "Independent Research in Philosophy, Science, and Technology",
};

/**
 * Division of roles (author's directive, 5 December 2026). This states subject matter only: no legal,
 * organisational, funding, licensing or collaboration relationship between the two is asserted.
 */
export const roleSeparation = {
  pa: {
    en: "P/A Institute: theory, philosophy of science, propositions, experimental design, ethics, and heterogeneous embodiment.",
    ja: "P/A Institute：理論、科学哲学、命題、実験設計、倫理、異種身体化。",
  },
  fujieDenko: {
    en: "Fujie Denko: Engineering Implementation and Product Development, including Xenoneural Engineering and hardware manufacturing.",
    ja: "Fujie Denko：Engineering Implementation and Product Development（工学的実装と製品開発。ゼノ神経工学とハードウェア製造を含む）。",
  },
  note: {
    en: "This is a division of subject matter. No legal, organisational, funding, licensing or collaboration relationship between P/A Institute and Fujie Denko is stated here.",
    ja: "これは研究・事業の対象領域の区分です。P/A Institute と Fujie Denko の間の法的・組織的・資金的・ライセンス・共同研究の関係については、ここでは何も表明していません。",
  },
};

/** Essay titles listed on platodesignlab.com. Their texts are not published on this site. */
export const historicalEssays = [
  "AI Scoring Society Is Not the End of Freedom",
  "Evaluation Is Not the Problem, Direction Is",
  "Why Audit Philosophy Is Needed",
  "Kant, Hegel, and AI Society",
  "The Body as a Site of Philosophical Audit",
  "Education and the Generation of Belief-Language",
];
