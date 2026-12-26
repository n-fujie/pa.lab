/**
 * P/A Institute — Praxis / Agency: the community of research, education, engineering, bodily practice and
 * organizational experiment (author's directive, 26 December 2026).
 *
 * The nine programmes are quoted from Naoto Fujie, "Haupt Operation" (2026), section 34. They are an initial
 * arrangement, not nine fixed doctrines: never present them as final. The manuscript itself is not public here;
 * link it only once the author has approved an edition.
 * No number of members, no results of the community and no affiliation may be stated unless they exist.
 */

/** Public address of P/A in the Session messenger. It is not a secret; a wrong character sends applicants to a stranger. */
export const SESSION_ID = "051b38090a549e50375a0aa493ebb72a205629cbd0b5e5049ec4e46f8e7a06b34a";
/** The iPhone app's own link for a new message to an ID (session-ios 2.15.10, AppDelegate). Android and desktop register none. */
export const SESSION_IOS_LINK = `sessionmessenger://DM?sessionID=${SESSION_ID}`;
/** Longest message the free version of Session sends (libsession-util, STANDARD_CHARACTER_LIMIT; read 27 December 2026). */
export const SESSION_MESSAGE_LIMIT = 2000;
export const SESSION_DOWNLOAD = "https://getsession.org/download";

export const community = {
  name: "P/A Institute — Praxis / Agency",
  lead: "A community for research, education, engineering, bodily practice and organizational experiment.",
  intro: [
    "P/A Institute publishes research. It is now also becoming a place where people carry research out together: learning across fields, building technology, practising with the body, and testing how an organization can change itself.",
    "The community is at its beginning. The first group is planned as a small online one, of about five to fifteen people, so that its teaching, its shared work and its own rules can be examined closely.",
  ],
  directions: [
    { title: "Universal Learning", text: "Every field stays open to every participant. What you know now does not decide what you may study next." },
    { title: "Reducing Disciplinary Truncation", text: "Lowering how much is lost when a question is cut to fit one discipline, while keeping the distinctions and skills it needs." },
    { title: "Pioneering Creative Operational Shapes", text: "Finding the conditions under which repeated practice produces something new, and carrying those conditions elsewhere." },
    { title: "Maximizing the Capacity for Self-Revision", text: "The long-term direction of Rodenian Hyperagency: becoming able to revise knowledge, bodies, tools and purposes, and the way they are revised." },
    { title: "Organizational Self-Revision", text: "The community's own rules, teaching and use of resources can be questioned and changed by the people in it." },
    { title: "Independent Reproduction", text: "What is learned here should be able to continue elsewhere, without the founder and without P/A." },
  ],
  programmes: [
    { n: "I", title: "Haupt Operation", text: "The extraction, transplantation, reconstruction, and pioneering of educational and creative operational shapes.", href: "https://xenoantiphilosophy.substack.com/p/haupt-operation" },
    { n: "II", title: "The End of Disciplinary Science", text: "The formation, preservation, subtraction, and removal of disciplinary truncations and the pioneering of new research intervals.", href: null },
    { n: "III", title: "Operational Nihilism", text: "The formation, repetition, disengagement, and reconstruction of bodily operational shapes, including ON10.", href: "/research/programmes/operational-nihilism" },
    { n: "IV", title: "Philosophical Subject Formation", text: "Critical investigation of Negarestanian philosophical programs, the functional constitution of mind and spirit, and subject formation.", href: null },
    { n: "V", title: "Inferential Scorekeeping", text: "Practices concerning claims, evidence, inference, justification, counterarguments, conceptual authority, and correction.", href: null },
    { n: "VI", title: "Artificial Intelligence and Engineering", text: "AI development, software engineering, robotics, bodily augmentation, control engineering, mathematics, and scientific instrumentation.", href: "/technology" },
    { n: "VII", title: "Landian Creative Repetition", text: "The Inferior-Species Operational-Shape Repetitive Subject, the transformation of repetition, and the extraction and transplantation of generative patterns of creative operational shapes.", href: null },
    { n: "VIII", title: "Xenoscience and Zero Truncation", text: "The investigation of operational shapes unacquired through existing disciplinary, epistemic, and technological truncations.", href: "/research/programmes/xenoscience" },
    { n: "IX", title: "CSCS Organizational Experiment", text: "Collective resources, contracts, resource allocation, evaluation, recourse, collective guarantees, and organizational self-revision.", href: "https://cscs.painstitute.io/" },
  ] as { n: string; title: string; text: string; href: string | null }[],
  programmesNote:
    "The initial arrangement given in Haupt Operation. These are not nine fixed doctrines: participants may propose new programmes, and divide, merge or end existing ones. Haupt Operation is not placed above the others.",
  /** From sections 35 and 36 of the manuscript, in plain words. */
  conditions: [
    "You decide which activities to take part in, and you can leave at any time.",
    "Bodily practices are always your own choice. You can refuse, stop or resume them.",
    "You may criticize the programmes, the methods and the founder's philosophy.",
    "Credit and ownership for shared work are agreed before the work begins, and leaving does not erase your contribution.",
    "If an activity ever has a fee, the fee and what it covers are stated before you join it.",
  ],
  support:
    "Taking part and giving money are separate. Financial support is voluntary, is not asked for when you apply, and has no effect on whether you can take part, on your right to speak or object, or on anyone's authority here.",
};

/** What an applicant is asked. The form only builds a message in the browser; the site receives nothing. */
export const joinQuestions = [
  { id: "about", label: "A short introduction", hint: "Any name you like. A real name is not needed." },
  { id: "practice", label: "What you research or practise now", hint: "Study, work, art, sport, care or something you do on your own all count." },
  { id: "explore", label: "What you want to explore next", hint: "It does not have to match what you already do." },
  { id: "reason", label: "Why you want to join P/A", hint: "A few sentences are enough." },
] as const;

export type JoinAnswers = Record<(typeof joinQuestions)[number]["id"], string>;

export function joinMessage(a: JoinAnswers): string {
  return ["Join P/A", ...joinQuestions.map((q) => `${q.label}:\n${a[q.id].trim()}`)].join("\n\n");
}
