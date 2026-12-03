// Scarica i feed RSS (Astrospace, NASA, ESA), categorizza, geolocalizza e scrive data/news.json.
// Uso: node tools/build-news.mjs      (Node 18+, nessuna dipendenza)
// Pensato per girare in una GitHub Action pianificata (.github/workflows/aggiorna-notizie.yml).
// Diritti: si salvano solo titolo, estratto breve (max ~260 caratteri), immagine se presente nel feed e link all'originale.
import { readFileSync, writeFileSync } from "node:fs";
import { categorize } from "../js/categories.js";
import { locate } from "../js/geolocate.js";

const ROOT = new URL("../", import.meta.url);
export const FEEDS = [
  { id: "astrospace", name: "Astrospace", lang: "it", urls: ["https://www.astrospace.it/feed/", "https://www.astrospace.it/feed/?paged=2", "https://www.astrospace.it/feed/?paged=3"] },
  { id: "nasa", name: "NASA", lang: "en", urls: ["https://www.nasa.gov/news-release/feed/"] },
  { id: "esa", name: "ESA", lang: "en", urls: ["https://www.esa.int/rss/latest-news-homepage.rss"] },
];
const MAX_EXCERPT = 260;
const UA = "Mozilla/5.0 (compatible; Arcadia/0.1; +https://andrydiurs.github.io/arcadia/)";

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—", egrave: "è", eacute: "é", agrave: "à", ograve: "ò", ugrave: "ù", igrave: "ì" };
const decode = (s) => String(s || "").replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
  if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return ENT[e.toLowerCase()] ?? m;
});
const cdata = (s) => String(s || "").replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1");
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i")); return m ? cdata(m[1]).trim() : ""; };
const tags = (xml, name) => [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "gi"))].map((m) => decode(cdata(m[1]).trim()));
const stripHtml = (h) => decode(String(h).replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
function excerpt(text) {
  let t = text.replace(/\s*L['’]articolo .* proviene da\s+AstroSpace\s*\.?\s*$/i, "").replace(/\s*The post .* appeared first on .*$/i, "").trim();
  const cut = /\[(…|\.\.\.)\]$/.test(t); t = t.replace(/\s*\[(…|\.\.\.)\]$/, "").trim();
  if (t.length <= MAX_EXCERPT) return cut ? t.replace(/[,;:\s]+$/, "") + "…" : t;
  t = t.slice(0, MAX_EXCERPT); return t.slice(0, Math.max(t.lastIndexOf(" "), 120)).replace(/[,;:.\s]+$/, "") + "…";
}
function imageOf(item) {
  const enc = item.match(/<enclosure[^>]+url="([^"]+)"[^>]*type="image/i) || item.match(/<media:(?:content|thumbnail)[^>]+url="([^"]+)"/i);
  if (enc) return decode(enc[1]);
  for (const part of [tag(item, "description"), tag(item, "content:encoded")]) { const m = part.match(/<img[^>]+src="([^"]+)"/i); if (m) return decode(m[1]); }
  return null;
}
async function get(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml" }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}

export async function buildNews() {
  const places = JSON.parse(readFileSync(new URL("data/places.json", ROOT)));
  const out = [], report = [];
  for (const f of FEEDS) {
    let n = 0, errors = [];
    for (const url of f.urls) {
      try {
        const xml = await get(url);
        for (const m of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
          const it = m[0];
          const link = decode(tag(it, "link")).trim();
          if (!link || out.some((o) => o.url === link)) continue;
          const title = stripHtml(tag(it, "title"));
          const summary = excerpt(stripHtml(tag(it, "description")));
          const tagList = tags(it, "category").filter((c) => !/^(news|agenzie spaziali|in evidenza)$/i.test(c));
          const date = new Date(tag(it, "pubDate") || tag(it, "dc:date")).toISOString();
          const art = { title, summary, tags: tagList };
          const place = locate(art, places);
          out.push({ id: f.id + "-" + Buffer.from(link).toString("base64url").slice(-16), source: f.id, sourceName: f.name, lang: f.lang, title, summary, url: link, date, image: imageOf(it), tags: tagList.slice(0, 8), category: categorize(art), placeId: place?.id || null });
          n++;
        }
      } catch (e) { errors.push(`${url}: ${e.message}`); }
    }
    report.push({ id: f.id, name: f.name, urls: f.urls, items: n, errors });
  }
  out.sort((a, b) => new Date(b.date) - new Date(a.date));
  return { generated: new Date().toISOString(), note: "Generato da tools/build-news.mjs. Solo titolo, estratto breve, immagine del feed e link all'originale.", sources: report, items: out };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const data = await buildNews();
  const file = new URL("data/news.json", ROOT);
  let prev = null; try { prev = JSON.parse(readFileSync(file)); } catch {}
  if (prev?.items) {
    // fonte irraggiungibile: tengo le sue notizie precedenti invece di perderle
    for (const s of data.sources) if (s.items === 0) { const old = prev.items.filter((x) => x.source === s.id); data.items.push(...old); s.kept = old.length; }
    data.items.sort((a, b) => new Date(b.date) - new Date(a.date));
    // niente di nuovo: tengo la vecchia data, così la Action non fa commit inutili
    if (JSON.stringify(prev.items) === JSON.stringify(data.items)) data.generated = prev.generated;
  }
  writeFileSync(file, JSON.stringify(data, null, 1));
  const places = JSON.parse(readFileSync(new URL("data/places.json", ROOT)));
  const body = (id) => { const p = places.find((x) => x.id === id); return p ? p.body : "non geolocalizzate"; };
  console.log("fonti:", data.sources.map((s) => `${s.name} ${s.items}${s.errors.length ? " (errori: " + s.errors.join("; ") + ")" : ""}`).join(" · "));
  const per = {}; for (const it of data.items) { const k = body(it.placeId); per[k] = (per[k] || 0) + 1; }
  console.log("per corpo:", JSON.stringify(per));
  if (data.sources.some((s) => s.items === 0)) process.exitCode = 1;
}
