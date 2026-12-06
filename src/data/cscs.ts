/**
 * Records prepared for a possible future connection to the Credit Score Communism System (CSCS).
 *
 * CSCS is a research, institutional-design and pilot-development project (https://cscs.platodesignlab.com).
 * It is not running as an evidence or credit infrastructure, and nothing here is connected to it.
 *
 * Purpose: a basis for verifying evidence about researchers' contributions, later uses of their research,
 * missing attribution, and institutional exclusion.
 *
 * Rules (checked in src/tests/unit/cscs.test.ts):
 *  - every claim carries an epistemic status; allegations, claims under verification and verified facts are never merged;
 *  - no record type has a score, rank, rating or blacklist field, and nothing is derived from records automatically;
 *  - a finding about a named person or institution is published only once verified and after they were asked to respond;
 *  - health and personal details are recorded only with explicit consent.
 *
 * All record lists are empty: no such records exist yet. Do not add examples or placeholders.
 */

export const cscsStatus = {
  state: "planned" as const,
  note: "CSCS is at the research and planning stage. No connection between P/A Research Review and CSCS is running, no evidence is shared through it, and it offers no financial or credit guarantee.",
};

/** The status of every claim. The order is not a ranking of truth: a rejected claim is as important to keep as a verified one. */
export type EpistemicStatus = "allegation" | "under-verification" | "verified" | "rejected" | "withdrawn";

export const epistemicStatusLabel: Record<EpistemicStatus, string> = {
  allegation: "Allegation — stated, not yet examined",
  "under-verification": "Under verification — evidence being examined",
  verified: "Verified — supported by the evidence cited",
  rejected: "Rejected — not supported by the evidence",
  withdrawn: "Withdrawn by the person who made it",
};

/** Evidence is referred to by hash; the file itself is held by its owner unless they choose otherwise. */
export type EvidenceRef = { sha256: string; description: string; date?: string; heldBy: string; public: boolean };

type Claim = {
  id: string;
  status: EpistemicStatus;
  statement: string;
  evidence: EvidenceRef[];
  /** Who asserts it. */
  assertedBy: string;
  recordedOn: string;
  /** Required before a "verified" finding about another party is published. */
  responseSought?: { from: string; date: string; response?: string };
};

/** Research Provenance — where a work and its versions came from, by dated, hashed evidence. */
export type ResearchProvenance = { id: string; workRef: string; versions: { date: string; sha256: string; note?: string }[]; claims: Claim[] };

/** Research Contribution Records — who contributed what (ideas, text, data, code, labour, equipment, funding). */
export type ResearchContributionRecord = { id: string; workRef: string; contributor: string; kind: "idea" | "text" | "data" | "code" | "labour" | "equipment" | "funding" | "other"; claims: Claim[] };

/** Evidence of Research Appropriation — documented later use of research without adequate attribution. */
export type AppropriationEvidence = { id: string; sourceWorkRef: string; laterUseRef: string; claims: Claim[] };

/** Attribution Disputes — disagreements about attribution, with each side's account and the outcome. */
export type AttributionDispute = { id: string; parties: string[]; subject: string; claims: Claim[]; outcome?: { date: string; summary: string; status: EpistemicStatus } };

/**
 * Researcher-Body Capital — the material conditions a researcher's work depends on (time, health, labour,
 * equipment, funding, institutional access), as documented by the researcher. Descriptive; never a measure of the person.
 */
export type ResearcherBodyCapitalRecord = {
  id: string;
  researcher: string;
  consentToRecord: true;
  conditions: { kind: "time" | "health" | "labour" | "equipment" | "funding" | "institutional-access" | "other"; description: string; claims: Claim[] }[];
};

/**
 * Researcher Discard Threshold — documented points at which support for a researcher was withdrawn or access ended
 * (e.g. end of a contract, loss of affiliation, refusal of resources), with the stated reasons and the evidence.
 * It records events; it does not predict or decide anything about anyone.
 */
export type DiscardThresholdRecord = { id: string; researcher: string; institution: string; date: string; event: string; statedReason?: string; claims: Claim[] };

/** Collective Evidence Verification — independent checks of a claim by more than one verifier. */
export type CollectiveVerification = { id: string; claimId: string; verifications: { verifier: string; date: string; outcome: "supports" | "does-not-support" | "inconclusive"; note: string }[] };

/** Institutional Accountability — what was asked of an institution about a verified finding, and what it answered. */
export type InstitutionalAccountabilityRecord = { id: string; institution: string; findingIds: string[]; requests: { date: string; request: string; response?: string; responseDate?: string }[] };

export const cscsRecordTypes: { name: string; description: string }[] = [
  { name: "Research Provenance", description: "Where a work and its versions came from, shown by dated and hashed evidence." },
  { name: "Research Contribution Records", description: "Who contributed what to a work: ideas, text, data, code, labour, equipment, funding." },
  { name: "Evidence of Research Appropriation", description: "Documented later uses of research without adequate attribution." },
  { name: "Attribution Disputes", description: "Disagreements about attribution, with each party's account and the outcome." },
  { name: "Researcher-Body Capital", description: "The material conditions a researcher's work depended on, as documented by the researcher, with consent." },
  { name: "Researcher Discard Threshold", description: "Documented points at which support or access was withdrawn from a researcher, with stated reasons and evidence." },
  { name: "Collective Evidence Verification", description: "Independent checks of the same claim by more than one verifier." },
  { name: "Institutional Accountability", description: "Requests made to institutions about verified findings, and their responses." },
];

export const cscsSafeguards = [
  "Allegations, claims under verification, verified facts, and rejected claims are recorded with their status and never merged.",
  "No personal credit score, ranking, or rating is computed from these records.",
  "No blacklist is kept, and nothing triggers an automatic social or institutional sanction.",
  "A finding about a named person or institution is published only once verified, and only after they have been asked to respond.",
  "Health and personal details are recorded only with the explicit consent of the person concerned.",
];

export const cscsRecords = {
  provenance: [] as ResearchProvenance[],
  contributions: [] as ResearchContributionRecord[],
  appropriation: [] as AppropriationEvidence[],
  disputes: [] as AttributionDispute[],
  bodyCapital: [] as ResearcherBodyCapitalRecord[],
  discardThreshold: [] as DiscardThresholdRecord[],
  verification: [] as CollectiveVerification[],
  accountability: [] as InstitutionalAccountabilityRecord[],
};
