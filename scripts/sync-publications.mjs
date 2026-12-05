#!/usr/bin/env node
/**
 * Builds src/data/catalog/publications.json from public sources:
 *   - Zenodo records API, author name "Naoto, Fujie" (latest version of each concept record)
 *   - ORCID public API, works on 0009-0003-0435-181X
 *   - PhilPapers / PhilArchive record URLs listed on the author's own site (philpapers-source.json)
 * Nothing is inferred into identifiers: DOIs, record URLs and dates are copied from the source.
 * If any source fails, the script exits without touching the existing catalog,
 * so the last verified dataset is retained.
 *
 * Usage: node scripts/sync-publications.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "src/data/catalog/publications.json");
const ORCID = "0009-0003-0435-181X";
const AUTHOR_NAMES = new Set(["naoto, fujie", "fujie, naoto", "naoto fujie", "fujie naoto"]);
/** Record ids the author supplied for explicit verification. */
const SUPPLIED_IDS = [23364381, 23358621, 23333621, 23503672, 23454884, 23471742, 23492869, 23552199, 23551213, 23537455, 23536742, 23607953, 23614820, 24152470, 24112763, 24718726, 24711177];

const norm = (t) => t.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, " ").trim();
const stripHtml = (h) => (h || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

async function getJson(url, headers = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { accept: "application/json", "user-agent": "pa-institute-site-sync/1.0 (+https://github.com/n-fujie/pa.lab)", ...headers }, signal: AbortSignal.timeout(60000) });
      if (res.ok) return await res.json();
      if (res.status < 500 && res.status !== 429) throw new Error(`HTTP ${res.status} ${url}`);
    } catch (e) {
      if (attempt === 3) throw e;
    }
    await new Promise((r) => setTimeout(r, 2000 * attempt));
  }
}

/** Zenodo titles separate title and subtitle with two or more spaces. Colons are left as written. */
function splitTitle(raw) {
  const parts = raw.trim().split(/\s{2,}/);
  if (parts.length > 1) return { title: parts[0].trim(), subtitle: parts.slice(1).join(" ").trim() };
  return { title: raw.trim(), subtitle: null };
}

// Nine research areas (author's directive, 5 December 2026). Title keywords are an index aid, not the author's classification.
const PROGRAMMES = [
  ["transhumanism-posthumanism", ["transhuman", "posthuman", "augmentation", "reversible", "embodiment", "xenobody", "bodies", "successor", "prosthe", "cyborg"]],
  ["embodied-intelligence", ["xenoneural", "neural", "neuro", "spiking", " snn", "neuromorphic", "physical ai", "sensorimotor", "embodied intelligence", "iontronic", "biohybrid", "brain"]],
  ["operational-shape-realism", ["operational shape", "operational-shape", "non-closure", "reality as a whole", "ontolog", "operatima", "operisma"]],
  ["operational-nihilism", ["nihilism", "nihilistic", "laozi", "laozian", "laoist", "askesis", "bodily practice", "embodied practice", "non-guaranteed", "subtractive", "subtraction", "meditation", "martial"]],
  ["alien-realism", [/\balien\b/, "discriminator"]],
  ["xenoscience", ["xenoscience", "automated physics", "xenophysics", "scientific autonomy", "autonomous science", "automated science", "total observation", "ziran", "simulator", "runtime", "reproducib", "address domain", "philosophy of science", "science", "scientific", "naturalism", "pragmatism", "laws", "epistem", "experiment"]],
  ["transcendental-dissolution", ["transcendental", "dissolution", "self-boundary", "ego dissolution", "cogito", "mystical", "the given"]],
  ["marxian-political-economy", ["marx", "capital", "credit-scoring", "credit scoring", "credit score", "labour", "labor", "neo-china", "political economy", "accumulation", "communism", "arendt", "collective intervention"]],
  ["ethics-intelligence", ["ethic", "dignity", "moral", "normativ", "rationality", "artificial intelligence", "artificial cognition", " ai ", "transformation of intelligence", "posthuman intelligence", "forms of intelligence", "human-ethical"]],
];
const programmesFor = (text) => {
  const t = ` ${text.toLowerCase()} `;
  return PROGRAMMES.filter(([, kws]) => kws.some((k) => (typeof k === "string" ? t.includes(k) : k.test(t)))).map(([id]) => id);
};

function fromZenodo(h, authorship) {
  const m = h.metadata;
  const { title, subtitle } = splitTitle(m.title);
  const files = (h.files || []).map((f) => ({ name: f.key, size: f.size ?? null, url: `https://zenodo.org/records/${h.id}/files/${encodeURIComponent(f.key)}` }));
  const pdf = files.find((f) => /\.pdf$/i.test(f.name));
  return {
    id: `zenodo-${h.id}`,
    title,
    subtitle,
    authors: (m.creators || []).map((c) => c.name),
    publicationDate: m.publication_date || null,
    programmes: programmesFor(`${m.title}`),
    programmeBasis: "title-keywords",
    abstract: stripHtml(m.description).slice(0, 1600) || null,
    publicationType: "repository-deposit",
    repositoryResourceType: m.resource_type?.type ?? m.resource_type?.id ?? null,
    publicationStatus: "Deposited on Zenodo — not peer reviewed",
    peerReviewed: false,
    doi: h.doi || null,
    conceptDoi: h.conceptdoi || null,
    zenodoRecord: `https://zenodo.org/records/${h.id}`,
    philpapersRecord: null,
    philarchiveRecord: null,
    pdf: pdf ? pdf.url : null,
    files,
    associatedDataset: null,
    associatedSourceCode: null,
    versionRelationship: h.conceptdoi ? `Version of concept record ${h.conceptdoi}` : null,
    relatedBook: null,
    license: m.license?.id ?? null,
    authorship,
    sources: ["zenodo"],
  };
}

async function main() {
  // 1. Zenodo: page through all records under the author's name.
  const zenodo = new Map();
  for (let page = 1; page <= 60; page++) {
    const q = encodeURIComponent('creators.name:"Naoto, Fujie"');
    const d = await getJson(`https://zenodo.org/api/records?q=${q}&size=25&page=${page}&sort=newest`);
    const hits = d?.hits?.hits ?? [];
    for (const h of hits) zenodo.set(h.id, h);
    if (hits.length < 25) break;
  }
  if (zenodo.size === 0) throw new Error("Zenodo returned no records; keeping existing catalog");

  // 2. Explicitly supplied ids: fetch each, check authorship by creator name.
  const supplied = [];
  for (const id of SUPPLIED_IDS) {
    const h = await getJson(`https://zenodo.org/api/records/${id}`);
    const names = (h.metadata.creators || []).map((c) => c.name);
    const byAuthor = names.some((n) => AUTHOR_NAMES.has(n.toLowerCase()));
    supplied.push({ id, title: h.metadata.title.trim(), creators: names, doi: h.doi, publicationDate: h.metadata.publication_date, authorshipVerified: byAuthor, latestInSearch: zenodo.has(id) });
    if (byAuthor && !zenodo.has(id) && ![...zenodo.values()].some((x) => x.conceptrecid === h.conceptrecid)) zenodo.set(id, h);
  }

  // 3. ORCID works (claimed by the author on their ORCID record).
  const orcid = await getJson(`https://pub.orcid.org/v3.0/${ORCID}/works`);
  const orcidDois = new Set();
  const orcidOther = [];
  for (const g of orcid.group || []) {
    const ids = (g["external-ids"]?.["external-id"] || []).map((e) => [e["external-id-type"], e["external-id-value"].toLowerCase()]);
    const doi = ids.find(([t]) => t === "doi")?.[1];
    if (doi) orcidDois.add(doi);
    else orcidOther.push(g["work-summary"][0]);
  }

  const records = [...zenodo.values()].map((h) => {
    const r = fromZenodo(h, orcidDois.has((h.doi || "").toLowerCase()) || orcidDois.has((h.conceptdoi || "").toLowerCase()) ? "orcid-claimed" : "zenodo-creator-name");
    if (r.authorship === "orcid-claimed") r.sources.push("orcid");
    return r;
  });

  // 4. PhilPapers / PhilArchive records from the author's site: attach by exact normalized title, else keep as their own record.
  const pp = JSON.parse(readFileSync(join(ROOT, "src/data/catalog/philpapers-source.json"), "utf8"));
  const byTitle = new Map();
  for (const r of records) {
    byTitle.set(norm(r.title), r);
    if (r.subtitle) byTitle.set(norm(`${r.title} ${r.subtitle}`), r);
  }
  for (const [url, rawTitle] of Object.entries(pp)) {
    const key = norm(rawTitle);
    // Exact title, else the single Zenodo record whose title begins with this title followed by a subtitle.
    let hit = byTitle.get(key);
    if (!hit && key.split(" ").length >= 3) {
      const cands = records.filter((r) => r.publicationType === "repository-deposit" && norm(`${r.title} ${r.subtitle ?? ""}`).startsWith(`${key} `));
      if (cands.length === 1) hit = cands[0];
    }
    const field = url.includes("philarchive.org") ? "philarchiveRecord" : "philpapersRecord";
    if (hit && !hit[field]) {
      hit[field] = url;
      hit.sources.push("author-site");
      continue;
    }
    const existing = records.find((r) => r.id === `pp-${url.split("/").pop()}`);
    if (existing) continue;
    const { title, subtitle } = rawTitle.includes(": ") ? { title: rawTitle, subtitle: null } : splitTitle(rawTitle);
    records.push({
      id: `pp-${url.split("/").pop()}`,
      title,
      subtitle,
      authors: ["Naoto Fujie"],
      publicationDate: null,
      programmes: programmesFor(rawTitle),
      programmeBasis: "title-keywords",
      abstract: null,
      publicationType: "philpapers-record",
      repositoryResourceType: null,
      publicationStatus: "Listed on PhilPapers / PhilArchive — peer review not stated",
      peerReviewed: null,
      doi: null,
      conceptDoi: null,
      zenodoRecord: null,
      philpapersRecord: field === "philpapersRecord" ? url : null,
      philarchiveRecord: field === "philarchiveRecord" ? url : null,
      pdf: null,
      files: [],
      associatedDataset: null,
      associatedSourceCode: null,
      versionRelationship: null,
      relatedBook: null,
      license: null,
      authorship: "author-site",
      sources: ["author-site"],
    });
  }

  // 5. Related books by exact normalized title.
  const books = JSON.parse(readFileSync(join(ROOT, "src/data/catalog/books.json"), "utf8"));
  for (const r of records) {
    const b = books.find((b) => norm(b.title) === norm(r.title));
    if (b) r.relatedBook = b.id;
  }

  // 6. Duplicate detection: identical normalized full titles across distinct Zenodo concepts are reported, not merged.
  const seen = new Map();
  const duplicateTitles = [];
  for (const r of records) {
    const k = norm(`${r.title} ${r.subtitle ?? ""}`);
    if (seen.has(k)) duplicateTitles.push([seen.get(k), r.id]);
    else seen.set(k, r.id);
  }

  records.sort((a, b) => (b.publicationDate ?? "").localeCompare(a.publicationDate ?? "") || a.title.localeCompare(b.title));
  const catalog = {
    schema: "pa.publications/1",
    generatedAt: new Date().toISOString(),
    sources: {
      zenodo: { query: 'creators.name:"Naoto, Fujie"', records: zenodo.size },
      orcid: { id: ORCID, worksWithDoi: orcidDois.size, worksWithoutDoi: orcidOther.length },
      authorSite: { philpapersAndPhilarchiveUrls: Object.keys(pp).length },
    },
    suppliedIdCheck: supplied,
    duplicateTitles,
    records,
  };
  writeFileSync(OUT, JSON.stringify(catalog, null, 1) + "\n");
  console.log(`records ${records.length} · zenodo ${zenodo.size} · orcid-claimed ${records.filter((r) => r.authorship === "orcid-claimed").length} · pp-only ${records.filter((r) => r.publicationType === "philpapers-record").length} · duplicate titles ${duplicateTitles.length}`);
  for (const s of supplied.filter((s) => !s.authorshipVerified)) console.log(`authorship NOT verified: ${s.id} ${s.creators.join("; ")} — ${s.title.slice(0, 60)}`);
}

main().catch((e) => {
  console.error(`sync failed, existing catalog kept: ${e.message}`);
  process.exit(1);
});
