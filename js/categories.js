// Categorie delle notizie, assegnate automaticamente da titolo + summary.
// Modulo puro (nessuna dipendenza dal browser): provabile anche con Node.

export function normalize(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

// Ordine = precedenza a parità di punteggio.
export const CATEGORIES = [
  {
    id: "starship", label: "Starship e test", color: "#ef6b6b",
    keywords: ["starship*", "mechazilla", "chopsticks", "raptor*", "starbase", "starhopper", "flight test*", "volo di prova", "test di volo", "super heavy"],
  },
  {
    id: "lancio", label: "Lanci", color: "#f0b04a",
    keywords: ["launch*", "liftoff", "lift-off", "lifts off", "falcon 9", "falcon heavy", "ariane*", "vega*", "vulcan", "atlas v", "new glenn", "new shepard", "electron", "soyuz", "long march", "h3", "h-iia", "sls", "delta iv", "rocket*", "scrub*", "static fire", "countdown", "booster*", "lancio", "razzo", "lanci*", "razz*", "decoll*", "vettore", "vettori", "rinvi*", "accensione statica", "conto alla rovescia", "messa in orbita"],
  },
  {
    id: "stazioni", label: "Stazioni e astronauti", color: "#6fa8ff",
    keywords: ["international space station", "space station*", "iss", "astronaut*", "cosmonaut*", "taikonaut*", "crew", "axiom", "tiangong", "shenzhou", "spacewalk*", "expedition", "cygnus", "progress", "crew dragon", "cargo dragon", "stazione spaziale", "stazione spaziale internazionale", "equipaggi*", "passeggiata spaziale", "passeggiate spaziali", "attivita extraveicolare", "cosmonaut*", "missione axiom", "rifornimento"],
  },
  {
    id: "esplorazione", label: "Luna, Marte e sonde", color: "#d9824f",
    keywords: ["moon", "lunar", "artemis", "mars", "martian", "rover*", "perseverance", "curiosity", "chang'e", "chandrayaan", "lander*", "crater*", "asteroid*", "comet*", "mercury", "venus", "jupiter", "saturn", "titan", "probe*", "bepicolombo", "bepicolumbo", "osiris", "psyche", "sample return", "deep space", "luna", "marte", "lunar*", "allunaggio", "marzian*", "mercurio", "venere", "giove", "saturno", "sonda", "sonde", "cratere", "crateri", "atterraggio", "orbiter", "europa clipper", "juice", "hera", "lucy", "hayabusa*", "tianwen*", "pianeta rosso"],
  },
  {
    id: "scienza", label: "Scienza e telescopi", color: "#5eb3d1",
    keywords: ["telescope*", "jwst", "webb", "hubble", "galax*", "exoplanet*", "black hole*", "astronom*", "observatory", "supernova*", "cosmic", "universe", "euclid", "nebula*", "spectro*", "landsat", "earth observation", "climate", "scientist*", "physics", "dark matter", "gravitational", "solar flare*", "heliophysics", "pulsar*", "quasar*", "neutron star*", "research*", "study", "discover*", "telescopi*", "galassi*", "esopianet*", "buco nero", "buchi neri", "osservatori*", "universo", "cosmolog*", "nebulos*", "materia oscura", "onde gravitazionali", "brillament*", "tempest* geomagnetic*", "tempest* solar*", "meteo spaziale", "vento solare", "ricerca", "ricercator*", "scoper*", "scienziat*", "clima", "osservazione della terra", "studio"],
  },
  {
    id: "industria", label: "Industria e aziende", color: "#9be0a4",
    keywords: ["funding", "raise*", "investment", "investor*", "contract*", "award*", "acquir*", "acquisition", "merger", "ipo", "startup*", "revenue", "earnings", "billion", "company", "companies", "ceo", "layoff*", "partnership", "selects", "software", "deal", "agreement", "procure*", "budget", "policy", "regulat*", "faa", "fcc", "market", "industry", "supplier*", "manufactur*", "factory", "stock", "shares", "bankrupt*", "sales", "customer*", "space force", "pentagon", "congress", "senate", "tariff*", "contratt*", "finanziament*", "investiment*", "aziend*", "accordo", "accordi", "bilancio", "mercato", "industria*", "miliard*", "acquisizion*", "commercial*", "fondi", "governo", "ministero", "appalto"],
  },
  { id: "altro", label: "Altro", color: "#c9a0e8", keywords: [] },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const COMPILED = CATEGORIES.map((c) => ({
  id: c.id,
  res: c.keywords.map((k) => {
    const n = normalize(k);
    return n.endsWith("*")
      ? new RegExp("\\b" + esc(n.slice(0, -1)))
      : new RegExp("\\b" + esc(n) + "\\b");
  }),
}));

export const TITLE_WEIGHT = 3;
export const SUMMARY_WEIGHT = 1;
export const MIN_SCORE = 2;

// Regola: per ogni categoria, +3 per ogni parola chiave nel titolo e +1 per ogni
// parola chiave nel summary (parole intere; "*" = prefisso). Vince il punteggio
// più alto; a parità, la categoria più in alto nell'elenco. Sotto 2 punti: "altro".
export function categorize(article) {
  const title = normalize(article.title);
  const summary = normalize(article.summary || article.testo || "");
  let best = "altro", bestScore = 0;
  for (const c of COMPILED) {
    let score = 0;
    for (const re of c.res) {
      if (re.test(title)) score += TITLE_WEIGHT;
      if (re.test(summary)) score += SUMMARY_WEIGHT;
    }
    if (score > bestScore) { best = c.id; bestScore = score; }
  }
  return bestScore >= MIN_SCORE ? best : "altro";
}
