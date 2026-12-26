/**
 * Rodenian Hyperagency: long-term research direction (author's directive, 26 December 2026).
 * `statement`, the title and the research areas are the author's own wording; do not paraphrase them.
 * No hyperagent is described as existing, and the rate of self-revision is never reduced to the number or speed of changes.
 */
/** The author's own publication of Haupt Operation, 26 December 2026. The full text is for Substack subscribers. */
export const HAUPT_URL = "https://xenoantiphilosophy.substack.com/p/haupt-operation";

export const hyperagency = {
  id: "rodenian-hyperagency",
  title: "Rodenian Hyperagency",
  titleJa: "ローデン的ハイパーエージェンシー",
  subtitle: "Maximizing the Capacity for Self-Revision",
  subtitleJa: "自己改訂能力の最大化",
  statement: [
    "P/A pursues the development of Rodenian Hyperagents capable of revising not only their knowledge, behavior, and objectives, but also the bodily, cognitive, computational, technological, and organizational conditions of their own constitution.",
    "The objective is to maximize the capacity for self-revision, including the capacity to revise the mechanisms through which subsequent revisions are generated.",
    "Education, artificial intelligence, bodily engineering, philosophical inquiry, and institutional experimentation constitute interconnected domains of this research program.",
    "Hyperagency is not a predetermined form of human perfection. It is an open-ended investigation into the transformation of the conditions of agency itself.",
  ],
  areas: [
    "Bodily Self-Revision",
    "Cognitive Self-Revision",
    "Computational Self-Revision",
    "Conceptual Self-Revision",
    "Objective and Evaluation Revision",
    "Metacognitive Self-Modification",
    "Organizational Self-Revision",
    "Creative Operational-Shape Generation",
    "Rodenian Disconnection",
    "Recursive Operaexgenesis",
  ],
  indicatorsNote: {
    en: "Maximizing self-revision does not mean making more changes or making them faster. Five indicators are examined independently and are not combined into one score.",
    ja: "自己改訂率の最大化は、変更の回数や速度の最大化ではありません。次の5つを独立した研究指標として扱い、1つの点数にまとめません。",
  },
  indicators: [
    { en: "Revisable operational range", ja: "改訂可能な作動範囲", q: { en: "Which operations can be revised, and which remain out of reach?", ja: "どの作動を改訂でき、どれには届かないのか。" } },
    { en: "Function after revision", ja: "改訂後の機能", q: { en: "What still works, what is gained and what is lost?", ja: "改訂の後に何が働き、何を得て、何を失うのか。" } },
    { en: "Capacity for further revision", ja: "再改訂能力", q: { en: "Can the revised agent revise itself again, including the way it revises?", ja: "改訂の仕方そのものを含めて、もう一度改訂できるのか。" } },
    { en: "Verifiability", ja: "検証可能性", q: { en: "Can the change and its effects be checked?", ja: "変化とその結果を確かめられるのか。" } },
    { en: "Change in dependencies", ja: "依存関係の変化", q: { en: "Which dependencies end, and which new ones are formed?", ja: "どの依存が終わり、どの依存が新たに生じるのか。" } },
  ],
  haupt: {
    title: "Haupt Operation",
    en: "Haupt Operation is the practice of forming, transplanting and opening up educational operational shapes. Rodenian Hyperagency is the long-term research direction it connects to: the capacity of bodies, intelligence, artificial intelligence and organizations to revise themselves.",
    ja: "Haupt Operationは、教育的作動形状を形成し、移植し、開拓する実践です。Rodenian Hyperagencyは、身体、知性、人工知性、組織の自己改訂能力に関する長期的な研究方向として、この実践に接続します。",
  },
  status: {
    en: "An open-ended research and practice programme. No hyperagent has been realized, and none is claimed here.",
    ja: "開放端的な研究・実践プログラムです。ハイパーエージェントは実現しておらず、実現したとも主張しません。",
  },
  references: [
    { authors: "David Roden", year: "2025", title: "The Good, The Bad and the Grimdark: Why Technological Mastery Precludes Collective Self-Mastery", where: "Technophany 4 (1)", href: "https://doi.org/10.54195/technophany.23513" },
    { authors: "Zhang, J., Zhao, B., Yang, W., Foerster, J., Clune, J., Jiang, M., Devlin, S., Shavrina, T.", year: "2026", title: "Hyperagents", where: "arXiv:2603.19461", href: "https://arxiv.org/abs/2603.19461" },
  ],
  /** The author's works named as references. `record: null` without a `url` means no public text has been identified. */
  works: [
    { title: "RODENIAN", record: "zenodo-23723750" },
    { title: "Operational Nihilism", record: "zenodo-25001133" },
    { title: "Xenoscience", record: "zenodo-24640445" },
    { title: "Operagear", record: null, url: "https://philarchive.org/rec/FUJOAI", where: "PhilArchive" },
    { title: "Haupt Operation", record: null, url: HAUPT_URL, where: "Substack, for free subscribers" },
    { title: "Project Federa", record: "pp-FUJPFO-2" },
  ] as { title: string; record: string | null; url?: string; where?: string }[],
  source: "Author's directive, 26 December 2026",
};
