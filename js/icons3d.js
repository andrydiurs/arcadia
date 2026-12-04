import * as THREE from "three";

// Icone 3D low-poly (facce piatte). Costruite "in piedi" lungo +Y, altezza ≈ 1.
const mat = (color, extra = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

function mesh(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], extra) {
  const m = new THREE.Mesh(geo, mat(color, extra));
  m.position.set(...pos);
  m.rotation.set(...rot);
  return m;
}

const WHITE = 0xf6f2ea, GOLD = 0xf0b04a, CORAL = 0xef6b6b, STEEL = 0xc9d0d8;

const BUILDERS = {
  // Lanci: razzo con ogiva arancio e alette corallo.
  lancio() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.62, 7), WHITE, [0, 0.4, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.17, 0.34, 7), GOLD, [0, 0.88, 0]));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const f = mesh(new THREE.ConeGeometry(0.1, 0.3, 3), CORAL, [Math.cos(a) * 0.2, 0.2, Math.sin(a) * 0.2]);
      f.rotation.y = -a; f.rotation.z = Math.cos(0) * -0.0;
      g.add(f);
    }
    g.add(mesh(new THREE.ConeGeometry(0.11, 0.26, 6), GOLD, [0, 0.0, 0], [Math.PI, 0, 0]));
    return g;
  },
  // Starship e test: cilindro d'acciaio con ogiva tonda e fascia corallo.
  starship() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.78, 8), STEEL, [0, 0.42, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.2, 8, 3, 0, Math.PI * 2, 0, Math.PI / 2), STEEL, [0, 0.81, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.1, 8), CORAL, [0, 0.55, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.12, 0.05), CORAL, [0, 0.14, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.05, 0.12, 0.34), CORAL, [0, 0.14, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.1, 8), 0x6b7078, [0, 0.0, 0]));
    return g;
  },
  // Scienza e telescopi: specchio esagonale dorato (alla JWST) su un sostegno.
  scienza() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 5), WHITE, [0, 0.2, 0]));
    const dish = new THREE.Group();
    dish.add(mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 6), GOLD, [0, 0, 0]));
    dish.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 6), 0xffd88a, [0, 0.02, 0]));
    dish.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 4), STEEL, [0, 0.16, 0]));
    dish.position.set(0, 0.62, 0); dish.rotation.x = -0.45;
    g.add(dish);
    return g;
  },
  // Luna, Marte e sonde: piccolo rover low-poly (corpo, 6 ruote, antenna, pannello) — niente che somigli a un pianeta.
  esplorazione() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.2, 0.36), 0xd9824f, [0, 0.27, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.14, 0.26), WHITE, [-0.04, 0.44, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 4), STEEL, [0.2, 0.55, 0]));
    g.add(mesh(new THREE.OctahedronGeometry(0.07, 0), GOLD, [0.2, 0.75, 0]));
    for (const x of [-0.22, 0, 0.22]) for (const z of [-0.22, 0.22]) g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 6), 0x4b4468, [x, 0.1, z], [Math.PI / 2, 0, 0]));
    return g;
  },
  // Industria e aziende: tre edifici a blocchi con un'antenna.
  industria() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.55, 0.3), WHITE, [-0.18, 0.28, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.85, 0.3), 0x9be0a4, [0.08, 0.43, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.22, 0.38, 0.22), GOLD, [0.3, 0.19, 0.05]));
    g.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.25, 4), STEEL, [0.08, 0.98, 0]));
    g.add(mesh(new THREE.OctahedronGeometry(0.04, 0), CORAL, [0.08, 1.12, 0]));
    return g;
  },
  // Stazioni e astronauti: modulo centrale e due pannelli solari blu.
  stazioni() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 6), WHITE, [0, 0.45, 0], [0, 0, Math.PI / 2]));
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), STEEL, [0, 0.45, 0]));
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.BoxGeometry(0.34, 0.015, 0.4), 0x4f86e8, [s * 0.5, 0.45, 0]));
      g.add(mesh(new THREE.BoxGeometry(0.34, 0.02, 0.02), WHITE, [s * 0.5, 0.455, 0]));
    }
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 4), STEEL, [0, 0.15, 0]));
    return g;
  },
  // Altro: gemma ottaedrica lilla.
  altro() {
    const g = new THREE.Group();
    g.add(mesh(new THREE.OctahedronGeometry(0.3, 0), 0xc9a0e8, [0, 0.5, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 4), STEEL, [0, 0.11, 0]));
    return g;
  },
};

// Marcatori dei siti fissi (più bassi e sobri delle icone di notizia).
const SITE = {
  launch() { // torre di lancio con braccio
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.75, 0.1), GOLD, [0, 0.47, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.32, 0.06, 0.06), GOLD, [0.1, 0.72, 0]));
    return g;
  },
  hq() { // edificio
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.55, 0.3), 0x5eb3d1, [0, 0.37, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), WHITE, [0, 0.67, 0]));
    return g;
  },
  research() { // cupola con antenna
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.SphereGeometry(0.28, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0x5eb3d1, [0, 0.1, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 4), WHITE, [0, 0.5, 0]));
    return g;
  },
  custom() { // segnaposto per coordinate libere
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.14, 0.4, 5), 0xc9a0e8, [0, 0.3, 0], [Math.PI, 0, 0]));
    return g;
  },
};

export function buildNewsIcon(categoryId) {
  return (BUILDERS[categoryId] || BUILDERS.altro)();
}

// ---- Marcatori per Luna e Marte ----
const SITE2 = {
  landing(status) { // bandierina su base chiara (grigia se la missione è fallita)
    const g = new THREE.Group();
    const bad = status === "fallito";
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 4), WHITE, [0, 0.5, 0]));
    const flag = mesh(new THREE.BoxGeometry(0.36, 0.22, 0.02), bad ? 0x7a7488 : CORAL, [0.19, 0.78, 0]);
    g.add(flag);
    return g;
  },
  candidate() { // anello esagonale dorato: regione/sito candidato
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.05, 6), 0xece6d6, [0, 0.025, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.28, 0.05, 3, 6), GOLD, [0, 0.12, 0], [Math.PI / 2, 0, 0]));
    g.add(mesh(new THREE.OctahedronGeometry(0.1, 0), GOLD, [0, 0.2, 0]));
    return g;
  },
  feature() { // rilievo/cratere: piccolo cumulo teal
    const g = new THREE.Group();
    g.add(mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.1, 6), 0xece6d6, [0, 0.05, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.2, 0.5, 5), 0x5eb3d1, [0, 0.35, 0]));
    return g;
  },
};
export function buildSiteIcon(type, status) {
  if (SITE2[type]) return SITE2[type](status);
  return (SITE[type] || SITE.custom)();
}

// Corona dorata sotto le notizie scelte da Andrea.
export function buildCuratedHalo() {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 0.5, 6),
    new THREE.MeshBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.02;
  return m;
}

// ---- Modelli low-poly dei telescopi a L2 (non in scala) ----
const hexMirror = (g, color) => {
  const r = 0.055, d = r * 1.78;
  const pts = [[0, 0], [d, 0], [-d, 0], [d / 2, d * 0.866], [-d / 2, d * 0.866], [d / 2, -d * 0.866], [-d / 2, -d * 0.866]];
  for (const [x, z] of pts) g.add(mesh(new THREE.CylinderGeometry(r, r, 0.03, 6), color, [x, 0, z]));
};
export function buildSatelliteModel(id) {
  const g = new THREE.Group();
  if (id === "jwst-l2") { // specchio esagonale dorato + schermo solare a rombo
    const m = new THREE.Group(); hexMirror(m, GOLD); m.position.y = 0.18; m.rotation.x = -0.4; g.add(m);
    const shield = mesh(new THREE.BoxGeometry(0.62, 0.012, 0.34), 0xd9dcec, [0, 0.0, 0]); shield.rotation.y = 0.5; g.add(shield);
    g.add(mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), 0x6b7078, [0, -0.07, 0]));
  } else if (id === "euclid") { // cilindro bianco + scudo solare circolare blu
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.26, 8), WHITE, [0, 0.16, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 8), 0x2a2d3a, [0, 0.31, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.015, 12), 0x3f66c4, [0, 0.0, 0]));
  } else if (id === "spektr-rg") { // corpo + due pannelli solari
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), STEEL, [0, 0.1, 0]));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.34, 0.012, 0.2), 0x4f86e8, [s * 0.26, 0.1, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.09, 0.1, 6), GOLD, [0, 0.25, 0]));
  } else if (id === "roman") { // barile esagonale + grande ala solare + parasole
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 6), STEEL, [0, 0.18, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.46, 0.012, 0.26), 0x4f86e8, [0, 0.02, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 6), CORAL, [0, 0.35, 0]));
  } else if (id === "juno") { // tre ali solari a T + corpo esagonale
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 6), STEEL, [0, 0.12, 0]));
    for (let k = 0; k < 3; k++) { const a = (k * 2 * Math.PI) / 3; const w = mesh(new THREE.BoxGeometry(0.42, 0.012, 0.12), 0x4f86e8, [Math.cos(a) * 0.3, 0.12, Math.sin(a) * 0.3]); w.rotation.y = -a; g.add(w); }
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.02, 0.05, 8), WHITE, [0, 0.22, 0]));
  } else if (id === "parker") { // scudo termico bianco + corpo
    g.add(mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 8), WHITE, [0, 0.3, 0]));
    g.add(mesh(new THREE.ConeGeometry(0.11, 0.26, 6), GOLD, [0, 0.12, 0], [Math.PI, 0, 0]));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.16, 0.01, 0.06), 0x4f86e8, [s * 0.15, 0.08, 0]));
  } else if (id === "bepicolombo") { // stack MPO + Mio
    g.add(mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), 0xd9dcec, [0, 0.1, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 8), STEEL, [0, 0.24, 0]));
    g.add(mesh(new THREE.BoxGeometry(0.5, 0.012, 0.14), 0x4f86e8, [0.36, 0.1, 0]));
  } else if (["juice", "europa-clipper", "psyche", "lucy", "hera", "osiris-apex", "hayabusa2", "tianwen2", "solar-orbiter"].includes(id)) {
    // sonda generica: corpo dorato, antenna, due pannelli (più grandi per JUICE/Clipper, circolari per Lucy)
    const big = id === "juice" || id === "europa-clipper";
    g.add(mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), id === "solar-orbiter" ? 0xd9dcec : GOLD, [0, 0.12, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.02, 0.05, 8), WHITE, [0, 0.23, 0]));
    if (id === "lucy") for (const s of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.012, 10), 0x4f86e8, [s * 0.28, 0.12, 0]));
    else for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(big ? 0.5 : 0.28, 0.012, big ? 0.16 : 0.12), 0x4f86e8, [s * (big ? 0.34 : 0.23), 0.12, 0]));
  } else if (id === "iss") { // traliccio, moduli e quattro pannelli solari
    g.add(mesh(new THREE.BoxGeometry(0.62, 0.03, 0.03), STEEL, [0, 0.14, 0]));
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), WHITE, [0, 0.14, 0], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) g.add(mesh(new THREE.BoxGeometry(0.2, 0.012, 0.1), 0x4f86e8, [s * 0.38, 0.14, z]));
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), GOLD, [0, 0.2, 0.15]));
  } else if (id === "tiangong") { // modulo centrale + due moduli laterali a T con pannelli
    g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), WHITE, [0, 0.14, 0], [0, 0, Math.PI / 2]));
    g.add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.28, 6), STEEL, [0, 0.14, 0], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.3, 0.012, 0.12), 0x4f86e8, [s * 0.33, 0.14, 0.06]));
  } else if (id === "hubble") { // tubo con portello e due pannelli
    g.add(mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 8), STEEL, [0, 0.17, 0], [0, 0, Math.PI / 2]));
    g.add(mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 8), 0x2a2d3a, [0.19, 0.17, 0], [0, 0, Math.PI / 2]));
    for (const z of [-1, 1]) g.add(mesh(new THREE.BoxGeometry(0.16, 0.012, 0.28), 0x4f86e8, [-0.02, 0.17, z * 0.22]));
  } else if (id === "gaia") { // fantasma grigio: dismesso
    const ghost = { transparent: true, opacity: 0.5 };
    g.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8), 0x9a97a8, [0, 0.12, 0], [0, 0, 0], ghost));
    g.add(mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.012, 10), 0x8a8798, [0, 0.0, 0], [0, 0, 0], ghost));
  }
  return g;
}

// Segnaposto «a goccia» per le notizie generali di un corpo: cono + testa colorata (mai un pianeta).
export function buildPinBadge(color = 0xef6b6b) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.ConeGeometry(0.2, 0.5, 5), color, [0, 0.25, 0], [Math.PI, 0, 0]));
  g.add(mesh(new THREE.OctahedronGeometry(0.3, 0), color, [0, 0.66, 0]));
  g.add(mesh(new THREE.OctahedronGeometry(0.11, 0), WHITE, [0, 0.66, 0]));
  return g;
}
