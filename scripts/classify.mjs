/**
 * Research areas and research types for every catalog record, read from the work's content.
 *
 *   node scripts/extract-text.mjs            extract text from the P/A Press store into ~/PA-Press/text
 *   node scripts/classify.mjs [text-dir]     write src/data/catalog/classification.json
 *
 * <text-dir> holds <record id>.txt: the opening of the work's full text, extracted from the files in the
 * P/A Press store (pdftotext for PDF, textutil for DOCX, the file itself for TXT/MD).
 * Content used, in order of weight: abstract and keywords, full text, then title and subtitle.
 * A record with neither abstract nor full text is classified from its title and subtitle and marked
 * basis "title", so the site can say so. The result is an index aid, not the author's own classification.
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

import { PRESS_HOME } from "./press-store.mjs";
const textDir = process.argv[2] || join(PRESS_HOME, "text");
const records = JSON.parse(readFileSync("src/data/catalog/publications.json", "utf8")).records;
const sitePapers = JSON.parse(readFileSync("src/data/catalog/site-papers.json", "utf8"));
const siteList = sitePapers.papers.map((p) => { const v = p.versions[p.versions.length - 1]; return { id: p.id, title: v.title, subtitle: v.subtitle ?? null, abstract: v.abstract ?? null, keywords: v.keywords ?? [] }; });
// Corrections after reading the work (title, abstract and opening of the text): { "<id>": { areas?, type?, reason } }.
const overrides = existsSync("src/data/catalog/classification-overrides.json") ? JSON.parse(readFileSync("src/data/catalog/classification-overrides.json", "utf8")).records : {};

// Each term is a regular expression; weight 1 unless given.
const AREAS = {
  "ai-autonomous-science": [
    [/\bartificial intelligence\b/g, 2], [/\bAI\b/g, 0.4], [/\bAI (systems?|models?|research|labou?r|development|alignment|safety|consciousness)\b/g, 1.5], [/\bmachine learning\b/g, 2], [/\b(large )?language models?\b/g, 2], [/\bLLMs?\b/g, 2],
    [/\bautonomous (science|physics|scientific)/g, 3], [/\bautomated (science|physics|scientific|discovery)/g, 3], [/\bxeno-?scien/g, 2], [/\bAI scientist/g, 3],
    [/\b(reinforcement|deep) learning\b/g, 2], [/\bagents?\b/g, 0.5], [/\bself-revis/g, 1], [/\bnonhuman science\b/g, 2], [/\bhuman-independent\b/g, 1],
  ],
  "technology-engineering": [
    [/\brobot(s|ic|ics)?\b/g, 2], [/\bsensors?\b/g, 1.5], [/\bsimulator\b/g, 2], [/\bsoftware\b/g, 2], [/\bimplementation\b/g, 1], [/\bimplemented\b/g, 1.5],
    [/\bhardware\b/g, 2], [/\binfrastructure\b/g, 1], [/\benergy (generation|system|independence)/g, 2], [/\bdevices?\b/g, 1], [/\bengineering\b/g, 1.5],
    [/\barchitecture\b/g, 0.7], [/\bprototype\b/g, 2], [/\bgithub\b/gi, 2], [/\bsource code\b/g, 2], [/\bcomputing substrate/g, 2], [/\bspatial computing\b/g, 2],
    [/\bphotonic|\bsemiconductor|\bcircuit/g, 1.5], [/\bAPI\b/g, 1],
  ],
  "neurotechnology-embodied-control": [
    [/\bspiking neural networks?\b/g, 3], [/\bSNNs?\b/g, 3], [/\bneuromorphic\b/g, 3], [/\bxeno-?neural\b/g, 3], [/\bneur(on|al|o)\w*/g, 1],
    [/\bbrain\b/g, 1.5], [/\bembodi(ed|ment)\b/g, 1.5], [/\bsensorimotor\b/g, 2.5], [/\bmotor (control|cortex)/g, 2.5], [/\bbod(y|ily|ies)\b/g, 0.7],
    [/\bmuscle|\bmyo\w+|\bproprioce/g, 2], [/\bplasticity\b/g, 2], [/\bbrain-computer|\bBCI\b/g, 3], [/\bprosthe/g, 2.5], [/\bnervous system\b/g, 2],
  ],
  "philosophy-scientific-method": [
    [/\bontolog\w*/g, 1], [/\brealism\b/g, 0.8], [/\bepistemolog\w*/g, 1.5], [/\bphilosophy of science\b/g, 3], [/\bscientific method/g, 3], [/\bmethodolog\w*/g, 1],
    [/\bKant\w*/g, 1], [/\bHegel\w*/g, 1], [/\bmetaphysic\w*/g, 1.2], [/\bdialectic\w*/g, 0.8], [/\bnihilism\b/g, 1], [/\bobservation\b/g, 0.6],
    [/\bfalsif\w*/g, 1.5], [/\bexplanation\b/g, 0.6], [/\bscientific (realism|theory|theories|practice|revision)/g, 2], [/\bthing-in-itself\b/g, 1.5],
    [/\bphenomenolog\w*/g, 0.8], [/\bspeculative realism|\bobject-oriented ontology\b/g, 2],
  ],
  "consciousness-intelligence": [
    [/\bconscious(ness)?\b/g, 2.5], [/\bmind\b/g, 1.5], [/\bcogniti\w*/g, 1.5], [/\bintelligen(ce|t)\b/g, 1], [/\bthinking\b/g, 1], [/\bthought\b/g, 0.7],
    [/\breason(ing)?\b/g, 0.7], [/\brationality\b/g, 1.2], [/\bsubjectiv\w*/g, 1.2], [/\bfree will\b/g, 2], [/\bqualia\b/g, 3], [/\bself-awareness|\bselfhood\b/g, 2],
    [/\bmemory\b/g, 1], [/\bperception\b/g, 1], [/\bunderstanding\b/g, 0.5], [/\bsentien\w*/g, 2.5],
  ],
  "political-economy-society": [
    [/\bcapital(ism|ist)?\b/g, 1.5], [/\blabou?r(-power| power)?\b/g, 1.5], [/\bMarx\w*/g, 2], [/\bwages?\b/g, 2], [/\bpolitical economy\b/g, 3], [/\beconom(y|ic|ics)\b/g, 1],
    [/\bsociety\b/g, 1], [/\bsocial\b/g, 0.6], [/\binstitution(s|al)?\b/g, 0.8], [/\bsurveillance\b/g, 2], [/\bownership\b/g, 1.5], [/\bstate power|\bthe state\b/g, 1],
    [/\bcivili[sz]ation\b/g, 1], [/\bpolitic(s|al)\b/g, 1], [/\brights?\b/g, 0.6], [/\bmarkets?\b/g, 1], [/\bworkers?\b/g, 1.5], [/\bexploitation\b/g, 1.5],
    [/\bcommodit(y|ies)\b/g, 1.5], [/\bproduction\b/g, 0.6], [/\blaw\b/g, 0.4], [/\bscore society|\bghost-work/gi, 3],
  ],
};

// Research type. Strong, specific evidence is required; otherwise the work is a theoretical paper.
const TYPES = [
  ["implemented-system", [/\bgithub\.com\b/gi, /\bsource code\b/g, /\bversion \d+\.\d+\.\d+/g, /\bv\d+\.\d+\.\d+\b/g, /\bApp Store\b/g, /\bwe (implemented|built|developed) (a|an|the)\b/gi, /\bthe implementation (is|was)\b/gi], 3],
  ["simulation-study", [/\bsimulation (results|runs|study|experiment)/gi, /\b\d[\d,]* (runs|seeds|episodes|trials)\b/g, /\bwe (ran|simulated)\b/gi, /\bpre-?registered\b/gi, /\bconfirmatory\b/gi, /\bbaseline\b/gi, /\bablation\b/gi], 3],
  ["hypothesis-proposal", [/\btestable\b/gi, /\bfalsifiab\w*/gi, /\b(research|experimental|measurement|gating) protocol\b/gi, /\bexperimental design\b/gi, /\bpre-?registration\b/gi, /\bfalsification conditions?\b/gi], 3],
  ["technology-concept", [/\bconceptual design\b/gi, /\bspeculative design\b/gi, /\bfuture technolog/gi, /\bproposed (system|architecture|device)\b/gi, /\bwould (enable|allow)\b/gi, /\bblueprint\b/gi, /\bdesign proposal\b/gi], 4],
];

// Acronyms (AI, SNN, BCI, LLM, API) match case-sensitively; every other term ignores case.
const ci = (re) => (/[A-Z]{2,}/.test(re.source) ? re : new RegExp(re.source, re.flags.includes("i") ? re.flags : re.flags + "i"));
for (const terms of Object.values(AREAS)) for (const t of terms) t[0] = ci(t[0]);
const count = (text, re) => (text.match(re) || []).length;
// A title or subtitle that names its own method settles the type when there is no other text.
const TITLE_TYPES = [
  ["simulation-study", /\b(computational (study|investigation)|simulation study|counterfactual simulation|stress tests?|benchmark|exploratory computational)\b/i],
  ["hypothesis-proposal", /\b(protocol|research program(me)?|experimental inquiry|empirical test)\b/i],
];
const norm = (s) => (s ?? "").replace(/\s+/g, " ");

function scoreAreas(parts) {
  const out = {};
  for (const [area, terms] of Object.entries(AREAS)) {
    let s = 0;
    for (const [text, w, words] of parts) {
      if (!text) continue;
      let raw = 0;
      for (const [re, tw] of terms) raw += count(text, re) * tw;
      s += w * (raw / Math.max(words, 150)) * 1000;
    }
    out[area] = Math.round(s * 10) / 10;
  }
  return out;
}

function classify(r) {
  const file = join(textDir, `${r.id}.txt`);
  const full = existsSync(file) ? readFileSync(file, "utf8") : "";
  const abs = norm([r.abstract, (r.keywords ?? []).join(". ")].filter(Boolean).join(" "));
  const head = norm(`${r.title} ${r.subtitle ?? ""}`);
  const wc = (t) => t.split(/\s+/).filter(Boolean).length;
  const absUseful = abs.length > 200 && !/^New paper published\. This paper is part of my ongoing research/.test(abs);
  const basis = full.length > 500 ? "full-text" : absUseful ? "abstract" : "title";
  // The work's own abstract or opening states its subject; it outweighs the rest of the text.
  const words = full.split(/\s+/);
  const at = words.findIndex((w) => /^abstract[:.]?$/i.test(w));
  const opening = words.slice(at >= 0 && at < 1500 ? at : 0, (at >= 0 && at < 1500 ? at : 0) + 600).join(" ");
  const parts = [
    [absUseful ? abs : "", 3, wc(abs)],
    [opening, basis === "full-text" ? 3 : 0, wc(opening)],
    [full, basis === "full-text" ? 1 : 0, wc(full)],
    [head, basis === "title" ? 4 : 1, wc(head)],
  ];
  const scores = scoreAreas(parts);
  // Philosophy vocabulary runs through nearly every work; it leads only when nothing else is close.
  const adj = { ...scores, "philosophy-scientific-method": scores["philosophy-scientific-method"] * 0.75 };
  const ranked = Object.entries(adj).sort((a, b) => b[1] - a[1]);
  const top = ranked[0][1];
  let areas = ranked.filter(([, s], i) => i === 0 || (s >= top * 0.55 && s > 2)).slice(0, 3).map(([a]) => a);
  if (top === 0) areas = ["philosophy-scientific-method"];

  const typeText = basis === "title" ? head : `${absUseful ? abs : ""} ${full.split(/\s+/).slice(0, 3000).join(" ")}`;
  let type = "theoretical-paper", evidence = [];
  for (const [t, res, need] of TYPES) {
    const hits = res.map((re) => [String(re), count(typeText, re)]).filter(([, n]) => n > 0);
    const total = hits.reduce((a, [, n]) => a + n, 0);
    if (hits.length >= 2 && total >= need) { type = t; evidence = hits.map(([re, n]) => `${re.replace(/^\/|\/\w*$/g, "")} ×${n}`); break; }
  }
  if (type === "theoretical-paper") for (const [t, re] of TITLE_TYPES) if (re.test(head)) { type = t; evidence = [`title: ${head.match(re)[0]}`]; break; }
  const o = overrides[r.id];
  if (o) return { areas: o.areas ?? areas, type: o.type ?? type, basis, reviewed: o.reason, scores };
  return { areas, type, basis, scores, ...(evidence.length ? { typeEvidence: evidence } : {}) };
}

const out = {};
for (const r of [...siteList, ...records]) out[r.id] = classify(r);
const tally = (f) => Object.values(out).reduce((a, x) => { for (const k of [].concat(f(x))) a[k] = (a[k] ?? 0) + 1; return a; }, {});
writeFileSync(
  "src/data/catalog/classification.json",
  JSON.stringify({
    schema: "pa-classification/1",
    note: "Research areas and research types read from each work's abstract, keywords and full text (scripts/classify.mjs). Records with neither abstract nor full text are classified from title and subtitle and carry basis \"title\". An index aid, not the author's own classification.",
    records: out,
  }, null, 1) + "\n",
);
console.log("records", Object.keys(out).length);
console.log("primary", tally((x) => x.areas[0]));
console.log("any area", tally((x) => x.areas));
console.log("type", tally((x) => x.type));
console.log("basis", tally((x) => x.basis));
