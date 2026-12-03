// Geolocalizzazione per parole chiave: titolo+summary -> luogo del dataset.
import { normalize } from "./categories.js";

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (n) => new RegExp("(^|[^a-z0-9])" + esc(n) + "([^a-z0-9]|$)");
let cache = null;

function compile(places) {
  if (cache && cache.places === places) return cache;
  const items = [], excl = new Map();
  for (const place of places) {
    if (place.exclude?.length) excl.set(place, place.exclude.map((e) => wordRe(normalize(e).trim())));
    for (const kw of place.keywords || []) {
      const n = normalize(kw).trim();
      if (n.length < 3) continue;
      items.push({ place, len: n.length, re: wordRe(n), generic: place.type === "body" });
    }
  }
  cache = { places, items, excl };
  return cache;
}

// Regole:
//  1. vince la parola chiave più lunga; un match nel titolo vale più di uno nel summary
//     (per i luoghi «generici» come Luna/Marte il bonus del titolo è minore: un sito preciso li batte);
//  2. a parità, vince il match che compare prima nel testo ("Moon and Mars" -> Luna);
//  3. i luoghi con "title_only" (es. telescopi con nome comune) contano solo se compaiono nel titolo;
//  4. un luogo con "exclude" viene scartato se compare una di quelle frasi
//     (es. "Jupiter's moon", "Artemis II", "Mars Inc") – evita i falsi positivi.
export function locate(article, places) {
  const { items, excl } = compile(places);
  const title = normalize(article.title);
  const summary = normalize(article.summary || "");
  const tagText = normalize((article.tags || []).join(" · ")); // tag del feed (Astrospace): valgono come il summary, ma non per i luoghi generici
  const all = title + " " + summary + " " + tagText;
  const vetoed = new Set();
  for (const [place, res] of excl) if (res.some((re) => re.test(all))) vetoed.add(place);
  let best = null, bestScore = 0, bestIdx = 1e9;
  for (const it of items) {
    if (vetoed.has(it.place)) continue;
    let score = 0, idx = 0;
    const mt = it.re.exec(title);
    if (mt) { score = (it.generic ? 60 : 100) + it.len; idx = mt.index; }
    else if (!it.place.title_only) {
      const ms = it.re.exec(summary);
      // i luoghi generici (Luna, Marte, Sole…) dal solo summary valgono se citati almeno 2 volte
      const enough = ms && (!it.generic || (summary.match(new RegExp(it.re.source, "g")) || []).length >= 2);
      if (enough) { score = it.len; idx = 5000 + ms.index; }
      else if (!it.generic && tagText) { const mg = it.re.exec(tagText); if (mg) { score = it.len; idx = 9000 + mg.index; } }
    }
    if (score > bestScore || (score === bestScore && score > 0 && idx < bestIdx)) { best = it.place; bestScore = score; bestIdx = idx; }
  }
  return best;
}

// Distanza angolare in gradi tra due punti (formula haversine).
export function angularDistance(a, b) {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return (2 * Math.asin(Math.min(1, Math.sqrt(h)))) / r;
}
