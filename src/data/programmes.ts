import type { ProgrammeId } from "@/lib/catalog";

export type Programme = {
  id: ProgrammeId;
  title: string;
  /** Scope as stated by the author in the 2026-12-01 site brief. */
  scope: string[];
  /** Distinctions the author asked to be kept explicit. */
  distinctions?: string[];
  /** Earlier research nodes on this site that belong to this programme. */
  relatedNodes: string[];
};

/**
 * Research programmes, as supplied by the author on 2026-12-01.
 * Interconnected programmes — not a closed philosophical system and not a developmental hierarchy.
 */
export const programmes: Programme[] = [
  {
    id: "operational-shape-realism",
    title: "Operational Shape Realism",
    scope: ["Multiscale operational shapes", "Heterogeneous material relations", "Operational transitions", "Retention", "Extinction", "Non-Closure Realism"],
    relatedNodes: ["osr", "non-closure", "tosm"],
  },
  {
    id: "xenoscience",
    title: "Xenoscience",
    scope: [
      "Automated Physics",
      "Heterogeneous scientific operations",
      "Alien sensor systems",
      "Observational discrimination",
      "Scientific autonomy",
      "The absence of universal governing laws, as a philosophical hypothesis",
      "The revisability of scientific configurations",
    ],
    relatedNodes: ["xenoscience", "anescire", "hrgi", "cicgi", "stellarization"],
  },
  {
    id: "xenophysics",
    title: "Xenophysics",
    scope: ["Multiscale observation", "Address domains", "Acquisition", "Recording", "Retention", "Replay", "Intervention"],
    distinctions: ["The unrestricted ambition of Total Observation is distinct from technically achievable, finite observational coverage."],
    relatedNodes: [],
  },
  {
    id: "operational-nihilism",
    title: "Operational Nihilism",
    scope: [
      "The Non-Guaranteed Life",
      "Subtractive bodily practice",
      "Non-teleological transformation",
      "Laoist operational shapes",
      "The ten current bodily practices",
      "The material and institutional conditions under which these practices remain available or become invalidated",
    ],
    distinctions: ["Philosophical proposals, bodily-practice instructions, and empirically supported physiological claims are distinguished. No physiological claim on this site is presented as empirically supported unless a source is cited for it."],
    relatedNodes: ["nihilistic-operationalism", "xenobody", "xeno-14"],
  },
  {
    id: "embodied-intelligence",
    title: "Embodied Intelligence and Neural Engineering",
    scope: ["Embodied Spiking Neural Networks", "Heterogeneous intelligence", "Neurobiophysical differentiation", "Subtractive neural development", "Physical AI", "Sensorimotor learning"],
    relatedNodes: ["philosophical-ai", "zoitpcs", "body-without-commands"],
  },
  {
    id: "marxian-political-economy",
    title: "Marxian Political Economy",
    scope: ["Capital accumulation", "AI credit scoring", "Intellectual labour", "Data workers", "Bodily augmentation", "Institutional authority", "Technological reproduction", "Non-teleological institutional design"],
    relatedNodes: ["audit-philosophy"],
  },
  {
    id: "transhumanism-posthumanism",
    title: "Transhumanism and Speculative Posthumanism",
    scope: [
      "Reversible and irreversible bodily transformations",
      "Asian Transhumanism",
      "Industrial anatomy",
      "Technological dependence",
      "The material conditions of effective freedom",
      "The transformation of collective agency",
    ],
    relatedNodes: ["ext-roden"],
  },
  {
    id: "philosophical-research",
    title: "Philosophical Research",
    scope: [
      "Critical engagement with Marx, Hegel, Aristotle, Laozi, Sellars, Brandom, Brassier, Land, Roden, Negarestani, Wolfendale, Simondon, Rouse, O'Shea, and Hui",
      "The critique of inferential privilege",
      "The critique of cybernetics",
      "The critique of philosophical mediation",
      "The distinction between logical validity and material efficacy",
    ],
    relatedNodes: ["post-brassier", "xenoantiphilosophy", "ext-pittsburgh", "ext-hegel", "ext-simondon"],
  },
  {
    id: "research-engineering",
    title: "Research Engineering",
    scope: ["Ziran System", "Xeno Ziran Simulator", "XenoBody-14", "Computational research infrastructure", "Experimental reproducibility"],
    relatedNodes: ["ziran-system", "xz-simulator", "xz-runtime", "tii", "xb-tro", "autonomous-rd"],
  },
];

export const programmeById = new Map(programmes.map((p) => [p.id, p]));

export const identity = {
  name: "p/A — Philosophical AI",
  person: "Naoto Fujie",
  role: "Philosopher, Independent Researcher, and Developer",
  method: "Methodological Naturalism and Methodological Pragmatism",
  description: [
    "p/A — Philosophical AI is the official platform for the philosophical, scientific, computational, technological, and publishing work of Naoto Fujie.",
    "Its research investigates the emergence, transformation, retention, and extinction of operational shapes across physical, biological, computational, institutional, and historical configurations.",
    "The research combines philosophical inquiry, scientific observation, computational experimentation, bodily practice, and the political economy of technological transformation.",
    "No philosophical system, scientific model, observational apparatus, or computational architecture is identified with Reality as a Whole.",
  ],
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
