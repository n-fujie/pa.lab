/**
 * P/A Research Review and P/A Editorial (added 6 December 2026, author's specification).
 *
 * Everything an administrator may need to change — prices, which services are offered, whether payment or
 * manuscript upload is connected — lives in this file. Pages read it; nothing is hard-coded in them.
 *
 * Honesty rules enforced by src/tests/unit/review.test.ts:
 *  - no purchase button while `payment.connected` is false (pages show "Request a quotation" instead);
 *  - manuscript upload stays off while `submission.uploadEnabled` is false (no private storage is verified);
 *  - External Expert Review is shown as not available until `externalReviewers` > 0;
 *  - review identifiers (PARR) never use the PAID format.
 */

export const reviewBrand = {
  name: "P/A Institute",
  tagline: "Independent Research, Evaluation, and Circulation.",
  description:
    "An independent research institute dedicated to transhumanism, xenoscience, frontier philosophy, heterogeneous embodiment, ethics, political economy, and the formation of emerging fields of inquiry.",
  support:
    "P/A Institute supports independent researchers through theoretical investigation, critical evaluation, evidence auditing, interdisciplinary research, and scholarly circulation.",
  core: "Independent Research. Independent Evaluation. Independent Circulation.",
  coreBody:
    "P/A Institute exists not merely to produce knowledge, but to support the material and institutional conditions under which independent knowledge can be produced, challenged, preserved, and circulated.",
};

/** State of the infrastructure behind the service. Change only when it has actually been set up. */
export const reviewOperations = {
  payment: { connected: false as boolean },
  submission: {
    /** True only once a private, access-controlled file store has been set up and verified. */
    uploadEnabled: false as boolean,
    maxFileMB: 25,
    acceptedTypes: [".pdf", ".docx"],
  },
  /** Number of independent external experts actually engaged and available. */
  externalReviewers: 0,
};

export const reviewAreas = [
  "Transhumanism and Posthumanism",
  "Xenoscience and Autonomous Science",
  "Frontier Philosophy and Realism",
  "Ethics and Cthulhuoid Ethics",
  "Political Philosophy",
  "Marxism and Political Economy",
  "AI, Capital, and Research Labour",
  "Heterogeneous Embodiment",
  "Neuroscience and Neuromorphic Engineering",
  "Speculative Engineering",
  "Space Settlement and Martian Political Economy",
  "Art and Emerging Aesthetic Practices",
  "Interdisciplinary and Emerging Research",
] as const;

export const reviewPrinciple =
  "Research Is Not Merely Published. Its Conditions of Production, Validity, Attribution, and Transformation Must Also Be Auditable.";

export const reviewPosition =
  "P/A Research Review is not a proofreading or copy-editing service. It is an independent research-audit unit: it examines the conditions under which research is produced, its theoretical structure, its scientific evidence, its material implementation, and how its results are attributed.";

export type Audit = {
  id: string;
  name: string;
  purpose: string;
  /** What is examined. */
  object: string;
  /** What the author must provide. Until secure file receipt exists, only public material or the abstract can be audited. */
  materials: string[];
  /** What the verdict on this audit turns on. */
  criteria: string[];
  /** What the author receives. */
  deliverables: string[];
  /** What this audit cannot establish. */
  limits: string;
};

export const audits: Audit[] = [
  {
    id: "comprehensive",
    name: "Comprehensive Research Audit",
    purpose: "An overall assessment of a work's question, argument, evidence, and presentation, identifying which specialised audits it needs.",
    object: "The whole work: research question, argumentative structure, methods, evidence, conclusions, and their relation.",
    materials: ["The work (publicly available version, or abstract only)", "A short statement of what the author takes the main contribution to be"],
    criteria: ["The claims are stated precisely enough to be assessed", "The argument supports the conclusions it draws", "Evidence and methods are adequate to the claims", "Scope and limitations are acknowledged"],
    deliverables: ["Written report", "GO / CONDITIONAL GO / STOP verdict with grounds", "List of recommended specialised audits"],
    limits: "A survey, not a full check of every source or calculation. It does not replace the specialised audits below or formal peer review.",
  },
  {
    id: "theoretical-regression",
    name: "Theoretical Regression Audit",
    purpose: "To find arguments, results, distinctions, and theoretical advances that were lost, weakened, or contradicted between versions of a work or across a body of work.",
    object: "Two or more versions of a manuscript, or a series of related works by the same author.",
    materials: ["Each version to be compared, with dates", "The author's account of the intended changes, if any"],
    criteria: ["Every substantive claim of the earlier version is retained, deliberately revised, or explicitly withdrawn", "Revisions do not silently contradict results the later version still relies on"],
    deliverables: ["Version-by-version table of retained, revised, withdrawn, and lost claims", "Verdict with grounds"],
    limits: "Only the versions supplied are compared. Whether a change was an improvement is a separate theoretical judgement, reported as such.",
  },
  {
    id: "systemic-coherence",
    name: "Systemic Coherence Audit",
    purpose: "To test whether a theoretical system holds together: whether its concepts, commitments, and conclusions are consistent with each other.",
    object: "The concepts, definitions, axioms or commitments, and derived claims of a theory or research system.",
    materials: ["The work or works that state the system", "A list of the central concepts, if the author has one"],
    criteria: ["Central terms are used with stable meanings", "No two commitments contradict each other without the contradiction being addressed", "Derived claims follow from the stated commitments"],
    deliverables: ["Map of central concepts and their dependencies", "List of tensions and contradictions, each located in the text", "Verdict with grounds"],
    limits: "Coherence is not truth: a coherent system may still be false or unsupported by evidence.",
  },
  {
    id: "cross-theoretical",
    name: "Cross-Theoretical Integration Audit",
    purpose: "To assess whether a work's connections between theories and disciplines are sound, rather than analogical or terminological.",
    object: "Claims that combine or translate between theories, disciplines, or research traditions.",
    materials: ["The work", "The sources from each field that the integration relies on"],
    criteria: ["Concepts taken from another field keep their meaning or the change is stated", "The integration yields claims neither theory yields alone", "Conflicts between the combined theories are addressed"],
    deliverables: ["Assessment of each integration point", "Verdict with grounds"],
    limits: "Depth is limited in fields where no external specialist has been engaged; such limits are stated in the report.",
  },
  {
    id: "multiscale-operational-shape",
    name: "Multiscale Operational-Shape Audit",
    purpose: "To analyse how the operations a work describes form, persist, transform, and cease across the scales at which they actually occur — and to check that the work's claims hold at each of those scales.",
    object: "The operations, mechanisms, or configurations a work studies, at the scales relevant to it: molecular, cellular, neural, bodily, apparatus, institutional, economic, or planetary.",
    materials: ["The work", "Any data, models, or descriptions of apparatus or institutions the claims depend on"],
    criteria: [
      "Only the scales the subject actually involves are analysed; no scale is applied mechanically",
      "Claims made at one scale are not transferred to another without a stated mechanism",
      "Interactions between scales that the conclusions depend on are identified",
    ],
    deliverables: ["Statement of which scales were analysed and why the others were not", "Scale-by-scale findings and cross-scale dependencies", "Verdict with grounds"],
    limits: "An analytic audit based on the material supplied. It does not carry out experiments at any scale.",
  },
  {
    id: "scientific-evidence",
    name: "Scientific Evidence Audit",
    purpose: "To verify sources, citations, data, and evidential claims.",
    object: "Every citation, quotation, figure, dataset, and empirical claim in the work, or a declared sample of them.",
    materials: ["The work", "Access to the cited sources where they are not public", "Data underlying figures and tables"],
    criteria: ["Cited sources exist and say what the work says they say", "Data support the figures and statistics reported", "Empirical claims are matched to evidence of adequate strength"],
    deliverables: ["Citation-by-citation table (verified, misattributed, not found, not accessible)", "Verdict with grounds"],
    limits: "Sources that cannot be accessed are reported as unverified, not as false. The audit does not repeat experiments.",
  },
  {
    id: "reproducibility",
    name: "Reproducibility Audit",
    purpose: "To determine whether computational results can be reproduced from the materials provided.",
    object: "Research code, data, computational methods, parameters, and environment specifications.",
    materials: ["Public repository or archive of the code and data", "Instructions for running it", "The results to be reproduced"],
    criteria: ["The code runs from the instructions", "Rerunning gives the reported results within stated tolerances", "Results do not depend on undocumented choices"],
    deliverables: ["Rerun log and comparison with reported results", "List of undocumented dependencies", "Verdict with grounds"],
    limits: "Only computational work whose code and data are publicly accessible can be audited until secure file receipt exists. Physical experiments are not reproduced.",
  },
  {
    id: "theoretical-invalidation",
    name: "Theoretical Invalidation Audit",
    purpose: "To set out the conditions under which a theory or its central claims would be defeated: objections, counterexamples, and defeat conditions.",
    object: "The central claims of a work and the strongest available objections to them.",
    materials: ["The work", "Any replies the author has already made to objections"],
    criteria: ["Defeat conditions for each central claim are stated", "The strongest known objections are addressed, not only weak ones", "The work does not protect its claims by making them unfalsifiable without saying so"],
    deliverables: ["List of objections and counterexamples, ranked by strength", "Stated defeat conditions", "Verdict with grounds"],
    limits: "Finding no decisive objection does not show that none exists.",
  },
  {
    id: "novelty-redundancy",
    name: "Novelty and Redundancy Audit",
    purpose: "To assess what is new in a work relative to existing research, and what repeats earlier work, including the author's own.",
    object: "The claimed contributions, compared with prior literature and the author's previous publications.",
    materials: ["The work", "The author's list of their related earlier works"],
    criteria: ["Each claimed contribution is located relative to prior work", "Overlap with earlier publications is disclosed", "Novelty claims are not stronger than the comparison supports"],
    deliverables: ["Contribution-by-contribution comparison with prior work", "Verdict with grounds"],
    limits: "Literature searches are never exhaustive; the searched sources are listed in the report.",
  },
  {
    id: "publication-readiness",
    name: "Publication Readiness Assessment",
    purpose: "To assess whether a work is ready for public scholarly circulation.",
    object: "Presentation, structure, referencing, metadata, disclosures, and the author's stated publication route.",
    materials: ["The version intended for circulation", "Intended venue or repository, if any"],
    criteria: ["Claims, scope, and limitations are clear to a reader outside the author's circle", "References and metadata are complete", "Required disclosures (funding, conflicts, AI use, data availability) are present"],
    deliverables: ["Checklist of required changes", "Verdict on readiness for circulation"],
    limits: "Readiness for circulation is not a judgement that the work is true, valid, or would be accepted by any journal.",
  },
  {
    id: "appropriation-attribution",
    name: "Research Appropriation and Attribution Audit",
    purpose: "To examine whether contributions to a piece of research, or uses of it, are correctly attributed.",
    object: "Documented contributions (authorship, ideas, data, code, labour) and documented later uses of the research by others.",
    materials: ["Dated records of the contributions in question (drafts, repositories, correspondence the author is entitled to share)", "The later publication or use alleged to rely on them"],
    criteria: [
      "Each finding is classified as an allegation, a claim under verification, or a verified fact — never merged",
      "Priority and dependence are shown from dated evidence, not from similarity alone",
      "The other party's account is sought before any finding is published",
    ],
    deliverables: ["Evidence table with the status of each claim", "Verdict on what the evidence supports"],
    limits: "Not a legal determination. Does not establish intent. No finding about a named person is published without verification and an opportunity to respond.",
  },
  {
    id: "researcher-body-capital",
    name: "Researcher-Body Capital Audit",
    purpose: "To document the material conditions a body of research depended on — the researcher's time, health, labour, equipment, funding, and institutional access — and where those conditions were withdrawn or exhausted.",
    object: "The material and institutional conditions of a researcher's work, as described and documented by the researcher.",
    materials: ["The researcher's own account", "Any documents the researcher chooses to provide"],
    criteria: ["Each condition is supported by the researcher's documentation or marked as self-reported", "Institutional decisions are described from documents, not inferred"],
    deliverables: ["Structured record of the conditions of production, each marked with its evidential status", "Verdict on what the record supports"],
    limits: "Descriptive only. It produces no score of the researcher, no ranking, and no judgement of anyone's worth. Health and personal details are recorded only with explicit consent and never published without it.",
  },
];

export const auditById = new Map(audits.map((a) => [a.id, a]));

export const multiscaleScales = ["Molecular", "Cellular", "Neural", "Bodily", "Apparatus", "Institutional", "Economic", "Planetary"] as const;

export type Verdict = "GO" | "CONDITIONAL GO" | "STOP";
export const verdicts: { code: Verdict; meaning: string }[] = [
  { code: "GO", meaning: "Ready for Public Circulation" },
  { code: "CONDITIONAL GO", meaning: "Revision Recommended" },
  { code: "STOP", meaning: "Substantial Issues Require Resolution" },
];
export const verdictDisclaimer =
  "A verdict is P/A Institute's research-audit assessment. It does not mean acceptance by a journal, and it is not a formal peer-review certification.";

/**
 * The four questions a review keeps apart. A verdict concerns one audit's question only; a report never
 * merges, for example, scientific support into publication readiness.
 */
export const assessmentDimensions = [
  { id: "quality", name: "Quality of the work", question: "Is the work well constructed and clearly argued?" },
  { id: "theoretical-validity", name: "Theoretical validity", question: "Do the conclusions follow, and is the theory coherent?" },
  { id: "empirical-support", name: "Scientific support", question: "Is the evidence adequate to the empirical claims?" },
  { id: "circulation", name: "Readiness for public circulation", question: "Is the work ready to be circulated publicly?" },
] as const;
export type AssessmentDimension = (typeof assessmentDimensions)[number]["id"];

/** One verdict, always with its reasons. There is deliberately no field for price, payment, or service level. */
export type VerdictRecord = {
  auditId: string;
  dimension: AssessmentDimension;
  verdict: Verdict;
  date: string;
  grounds: string[];
  unresolved: string[];
  requiredRevisions: string[];
  evidenceLimits: string[];
  reassessmentConditions: string[];
};

export type ReviewService = {
  id: string;
  /** The audits this service includes. */
  audits: string[];
  name: string;
  /** Provisional price in JPY; null = custom quotation. */
  priceJPY: number | null;
  /** "From JPY …" when the price is a starting point. */
  from?: boolean;
  description: string;
  /** Whether the service can be requested now. */
  available: boolean;
  /** Shown when not available. */
  unavailableReason?: string;
};

export const reviewServices: ReviewService[] = [
  { id: "abstract-review", name: "Abstract Review", audits: [], priceJPY: 3000, description: "Assessment of an abstract's claims, scope, and clarity, with suggested revisions. Needs only the abstract.", available: true },
  { id: "manuscript-screening", name: "Manuscript Screening", audits: ["comprehensive"], priceJPY: 9800, description: "A first reading of a publicly available work: main strengths, main problems, and which audits would help.", available: true },
  { id: "comprehensive-audit", name: "Comprehensive Research Audit", audits: ["comprehensive", "scientific-evidence", "theoretical-invalidation", "publication-readiness"], priceJPY: 29800, description: "Comprehensive, Scientific Evidence, Theoretical Invalidation, and Publication Readiness audits, each with its own verdict.", available: true },
  { id: "advanced-theoretical-audit", name: "Advanced Theoretical Audit", audits: ["systemic-coherence", "cross-theoretical", "theoretical-regression", "novelty-redundancy", "multiscale-operational-shape"], priceJPY: 59800, description: "Systemic Coherence, Cross-Theoretical Integration, Theoretical Regression, Novelty and Redundancy, and Multiscale Operational-Shape audits.", available: true },
  { id: "reproducibility-audit", name: "Computational Reproducibility Audit", audits: ["reproducibility"], priceJPY: 98000, from: true, description: "Reruns publicly available research code and data against the reported results. Quoted after scoping.", available: true },
  {
    id: "external-expert-review",
    name: "External Expert Review",
    audits: [],
    priceJPY: null,
    description: "Formal peer review by an independent specialist outside P/A Institute, arranged only when a qualified reviewer has agreed to take on the work.",
    available: reviewOperations.externalReviewers > 0,
    unavailableReason: "Not yet offered: no independent external reviewer has been engaged. Enquiries are recorded so that the service can be arranged when one is.",
  },
  {
    id: "attribution-and-conditions",
    name: "Attribution and Conditions of Production",
    audits: ["appropriation-attribution", "researcher-body-capital"],
    priceJPY: null,
    description: "Research Appropriation and Attribution, and Researcher-Body Capital audits. Scoped individually; findings about other parties are never published unverified.",
    available: true,
  },
];

export const formatPrice = (s: ReviewService) => (s.priceJPY == null ? "Custom Quotation" : `${s.from ? "From " : ""}JPY ${s.priceJPY.toLocaleString("en-US")}`);

export const editorialServices: { name: string; description: string }[] = [
  { name: "Official P/A Social Media Features", description: "Introductions of research on P/A Institute's official social media accounts, with the author's consent." },
  { name: "Research Introductions", description: "Short presentations of a work's question, method, and findings on the P/A website." },
  { name: "Critical Research Commentary", description: "Published commentary that engages critically with a work, including disagreement." },
  { name: "Author Interviews", description: "Conversations with authors about their research, published with their approval." },
  { name: "Editorial Essays", description: "Essays by P/A Institute on questions raised by submitted research." },
  { name: "Research Highlights", description: "Periodic selections of work that has met the conditions for public circulation." },
  { name: "Scholarly Citation Where Relevant", description: "Citation in P/A research where a work is relevant and academically sound — never as a paid service." },
  { name: "Research Archive Integration", description: "A permanent page for works whose authors permit it, with identifier, hash, review scope, and citation." },
  { name: "Independent Research Networking", description: "Introductions between independent researchers working on related problems, with both parties' consent." },
];

export const integrityPolicies: { name: string; body: string }[] = [
  { name: "Intellectual independence", body: "Submissions are assessed on their arguments and evidence. Agreement with P/A Institute's positions is never a condition; critical work, opposing views, and new theoretical systems are welcome." },
  { name: "Author ownership", body: "Copyright stays with the author. Any permission given to P/A Institute is non-exclusive and limited to the uses the author selects." },
  { name: "Confidentiality", body: "Unpublished manuscripts are treated as confidential. They are read only for the requested assessment and are not shared, published, or used for other purposes without the author's explicit permission." },
  { name: "Disclosure of AI-assisted assessment", body: "Research audits are AI-assisted, and every report says so. An unpublished manuscript is never sent to an external AI service without the author's explicit consent; without that consent the assessment is carried out without external AI services." },
  { name: "Separation of payment and evaluation", body: "Paying for a review does not secure a favourable verdict, a citation, a feature, or any peer-review certification. A verdict record has no field for price or service level, and a higher-priced service never changes the criteria an audit applies." },
  { name: "Review and editorial conflicts of interest", body: "Research Review and Editorial are kept apart. Having paid for a review neither earns nor blocks an editorial feature. When a featured work was reviewed by P/A Institute for a fee, the feature says so. P/A Institute does not audit work that it has been paid to edit or promote." },
  { name: "Conflict-of-interest management", body: "Conflicts of interest are declared in the report. Research by P/A Institute's representative cannot be formally reviewed by P/A Institute itself; it requires review by an independent external expert." },
  { name: "Independent external review", body: "AI-assisted research audit and formal peer review by independent specialists are different things. Only the latter is peer review, and it is offered only when a qualified external reviewer has agreed to take it on." },
  { name: "Right to contest and correction", body: "Authors may contest a verdict or report and ask for corrections. Contests, responses, and corrections are recorded; published reports are amended with a dated note." },
  { name: "Transparent editorial selection", body: "Features and highlights are chosen for research relevance and academic merit. Editorial features are clearly distinguished from advertising; P/A Institute does not sell paid promotion as research features." },
  { name: "No mandatory DOI or institutional affiliation", body: "Institutional affiliation, academic credentials, ideological alignment, and DOI registration are not prerequisites for submission." },
];

export const manuscriptTypes = ["Research article", "Preprint", "Book chapter or monograph", "Thesis or dissertation", "Essay or commentary", "Technical report or code", "Other"] as const;

/** Consents on the submission form: independent, never pre-selected; none of the publication permissions is required for review. */
export const consents: { id: string; label: string; detail: string; requiredForReview: boolean }[] = [
  { id: "confidential", label: "Confidential Research Assessment", detail: "I ask P/A Institute to assess this research confidentially, for the service requested.", requiredForReview: true },
  { id: "ai", label: "AI-Assisted Review Consent", detail: "I allow the manuscript to be processed by external AI services for this assessment. Without this, no external AI service is used.", requiredForReview: false },
  { id: "website", label: "Official Website Feature Permission", detail: "P/A Institute may introduce this research on its official website.", requiredForReview: false },
  { id: "social", label: "Official Social Media Feature Permission", detail: "P/A Institute may introduce this research on its official social media accounts.", requiredForReview: false },
  { id: "excerpt", label: "Abstract and Excerpt Publication Permission", detail: "P/A Institute may publish the abstract and short excerpts.", requiredForReview: false },
  { id: "archive", label: "Full-Text Archive Permission", detail: "P/A Institute may keep the full text in its public research archive.", requiredForReview: false },
];

/**
 * Research Archive: works whose authors permitted publication after review.
 * Identifier: PARR:<year>:<4 digits> (P/A Research Review) — a separate sequence from PAID, never reusing it.
 * A DOI can be added later without changing the identifier or the page URL.
 */
export type ReviewStatus = "under-review" | "reviewed" | "contested" | "corrected" | "withdrawn";

export type ReviewedWork = {
  /** URL slug, e.g. "parr-2026-0001". */
  id: string;
  parr: string;
  title: string;
  authors: { name: string; orcid?: string; affiliation?: string }[];
  abstract: string;
  keywords: string[];
  publicationDate: string;
  /** SHA-256 of the exact manuscript file that was reviewed. */
  manuscriptSha256: string;
  reviewScope: string[];
  reviewStatus: ReviewStatus;
  /** One record per audit carried out, each with its own grounds; never a single merged score. */
  verdicts: VerdictRecord[];
  reviewMethod: string;
  /** The report as approved by the author, or null when the author did not approve publication of the report. */
  report: string | null;
  pdfUrl?: string;
  philpapersUrl?: string;
  philarchiveUrl?: string;
  doi?: string;
  /** Contests and corrections, in date order. */
  history: { date: string; kind: "review" | "contest" | "response" | "correction"; note: string }[];
  /** Links to CSCS-ready records (src/data/cscs.ts) by id. Empty until such records exist. */
  cscsRecordIds: string[];
};

export const PARR_FORMAT = /^PARR:\d{4}:\d{4}$/;

export const reviewedWorks: ReviewedWork[] = [];

export const reviewedWorkById = new Map(reviewedWorks.map((w) => [w.id, w]));
