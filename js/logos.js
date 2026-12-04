// Loghi delle fonti (lista notizie, schede, filtri) e colori delle fonti (luce dei luoghi accesi).
// File locali in assets/logos/ (nessun hotlink). I marchi appartengono ai rispettivi titolari (vedi README).

export const LOGO_FILE = {
  astrospace: "assets/logos/astrospace.png",
  nasa: "assets/logos/nasa.png",
  esa: "assets/logos/esa.png",
  curated: "assets/logos/arcadia.svg",
};
export const LOGO_COLOR = { astrospace: "#ff7a45", nasa: "#4d86ff", esa: "#35b6e8", curated: "#ffc94d" };
export const LOGO_ALT = { astrospace: "Astrospace", nasa: "NASA", esa: "ESA", curated: "Arcadia" };

// chiave del logo di una notizia: la fonte, oppure il segno di Arcadia per le notizie scelte da Andrea
export const logoKey = (it) => (it.curated ? "curated" : LOGO_FILE[it.source] ? it.source : null);
export const logoImg = (key, cls = "slogo") => (key && LOGO_FILE[key] ? `<img class="${cls}" src="${LOGO_FILE[key]}" alt="${LOGO_ALT[key]}" width="16" height="16" loading="lazy">` : "");
