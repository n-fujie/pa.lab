import { nodeById } from "@/data/research/nodes";
import { deployments } from "@/data/laboratory";

/**
 * Systems the institute has built or designed, by how far each exists. The stage is read from each
 * system's recorded status (data/research/nodes.ts) and is never raised above it: a design is not
 * shown as built, a local build is not shown as deployed.
 */
export type Stage = "public" | "experimental" | "local" | "development" | "design";

export const STAGE: Record<Stage, { en: string; ja: string }> = {
  public: { en: "Implemented · publicly available", ja: "実装済み・公開中" },
  experimental: { en: "Implemented · experimental", ja: "実装済み・試験運用" },
  local: { en: "Implemented · not publicly deployed", ja: "実装済み・非公開" },
  development: { en: "In development", ja: "開発中" },
  design: { en: "Design stage · not built", ja: "設計段階・未製作" },
};

const systemStages: [string, Stage, string | null][] = [
  ["xz-runtime", "public", "xzs-viewer"],
  ["xz-simulator", "public", null],
  ["tii", "experimental", "tii-archive"],
  ["xb-tro", "local", null],
  ["autonomous-rd", "local", null],
  ["zoitpcs", "development", null],
  ["robotics", "design", null],
];

/** Public source code of a system (repositories opened 23 December 2026). */
const sourceCode: Record<string, string> = {
  "xz-runtime": "https://github.com/n-fujie/xeno-ziran-runtime",
  "xz-simulator": "https://github.com/n-fujie/ziran-xeno-simulator",
  tii: "https://github.com/n-fujie/TII",
};

export const techSystems = systemStages.map(([id, stage, dep]) => {
  const n = nodeById.get(id)!;
  const d = dep ? deployments.find((x) => x.id === dep) : undefined;
  return { id, stage, title: n.title, subtitle: n.subtitle ?? null, summary: n.summary, status: n.status ?? null, notClaimed: n.notClaimed ?? [], url: d?.url ?? null, code: sourceCode[id] ?? null };
});

/** Public apps and deployments (data/laboratory.ts), with their recorded state. */
export const apps = deployments.filter((d) => d.url);
