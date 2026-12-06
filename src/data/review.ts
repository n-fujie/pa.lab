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

export const auditCategories: { name: string; description: string }[] = [
  { name: "Comprehensive Audit", description: "Overall assessment of research quality and argumentative structure" },
  { name: "Regression Audit", description: "Identification of lost arguments, results, and theoretical advances across manuscript versions" },
  { name: "Theoretical Consistency Audit", description: "Examination of internal coherence and theoretical commitments" },
  { name: "Cross-Disciplinary Audit", description: "Evaluation of connections across disciplines" },
  { name: "Originality Audit", description: "Assessment of novelty relative to existing research" },
  { name: "Evidence Audit", description: "Verification of sources, citations, and evidential claims" },
  { name: "Reproducibility Audit", description: "Examination of computational methods, experimental data, and research code" },
  { name: "Counterargument Audit", description: "Identification of objections, counterexamples, and defeat conditions" },
  { name: "Publication Readiness Audit", description: "Assessment of readiness for public scholarly circulation" },
];

export type Verdict = "GO" | "CONDITIONAL GO" | "STOP";
export const verdicts: { code: Verdict; meaning: string }[] = [
  { code: "GO", meaning: "Ready for Public Circulation" },
  { code: "CONDITIONAL GO", meaning: "Revision Recommended" },
  { code: "STOP", meaning: "Substantial Issues Require Resolution" },
];
export const verdictDisclaimer =
  "A verdict is P/A Institute's research-audit assessment. It does not mean acceptance by a journal, and it is not a formal peer-review certification.";

export type ReviewService = {
  id: string;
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
  { id: "abstract-review", name: "Abstract Review", priceJPY: 3000, description: "Assessment of an abstract's claims, scope, and clarity, with suggested revisions.", available: true },
  { id: "manuscript-screening", name: "Manuscript Screening", priceJPY: 9800, description: "A first reading of the full manuscript: main strengths, main problems, and which audits would help.", available: true },
  { id: "comprehensive-audit", name: "Comprehensive Research Audit", priceJPY: 29800, description: "Comprehensive, Evidence, Counterargument, and Publication Readiness audits, with a GO / CONDITIONAL GO / STOP verdict.", available: true },
  { id: "advanced-theoretical-audit", name: "Advanced Theoretical Audit", priceJPY: 59800, description: "Adds Theoretical Consistency, Originality, Cross-Disciplinary, and Regression audits across manuscript versions.", available: true },
  { id: "reproducibility-audit", name: "Computational Reproducibility Audit", priceJPY: 98000, from: true, description: "Examination of research code, data, and computational methods; reruns where the materials allow. Quoted after scoping.", available: true },
  {
    id: "external-expert-review",
    name: "External Expert Review",
    priceJPY: null,
    description: "Review by an independent specialist outside P/A Institute, arranged only when a qualified reviewer has agreed to take on the work.",
    available: reviewOperations.externalReviewers > 0,
    unavailableReason: "Not yet offered: no independent external reviewer has been engaged. Enquiries are recorded so that the service can be arranged when one is.",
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
  { name: "Separation of payment and evaluation", body: "Paying for a review does not secure a favourable verdict, a citation, a feature, or any peer-review certification." },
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
  verdict?: Verdict;
  reviewMethod: string;
  /** The report as approved by the author, or null when the author did not approve publication of the report. */
  report: string | null;
  pdfUrl?: string;
  philpapersUrl?: string;
  philarchiveUrl?: string;
  doi?: string;
  /** Contests and corrections, in date order. */
  history: { date: string; kind: "review" | "contest" | "response" | "correction"; note: string }[];
  /**
   * Fields kept for a possible future connection to the Credit Score Communism System (a research prototype).
   * They record provenance only; nothing here is a score, a guarantee, or shared confidential evidence.
   */
  provenance?: { contributors: { name: string; role: string }[]; evidenceHashes: string[]; verifications: { by: string; date: string; outcome: string }[] };
};

export const PARR_FORMAT = /^PARR:\d{4}:\d{4}$/;

export const reviewedWorks: ReviewedWork[] = [];

export const reviewedWorkById = new Map(reviewedWorks.map((w) => [w.id, w]));
