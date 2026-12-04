// Loghi delle fonti usati come segnalini sul globo e accanto alle notizie.
// File locali in assets/logos/ (nessun hotlink). I marchi appartengono ai rispettivi titolari (vedi README).
import * as THREE from "three";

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

const cache = new Map();
// disco chiaro con il logo dentro e un anello del colore della fonte: leggibile anche piccolo su iPhone
export function logoTexture(key) {
  if (cache.has(key)) return cache.get(key);
  const S = 192, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d"), tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const ring = LOGO_COLOR[key] || "#ffffff", dark = key === "curated";
  const base = () => {
    g.clearRect(0, 0, S, S);
    g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 2, 0, Math.PI * 2); g.fillStyle = dark ? "#241a4a" : "#f7f5ff"; g.fill();
    g.lineWidth = 11; g.strokeStyle = ring; g.stroke();
  };
  base(); tex.needsUpdate = true;
  const img = new Image();
  img.onload = () => {
    base();
    const d = S * (key === "nasa" ? 0.8 : 0.66); // il «meatball» NASA ha già un bordo: lo lascio più grande
    g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 12, 0, Math.PI * 2); g.clip();
    g.drawImage(img, (S - d) / 2, (S - d) / 2, d, d); g.restore(); tex.needsUpdate = true;
  };
  img.src = LOGO_FILE[key] || ""; cache.set(key, tex); return tex;
}

// sprite-disco con il logo (diametro in unità di scena)
export function buildLogoSprite(key, size) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: logoTexture(key), transparent: true, depthWrite: false, toneMapped: false }));
  sp.scale.setScalar(size); sp.renderOrder = 4; return sp;
}
