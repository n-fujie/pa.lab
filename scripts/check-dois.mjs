// Checks every DOI in the catalog against the doi.org handle API and records the result in validation.json.
import { readFileSync, writeFileSync } from "node:fs";
const cat = JSON.parse(readFileSync("src/data/catalog/publications.json", "utf8"));
const valPath = "src/data/catalog/validation.json";
const val = JSON.parse(readFileSync(valPath, "utf8"));
const dois = [...new Set(cat.records.map((r) => r.doi).filter(Boolean))];
const unresolved = [];
let ok = 0, failed = 0;
const UA = { "User-Agent": "pa-institute-site-sync/1.0 (+https://github.com/n-fujie/pa.lab)" };
async function check(doi) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://doi.org/api/handles/${encodeURIComponent(doi)}`, { headers: UA });
      if (res.status === 404) return false;
      if (res.ok) return (await res.json()).responseCode === 1;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
  }
  return null;
}
for (let i = 0; i < dois.length; i += 8) {
  const res = await Promise.all(dois.slice(i, i + 8).map(check));
  res.forEach((v, j) => { if (v === true) ok++; else if (v === false) unresolved.push(dois[i + j]); else failed++; });
}
if (failed) { console.error(`${failed} DOI checks failed; validation.json not changed`); process.exit(1); }
val.checkedAt = new Date().toISOString().slice(0, 10);
val.doiChecked = dois.length;
val.doiResolved = ok;
val.doiUnresolved = unresolved;
writeFileSync(valPath, JSON.stringify(val, null, 2) + "\n");
console.log(`DOIs checked ${dois.length} · resolved ${ok} · unresolved ${unresolved.join(", ") || "none"}`);
