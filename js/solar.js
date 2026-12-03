// Sistema Solare stilizzato (NON in scala): pianeti low-poly, orbite, fascia degli asteroidi, punto L2 e ancore delle sonde.
// Posizioni dei pianeti: longitudine media eliocentrica alla data (orbite circolari, piano dell'eclittica) → indicative.
import * as THREE from "three";
import { buildSphereTerrain } from "./bodies.js";
import { hash, latLonToVec, vecToLatLon } from "./geo.js";

const D2R = Math.PI / 180;
export const ORBIT_R = { mercury: 34, venus: 52, earth: 74, mars: 100, jupiter: 175, saturn: 225, uranus: 270, neptune: 310 };
export const BODY_R = { sun: 9, mercury: 0.55, venus: 0.95, earth: 1, moon: 0.5, mars: 0.7, jupiter: 3.2, saturn: 2.7, uranus: 1.8, neptune: 1.75 };
export const MOON_ORBIT = 9, L2_DIST = 16;
const MEAN = { // [L0 (°) al J2000, gradi/giorno]
  mercury: [252.2509, 4.0923344], venus: [181.9798, 1.6021302], earth: [100.4645, 0.9856474], mars: [355.433, 0.5240208],
  jupiter: [34.3515, 0.0830853], saturn: [50.0774, 0.0334442], uranus: [314.055, 0.0117331], neptune: [304.3487, 0.005981],
};
const onOrbit = (r, lonRad, y = 0) => new THREE.Vector3(Math.cos(lonRad) * r, y, -Math.sin(lonRad) * r);

export function layout(date = new Date()) {
  const d = (date - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const P = { sun: new THREE.Vector3() }, lon = {};
  for (const [k, [L0, n]] of Object.entries(MEAN)) { lon[k] = ((((L0 + n * d) % 360) + 360) % 360) * D2R; P[k] = onOrbit(ORBIT_R[k], lon[k]); }
  const lm = ((((218.316 + 13.176396 * d) % 360) + 360) % 360) * D2R; // longitudine media geocentrica della Luna
  P.moon = P.earth.clone().add(onOrbit(MOON_ORBIT, lm));
  const out = P.earth.clone().normalize();                               // direzione Sole → Terra
  P.l2 = P.earth.clone().addScaledVector(out, L2_DIST);
  const ahead = new THREE.Vector3(-out.z, 0, out.x).negate();            // verso del moto orbitale
  const beside = (c, d, ang, y) => c.clone().add(c.clone().normalize().negate().applyAxisAngle(new THREE.Vector3(0, 1, 0), ang).multiplyScalar(d)).add(new THREE.Vector3(0, y, 0));
  // sonde: posizioni INDICATIVE (non effemeridi)
  const probes = {
    "europa-clipper": P.earth.clone().addScaledVector(ahead, 5.5).addScaledVector(out, 1.5).add(new THREE.Vector3(0, 0.6, 0)), // flyby della Terra del 3 dic 2026
    tianwen2: P.earth.clone().addScaledVector(ahead, -7).addScaledVector(out, -2.5),                                           // Kamoʻoalewa, quasi-satellite della Terra
    juice: onOrbit(86, lon.earth + 38 * D2R, 1.5),
    hera: onOrbit(97, lon.earth + 78 * D2R, -1),
    "osiris-apex": onOrbit(60, lon.earth - 105 * D2R, 1),
    hayabusa2: onOrbit(84, lon.earth + 160 * D2R, -1.5),
    psyche: onOrbit(114, lon.mars + 32 * D2R, 1.2),
    lucy: onOrbit(ORBIT_R.jupiter, lon.jupiter + 60 * D2R, 2),             // troiani L4 di Giove
    parker: onOrbit(13.5, 40 * D2R, 1),
    "solar-orbiter": P.venus.clone().add(onOrbit(4, lon.venus - 120 * D2R, 0.8)), // verso il flyby di Venere (24 dic 2026)
    // orbiter: di lato rispetto al pianeta, dal lato illuminato (dove guarda la camera)
    bepicolombo: beside(P.mercury, 1.15, 1.05, 0.3),
    juno: beside(P.jupiter, 5.4, 1.25, 1.2),
  };
  return { P, lon, out, ahead, probes, date };
}

// ---- pianeti ----
const pick = (arr, i) => arr[Math.floor(hash(i) * arr.length)];
const cols = (...c) => c.map((x) => new THREE.Color(x));
function bandPlanet(detail, bands, extra) {
  const tmp = new THREE.Color();
  return buildSphereTerrain({
    detail, heightFn: () => 1,
    colorFn: (M, lat, lon, i) => {
      const e = extra?.(lat, lon, i); if (e) return tmp.copy(e);
      const k = Math.floor(((lat + 90) / 180) * bands.length * 0.999 + 0.16 * Math.sin(lon * D2R * 4 + lat * 0.3));
      return tmp.copy(bands[Math.min(bands.length - 1, Math.max(0, k))]).multiplyScalar(0.94 + hash(i + 3) * 0.12);
    },
  });
}
export function buildPlanets(LOD) {
  const meshes = {};
  const det = LOD.planet;
  // Sole
  const sun = new THREE.Group();
  const sg = new THREE.IcosahedronGeometry(1, 3), sc = [], c = new THREE.Color();
  for (let i = 0; i < sg.attributes.position.count; i += 3) { c.set(pick(["#ffcf5a", "#ffc04a", "#ffb43e", "#ffd876"], i)); for (let j = 0; j < 3; j++) sc.push(c.r, c.g, c.b); }
  sg.setAttribute("color", new THREE.Float32BufferAttribute(sc, 3));
  sun.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true })));
  for (const [r, o] of [[1.15, 0.22], [1.4, 0.09], [1.8, 0.04]]) sun.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), new THREE.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending })), { userData: { glow: o } }));
  meshes.sun = sun;
  // Mercurio: grigio-bruno craterizzato
  const MER = cols("#9c948c", "#a8a097", "#8f877f", "#b3aaa0");
  const CR = []; // crateri procedurali (+ bacino Caloris)
  for (let k = 0; k < 46; k++) { const z = hash(k * 3.1) * 2 - 1, a = hash(k * 7.7) * Math.PI * 2, rr = Math.sqrt(1 - z * z);
    CR.push([new THREE.Vector3(rr * Math.cos(a), z, rr * Math.sin(a)), 0.07 + 0.2 * Math.pow(hash(k * 1.9), 2.2)]); }
  CR.push([new THREE.Vector3(0.6, 0.5, 0.62).normalize(), 0.42]);
  const crater = (V) => { let h = 0, ray = 0, floor = 0; const n = V.clone().normalize();
    for (const [c, r] of CR) { const d = n.distanceTo(c) / r; if (d < 1) { h = Math.min(h, -0.05 * r * 4 * (1 - d * d)); floor = Math.max(floor, 1 - d); } else if (d < 1.35) { h += 0.035 * r * 3 * (1 - (d - 1) / 0.35); ray = 1; } }
    return { h, ray, floor }; };
  meshes.mercury = buildSphereTerrain({ detail: det + 1, heightFn: (V) => 1 + Math.max(-0.07, Math.min(0.05, crater(V).h)) + 0.012 * Math.sin(V.x * 13 + V.y * 7) * Math.sin(V.z * 11),
    colorFn: (M, lat, lon, i) => { const q = crater(M); c.copy(pick(MER, i)); if (q.floor > 0) c.multiplyScalar(0.78 + 0.1 * (1 - q.floor)); else if (q.ray) c.lerp(new THREE.Color("#cfc7bb"), 0.45); return c; } });
  // Venere: nubi giallo-crema a bande morbide
  meshes.venus = bandPlanet(det, cols("#e8cf98", "#f0d9a6", "#e2c58a", "#f3dfb2", "#e9d09c", "#dcbd80"));
  // Giove: bande + Grande Macchia Rossa
  const GRS = new THREE.Color("#c4573a");
  meshes.jupiter = bandPlanet(det + 2, cols("#cdb894", "#b98a5e", "#efe2c8", "#c79a6c", "#f4e8d2", "#a8754d", "#f1e4cc", "#d6ad7e", "#efe0c4", "#b07c52", "#ead9bb", "#c8996b", "#d8c3a0"),
    (lat, lon) => (Math.hypot((lat + 22) * 1.6, ((((lon - 40) % 360) + 540) % 360) - 180) < 13 ? GRS : null));
  // Saturno: bande oro pallido + anelli
  const sat = new THREE.Group();
  sat.add(bandPlanet(det + 1, cols("#e6d3a3", "#d9c18a", "#efe0b8", "#cfb67f", "#e9d8ab", "#dcc48f")));
  const ring = new THREE.RingGeometry(1.35, 2.3, 48, 3), rc = [];
  for (let i = 0; i < ring.attributes.position.count; i++) {
    const x = ring.attributes.position.getX(i), y = ring.attributes.position.getY(i), r = Math.hypot(x, y);
    c.set(r < 1.6 ? "#a8977a" : r < 1.95 ? "#e3d2a8" : r < 2.02 ? "#3a3350" : "#cbb98f"); rc.push(c.r, c.g, c.b);
  }
  ring.setAttribute("color", new THREE.Float32BufferAttribute(rc, 3));
  const rm = new THREE.Mesh(ring.toNonIndexed(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true }));
  rm.rotation.x = -Math.PI / 2; sat.add(rm); sat.rotation.z = 26.7 * D2R; meshes.saturn = sat;
  meshes.uranus = bandPlanet(Math.max(4, det - 3), cols("#a9dde3", "#b6e4e8", "#9fd4dc", "#bfe8eb"));
  meshes.uranus.rotation.z = 98 * D2R;
  meshes.neptune = bandPlanet(Math.max(4, det - 3), cols("#4f74d6", "#5a80e0", "#4568c8", "#6a8de6"));
  // proxy leggeri per Luna e Marte (sostituiti dalla versione dettagliata alla prima visita)
  const MO = cols("#cfc9bb", "#bdb8ab", "#8d9099"), MA = cols("#c76d40", "#be643c", "#d9864f", "#7a3a27");
  meshes.moon = buildSphereTerrain({ detail: 6, heightFn: () => 1, colorFn: (M, lat, lon, i) => c.copy(MO[hash(i) > 0.75 ? 2 : hash(i + 1) > 0.5 ? 0 : 1]) });
  meshes.mars = buildSphereTerrain({ detail: 6, heightFn: () => 1, colorFn: (M, lat, lon, i) => (Math.abs(lat) > 74 ? c.set("#efe8e0") : c.copy(MA[Math.floor(hash(i) * 4)])) });
  return meshes;
}

export function buildOrbits(L) {
  const g = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({ color: 0xcfc9e8, transparent: true, opacity: 0.22 });
  const circle = (r, n = 192) => new THREE.BufferGeometry().setFromPoints(Array.from({ length: n }, (_, i) => onOrbit(r, (i / n) * Math.PI * 2)));
  for (const r of Object.values(ORBIT_R)) g.add(new THREE.LineLoop(circle(r), mat));
  const mo = new THREE.LineLoop(circle(MOON_ORBIT, 96), mat); mo.position.copy(L.P.earth); g.add(mo);
  const l2line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([L.P.earth.clone().addScaledVector(L.out, 1.2), L.P.l2]), new THREE.LineDashedMaterial({ color: 0xef8a6b, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0.6 }));
  l2line.computeLineDistances(); g.add(l2line);
  return g;
}

export function buildBelt(L, n) { // fascia principale + troiani di Giove (L4/L5), sassi low-poly istanziati
  const geo = new THREE.IcosahedronGeometry(1, 0), mat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  const total = n + Math.round(n * 0.3), im = new THREE.InstancedMesh(geo, mat, total), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < total; i++) {
    let p;
    if (i < n) p = onOrbit(124 + hash(i * 3) * 20, hash(i * 3 + 1) * Math.PI * 2, (hash(i * 3 + 2) - 0.5) * 4);
    else { const side = i % 2 ? 60 : -60; p = onOrbit(ORBIT_R.jupiter + (hash(i * 5) - 0.5) * 8, L.lon.jupiter + (side + (hash(i * 5 + 1) - 0.5) * 22) * D2R, (hash(i * 5 + 2) - 0.5) * 4); }
    q.setFromEuler(new THREE.Euler(hash(i) * 6, hash(i + 1) * 6, 0)); const k = 0.25 + hash(i * 7) * 0.5; s.set(k, k * 0.8, k * 0.9);
    im.setMatrixAt(i, m.compose(p, q, s)); im.setColorAt(i, c.set(pick(["#8d8173", "#9c8f80", "#7d7268", "#a39584"], i)));
  }
  return im;
}

// ---- L2: orbite ad alone attorno al punto L2 + ancore per i telescopi (modelli = marcatori a dimensione costante) ----
export function buildL2Halo(L) {
  const g = new THREE.Group(); g.position.copy(L.P.l2);
  g.lookAt(L.P.earth); // asse z verso la Terra
  const anchors = {};
  const SATS = [
    { id: "jwst-l2", R: 1.0, tilt: [0.35, 0.2, 0.1], a: 40, ky: 1.0 }, { id: "euclid", R: 1.85, tilt: [-0.5, 0.1, 0.25], a: 205, ky: 0.8 },
    { id: "spektr-rg", R: 1.45, tilt: [0.15, -0.3, -0.45], a: 300, ky: 0.9 }, { id: "roman", R: 1.25, tilt: [0.7, 0, 0.5], a: 125, ky: 0.8 },
  ];
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xcfc9e8, transparent: true, opacity: 0.4 });
  for (const s of SATS) {
    const h = new THREE.Group(); h.rotation.set(...s.tilt);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.R, 0.012, 3, 64), ringMat); ring.scale.y = s.ky; h.add(ring); g.add(h);
    h.updateMatrixWorld(true);
  }
  for (const rot of [[0, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]]) { const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 4), new THREE.MeshBasicMaterial({ color: 0xef6b6b })); cyl.rotation.set(...rot); g.add(cyl); }
  g.updateMatrixWorld(true);
  for (const s of SATS) {
    const h = new THREE.Object3D(); h.rotation.set(...s.tilt); g.add(h); g.updateMatrixWorld(true);
    const a = s.a * D2R; anchors[s.id] = new THREE.Vector3(Math.cos(a) * s.R, Math.sin(a) * s.R * s.ky, 0).applyMatrix4(h.matrixWorld);
    g.remove(h);
  }
  anchors.gaia = L.P.l2.clone().addScaledVector(L.out, 3.2).addScaledVector(L.ahead, 2).add(new THREE.Vector3(0, 0.8, 0)); // dismesso, fuori da L2
  const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([L.P.l2.clone().addScaledVector(L.out, 0.6), anchors.gaia]), new THREE.LineDashedMaterial({ color: 0xb9b4cf, dashSize: 0.18, gapSize: 0.14 }));
  trail.computeLineDistances();
  anchors["l2-point"] = L.P.l2.clone().add(new THREE.Vector3(0, -0.3, 0));
  return { group: g, trail, anchors };
}
