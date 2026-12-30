import { fullTitle, records, type CatalogRecord } from "@/lib/catalog";
import { nodeById } from "@/data/research/nodes";
import { programmeById } from "@/data/programmes";
import { areasOf, type AreaId } from "@/data/areas";
import { editionsOf } from "@/lib/press";
import type { ProgrammeId } from "@/lib/catalog";

/**
 * Major theories of P/A Institute and the published works that carry them.
 *
 * Nothing here is inferred beyond the catalogue: a theory's first appearance is the earliest dated
 * catalogue record whose title, subtitle or keywords name it (it is not a formation date, which only
 * the author can record); its works are the records that name it; its core proposition is quoted from
 * a recovered source (research nodes or programme descriptions) or, failing that, from the opening of
 * a work's own abstract, with the work named.
 */
type TheoryDef = {
  id: string;
  title: string;
  /** Matched against title, subtitle and keywords, case-insensitively. */
  pattern: string;
  node?: string;
  programme?: ProgrammeId;
  /** P/A Press theory lineage, when one exists (/press/series/<id>). */
  series?: string;
  /** A page on this site devoted to the theory. */
  page?: string;
};

const defs: TheoryDef[] = [
  { id: "complete-animism", title: "Complete Animism", pattern: "complete(d)? animism" },
  { id: "score-society", title: "AI-Scored Society", pattern: "score[ds]? (society|societies|civili[sz]ation|capitalism)|credit[- ]scor", programme: "marxian-political-economy" },
  { id: "audit-philosophy", title: "Audit Philosophy and DDAT", pattern: "audit philosophy|\\bDDAT\\b|dialectical direction audit", node: "audit-philosophy", series: "audit-philosophy" },
  { id: "marx-machine", title: "The Marx Machine", pattern: "marx machine", programme: "marxian-political-economy", page: "/capital" },
  { id: "machine-ecological-whole", title: "Critique of the Machine-Ecological Whole", pattern: "machine-ecological" },
  { id: "trigger-philosophy", title: "Trigger Philosophy", pattern: "trigger philosophy" },
  { id: "ziran-system", title: "Ziran System", pattern: "ziran system", node: "ziran-system" },
  { id: "operational-nihilism", title: "Operational Nihilism", pattern: "operational nihilism|nihilistic operationalism", node: "nihilistic-operationalism", programme: "operational-nihilism", series: "operational-nihilism" },
  { id: "xenoantiphilosophy", title: "Xenoantiphilosophy", pattern: "xenoantiphilosoph", node: "xenoantiphilosophy" },
  { id: "operational-shape-realism", title: "Operational-Shape Realism", pattern: "operational[- ]shape realis", node: "osr", programme: "operational-shape-realism", series: "operational-shape-realism" },
  { id: "non-closure", title: "Non-Closure Realism", pattern: "non-closure", node: "non-closure" },
  { id: "xenoscience", title: "Xenoscience", pattern: "xenoscien", node: "xenoscience", programme: "xenoscience", series: "xenoscience" },
  { id: "gaisho", title: "GAISHO", pattern: "gaisho", node: "gaisho" },
  { id: "anescire", title: "ANESCIRE", pattern: "anescire", node: "anescire" },
  { id: "body-without-commands", title: "The Body Without Commands", pattern: "body without commands", node: "body-without-commands" },
  { id: "xenobody", title: "XenoBody / Xeno-Embodiment", pattern: "xenobod|xeno-embodi", node: "xenobody", series: "xenobody" },
  { id: "xenoneural-engineering", title: "Xenoneural Engineering", pattern: "xenoneural|xeno-neural|xenosnn", programme: "embodied-intelligence", series: "xenoneural-engineering" },
  { id: "philosophical-ai", title: "Philosophical AI", pattern: "philosophical ai\\b", node: "philosophical-ai" },
  { id: "alien-sensor-realism", title: "Alien Sensor Realism", pattern: "alien sensor realism", programme: "alien-realism", series: "alien-sensor-realism" },
  { id: "transcendental-dissolution", title: "Transcendental Clues / Transcendental Dissolution", pattern: "transcendental clues|transcendental dissolution", programme: "transcendental-dissolution", series: "transcendental-clues" },
  { id: "operaexgenesis", title: "Operaexgenesis", pattern: "operaexgen", series: "operaexgenesis" },
  { id: "project-federa", title: "Project Federa", pattern: "project federa", series: "project-federa" },
];

const textOf = (r: CatalogRecord) => `${fullTitle(r)} ${r.firstTitle ?? ""} ${(r.sitePaper?.keywords ?? r.keywords ?? []).join(" ")}`;
const boilerplate = /^New paper published\. This paper is part of my ongoing research/;

function firstSentence(t: string) {
  const s = t.replace(/\s+/g, " ").trim();
  const m = s.match(/^(.{60,420}?[.!?])(\s|$)/);
  return m ? m[1] : s.slice(0, 300) + (s.length > 300 ? "…" : "");
}

export type Theory = TheoryDef & {
  works: CatalogRecord[];
  first: CatalogRecord | null;
  latest: CatalogRecord | null;
  order: number;
  proposition: { text: string; source: string; sourceWork?: CatalogRecord } | null;
  areas: AreaId[];
  related: string[];
};

const built = defs.map((d) => {
  const re = new RegExp(d.pattern, "i");
  // One record per work: past editions of the same work are left out.
  const seen = new Set<string>();
  const works = records
    .filter((r) => re.test(textOf(r)))
    .sort((a, b) => (a.publicationDate ?? "9999").localeCompare(b.publicationDate ?? "9999"))
    .filter((r) => {
      if (seen.has(r.id)) return false;
      for (const e of [r.id, ...editionsOf(r.id).map((x) => x.id)]) seen.add(e);
      return true;
    });
  const dated = works.filter((r) => r.publicationDate);
  const node = d.node ? nodeById.get(d.node) : undefined;
  const prog = d.programme ? programmeById.get(d.programme) : undefined;
  let proposition: Theory["proposition"] = null;
  if (node?.summary) proposition = { text: node.summary, source: "Research summary recovered from the institute's published research pages" };
  else if (prog) proposition = { text: prog.summary.en, source: `Description of the research programme “${prog.title}”` };
  else {
    const w = [...works].reverse().find((r) => r.abstract && r.abstract.length > 120 && !boilerplate.test(r.abstract));
    if (w) proposition = { text: firstSentence(w.abstract!), source: "Opening of the abstract of", sourceWork: w };
  }
  const tally = new Map<AreaId, number>();
  for (const r of works) for (const a of areasOf(r.id)) tally.set(a, (tally.get(a) ?? 0) + 1);
  const areas = [...tally.entries()].sort((a, b) => b[1] - a[1]).filter(([, n], i) => i === 0 || n >= works.length * 0.25).slice(0, 3).map(([a]) => a);
  return { ...d, works, first: dated[0] ?? null, latest: dated.at(-1) ?? null, proposition, areas, order: 0, related: [] as string[] };
});

// Related theories: those sharing at least two works, strongest first.
for (const t of built) {
  const ids = new Set(t.works.map((r) => r.id));
  t.related = built
    .filter((u) => u.id !== t.id)
    .map((u) => [u.id, u.works.filter((r) => ids.has(r.id)).length] as const)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id]) => id);
}

/** Ordered by first appearance in the catalogue; theories with no dated work come last. */
export const theories: Theory[] = built
  .sort((a, b) => (a.first?.publicationDate ?? "9999").localeCompare(b.first?.publicationDate ?? "9999") || a.title.localeCompare(b.title))
  .map((t, i) => ({ ...t, order: i + 1 }));

export const theoryById = new Map(theories.map((t) => [t.id, t]));

const theoryRes = theories.map((t) => ({ t, re: new RegExp(t.pattern, "i") }));
/** Theories a work names (by the same title/keyword match), for every edition of it. */
export const theoriesOf = (r: CatalogRecord) => theoryRes.filter(({ re }) => re.test(textOf(r))).map(({ t }) => t);
