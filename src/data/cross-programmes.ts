import type { ProgrammeId } from "@/lib/catalog";
import { hyperagency } from "@/data/hyperagency";

/**
 * Cross-disciplinary research programmes: programmes that run across several of the nine research areas
 * instead of being a tenth area. Statements below are the author's own wording (directive of 8 December 2026).
 * Connections record what kind of relation the author states; they are not demonstrated causal relations.
 */

const directive = "Author's directive, 8 December 2026";

export type ConnectionType =
  | "theoretical-connection"
  | "methodological-foundation"
  | "political-economic-application"
  | "mathematical-formalization"
  | "experimental-research"
  | "institutional-design"
  | "hypothetical-connection";

export const connectionTypeLabel: Record<ConnectionType, string> = {
  "theoretical-connection": "Theoretical Connection",
  "methodological-foundation": "Methodological Foundation",
  "political-economic-application": "Political-Economic Application",
  "mathematical-formalization": "Mathematical Formalization",
  "experimental-research": "Experimental Research",
  "institutional-design": "Institutional Design",
  "hypothetical-connection": "Hypothetical Connection",
};

export const connectionTypeNote: Record<ConnectionType, string> = {
  "theoretical-connection": "The works share theoretical terms and problems; no causal claim is made.",
  "methodological-foundation": "The connected research supplies a method the programme uses.",
  "political-economic-application": "The programme applies its questions to this political-economic object.",
  "mathematical-formalization": "A mathematical model under development; results depend on stated assumptions.",
  "experimental-research": "Simulation or computational studies; not empirical results about bodies or workers.",
  "institutional-design": "A design framework for institutions; not a deployed or validated system.",
  "hypothetical-connection": "Proposed by the author; no published text yet works the connection out.",
};

export type ProgrammeConnection = {
  id: string;
  title: string;
  /** Label used in the diagram when the title is long. */
  short?: string;
  titleJa?: string;
  type: ConnectionType;
  /** What the connected research is, in the author's words. */
  description: string;
  /** Research area pages on this site. */
  areas?: ProgrammeId[];
  /** Publication records on this site that ground the connection. */
  records?: string[];
  /** Research-map nodes on this site. */
  nodes?: string[];
  /** Named manuscripts (see `manuscripts`) that ground the connection. */
  manuscripts?: string[];
  basis: string;
};

export type Manuscript = {
  id: string;
  title: string;
  subtitle: string | null;
  /** Completion date as stated by the author. Not a publication date. */
  completed: string;
  note?: string;
  /** The author's own public record, matched by title. Absent: none identified. */
  publicAt?: { url: string; label: string };
};

export type CrossProgramme = {
  id: string;
  title: string;
  titleJa: string;
  subtitle: string;
  proposition: string;
  description: string[];
  featured: string[];
  questions: string[];
  /** Research areas from which this programme is reached. */
  areas: ProgrammeId[];
  connections: ProgrammeConnection[];
  /** What the site must not present as established. */
  status: string[];
  records: string[];
  books: string[];
  manuscripts: Manuscript[];
  source: string;
};

const tpehe: CrossProgramme = {
  id: "transhumanist-political-economy-of-heterogeneous-embodiment",
  title: "Transhumanist Political Economy of Heterogeneous Embodiment",
  titleJa: "トランスヒューマニズム的異種身体政治経済学",
  subtitle: "Bodily Transformation, Autonomous Production, Capital, and the Right to Refuse",
  proposition: "The expansion of bodily capacities does not justify the subordination of bodies.",
  description: [
    "Transhumanist Political Economy of Heterogeneous Embodiment investigates how transformations of bodily capacities, material substrates, sensory systems, artificial intelligence, and autonomous production reorganize the operational conditions of labour, ownership, capital accumulation, institutional authority, and bodily freedom.",
    "The programme examines the political-economic consequences of biological, artificial, hybrid, and successor bodies without presupposing the human body as a universal standard.",
    "Its central concern is not simply whether bodily capacities can be expanded, but who governs their formation, deployment, appropriation, replacement, refusal, and redistribution.",
    "Research includes bodily augmentation, Operational Nihilism, autonomous scientific production, researcher-body capital, factory labour category theory, AI-mediated evaluation, institutional exclusion, heterogeneous embodiment, and the transformation of capitalist operational shapes.",
    "The programme also investigates the conditions under which expanded bodily capacities become instruments of compulsory optimization rather than increased freedom.",
  ],
  featured: [
    "The transformation of bodily capacities does not automatically produce greater freedom.",
    "As biological, artificial, and hybrid bodies become integrated into increasingly autonomous systems of production, new questions emerge concerning labour, ownership, institutional authority, and the appropriation of bodily capabilities.",
    "This research programme investigates how expanded bodies become productive resources, how their capacities may be appropriated or replaced, and how individuals can retain the right to refuse optimization without losing access to social and scientific participation.",
    "The programme connects Operational Nihilism, Factory Labour Category Theory, Researcher-Body Capital, RDT, CDT, CSCS, RSRS, and Xenoscience.",
  ],
  questions: [
    "How do transformations of bodily capacities alter labour, production, and ownership?",
    "Can capitalist operational shapes persist after human workers and researchers become technically unnecessary?",
    "Under which conditions does bodily augmentation become institutional coercion?",
    "Who controls the productivity gains and time released through bodily transformation?",
    "How can bodies retain the right to refuse optimization?",
    "How can excluded researchers and workers regain access to scientific and productive activities?",
    "How do artificial, biological, hybrid, and extraterrestrial bodies transform the political economy of production?",
  ],
  areas: ["transhumanism-posthumanism", "operational-nihilism", "xenoscience", "marxian-political-economy", "ethics-intelligence"],
  connections: [
    {
      id: "osr",
      title: "Operational-Shape Realism",
      titleJa: "作動形状実在論",
      type: "methodological-foundation",
      description: "A method for extracting, comparing and testing the material and causal operational shapes of reality across scales and substrates.",
      areas: ["operational-shape-realism"],
      nodes: ["osr"],
      basis: directive,
    },
    {
      id: "on10",
      title: "Operational Nihilism / ON10",
      titleJa: "作動的ニヒリズム／ON10",
      type: "methodological-foundation",
      description: "A practical methodology for the formation, retention, subtraction, stopping, unlearning and reconstruction of bodily operational capacities.",
      areas: ["operational-nihilism"],
      nodes: ["nihilistic-operationalism"],
      records: ["pp-FUJWBD"],
      manuscripts: ["factory-that-optimizes-the-body", "comparative-operational-economics-on"],
      basis: directive,
    },
    {
      id: "xeno-embodiment",
      title: "Xeno-Embodiment Science",
      titleJa: "異種身体作動科学",
      type: "theoretical-connection",
      description: "The formation, transformation, extension, expiration and reconstruction of biological, artificial and hybrid bodies.",
      areas: ["transhumanism-posthumanism"],
      records: ["zenodo-24740773", "pp-FUJWBD"],
      basis: directive,
    },
    {
      id: "heterogeneous-embodiment",
      title: "Heterogeneous Embodiment",
      titleJa: "異種身体化",
      type: "theoretical-connection",
      description: "Bodies are not limited to the human body: biological, artificial, hybrid and successor bodies, and the conditions under which something counts as a body at all.",
      areas: ["transhumanism-posthumanism"],
      records: ["pp-FUJWBD", "pp-FUJXES"],
      basis: directive,
    },
    {
      id: "xenoscience",
      title: "Xenoscience",
      titleJa: "ゼノサイエンス",
      type: "theoretical-connection",
      description: "Autonomous scientific production, heterogeneous systems of observation, non-human scientific agents and the reconstruction of scientific operation.",
      areas: ["xenoscience"],
      nodes: ["xenoscience"],
      basis: directive,
    },
    {
      id: "autonomous-production",
      title: "Autonomous Scientific Production",
      titleJa: "自律的科学生産",
      type: "theoretical-connection",
      description: "Scientific production carried out by autonomous agents, and what it does to the place of human researchers.",
      areas: ["xenoscience"],
      records: ["zenodo-22069360"],
      manuscripts: ["political-economy-of-xenoscience"],
      basis: directive,
    },
    {
      id: "flct",
      title: "Factory Labour Category Theory",
      titleJa: "工場労働圏論",
      type: "mathematical-formalization",
      description: "A compositional mathematical description of bodies, machines, resources, environments, production processes and institutional evaluation (a factory-process symmetric monoidal category). Mathematical research in development.",
      manuscripts: ["factory-that-optimizes-the-body", "comparative-operational-economics-on"],
      basis: directive,
    },
    {
      id: "researcher-body-capital",
      title: "Researcher-Body Capital",
      titleJa: "研究者身体資本",
      type: "political-economic-application",
      description: "How the bodily and intellectual capacities of researchers are built into scientific production and capital accumulation.",
      manuscripts: ["political-economy-of-xenoscience", "capital-discard-threshold"],
      basis: directive,
    },
    {
      id: "rdt",
      title: "Researcher Discard Threshold (RDT)",
      short: "Researcher Discard Threshold",
      titleJa: "研究者切り捨て臨界点",
      type: "political-economic-application",
      description: "Distinguishes the technical replaceability of researchers, the economic rationality of discarding them, and their institutional exclusion.",
      manuscripts: ["researcher-discard-threshold", "political-economy-of-xenoscience"],
      basis: directive,
    },
    {
      id: "cdt",
      title: "Capital Discard Threshold (CDT)",
      short: "Capital Discard Threshold",
      titleJa: "資本切り捨て臨界点",
      type: "political-economic-application",
      description: "Concerns whether the capital relation itself becomes unnecessary. RDT and CDT judge different objects and are kept apart.",
      manuscripts: ["capital-discard-threshold", "invariance-of-capitalist-operational-shapes"],
      basis: directive,
    },
    {
      id: "ghost-workerization",
      title: "Ghost-Workerization",
      type: "political-economic-application",
      description: "Human capability production, class formation and directional legitimacy audit in AI society.",
      records: ["zenodo-21555332"],
      basis: directive,
    },
    {
      id: "rsrs",
      title: "Research Operational-Shape Redistribution System (RSRS)",
      short: "RSRS",
      type: "institutional-design",
      description: "A framework for redistributing and reconnecting research operations, research resources and institutional access under autonomous science and heterogeneous bodily extension.",
      manuscripts: ["rsrs"],
      basis: directive,
    },
    {
      id: "cscs",
      title: "Credit Score Communism System (CSCS)",
      short: "CSCS",
      type: "institutional-design",
      description: "AI credit evaluation, institutional exclusion, appeal, collective intervention and the conditions of re-entry.",
      records: ["pp-FUJCSC"],
      basis: directive,
    },
    {
      id: "xeno-body-simulation",
      title: "Xeno-Body simulation studies",
      type: "experimental-research",
      description: "Planar body simulator (XB-TRO) and the Xeno-14 pilot study on bodily operational transitions. Simulations only; they say nothing yet about productivity effects of ON10 in human workers.",
      nodes: ["xenobody", "xeno-14"],
      basis: "Research-map records xenobody and xeno-14 (simulator README)",
    },
    {
      id: "data-immortality",
      title: "Data Immortality Ambition",
      type: "hypothetical-connection",
      description: "Named in the author's work on the operational shapes of art (AI-generated intervals, ON practice). How it bears on bodily political economy is not yet worked out in a published text.",
      records: ["zenodo-24521698"],
      basis: directive,
    },
    {
      id: "mars",
      title: "Mars and Extraterrestrial Political Economy",
      short: "Mars and Extraterrestrial PE",
      type: "hypothetical-connection",
      description: "How extraterrestrial bodies and environments would transform the political economy of production. A research question of the programme; no published text yet.",
      basis: directive,
    },
  ],
  status: [
    "An increase in work rate through ON10 has not been demonstrated as a general effect.",
    "Factory Labour Category Theory is mathematical research in development.",
    "The comparison of 972 parameter configurations is a deterministic numerical analysis that rests on stated assumptions; it is not an empirical measurement.",
    "The Researcher Discard Threshold (RDT) and the Capital Discard Threshold (CDT) judge different objects.",
    "CSCS and RSRS are research frameworks for institutional design, not completed systems whose functions are all implemented and validated.",
    "Bodily extension is not presented as unconditional progress: an increase in capacity is distinguished from an increase in institutional freedom.",
    "Theoretical connections between the programmes listed here are not demonstrated causal relations.",
  ],
  records: ["pp-FUJCSC", "pp-FUJWBD", "zenodo-24740773", "pp-FUJXES", "zenodo-22069360", "zenodo-23471742", "zenodo-21555332", "zenodo-24521698"],
  books: ["transhumanist-political-economy-of-heterogeneous-embodiment", "heterogeneous-factory-self-proliferation", "the-anti-human-threshold-of-self-proliferating-xeno-taylorist-factory-systems", "operational-nihilism", "the-body-without-commands-xeno-embodied-askesis-and-fourteen", "xenoscience-research-monograph-cumulative-representative-rev"],
  manuscripts: [
    {
      id: "factory-that-optimizes-the-body",
      publicAt: { url: "https://xenoantiphilosophy.substack.com/p/the-factory-that-optimizes-the-body", label: "Substack, for free subscribers" },
      title: "The Factory That Optimizes the Body",
      subtitle: "ON, Factory Labour Category Theory, the Political Economy of Productivity, Bodily Refusal, and the Conditions of Coercive Bodily Discipline",
      completed: "2026-12-08",
      note: "Includes a factory-process symmetric monoidal category and a comparison of twelve configurations over 972 synthetic parameter configurations. The numerical comparisons are assumption-based mathematical analysis; productivity effects of ON are not demonstrated.",
    },
    {
      id: "comparative-operational-economics-on",
      publicAt: { url: "https://philarchive.org/rec/FUJTCO-3", label: "PhilArchive" },
      title: "The Comparative Operational Economics of the ON Bodily Operating System",
      subtitle: "Bodily Formation, Operational Subtraction, Research Utilization, Labour Productivity, and Heterogeneous Embodied Possibilities Across Twelve Body–Environment–Technology–Capital Configurations",
      completed: "2026-12-08",
    },
    {
      id: "political-economy-of-xenoscience",
      publicAt: { url: "https://philarchive.org/rec/FUJTPE-3", label: "PhilArchive" },
      title: "The Political Economy of Xenoscience",
      subtitle: "Researcher-Body Capital, Autonomous Scientific Production, Human Labour, the Researcher Discard Threshold, and the Self-Revision of Non-Anthropocentrism",
      completed: "2026-12-08",
    },
    {
      id: "invariance-of-capitalist-operational-shapes",
      publicAt: { url: "https://philarchive.org/rec/FUJTIO-4", label: "PhilArchive" },
      title: "The Invariance of Capitalist Operational Shapes in the Quantum Age",
      subtitle: "MS0–MS10 Feature-Pattern Extraction, Cross-Substrate Transplantation, Cogito-Free Accumulation, and the Conditions of Capital Expiration",
      completed: "2026-12-07",
    },
    {
      id: "rsrs",
      title: "Research Operational-Shape Redistribution System",
      subtitle: "Autonomous Science, Heterogeneous Embodiment, and a Practical Methodology for Unified Human Cooperation and Creation in the Xenoscience Era",
      completed: "2026-12-07",
    },
    {
      id: "capital-discard-threshold",
      publicAt: { url: "https://philarchive.org/rec/FUJTCD", label: "PhilArchive" },
      title: "The Capital Discard Threshold",
      subtitle: "The Political Economy of Cogito-Free Research, Extended Bodies, and the Self-Revision of Scientific Production",
      completed: "2026-12-07",
    },
    {
      id: "researcher-discard-threshold",
      publicAt: { url: "https://xenoantiphilosophy.substack.com/p/the-researcher-discard-threshold", label: "Substack, for free subscribers" },
      title: "The Researcher Discard Threshold",
      subtitle: null,
      completed: "2026-12-07",
    },
  ],
  source: directive,
};

/** Its page is written from src/data/hyperagency.ts; this entry places it in the programme lists, area pages and sitemap. */
const rodenianHyperagency: CrossProgramme = {
  id: hyperagency.id,
  title: hyperagency.title,
  titleJa: hyperagency.titleJa,
  subtitle: hyperagency.subtitle,
  proposition: hyperagency.statement[1],
  description: hyperagency.statement,
  featured: [],
  questions: [],
  areas: ["transhumanism-posthumanism", "operational-nihilism", "ethics-intelligence", "embodied-intelligence", "xenoscience"],
  connections: [],
  status: [hyperagency.status.en],
  records: hyperagency.works.flatMap((w) => (w.record ? [w.record] : [])),
  books: [],
  manuscripts: [],
  source: hyperagency.source,
};

export const crossProgrammes: CrossProgramme[] = [rodenianHyperagency, tpehe];
export const featuredProgramme = tpehe;
export const crossProgrammeById = new Map(crossProgrammes.map((p) => [p.id, p]));
/** Cross-disciplinary programmes reached from a given research area. */
export const crossProgrammesForArea = (area: ProgrammeId) => crossProgrammes.filter((p) => p.areas.includes(area));
