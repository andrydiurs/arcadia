// Scene 3D di Luna, Marte e L2 + generatore di sfere low-poly a facce piatte.
import * as THREE from "three";
import { latLonToVec, vecToLatLon, hash } from "./geo.js";
import { buildSatelliteModel } from "./icons3d.js";

const D2R = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

// Sfera a facce piatte: heightFn(v) -> moltiplicatore del raggio; colorFn(M, lat, lon, i) -> Color.
export function buildSphereTerrain({ detail, heightFn, colorFn }) {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); C.fromBufferAttribute(pos, i + 2);
    M.copy(A).add(B).add(C).normalize();
    const { lat, lon } = vecToLatLon(M);
    const col = colorFn(M, lat, lon, i);
    for (let j = 0; j < 3; j++) colors.set([col.r, col.g, col.b], (i + j) * 3);
    for (const [j, V] of [[0, A], [1, B], [2, C]]) { const h = heightFn(V); pos.setXYZ(i + j, V.x * h, V.y * h, V.z * h); }
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
}

// angolo (gradi) e direzione tra un punto unitario e un centro lat/lon
const unit = (lat, lon) => latLonToVec(lat, lon, 1);
const angDeg = (v, c) => Math.acos(Math.min(1, Math.max(-1, v.dot(c)))) / D2R;
const bearing = (lat, lon, clat, clon) => Math.atan2((lon - clon) * Math.cos(clat * D2R), lat - clat);

// ============================== LUNA ==============================
// Mari principali (lat, lon selenografiche, raggio in gradi) – forme stilizzate, posizioni reali.
const MARIA = [
  [33, -16, 16, "Imbrium"], [28, 17.5, 10.5, "Serenitatis"], [8.5, 31.4, 10.5, "Tranquillitatis"], [17, 59, 6.5, "Crisium"],
  [-5, 52, 9, "Fecunditatis"], [-15, 34, 5.5, "Nectaris"], [-21, -16, 9.5, "Nubium"], [-24, -39, 5.8, "Humorum"],
  [17, -57, 22, "Oceanus Procellarum"], [13, 3, 4.6, "Vaporum"], [1.3, 87, 3.5, "Smythii"], [27, 147, 4, "Moscoviense"],
  [-19, -93, 5, "Orientale"], [56, 0, 5.5, "Frigoris"],
].map(([lat, lon, r, n], k) => ({ c: unit(lat, lon), lat, lon, r, n, k }));
// Crateri principali (lat, lon, raggio in gradi stilizzato, pavimento scuro?)
const CRATERS = [
  [-43.3, -11.4, 2.6, 0, "Tycho"], [9.6, -20.1, 2.4, 0, "Copernicus"], [8.1, -38, 1.8, 0, "Kepler"], [23.7, -47.4, 1.8, 0, "Aristarchus"],
  [51.6, -9.4, 2.8, 1, "Plato"], [-58.8, -14.4, 3.6, 0, "Clavius"], [-5.5, -68.3, 3, 1, "Grimaldi"], [-8.9, 61, 2.6, 0, "Langrenus"],
  [-25.1, 60.4, 2.6, 0, "Petavius"], [-11.4, 26.4, 2.2, 0, "Theophilus"], [-9.3, -1.9, 2.8, 1, "Ptolemaeus"], [-13.4, -3.2, 2.0, 0, "Alphonsus"],
  [29.7, -4, 2, 0, "Archimedes"], [50.2, 17.3, 2.2, 0, "Aristoteles"], [-44.8, 175.9, 2.8, 1, "Von Kármán"], [-36, -151, 4.2, 1, "Apollo"],
  [-20.4, 129.1, 2.6, 1, "Tsiolkovskiy"], [-70, 20, 3.4, 0, "Moretus"], [-84, 0, 3.4, 0, "Polo sud"],
].map(([lat, lon, r, dark], k) => ({ c: unit(lat, lon), r: r * 1.7, dark: !!dark, big: true }));
function randomCraters(n, seed, rMin, rMax) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = hash(seed + i * 3) * 2 - 1, th = hash(seed + i * 3 + 1) * Math.PI * 2, s = Math.sqrt(1 - u * u);
    out.push({ c: new THREE.Vector3(s * Math.cos(th), u, s * Math.sin(th)), r: rMin + hash(seed + i * 3 + 2) * (rMax - rMin), dark: false });
  }
  return out;
}

function mareStrength(v, lat, lon) {
  let best = 0;
  for (const m of MARIA) {
    const a = angDeg(v, m.c);
    const b = bearing(lat, lon, m.lat, m.lon);
    const rEff = m.r * (1 + 0.16 * Math.sin(3 * b + m.k) + 0.1 * Math.sin(5 * b + 2 * m.k));
    best = Math.max(best, clamp01((rEff - a) / (0.22 * rEff)));
  }
  return best;
}
function craterAt(v, list) {
  // restituisce {depth, rim, floor, t} del cratere più "vicino" (profilo bowl + bordo)
  let h = 0, cls = 0, dark = false;
  for (const c of list) {
    const a = angDeg(v, c.c);
    const t = a / c.r;
    if (t < 1) { h += -0.34 * c.r * D2R * (1 - t * t); if (t < 0.72) { if (cls < 1) cls = 1; if (c.dark) dark = true; } }
    else if (t < 1.3) { h += 0.05 * c.r * D2R * (1 - (t - 1) / 0.3); if (cls < 2 && t < 1.2) cls = 2; }
  }
  return { h, cls, dark };
}

export function buildMoon({ detail = 22 } = {}) {
  const craters = [...CRATERS, ...randomCraters(26, 900, 3.2, 5.2)];
  const tmp = new THREE.Color();
  const HL = ["#d9d4c7", "#cfc9bb", "#e2ddd0", "#d3cdbf"].map((c) => new THREE.Color(c));
  const MR = ["#8d9099", "#85888f", "#969aa3", "#8a8d96"].map((c) => new THREE.Color(c));
  const heightFn = (V) => {
    const { lat, lon } = vecToLatLon(V);
    const m = mareStrength(V, lat, lon);
    const n = Math.sin(V.x * 31.7 + V.z * 11.3) * Math.sin(V.y * 27.9 + V.x * 19.1);
    return 1 + 0.004 * n - 0.006 * smooth(m) + craterAt(V, craters).h;
  };
  const terrain = buildSphereTerrain({
    detail, heightFn,
    colorFn: (M, lat, lon, i) => {
      const m = mareStrength(M, lat, lon);
      const cr = craterAt(M, craters);
      const base = m > 0.5 ? MR[Math.floor(hash(i) * MR.length)] : HL[Math.floor(hash(i) * HL.length)];
      tmp.copy(base);
      if (cr.cls === 1) tmp.multiplyScalar(cr.dark ? 0.66 : 0.74);      // pavimento del cratere più scuro
      else if (cr.cls === 2) tmp.multiplyScalar(1.2);                   // bordo più chiaro
      return tmp.multiplyScalar(0.96 + hash(i + 9) * 0.08);
    },
  });
  const group = new THREE.Group(); group.add(terrain);
  return { group, terrain, kind: "sphere", surfaceR: (lat, lon) => heightFn(unit(lat, lon)) + 0.004 };
}

// ============================== MARTE ==============================
const VM = [[-7, -92], [-10, -80], [-13, -70], [-14, -60], [-12, -50], [-8, -42]]; // Valles Marineris (lat, lon)
function distToPolyline(lat, lon, pts) {
  let best = 1e9;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a1, o1] = pts[i], [a2, o2] = pts[i + 1], k = Math.cos(((a1 + a2) / 2) * D2R);
    const px = (lon - o1) * k, py = lat - a1, dx = (o2 - o1) * k, dy = a2 - a1;
    const t = clamp01((px * dx + py * dy) / (dx * dx + dy * dy));
    best = Math.min(best, Math.hypot(px - dx * t, py - dy * t));
  }
  return best;
}
const VOLC = [ // [lat, lon, raggio°, quota]
  [18.65, -133.8, 8.5, 0.09, "Olympus Mons"], [-8.35, -120.1, 5.5, 0.04, "Arsia"], [1.48, -112.96, 5.2, 0.04, "Pavonis"], [11.92, -104.08, 5.5, 0.045, "Ascraeus"],
].map(([lat, lon, r, h]) => ({ c: unit(lat, lon), r, h }));
const THARSIS = unit(1, -102), HELLAS = unit(-42.4, 70.5), ARGYRE = unit(-49.7, -44);
const DARK = [[8.4, 69.5, 13], [47, -22, 15], [-3, -2, 9], [-25, 147, 12], [-35, -155, 10], [12, -165, 10]].map(([a, o, r]) => ({ c: unit(a, o), lat: a, lon: o, r }));

export function buildMars({ detail = 22 } = {}) {
  const craters = randomCraters(36, 1700, 2.0, 4.2);
  const tmp = new THREE.Color();
  const RUST = ["#c76d40", "#d07a4a", "#be643c", "#d9864f", "#c97045"].map((c) => new THREE.Color(c));
  const DK = ["#7a3a27", "#82402b", "#713524"].map((c) => new THREE.Color(c));
  const heightFn = (V) => {
    const { lat, lon } = vecToLatLon(V);
    let h = 0;
    h += 0.022 * Math.exp(-((angDeg(V, THARSIS) / 24) ** 2));                         // rigonfiamento di Tharsis
    for (const v of VOLC) { const t = angDeg(V, v.c) / v.r; if (t < 1) h += v.h * Math.pow(1 - t, 0.75); }
    h -= 0.032 * Math.exp(-((angDeg(V, HELLAS) / 12) ** 2));                          // bacino di Hellas
    h -= 0.014 * Math.exp(-((angDeg(V, ARGYRE) / 6) ** 2));
    const d = distToPolyline(lat, lon, VM);
    if (d < 4.2) h -= 0.034 * smooth(1 - d / 4.2);                                    // canyon di Valles Marineris
    h -= 0.006 * smooth((lat - 15) / 30);                                              // pianure del nord più basse
    const n = Math.sin(V.x * 29.3 + V.z * 13.1) * Math.sin(V.y * 23.7 + V.x * 17.9);
    return 1 + h + 0.0025 * n + craterAt(V, craters).h * 0.6;
  };
  const terrain = buildSphereTerrain({
    detail, heightFn,
    colorFn: (M, lat, lon, i) => {
      const jit = 0.95 + hash(i + 9) * 0.1;
      const capN = 73 + 3 * Math.sin(lon * 0.09), capS = -76 - 3 * Math.sin(lon * 0.07 + 1);
      if (lat > capN || lat < capS) return tmp.set(hash(i) > 0.5 ? "#f2ece6" : "#e6dfd8").multiplyScalar(jit);
      const d = distToPolyline(lat, lon, VM);
      if (d < 3.2) return tmp.set(hash(i) > 0.5 ? "#5c281b" : "#66301f").multiplyScalar(jit);  // Valles Marineris
      if (angDeg(M, VOLC[0].c) < 4.5) return tmp.set(hash(i) > 0.5 ? "#e29a63" : "#da8e58").multiplyScalar(jit);   // Olympus Mons
      if (angDeg(M, HELLAS) < 11) return tmp.set(hash(i) > 0.5 ? "#d8a178" : "#cf9870").multiplyScalar(jit); // fondo di Hellas, più chiaro
      for (const dk of DARK) {
        const a = angDeg(M, dk.c), b = bearing(lat, lon, dk.lat, dk.lon);
        if (a < dk.r * (1 + 0.2 * Math.sin(3 * b + dk.r))) return tmp.copy(DK[Math.floor(hash(i) * 3)]).multiplyScalar(jit);
      }
      const cr = craterAt(M, craters);
      tmp.copy(RUST[Math.floor(hash(i) * RUST.length)]);
      if (cr.cls === 1) tmp.multiplyScalar(0.86); else if (cr.cls === 2) tmp.multiplyScalar(1.1);
      return tmp.multiplyScalar(jit);
    },
  });
  const group = new THREE.Group(); group.add(terrain);
  return { group, terrain, kind: "sphere", surfaceR: (lat, lon) => heightFn(unit(lat, lon)) + 0.004 };
}

// ============================== L2 (diagramma stilizzato, NON in scala) ==============================
const SUN = new THREE.Vector3(-8, 0, 0), L2P = new THREE.Vector3(3.4, 0, 0);
const thin = (geo, color, opacity = 1, pos = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  m.position.set(...pos); return m;
};

export function buildL2({ makeEarth, moonSample }) {
  const group = new THREE.Group();
  const anchors = {}, labels = [];
  // Sole
  const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(2.8, 2), new THREE.MeshLambertMaterial({ color: 0xffd27a, emissive: 0xff9f3a, emissiveIntensity: 0.9, flatShading: true }));
  sun.position.copy(SUN); group.add(sun);
  for (const [r, o] of [[3.3, 0.16], [4.0, 0.08], [5.0, 0.04]]) group.add(thin(new THREE.SphereGeometry(r, 24, 12), 0xffb347, o, SUN.toArray()));
  labels.push({ text: "Sole", pos: SUN.clone().add(new THREE.Vector3(0, 3.5, 0)), kind: "static" });
  // Terra + Luna (non in scala)
  const earth = makeEarth(0.7); group.add(earth);
  labels.push({ text: "Terra", pos: new THREE.Vector3(0, -1.05, 0), kind: "static" });
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.012, 3, 72), new THREE.MeshBasicMaterial({ color: 0xcfc9e8, transparent: true, opacity: 0.35 }));
  orbit.rotation.x = Math.PI / 2; group.add(orbit);
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshLambertMaterial({ color: 0xcfc9bb, flatShading: true }));
  moon.position.set(Math.cos(2.1) * 1.85, 0.0, Math.sin(2.1) * 1.85); group.add(moon);
  labels.push({ text: "Luna (non in scala)", pos: moon.position.clone().add(new THREE.Vector3(0, -0.45, 0)), kind: "static" });
  // orbita della Terra attorno al Sole (arco) e linea Sole–Terra–L2
  const arcW = new THREE.Group(); arcW.position.copy(SUN); arcW.rotation.x = -Math.PI / 2;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(8, 0.018, 3, 48, 0.9), new THREE.MeshBasicMaterial({ color: 0xcfc9e8, transparent: true, opacity: 0.3 }));
  arc.rotation.z = -0.45; arcW.add(arc); group.add(arcW);
  const line = thin(new THREE.CylinderGeometry(0.01, 0.01, L2P.x - (SUN.x + 2.9), 4), 0xf4efe6, 0.22, [(L2P.x + SUN.x + 2.9) / 2, 0, 0]);
  line.rotation.z = Math.PI / 2; group.add(line);
  // cono d'ombra della Terra (la punta termina poco prima di L2)
  const cone = thin(new THREE.ConeGeometry(0.7, 2.9, 20, 1, true), 0x1a1a40, 0.35, [1.45, 0, 0]);
  cone.rotation.z = -Math.PI / 2; cone.material.side = THREE.DoubleSide; group.add(cone);
  // punto L2
  for (const rot of [[0, 0, 0], [0, 0, Math.PI / 2], [Math.PI / 2, 0, 0]]) { const c = thin(new THREE.CylinderGeometry(0.014, 0.014, 0.7, 4), 0xef6b6b, 1, L2P.toArray()); c.rotation.set(...rot); group.add(c); }
  anchors["l2-point"] = L2P.clone().add(new THREE.Vector3(0, -0.2, 0));
  // orbite ad alone attorno a L2 e telescopi
  const SATS = [
    { id: "jwst-l2", R: 1.0, tilt: [0.35, 0.2, 0.1], a: 40, ky: 1.0 },
    { id: "euclid", R: 1.85, tilt: [-0.5, 0.1, 0.25], a: 205, ky: 0.8 },
    { id: "spektr-rg", R: 1.45, tilt: [0.15, -0.3, -0.45], a: 300, ky: 0.9 },
    { id: "roman", R: 1.25, tilt: [0.7, 0.0, 0.5], a: 125, ky: 0.8 },
  ];
  for (const s of SATS) {
    const g = new THREE.Group(); g.position.copy(L2P); g.rotation.set(...s.tilt);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(s.R, 0.011, 3, 64), new THREE.MeshBasicMaterial({ color: 0xcfc9e8, transparent: true, opacity: 0.4 }));
    ring.rotation.y = Math.PI / 2; ring.scale.y = s.ky; g.add(ring);
    const model = buildSatelliteModel(s.id);
    const a = s.a * D2R;
    model.position.set(0, Math.sin(a) * s.R * s.ky, Math.cos(a) * s.R);
    model.scale.setScalar(1.9); g.add(model); group.add(g);
  }
  // (ricalcolo esplicito)
  for (const s of SATS) {
    const g = new THREE.Group(); g.position.copy(L2P); g.rotation.set(...s.tilt); g.updateMatrixWorld(true);
    const a = s.a * D2R;
    anchors[s.id] = new THREE.Vector3(0, Math.sin(a) * s.R * s.ky, Math.cos(a) * s.R).applyMatrix4(g.matrixWorld);
  }
  // Gaia dismesso: fantasma lontano da L2, con traiettoria tratteggiata
  const gaiaPos = L2P.clone().add(new THREE.Vector3(2.9, 0.9, -1.8));
  const gaia = buildSatelliteModel("gaia"); gaia.scale.setScalar(1.9); gaia.position.copy(gaiaPos); group.add(gaia);
  const trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints([L2P.clone().add(new THREE.Vector3(0.6, 0, -0.2)), gaiaPos]), new THREE.LineDashedMaterial({ color: 0xb9b4cf, dashSize: 0.18, gapSize: 0.14 }));
  trail.computeLineDistances(); group.add(trail);
  anchors["gaia"] = gaiaPos.clone();
  labels.push({ text: "L2 · ~1,5 milioni di km dalla Terra", pos: L2P.clone().add(new THREE.Vector3(0, -2.5, 0)), kind: "static" });
  return { group, kind: "diagram", anchors, labels };
}
