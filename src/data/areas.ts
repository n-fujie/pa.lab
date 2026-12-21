import classification from "@/data/catalog/classification.json";
import type { ProgrammeId } from "@/lib/catalog";

/**
 * The six research areas used as general entry points to the institute's work, and the research
 * type of each work. Both are read from the work's content (scripts/classify.mjs, with corrections in
 * src/data/catalog/classification-overrides.json); they are an index aid, not the author's own classification.
 * The nine research programmes (data/programmes.ts) remain the detailed structure behind them.
 */
export type AreaId =
  | "ai-autonomous-science"
  | "technology-engineering"
  | "neurotechnology-embodied-control"
  | "philosophy-scientific-method"
  | "consciousness-intelligence"
  | "political-economy-society";

export type Area = {
  id: AreaId;
  title: string;
  titleJa: string;
  summary: { en: string; ja: string };
  /** Plain-language search terms that lead to this area. */
  terms: string[];
  /** Research programmes whose work falls mostly in this area. */
  programmes: ProgrammeId[];
};

export const areas: Area[] = [
  {
    id: "ai-autonomous-science",
    title: "Artificial Intelligence & Autonomous Science",
    titleJa: "人工知能と自律科学",
    summary: {
      en: "What AI systems can and cannot do as scientific agents: machine-run observation and theory change, autonomous physics, world models, and science that no longer passes through human concepts (xenoscience).",
      ja: "科学の担い手としてのAIに何ができ、何ができないのか。機械による観測と理論の改訂、自律的な物理学、世界モデル、人間の概念を経由しない科学（ゼノサイエンス）を扱う。",
    },
    terms: ["artificial intelligence", "autonomous science", "AI for science", "world models", "xenoscience"],
    programmes: ["xenoscience", "alien-realism"],
  },
  {
    id: "technology-engineering",
    title: "Technology & Engineering",
    titleJa: "テクノロジーと工学",
    summary: {
      en: "Systems the institute builds or designs: simulators, research runtimes, sensing and computing architectures, and apps — with implemented systems kept apart from designs that have not been built.",
      ja: "研究所が開発・設計するシステム。シミュレーター、研究用ランタイム、センシングと計算のアーキテクチャ、アプリなど。実装済みのものと、まだ作られていない設計とを区別して示す。",
    },
    terms: ["computational research", "simulation", "software", "sensing systems", "engineering"],
    programmes: ["xenoscience", "embodied-intelligence"],
  },
  {
    id: "neurotechnology-embodied-control",
    title: "Neurotechnology & Embodied Control",
    titleJa: "ニューロテクノロジーと身体制御",
    summary: {
      en: "Spiking neural networks, neuromorphic and xenoneural engineering, sensorimotor plasticity, and bodily practice as a way of changing how a body controls itself.",
      ja: "スパイキングニューラルネットワーク、ニューロモルフィック工学とゼノ神経工学、感覚運動の可塑性、そして身体が自らを制御する仕方を変える身体実践を扱う。",
    },
    terms: ["neurotechnology", "spiking neural networks", "neuromorphic", "embodied cognition", "transhumanism"],
    programmes: ["embodied-intelligence", "operational-nihilism", "transhumanism-posthumanism"],
  },
  {
    id: "philosophy-scientific-method",
    title: "Philosophy & Scientific Method",
    titleJa: "哲学と科学方法論",
    summary: {
      en: "Realism, ontology and the philosophy of science: what an observation, a law or a theory commits us to, and how to tell real differences from artefacts of description.",
      ja: "実在論・存在論・科学哲学。観測・法則・理論が何を前提にしているのか、そして実在する差異を記述上の産物からどう区別するのかを問う。",
    },
    terms: ["philosophy", "philosophy of science", "scientific method", "realism", "ontology"],
    programmes: ["operational-shape-realism", "transcendental-dissolution"],
  },
  {
    id: "consciousness-intelligence",
    title: "Consciousness & Intelligence",
    titleJa: "意識と知性",
    summary: {
      en: "Consciousness, mind, reason and intelligence in humans, machines and other systems, and what changes when these categories are taken apart rather than assumed.",
      ja: "人間・機械・その他のシステムにおける意識、心、理性、知性。これらの区分を前提にせず分解したときに何が変わるのかを扱う。",
    },
    terms: ["consciousness", "intelligence", "philosophy of mind", "AI consciousness", "rationality"],
    programmes: ["ethics-intelligence", "transcendental-dissolution"],
  },
  {
    id: "political-economy-society",
    title: "Political Economy & Technological Society",
    titleJa: "政治経済と技術社会",
    summary: {
      en: "Capital, labour and institutions under AI: credit scoring, automation and unemployment, data labour, surveillance, and the conditions under which collective intervention remains possible.",
      ja: "AIのもとでの資本・労働・制度。信用スコアリング、自動化と失業、データ労働、監視、そして集団的な介入が可能であり続ける条件を扱う。",
    },
    terms: ["political economy", "AI and labour", "Marx", "credit scoring", "technology and society"],
    programmes: ["marxian-political-economy", "ethics-intelligence"],
  },
];

export const areaById = new Map(areas.map((a) => [a.id, a]));

export type ResearchType = "theoretical-paper" | "hypothesis-proposal" | "simulation-study" | "technology-concept" | "implemented-system";

export const RESEARCH_TYPE: Record<ResearchType, { en: string; ja: string; note: { en: string; ja: string } }> = {
  "theoretical-paper": { en: "Theoretical paper", ja: "理論論文", note: { en: "A philosophical or theoretical argument.", ja: "哲学的・理論的な論証。" } },
  "hypothesis-proposal": { en: "Hypothesis / research proposal", ja: "仮説・研究計画", note: { en: "States testable hypotheses, a protocol or a research programme; not a report of results.", ja: "検証可能な仮説・手順・研究計画を示すもの。結果の報告ではない。" } },
  "simulation-study": { en: "Simulation / computational study", ja: "シミュレーション・計算研究", note: { en: "Reports computational runs or simulated experiments, not physical experiments.", ja: "計算機上の実行・模擬実験の報告。物理的な実験ではない。" } },
  "technology-concept": { en: "Technology concept (not built)", ja: "技術構想（未実装）", note: { en: "An architecture or system design; it has not been built.", ja: "アーキテクチャやシステムの設計。まだ実装されていない。" } },
  "implemented-system": { en: "Implemented system", ja: "実装済みシステム", note: { en: "Describes software or hardware that exists and runs.", ja: "実在し動作するソフトウェア・ハードウェアの記述。" } },
};

export type ClassificationBasis = "full-text" | "abstract" | "title";
type Entry = { areas: AreaId[]; type: ResearchType; basis: ClassificationBasis; reviewed?: string };
const entries = (classification as unknown as { records: Record<string, Entry> }).records;

export const BASIS_LABEL: Record<ClassificationBasis, { en: string; ja: string }> = {
  "full-text": { en: "classified from the full text", ja: "本文から分類" },
  abstract: { en: "classified from the abstract", ja: "要旨から分類" },
  title: { en: "provisional: classified from the title only (no abstract or full text on record)", ja: "暫定：題名のみから分類（要旨・本文の記録なし）" },
};

export const classificationOf = (id: string): Entry | null => entries[id] ?? null;
export const areasOf = (id: string): AreaId[] => entries[id]?.areas ?? [];
export const typeOf = (id: string): ResearchType => entries[id]?.type ?? "theoretical-paper";
