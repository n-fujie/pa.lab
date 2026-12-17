// Run after `opennextjs-cloudflare build`, before deploy.
//
// Next.js 15.5 on OpenNext without an incremental cache renders every page on request. For a route with
// dynamicParams=false it then throws NoFallbackError (404) when the request path matches the dynamic route,
// even if that exact path was prerendered. English pages escape this only because the middleware rewrites
// /about to /en/about; every /ja/... page was answered 404 (found 2026-12-18).
// The patch adds the missing "and not prerendered" condition to that check. Nothing else changes.
import { readFileSync, writeFileSync } from "node:fs";

const file = ".open-next/server-functions/default/handler.mjs";
const src = readFileSync(file, "utf8");
const id = "[\\w$]+";
// ...&&(isProduction||!isPrerendered)){let x;if((isProduction||prerenderInfo)&&fallbackMode===X.FallbackMode.NOT_FOUND)throw
const re = new RegExp(`(\\((${id})\\|\\|!(${id})\\)\\)\\{let ${id};if\\(\\(${id}\\|\\|${id}\\)&&${id}===${id}\\.FallbackMode\\.NOT_FOUND)\\)throw`, "g");
let n = 0;
const out = src.replace(re, (m, head, _prod, prerendered) => { n++; return `${head}&&!${prerendered})throw`; });
if (n === 0) {
  if (src.includes("NOT_FOUND&&!")) { console.log("patch-open-next: already patched"); process.exit(0); }
  console.error("patch-open-next: pattern not found (Next.js changed?) — /ja pages would 404; not deploying");
  process.exit(1);
}
writeFileSync(file, out);
console.log(`patch-open-next: ${n} page handlers patched`);
