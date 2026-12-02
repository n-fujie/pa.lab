import type { ProgrammeId } from "@/lib/catalog";

export type Programme = {
  id: ProgrammeId;
  title: string;
  /** Scope as stated by the author. Empty when no scope statement has been supplied. */
  scope: string[];
  /** Where the scope statement comes from. */
  scopeSource: string | null;
  /** Distinctions the author asked to be kept explicit. */
  distinctions?: string[];
  /** Research records on this site (programmes, concepts, systems) that belong to this programme. */
  relatedNodes: string[];
};

const brief = "Author's site brief, 1 December 2026";

/**
 * Research programmes of P/A Institute (programme list supplied by the author on 2 December 2026).
 * Interconnected programmes — not a closed philosophical system and not a developmental hierarchy.
 */
export const programmes: Programme[] = [
  {
    id: "operational-shape-realism",
    title: "Operational-Shape Realism",
    scope: ["Multiscale operational shapes", "Heterogeneous material relations", "Operational transitions", "Retention", "Extinction", "Non-Closure Realism"],
    scopeSource: brief,
    relatedNodes: ["osr", "non-closure", "tosm"],
  },
  {
    id: "xenoscience",
    title: "Xenoscience and Automated Physics",
    scope: [
      "Automated Physics",
      "Heterogeneous scientific operations",
      "Alien sensor systems",
      "Observational discrimination",
      "Scientific autonomy",
      "The absence of universal governing laws, as a philosophical hypothesis",
      "The revisability of scientific configurations",
    ],
    scopeSource: brief,
    relatedNodes: ["xenoscience", "anescire", "hrgi", "cicgi", "stellarization"],
  },
  {
    id: "total-observation-ziran",
    title: "Total Observation and the Ziran System",
    scope: [
      "Multiscale observation",
      "Address domains",
      "Acquisition",
      "Recording",
      "Retention",
      "Replay",
      "Intervention",
      "Ziran System",
      "Xeno Ziran Simulator",
      "Computational research infrastructure",
      "Experimental reproducibility",
    ],
    scopeSource: `${brief} (scopes of the former Xenophysics and Research Engineering programmes, merged)`,
    distinctions: ["The unrestricted ambition of Total Observation is distinct from technically achievable, finite observational coverage."],
    relatedNodes: ["ziran-system", "xz-simulator", "xz-runtime", "tii", "xb-tro", "autonomous-rd"],
  },
  {
    id: "operational-nihilism",
    title: "Operational Nihilism and Embodied Practice",
    scope: [
      "The Non-Guaranteed Life",
      "Subtractive bodily practice",
      "Non-teleological transformation",
      "Laoist operational shapes",
      "The ten current bodily practices",
      "XenoBody-14",
      "The material and institutional conditions under which these practices remain available or become invalidated",
    ],
    scopeSource: brief,
    distinctions: ["Philosophical proposals, bodily-practice instructions, and empirically supported physiological claims are distinguished. No physiological claim on this site is presented as empirically supported unless a source is cited for it."],
    relatedNodes: ["nihilistic-operationalism", "xenobody", "xeno-14"],
  },
  {
    id: "embodied-intelligence",
    title: "Embodied Spiking Neural Networks",
    scope: ["Embodied Spiking Neural Networks", "Heterogeneous intelligence", "Neurobiophysical differentiation", "Subtractive neural development", "Physical AI", "Sensorimotor learning"],
    scopeSource: brief,
    relatedNodes: ["philosophical-ai", "zoitpcs", "body-without-commands", "xenosnn"],
  },
  {
    id: "alien-realism",
    title: "Alien Realism",
    scope: [],
    scopeSource: null,
    relatedNodes: [],
  },
  {
    id: "transhumanism-posthumanism",
    title: "Transhumanism and Posthuman Intelligence",
    scope: [
      "Reversible and irreversible bodily transformations",
      "Asian Transhumanism",
      "Industrial anatomy",
      "Technological dependence",
      "The material conditions of effective freedom",
      "The transformation of collective agency",
    ],
    scopeSource: brief,
    relatedNodes: ["ext-roden"],
  },
  {
    id: "marxian-political-economy",
    title: "Political Economy of Technological Transformation",
    scope: ["Capital accumulation", "AI credit scoring", "Intellectual labour", "Data workers", "Bodily augmentation", "Institutional authority", "Technological reproduction", "Non-teleological institutional design"],
    scopeSource: brief,
    relatedNodes: ["audit-philosophy"],
  },
  {
    id: "philosophy-of-science",
    title: "Philosophy of Science",
    scope: [
      "Methodological Naturalism and Methodological Pragmatism",
      "Critical engagement with Marx, Hegel, Aristotle, Laozi, Sellars, Brandom, Brassier, Land, Roden, Negarestani, Wolfendale, Simondon, Rouse, O'Shea, and Hui",
      "The critique of inferential privilege",
      "The critique of cybernetics",
      "The critique of philosophical mediation",
      "The distinction between logical validity and material efficacy",
    ],
    scopeSource: `${brief} (scope of the former Philosophical Research programme)`,
    relatedNodes: ["post-brassier", "xenoantiphilosophy", "ext-pittsburgh", "ext-hegel", "ext-simondon"],
  },
];

export const programmeById = new Map(programmes.map((p) => [p.id, p]));

/** Programme ids used before 2 December 2026, mapped to their current programme. */
export const formerProgrammeIds: Record<string, ProgrammeId> = {
  xenophysics: "total-observation-ziran",
  "research-engineering": "total-observation-ziran",
  "philosophical-research": "philosophy-of-science",
};

export const identity = {
  name: "P/A Institute",
  tagline: "Independent Research in Philosophy, Science, and Technology",
  taglineJa: "哲学・科学・技術の独立研究機関",
  method: "Methodological Naturalism and Methodological Pragmatism",
  methodJa: "方法論的自然主義と方法論的プラグマティズム",
  description: [
    "P/A Institute investigates the emergence, transformation, retention, and extinction of operational shapes across physical, biological, computational, technological, institutional, and historical configurations.",
    "Its research integrates philosophical inquiry, scientific observation, computational experimentation, embodied practice, and the political economy of technological transformation.",
  ],
  descriptionJa: [
    "P/A Instituteは、物理的・生物的・計算的・技術的・制度的・歴史的な配置にわたって、作動形状の発生・変容・保持・消滅を研究する。",
    "その研究は、哲学的探究、科学的観察、計算実験、身体実践、そして技術的変容の政治経済学を統合する。",
  ],
  founderRole: "Founder and Independent Researcher",
  founderRoleJa: "創設者・独立研究者",
  person: "Naoto Fujie",
  role: "Philosopher, Independent Researcher, and Developer",
  /** Former identity text, kept for the About page. */
  formerName: "p/A — Philosophical AI",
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
