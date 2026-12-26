/**
 * The research infrastructure around P/A Institute (author's directive, 6 December 2026).
 * Roles are the author's. Status lines say only what exists; relations between units are divisions of work,
 * not legal, organisational, funding, licensing, or partnership relationships (none is stated here).
 */
export type Unit = {
  id: string;
  name: string;
  role: string;
  status: "active" | "accepting-enquiries" | "described" | "planned" | "separate";
  statusText: string;
  url?: string;
  /** Path on this site, when the unit lives here. */
  path?: string;
};

export const units: Unit[] = [
  { id: "institute", name: "P/A Institute", role: "Philosophical, Scientific, and Experimental Research", status: "active", statusText: "Publishing research and experiment records on this site.", path: "/research" },
  { id: "archive", name: "P/A Archive", role: "Research Preservation and Publication", status: "active", statusText: "Papers and original files are kept and served on this site. The separate archive site is offline (checked 27 December 2026).", path: "/publications" },
  { id: "review", name: "P/A Research Review", role: "Independent Research Auditing", status: "accepting-enquiries", statusText: "Accepting quotation requests by email. No review has been completed or published yet. No payment or manuscript upload is connected.", path: "/review" },
  { id: "editorial", name: "P/A Editorial", role: "Editorial and Scholarly Dissemination Support", status: "described", statusText: "Policies published. No editorial feature has been published yet.", path: "/editorial" },
  { id: "cscs", name: "CSCS", role: "Collective Research Credit and Evidence Infrastructure", status: "planned", statusText: "A research and pilot-development project. Record structures are prepared on this site; no connection is running and it provides no financial or credit service.", url: "https://cscs.painstitute.io" },
  { id: "fujie-denko", name: "Fujie Denko", role: "Engineering Implementation and Product Development", status: "separate", statusText: "A separate engineering undertaking with its own site. No legal, organisational, funding, licensing, or collaboration relationship with P/A Institute is stated here.", url: "https://fujiedenko.painstitute.io" },
];

/** How work may pass between units. Each line describes a possible flow, not an existing agreement. */
export const flows: { from: string; to: string; what: string }[] = [
  { from: "institute", to: "archive", what: "Finished works and their versions are preserved and given persistent records." },
  { from: "review", to: "archive", what: "A reviewed work is published in the Research Archive only with its author's permission (PARR identifier, separate from PAID)." },
  { from: "review", to: "editorial", what: "A reviewed work may be proposed for an editorial feature only with the author's permission; review fees have no bearing on selection." },
  { from: "review", to: "cscs", what: "Attribution and conditions-of-production records are kept in a form that could later connect to CSCS. Not connected." },
  { from: "institute", to: "fujie-denko", what: "Theory and experimental designs may inform engineering work. Any actual arrangement would be stated separately." },
];

export const independenceRules = [
  "P/A Research Review does not formally review the research of P/A Institute's representative; that requires an independent external expert.",
  "Research Review does not audit work that P/A Institute has been paid to edit or promote, and Editorial does not sell features.",
  "Payment for a review never changes a verdict, secures a feature, or secures a citation.",
  "CSCS records are not used to score, rank, blacklist, or sanction anyone.",
  "Fujie Denko is not described as a partner, sponsor, licensee, or client of any unit, because no such relationship has been established.",
];
