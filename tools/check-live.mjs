// Controllo di categorie + geolocalizzazione sui feed reali (Astrospace, NASA, ESA):
//   node tools/build-news.mjs && node tools/check-live.mjs [--tutto]
// Legge data/news.json e stampa i conteggi per fonte e per corpo; per i corpi diversi dalla Terra
// elenca ogni notizia con il luogo assegnato, per scovare i falsi positivi.
import { readFileSync } from "node:fs";
import { categorize, CATEGORIES } from "../js/categories.js";
import { locate } from "../js/geolocate.js";
const places = JSON.parse(readFileSync(new URL("../data/places.json", import.meta.url)));
const { items, generated } = JSON.parse(readFileSync(new URL("../data/news.json", import.meta.url)));
const per = {}, src = {}, cat = {};
for (const a of items) {
  const c = categorize(a); (cat[c] ||= []).push(a);
  const p = locate(a, places), b = p ? (p.body === "orbit" ? "earth" : p.body) : "nessuno";
  (per[b] ||= []).push([a, p]); src[a.source] = (src[a.source] || 0) + 1;
}
console.log(`news.json del ${generated} · ${items.length} notizie`);
console.log("per fonte:", Object.entries(src).map(([k, v]) => `${k} ${v}`).join(" · "));
console.log("per corpo:", Object.entries(per).map(([k, v]) => `${k} ${v.length}`).join(" · "));
for (const [b, list] of Object.entries(per)) {
  if (b === "earth" || b === "nessuno") continue;
  console.log(`\n== ${b} ==`);
  for (const [a, p] of list) console.log(`  [${a.source}] [${p.id}] ${a.title.slice(0, 100)}`);
}
if (process.argv.includes("--tutto")) {
  for (const b of ["earth", "nessuno"]) { console.log(`\n== ${b} ==`); for (const [a, p] of per[b] || []) console.log(`  [${a.source}] [${p?.id || "-"}] ${a.title.slice(0, 100)}`); }
  console.log("\n== categorie ==");
  for (const c of CATEGORIES) console.log(`${c.label}: ${(cat[c.id] || []).length}`);
}
