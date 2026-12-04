import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CATEGORIES, CATEGORY_BY_ID, categorize } from "./categories.js";
import { locate, angularDistance } from "./geolocate.js";
import { buildSiteIcon, buildSatelliteModel } from "./icons3d.js";
import { CAT_SVG } from "./ui-icons.js";
import { latLonToVec, vecToLatLon, hash } from "./geo.js";
import { buildSphereTerrain, buildMoon, buildMars } from "./bodies.js";
import { layout, buildPlanets, buildOrbits, buildBelt, buildL2Halo, BODY_R } from "./solar.js";
import { LOGO_COLOR, LOGO_ALT, logoKey, logoImg } from "./logos.js";

// ======================= impostazioni =======================
const Q = new URLSearchParams(location.search);
const SHOT = Q.has("shot");
const MOBILE = Q.get("lod") === "mobile" || (Q.get("lod") !== "desktop" && (matchMedia("(max-width: 860px)").matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)));
const LOD = { earth: MOBILE ? 20 : 26, small: MOBILE ? 15 : 24, planet: MOBILE ? 6 : 9, stars: MOBILE ? 500 : 900, belt: MOBILE ? 160 : 460 };
const FOV = 40;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V3(0, 1, 0);
const perf = (window.__perf = { mobile: MOBILE, lod: LOD });
const L = layout(Q.get("data") ? new Date(Q.get("data")) : new Date());

const NAMES = { sun: "Sole", mercury: "Mercurio", venus: "Venere", earth: "Terra", moon: "Luna", mars: "Marte", jupiter: "Giove", saturn: "Saturno", uranus: "Urano", neptune: "Nettuno", l2: "L2", orbit: "Orbita terrestre", space: "Spazio interplanetario" };
const SOURCES = { astrospace: { label: "Astrospace", cls: "src-astro" }, nasa: { label: "NASA", cls: "src-nasa" }, esa: { label: "ESA", cls: "src-esa" }, curated: { label: "Scelta da Andrea", cls: "src-cur" }, sample: { label: "Esempio offline", cls: "src-cur" } };
const SITE_LABEL = { launch: "Complesso di lancio", hq: "Sede", research: "Centro di ricerca", custom: "Posizione indicata", landing: "Sito di atterraggio", candidate: "Regione/sito candidato", feature: "Area geografica", body: "Notizie generali", spacecraft: "Sonda / veicolo spaziale" };
const NEAR_EARTH = new Set(["europa-clipper", "tianwen2"]);
const SURFACE_BODIES = new Set(["earth", "moon", "mars"]);

// ---- focus: corpi, punto L2 e livelli di zoom ----
const FOCI = {};
const defBody = (id, parent) => (FOCI[id] = { id, kind: "body", body: id, label: NAMES[id], R: BODY_R[id], parent });
["earth", "moon"].forEach((b) => defBody(b, "terra-luna"));
["sun", "mercury", "venus", "mars"].forEach((b) => defBody(b, "interno"));
["jupiter", "saturn", "uranus", "neptune"].forEach((b) => defBody(b, "completo"));
FOCI.l2 = { id: "l2", kind: "point", label: "L2", parent: "terra-luna", view: 7.5, out: 17, min: 2 };
FOCI["terra-luna"] = { id: "terra-luna", kind: "level", label: "Terra–Luna", parent: "interno", view: 46, out: 88, min: 8, inner: "earth", innerAt: 13, max: 110 };
FOCI.interno = { id: "interno", kind: "level", label: "Sistema Solare interno", parent: "completo", view: 340, out: 520, min: 16, inner: "sun", innerAt: 27, max: 620 };
FOCI.completo = { id: "completo", kind: "level", label: "Sistema Solare completo", view: 820, out: Infinity, min: 200, inner: "interno", innerAt: 430, max: 1500 };
const LEVEL_OF = (f) => (f === "earth" ? "earth" : ["moon", "l2", "terra-luna"].includes(f) ? "terra-luna" : ["sun", "mercury", "venus", "mars", "interno"].includes(f) ? "interno" : "completo");
const LADDER = [["earth", "Terra"], ["terra-luna", "Terra–Luna"], ["interno", "Sistema interno"], ["completo", "Sistema completo"]];
const STYL = "Scale stilizzate: distanze e dimensioni non reali.";
const NOTES = {
  earth: "", moon: `Luna low-poly · coordinate selenografiche (long. est positiva) · ${STYL}`, mars: `Marte low-poly · coordinate areografiche · rilievi esagerati · ${STYL}`,
  l2: `Punto L2 Sole–Terra (nella realtà a ~1,5 milioni di km, l'1% della distanza dal Sole) · Gaia è dismesso dal 27 mar 2025 · ${STYL}`,
  "terra-luna": `Sistema Terra–Luna con L2 · ${STYL}`,
  interno: `Sistema Solare interno · posizioni dei pianeti calcolate per oggi (orbite circolari medie), sonde in posizione indicativa · ${STYL}`,
  completo: `Sistema Solare completo · posizioni dei pianeti per oggi, sonde indicative · ${STYL}`,
};
const noteFor = (f) => NOTES[f] ?? `${NAMES[f]} · ${STYL}`;

function focusCenter(id) {
  if (FOCI[id].kind === "body") return L.P[id].clone();
  if (id === "l2") return L.P.l2.clone();
  if (id === "terra-luna") return L.P.earth.clone().addScaledVector(L.out, 4);
  return V3(0, 0, 0);
}
const VIEW_LL = { earth: { lat: 26, lon: -62 }, moon: { lat: 14, lon: 12 }, mars: { lat: 14, lon: 108 } };
if (Q.has("lon") && VIEW_LL[Q.get("focus")]) { VIEW_LL[Q.get("focus")].lon = +Q.get("lon"); if (Q.has("lat")) VIEW_LL[Q.get("focus")].lat = +Q.get("lat"); }
function focusCam(id) {
  const F = FOCI[id], target = focusCenter(id);
  let dir;
  if (VIEW_LL[id]) dir = latLonToVec(VIEW_LL[id].lat, VIEW_LL[id].lon, 1);
  else if (F.kind === "body") dir = id === "sun" ? V3(0.35, 0.45, 1).normalize() : target.clone().normalize().negate().applyAxisAngle(UP, 0.6).add(V3(0, 0.38, 0)).normalize();
  else if (id === "l2") return { target, pos: target.clone().addScaledVector(L.out, 5.2).addScaledVector(L.ahead, 3.6).add(V3(0, 2.4, 0)) };
  else if (id === "terra-luna") dir = L.ahead.clone().multiplyScalar(0.5).add(V3(0, 0.7, 0)).addScaledVector(L.out, -0.5).normalize();
  else dir = L.out.clone().multiplyScalar(0.55).add(V3(0, 0.95, 0)).addScaledVector(L.ahead, 0.35).normalize();
  return { target, pos: target.clone().addScaledVector(dir, F.view) };
}

const $ = (id) => document.getElementById(id);
const root = $("globe-root"), labelsEl = $("labels");

// ======================= stato =======================
let places = [], allPlaces = [], items = [];
let clustersByBody = {}, placeToCluster = new Map();
let markers = [], hitMeshes = [];
const filters = { cats: new Set(CATEGORIES.map((c) => c.id)), onlyCurated: false, showSites: true, onlyLit: false, sources: new Set(["astrospace", "nasa", "esa", "curated", "sample"]) };
let focus = "earth", transitioning = false, pendingOpen = null, focusLockUntil = 0;
let selectedId = null, selectedCluster = null, hoverMarker = null;
let earthSample = null, earthAnchors = {}, l2 = null, orbitLines = null;
const bodyObj = {}, bodyScale = {}, bodyPick = [];  // oggetti 3D per corpo, scala visiva attuale, mesh cliccabili
const detail = {};                                  // Luna/Marte dettagliate (pigre)

// ======================= util =======================
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const dtShort = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const dtLong = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
const fmt = (f, iso) => { const d = new Date(iso); return isNaN(d) ? "" : f.format(d); };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

// ======================= renderer, camera =======================
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 30000);
scene.add(camera);
// logarithmicDepthBuffer: dalla superficie terrestre (0,01) al Sistema Solare completo (~1500) senza z-fighting
const renderer = new THREE.WebGLRenderer({ antialias: !MOBILE, alpha: true, logarithmicDepthBuffer: true, preserveDrawingBuffer: SHOT || Q.has("keep") });
renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
root.insertBefore(renderer.domElement, labelsEl);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false;
// Sensibilità: il touch è molto più lento del mouse (e smorzato di più). setInputMode() passa dall'uno all'altro in base al tipo di puntatore.
const INPUT = { touch: { rotate: 0.24, zoom: 0.45, pan: 0.3, damping: 0.16 }, mouse: { rotate: 0.6, zoom: 0.8, pan: 1, damping: 0.08 } };
let touchMode = false;
function setInputMode(touch) {
  touchMode = touch; const k = touch ? INPUT.touch : INPUT.mouse;
  controls.rotateSpeed = k.rotate; controls.zoomSpeed = k.zoom; controls.panSpeed = k.pan; controls.dampingFactor = k.damping;
}
setInputMode(matchMedia("(pointer: coarse)").matches);
let baseAutoRotate = !SHOT;
controls.autoRotate = baseAutoRotate; controls.autoRotateSpeed = 0.5;
controls.addEventListener("start", () => { baseAutoRotate = false; });

let W = 1, H = 1, fitUnit = 3.9;
const computeFit = () => { const vHalf = (FOV / 2) * (Math.PI / 180), hHalf = Math.atan(Math.tan(vHalf) * camera.aspect); return 1.5 / Math.sin(Math.min(vHalf, hHalf)); };
function updateBodyFits() {
  fitUnit = computeFit();
  for (const F of Object.values(FOCI)) if (F.kind === "body") {
    F.view = fitUnit * F.R * (SURFACE_BODIES.has(F.id) ? 1 : F.id === "saturn" ? 2.1 : 1.35); F.out = F.view * 2.1; F.min = F.R * 1.3; // pianeti senza superficie: un po' più lontani per mostrare le sonde
    if (F.id === "sun") { F.view = fitUnit * 9 * 0.95; F.out = 70; }
  }
}
const camDist = () => camera.position.distanceTo(controls.target);
function applyLimits() { const F = FOCI[focus]; controls.minDistance = F.min; controls.maxDistance = F.max || (F.out === Infinity ? 1500 : F.out * 1.25); }
function resize() {
  W = root.clientWidth || innerWidth; H = root.clientHeight || innerHeight;
  camera.aspect = W / H; camera.updateProjectionMatrix(); renderer.setSize(W, H);
  updateBodyFits(); if (!transitioning) applyLimits();
}

function addLights() {
  scene.add(new THREE.AmbientLight(0xb7aee0, 0.5));
  scene.add(new THREE.HemisphereLight(0xfff3e4, 0x3a2f66, 0.55));
  const key = new THREE.DirectionalLight(0xffe9cf, 1.7); key.position.set(-1.2, 1.4, 1.6); camera.add(key); // luce solidale alla camera: corpi sempre leggibili
  const fill = new THREE.DirectionalLight(0x8fa0ff, 0.35); fill.position.set(1.6, -0.4, 0.8); camera.add(fill);
}
function addStars() {
  const n = LOD.stars, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const v = V3(hash(i + 1) - 0.5, hash(i + 2) - 0.5, hash(i + 3) - 0.5).normalize().multiplyScalar(9000 + hash(i) * 6000);
    pos.set([v.x, v.y, v.z], i * 3);
    c.set(hash(i + 4) > 0.85 ? 0xf0b04a : 0xf4efe6).multiplyScalar(0.5 + hash(i + 5) * 0.5); col.set([c.r, c.g, c.b], i * 3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, vertexColors: true, sizeAttenuation: false })));
}

// ======================= Terra =======================
async function loadMask() {
  const img = await createImageBitmap(await fetch("./assets/land-mask.png").then((r) => r.blob()));
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0);
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
  return (lat, lon) => {
    const x = (((Math.floor(((lon + 180) / 360) * width)) % width) + width) % width;
    const y = THREE.MathUtils.clamp(Math.floor(((90 - lat) / 180) * height), 0, height - 1);
    const v = data[(y * width + x) * 4];
    return v < 40 ? 0 : v < 128 ? 1 : v < 210 ? 2 : 3;
  };
}
const PALETTE = {
  ocean: ["#2b6489", "#2f6c92", "#33749b"], shallow: ["#4a9ab5", "#52a3bd", "#4592ad"], land: ["#7ea65a", "#86ad62", "#78a055"],
  desert: ["#cfa466", "#c49a5c", "#d6ae72"], ice: ["#efece6", "#e4e1da", "#f6f4ef"],
};
for (const k in PALETTE) PALETTE[k] = PALETTE[k].map((c) => new THREE.Color(c));
function earthTerrain(detailLevel) {
  const sample = earthSample, tmp = new THREE.Color();
  return buildSphereTerrain({
    detail: detailLevel,
    heightFn: (V) => { const { lat, lon } = vecToLatLon(V), k = sample(lat, lon); if (k === 0) return 1.0; if (k === 2) return 1.026; return 1.013 + 0.008 * Math.sin(V.x * 41.3 + V.y * 17.9) * Math.sin(V.z * 37.1 + V.x * 23.7); },
    colorFn: (M, lat, lon, i) => {
      const k = sample(lat, lon);
      let shades;
      if (k === 0) shades = [[3, 0], [-3, 0], [0, 3.5], [0, -3.5]].some(([a, b]) => sample(lat + a, lon + b) !== 0) ? PALETTE.shallow : PALETTE.ocean;
      else shades = k === 2 ? PALETTE.ice : k === 3 ? PALETTE.desert : PALETTE.land;
      return tmp.copy(shades[Math.floor(hash(i) * shades.length)]).multiplyScalar(0.95 + hash(i + 9) * 0.1);
    },
  });
}
const shell = (r, o) => new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16), new THREE.MeshBasicMaterial({ color: 0x8cc4f0, transparent: true, opacity: o, side: THREE.BackSide, depthWrite: false }));
const ORBITS = [{ id: "iss", r: 1.34, inc: 51.6, node: 20, a: 35 }, { id: "tiangong", r: 1.27, inc: 41.5, node: 110, a: 200 }, { id: "hubble", r: 1.2, inc: 28.5, node: 200, a: 120 }];
function buildEarth() {
  const t0 = performance.now(), g = new THREE.Group();
  const terrain = earthTerrain(LOD.earth); g.add(terrain); g.add(shell(1.05, 0.13)); g.add(shell(1.1, 0.06));
  for (const o of ORBITS) {
    const h = new THREE.Group(); h.rotation.set(0, (o.node * Math.PI) / 180, (o.inc * Math.PI) / 180, "YXZ");
    const ring = new THREE.Mesh(new THREE.TorusGeometry(o.r, 0.005, 3, 96), new THREE.MeshBasicMaterial({ color: 0xe8e2ff, transparent: true, opacity: 0.28 }));
    ring.rotation.x = Math.PI / 2; h.add(ring); g.add(h); h.updateMatrixWorld(true);
    const a = (o.a * Math.PI) / 180; earthAnchors[o.id] = V3(Math.cos(a) * o.r, 0, Math.sin(a) * o.r).applyMatrix4(h.matrixWorld);
  }
  g.position.copy(L.P.earth); scene.add(g);
  bodyObj.earth = g; bodyPick.push({ obj: terrain, body: "earth" }); detail.earth = { terrain, surfaceR: () => 1.02 };
  perf.earthBuildMs = Math.round(performance.now() - t0);
}
function buildWorld() {
  const t0 = performance.now();
  const meshes = buildPlanets(LOD);
  for (const [b, m] of Object.entries(meshes)) {
    const g = new THREE.Group(); g.add(m); g.position.copy(L.P[b]); g.scale.setScalar(BODY_R[b]); scene.add(g);
    bodyObj[b] = g; bodyPick.push({ obj: m, body: b });
  }
  orbitLines = buildOrbits(L); scene.add(orbitLines);
  scene.add(buildBelt(L, LOD.belt));
  l2 = buildL2Halo(L); scene.add(l2.group); scene.add(l2.trail);
  perf.worldBuildMs = Math.round(performance.now() - t0);
}
function ensureDetail(b) { // Luna e Marte dettagliate: costruite solo alla prima visita
  if (detail[b] || !(b === "moon" || b === "mars")) return;
  const t0 = performance.now();
  const api = b === "moon" ? buildMoon({ detail: LOD.small }) : buildMars({ detail: LOD.small });
  const g = bodyObj[b]; g.children.forEach((c) => (c.visible = false)); g.add(api.group);
  const i = bodyPick.findIndex((p) => p.body === b); if (i >= 0) bodyPick[i].obj = api.terrain;
  detail[b] = api; perf[b + "BuildMs"] = Math.round(performance.now() - t0);
}

// ======================= dati =======================
const rank = (it) => (it.curated ? (it.featured ? 0 : 1) : 2);
const byRank = (a, b) => rank(a) - rank(b) || new Date(b.date) - new Date(a.date) || 0;
const placeOf = (it) => allPlaces.find((p) => p.id === it.placeId);
const clusterOf = (it) => (it.placeId ? placeToCluster.get(it.placeId) : null);
const groupOfBody = (b) => (b === "orbit" ? "earth" : ["earth", "moon", "mars", "l2"].includes(b) ? b : "sistema");
const groupOfItem = (it) => { const p = placeOf(it); return p ? groupOfBody(p.body) : null; };

const BODY_ALIAS = { terra: "earth", earth: "earth", luna: "moon", moon: "moon", marte: "mars", mars: "mars", l2: "l2", mercurio: "mercury", mercury: "mercury", venere: "venus", venus: "venus", giove: "jupiter", jupiter: "jupiter", saturno: "saturn", saturn: "saturn", urano: "uranus", uranus: "uranus", nettuno: "neptune", neptune: "neptune", sole: "sun", sun: "sun" };
const GENERIC_BY_BODY = { moon: "moon", mars: "mars", l2: "l2-point", mercury: "mercury", venus: "venus", jupiter: "jupiter", saturn: "saturn", uranus: "uranus", neptune: "neptune", sun: "sun" };
const sameBody = (pb, corpo) => (pb === "orbit" ? "earth" : pb) === corpo;
function toItemFromCurated(c, errors) {
  if (!c || typeof c.titolo !== "string" || !c.titolo.trim()) { errors.push("manca il titolo"); return null; }
  const id = "cur-" + (c.id || c.titolo.slice(0, 24));
  const corpo = c.corpo ? BODY_ALIAS[String(c.corpo).toLowerCase()] : null;
  if (c.corpo && !corpo) errors.push(`«${c.titolo}»: corpo «${c.corpo}» non riconosciuto`);
  let placeId = null;
  if (c.luogo) {
    const p = places.find((x) => x.id === c.luogo);
    if (!p) errors.push(`«${c.titolo}»: luogo «${c.luogo}» non esiste in places.json`);
    else { placeId = p.id; if (corpo && !sameBody(p.body, corpo) && p.body !== "space") errors.push(`«${c.titolo}»: il luogo «${c.luogo}» non è su ${NAMES[corpo]}: uso il luogo`); }
  }
  if (!placeId && typeof c.lat === "number" && typeof c.lon === "number") {
    const body = corpo || "earth";
    if (!SURFACE_BODIES.has(body)) errors.push(`«${c.titolo}»: lat/lon solo per terra, luna, marte (usa "luogo" o solo "corpo")`);
    else { const p = { id: "pos-" + id, name: c.nome_luogo || "Posizione indicata", body, type: "custom", lat: c.lat, lon: c.lon, keywords: [] }; allPlaces.push(p); placeId = p.id; }
  }
  if (!placeId && corpo && GENERIC_BY_BODY[corpo]) placeId = GENERIC_BY_BODY[corpo];
  const cat = CATEGORY_BY_ID[c.categoria] ? c.categoria : categorize({ title: c.titolo, summary: c.testo });
  if (Number.isNaN(new Date(c.data).getTime())) errors.push(`«${c.titolo}»: data non valida`);
  return { id, title: c.titolo, summary: c.testo || "", source: "curated", url: c.link || "", date: c.data, placeId, category: cat, curated: true, featured: !!c.in_evidenza, example: !!c.esempio, image: c.immagine || null };
}

let newsInfo = "";
async function loadData() {
  places = await fetch("./data/places.json").then((r) => r.json());
  allPlaces = [...places];
  let feed = [];
  try {
    const nj = await fetch("./data/news.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    // categoria e luogo vengono ricalcolati qui: così un dizionario aggiornato vale anche senza rigenerare news.json
    feed = nj.items.map((a) => ({ id: a.id, title: a.title, summary: a.summary, source: a.source, url: a.url, date: a.date, image: a.image, tags: a.tags || [], category: categorize(a), placeId: locate(a, places)?.id || null, lang: a.lang, curated: false }));
    const per = {}; feed.forEach((f) => (per[f.source] = (per[f.source] || 0) + 1));
    newsInfo = `Notizie aggiornate ${fmt(dtShort, nj.generated)}: ` + ["astrospace", "nasa", "esa"].map((s) => `${SOURCES[s].label} ${per[s] || 0}`).join(" · ");
  } catch (e) {
    console.warn("data/news.json non disponibile, uso gli esempi offline", e);
    const sample = await fetch("./data/sample-news.json").then((r) => r.json());
    feed = sample.map((s) => ({ id: s.id, title: s.title, summary: s.summary, source: "sample", url: "", date: s.published_at, placeId: s.placeId, category: categorize(s), curated: false }));
    newsInfo = "news.json non trovato: notizie di esempio";
  }
  let curated = [], errors = [];
  try {
    const raw = await fetch("./data/curated-news.json").then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    curated = (Array.isArray(raw) ? raw : []).map((c) => toItemFromCurated(c, errors)).filter(Boolean);
  } catch (e) { errors.push("curated-news.json: " + e.message); }
  if (errors.length) console.warn("Notizie curate – problemi:", errors);
  items = [...curated, ...feed].sort(byRank);
  buildClusters();
  $("status").textContent = `${newsInfo} · ${curated.length} scelte da Andrea${errors.length ? ` (${errors.length} avvisi in console)` : ""}`;
}

function buildClusters() {
  clustersByBody = {}; placeToCluster = new Map();
  const bodies = [...new Set(allPlaces.map((p) => p.body))];
  for (const b of bodies) {
    const list = (clustersByBody[b] = []);
    const inBody = allPlaces.filter((p) => p.body === b);
    const surf = inBody.filter((p) => p.lat != null && p.type !== "body"), free = inBody.filter((p) => p.lat == null);
    const thr = b === "earth" ? 0.6 : 3;
    const parent = surf.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < surf.length; i++) for (let j = i + 1; j < surf.length; j++) if (angularDistance(surf[i], surf[j]) < thr) parent[find(i)] = find(j);
    const groups = new Map(); surf.forEach((p, i) => { const r = find(i); (groups.get(r) || groups.set(r, []).get(r)).push(p); });
    const mk = (members, extra) => {
      const real = members.filter((m) => m.type !== "custom"), named = real.length ? real : members;
      const areaCount = new Map(); named.forEach((m) => m.area && areaCount.set(m.area, (areaCount.get(m.area) || 0) + 1));
      const topArea = [...areaCount.entries()].sort((x, y) => y[1] - x[1])[0];
      const site = ["launch", "hq", "research", "landing", "candidate", "feature", "spacecraft"].map((t) => members.find((m) => m.type === t)).find(Boolean);
      const c = {
        id: b + list.length, body: b, members,
        name: topArea && named.length > 1 && topArea[1] >= Math.ceil(named.length / 2) ? topArea[0] : named.length > 1 ? `${named[0].name} e altri ${named.length - 1}` : named[0].name,
        hasSite: !!site, siteType: site?.type || members[0].type,
        status: members.find((m) => m.status === "fallito") ? "fallito" : members[0].status,
        isMajor: members.some((m) => m.major), isLaunch: members.some((m) => m.type === "launch"), ...extra,
      };
      c.short = c.name.replace(/\s*\(.*?\)\s*/g, "").trim();
      list.push(c); members.forEach((m) => placeToCluster.set(m.id, c));
    };
    for (const members of groups.values()) mk(members, { lat: members.reduce((s, m) => s + m.lat, 0) / members.length, lon: members.reduce((s, m) => s + m.lon, 0) / members.length });
    for (const p of free) mk([p], { free: true });
  }
}

function itemMatchesFilters(it) { return filters.cats.has(it.category) && (!filters.onlyCurated || it.curated) && filters.sources.has(it.source); }
function inFocus(it, f = focus) {
  const p = placeOf(it), b = p?.body ?? null, F = FOCI[f];
  if (f === "earth") return b === null || b === "earth" || b === "orbit";
  if (F.kind === "body") return b === f;
  if (f === "l2") return b === "l2";
  if (f === "terra-luna") return ["earth", "orbit", "moon", "l2"].includes(b) || NEAR_EARTH.has(p?.id);
  if (f === "completo") return true; // vista più ampia: tutte le notizie, anche quelle senza luogo
  return b !== null;
}
const visibleItems = () => items.filter((it) => itemMatchesFilters(it) && inFocus(it));
function groupCounts(list) { const c = { earth: 0, moon: 0, mars: 0, l2: 0, sistema: 0 }; for (const it of list) { const g = groupOfItem(it); if (g) c[g]++; } return c; }
function bodyCount(list, b) { return list.filter((it) => { const p = placeOf(it); return p && (p.body === b || (b === "earth" && p.body === "orbit")); }).length; }

// ======================= marcatori 3D =======================
const pinsRoot = new THREE.Group(); scene.add(pinsRoot);
function disposeTree(o) { o.traverse((m) => { m.geometry?.dispose?.(); m.material?.dispose?.(); }); }
function clearMarkers() {
  for (const m of markers) { if (m.group) { pinsRoot.remove(m.group); disposeTree(m.group); } m.label.remove(); }
  markers = []; hitMeshes = []; l2Lab?.remove(); l2Lab = null;
}
let l2Lab = null;
function updateL2Label(on, unit) { // «L2 · 4 telescopi»: un'etichetta sola al posto di quattro sovrapposte
  if (!l2Lab) return;
  const ms = markers.filter((m) => m.cluster.body === "l2" && !m.summaryBody);
  if (!on || !ms.length) { l2Lab.style.visibility = "hidden"; return; }
  _c.set(0, 0, 0); ms.forEach((m) => _c.add(m.baseW)); _c.multiplyScalar(1 / ms.length);
  _p.copy(_c).project(camera);
  if (_p.z > 1) { l2Lab.style.visibility = "hidden"; return; }
  const x = Math.min(Math.max((_p.x * 0.5 + 0.5) * W, l2Lab.offsetWidth / 2 + 6), W - l2Lab.offsetWidth / 2 - 6), y = (-_p.y * 0.5 + 0.5) * H + 4 + unit * H / (2 * camDist() * Math.tan((FOV * Math.PI) / 360)) * 0.9;
  l2Lab.style.visibility = "visible"; l2Lab.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
}
function anchorOf(c) {
  const p = c.members[0];
  if (!c.free) { const b = c.body, R = BODY_R[b], r = detail[b]?.surfaceR ? detail[b].surfaceR(c.lat, c.lon) : 1.01; return L.P[b].clone().add(latLonToVec(c.lat, c.lon, R * r)); }
  if (p.body === "orbit") return L.P.earth.clone().add(earthAnchors[p.id] || V3(0, 1.3, 0));
  if (p.body === "l2") return l2.anchors[p.id]?.clone() || L.P.l2.clone();
  if (p.type === "spacecraft" && L.probes[p.id]) return L.probes[p.id].clone();
  if (p.type === "body") { const R = BODY_R[p.body] || 1; return L.P[p.body].clone().add(V3(0, R * 1.03, 0)); } // segnaposto sul bordo superiore del corpo (sempre in inquadratura)
  return null;
}
function markerPlan(f) {
  const F = FOCI[f], cl = (b) => clustersByBody[b] || [];
  if (F.kind === "body") return { clusters: f === "earth" ? [...cl("earth"), ...cl("orbit")] : cl(f), summaries: [] };
  if (f === "l2") return { clusters: cl("l2"), summaries: ["earth", "moon"] };
  if (f === "terra-luna") return { clusters: [...cl("l2"), ...cl("space").filter((c) => NEAR_EARTH.has(c.members[0].id))], summaries: ["earth", "moon"] };
  const inner = ["sun", "mercury", "venus", "earth", "mars"], outer = ["jupiter", "saturn", "uranus", "neptune"];
  return { clusters: cl("space"), summaries: f === "interno" ? [...inner, "jupiter"] : [...inner, ...outer] };
}
function summaryList(b, f, vis) { // notizie aggregate di un corpo nelle viste d'insieme
  return vis.filter((it) => {
    const p = placeOf(it); if (!p) return false;
    if (b === "earth") return p.body === "earth" || p.body === "orbit" || (f !== "terra-luna" && f !== "l2" && (p.body === "moon" || p.body === "l2"));
    return p.body === b;
  });
}
// ---- luoghi accesi / spenti ----
let glowTex = null;
function getGlowTex() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  [[0, 1], [0.22, 0.6], [0.55, 0.16], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace; return glowTex;
}
function topCategory(list) { // categoria più frequente (a parità la più recente)
  const n = {}; for (const it of list) n[it.category] = (n[it.category] || 0) + 1;
  let best = list[0].category; for (const it of list) if (n[it.category] > n[best]) best = it.category; return best;
}
let ringTex = null;
function getRingTex() { // anello morbido attorno a un corpo celeste (picco a ~0.7 del raggio dello sprite)
  if (ringTex) return ringTex;
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  [[0, 0], [0.6, 0], [0.7, 0.85], [0.78, 0.35], [1, 0]].forEach(([o, a]) => gr.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  ringTex = new THREE.CanvasTexture(c); ringTex.colorSpace = THREE.SRGBColorSpace; return ringTex;
}
// luogo ACCESO: il modellino si colora e si illumina (emissivo) nel colore della fonte; luogo SPENTO: grigio scuro opaco
function lightModel(o, col, mats) {
  o.traverse((n) => { const m = n.material; if (!m?.emissive) return; m.color.lerp(col, 0.42); m.emissive.copy(col).multiplyScalar(0.5); mats.push(m); });
}
function dimModel(o, keep) {
  o.traverse((n) => { if (!n.material) return; const m = n.material = n.material.clone(), hsl = {}; if (m.color) { m.color.getHSL(hsl); m.color.setHSL(hsl.h, hsl.s * keep * 0.4, Math.min(0.42, Math.max(0.27, hsl.l * 0.5))); } if (m.emissive) m.emissive.setScalar(0); });
}
const additive = (o) => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o });
function makeBeam(col) { // fascio verticale leggero che sfuma verso l'alto
  const geo = new THREE.CylinderGeometry(0.02, 0.085, 1.7, 8, 1, true); geo.translate(0, 0.85, 0);
  const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const k = 1 - pos.getY(i) / 1.7; cols[i * 3] = col.r * k; cols[i * 3 + 1] = col.g * k; cols[i * 3 + 2] = col.b * k; }
  geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
  const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial(additive({ vertexColors: true, side: THREE.DoubleSide, opacity: 0.4 }))); b.renderOrder = 2; return b;
}
function makeLabel(text, cls, html) { const el = document.createElement("div"); el.className = "label3d" + (cls ? " " + cls : ""); if (html) el.innerHTML = html; else el.textContent = text; el.style.visibility = "hidden"; labelsEl.appendChild(el); return el; }

function addMarker({ baseW, normal, list, icon, model, labelText, cluster, summaryBody, free }) {
  const top = list.length ? list.reduce((a, b) => (b.date > a.date ? b : a)) : null, lit = list.length > 0, cat = lit ? topCategory(list) : null; // top = la notizia più recente
  const lk = top ? logoKey(top) : null, glowCol = lk ? LOGO_COLOR[lk] : cat ? CATEGORY_BY_ID[cat].color : "#ffffff", col = new THREE.Color(glowCol);
  const generic = !!summaryBody || cluster?.members?.[0]?.type === "body";
  const group = new THREE.Group(); group.position.copy(baseW); group.quaternion.setFromUnitVectors(UP, normal);
  const sg = new THREE.Group(); group.add(sg);
  let base = null; const fx = { mats: [], ground: null, beam: null, halo: null, ring: null };
  if (icon) { base = buildSiteIcon(icon.type, icon.status); base.scale.setScalar(lit ? 0.95 : 0.6); sg.add(base); }
  if (model) { base = buildSatelliteModel(model); base.scale.setScalar(lit ? 1.8 : 1.5); if (!base.children.length) { base.add(buildSiteIcon("custom")); base.scale.setScalar(0.6); } sg.add(base); }
  if (base) { if (lit) lightModel(base, col, fx.mats); else dimModel(base, model ? 1.5 : 0.5); }
  if (lit) {
    const surface = !!icon && !model; // sito a terra: luce sul terreno + fascio; sonde/telescopi e corpi: solo alone
    if (surface) {
      const gd = new THREE.Mesh(new THREE.CircleGeometry(1.1, 20), new THREE.MeshBasicMaterial(additive({ map: getGlowTex(), color: col, side: THREE.DoubleSide, opacity: 0.7 })));
      gd.rotation.x = -Math.PI / 2; gd.position.y = 0.05; gd.renderOrder = 2; sg.add(gd); fx.ground = gd;
      fx.beam = makeBeam(col); sg.add(fx.beam);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial(additive({ map: summaryBody ? getRingTex() : getGlowTex(), color: col, opacity: 0.6 })));
    halo.renderOrder = 3;
    if (summaryBody) group.add(halo); else { halo.position.y = base ? (model ? 0.25 : 0.4) : 0.3; halo.scale.setScalar(model ? 2.2 : base ? 1.6 : 2.2); sg.add(halo); }
    fx.halo = halo;
  }
  const hit = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.5; sg.add(hit);
  pinsRoot.add(group);
  const muted = cluster?.status === "dismesso";
  const n = list.length;
  const label = makeLabel(labelText, (list.some((x) => x.curated) ? "curated" : "") + (muted ? " muted" : "") + (summaryBody ? " summary" : "") + (generic && top ? " gen" : "") + (lit ? " lit" : cluster ? " off" : ""),
    lit ? `${generic && lk ? logoImg(lk, "slogo") : ""}<span>${esc(labelText)}</span><b class="n">${n}</b>` : null);
  if (lit) { label.style.borderColor = glowCol; label.style.boxShadow = `0 0 12px ${glowCol}77`; }
  const m = { cluster: cluster || { isMajor: true, id: "sum-" + summaryBody }, summaryBody, group, sg, fx, lit, cat, list, top, label, lw: label.offsetWidth || 90, baseW, normal, free, topH: model ? 1.3 : 1.0, phase: hash(markers.length + 7) * 6 };
  hit.userData.marker = m; hitMeshes.push(hit); markers.push(m);
  return m;
}
function rebuildMarkers() {
  clearMarkers();
  if (transitioning) return;
  const plan = markerPlan(focus), vis = items.filter(itemMatchesFilters);
  const visF = vis.filter((it) => inFocus(it));
  const byCluster = new Map();
  for (const it of visF) { const c = clusterOf(it); if (c) (byCluster.get(c) || byCluster.set(c, []).get(c)).push(it); }
  for (const c of plan.clusters) {
    const list = byCluster.get(c) || [];
    const p0 = c.members[0], isCraft = p0.type === "spacecraft";
    const showSite = c.hasSite && (filters.showSites || isCraft);
    if (!showSite && !list.length && p0.type !== "body") continue;
    if (p0.type === "body" && !list.length) continue;
    if (filters.onlyLit && !list.length) continue; // interruttore «Solo con notizie»: nasconde i luoghi spenti
    const baseW = anchorOf(c); if (!baseW) continue;
    const normal = c.free ? UP.clone() : latLonToVec(c.lat, c.lon, 1);
    const icon = (showSite || list.length) && !c.free && p0.type !== "body" ? { type: c.siteType, status: c.status } : null; // anche i punti «liberi» con notizie hanno il loro tassello low-poly
    const model = isCraft && showSite ? p0.id : null;
    addMarker({ baseW, normal, list, icon, model, labelText: c.short, cluster: c, free: !!c.free });
  }
  if (focus === "terra-luna") {
    const l2m = markers.filter((m) => m.cluster.body === "l2");
    if (l2m.length) {
      const act = l2m.filter((m) => m.cluster.members[0].type === "spacecraft" && m.cluster.status !== "dismesso").length, nn = l2m.reduce((a, m) => a + m.list.length, 0);
      l2Lab = makeLabel("", "gen" + (nn ? " lit" : " off"), `<span>L2 · ${act} telescopi</span>${nn ? `<b>${nn}</b>` : ""}`);
    }
  }
  for (const b of plan.summaries) {
    const list = summaryList(b, focus, vis);
    const m = addMarker({ baseW: L.P[b].clone().add(V3(0, BODY_R[b] * 1.08, 0)), normal: UP.clone(), list, labelText: NAMES[b], summaryBody: b, free: true });
    m.cluster.isMajor = true;
  }
  document.documentElement.dataset.markers = String(markers.length);
}

// ======================= ciclo di rendering =======================
const clock = new THREE.Clock();
const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _c = new THREE.Vector3();
let camAnim = null;
const easeIO = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const easeOut = (k) => 1 - Math.pow(1 - k, 3);
function priority(m) {
  if (selectedCluster && selectedCluster === m.cluster) return 1000;
  if (hoverMarker === m) return 900;
  if (m.summaryBody) return 650 + (m.list.length ? 50 : 0);
  if (m.list.some((x) => x.curated)) return 500;
  if (m.list.length) return 450; // acceso
  if (m.cluster.isMajor) return 400;
  if (m.cluster.isLaunch) return 150;
  return 0;
}
function occludedBy(posW, center, r) {
  _d.copy(posW).sub(camera.position); const dd = _d.lengthSq();
  const t = THREE.MathUtils.clamp(-_c.copy(camera.position).sub(center).dot(_d) / dd, 0, 1);
  _p.copy(camera.position).addScaledVector(_d, t);
  return t < 0.999 && _p.distanceTo(center) < r;
}
function updateBodyScales() { // nelle viste d'insieme i pianeti hanno una dimensione minima a schermo
  for (const [b, g] of Object.entries(bodyObj)) {
    const R = BODY_R[b], d = camera.position.distanceTo(g.position);
    const k = b === "sun" ? Math.min(3, Math.max(1, (d * 0.006) / R)) : Math.min(7, Math.max(1, (d * 0.011) / R));
    bodyScale[b] = k; g.scale.setScalar(b === "earth" ? k : R * k);
    if (b === "sun") { const f = Math.min(1, Math.max(0, (d - 45) / 60)); g.traverse((o) => { if (o.userData.glow) { o.material.opacity = o.userData.glow * f; o.visible = f > 0.01; } }); } // alone solo da lontano
  }
}
function updateMarkers(t, dist) {
  const F = FOCI[focus], s = 0.034 * dist;
  const k0 = (0.034 * H) / (2 * Math.tan((FOV * Math.PI) / 360)), litK = Math.max(1.15, 30 / k0), dimK = Math.max(0.9, 18 / k0); // px per unità: i luoghi accesi non scendono sotto ~26 px
  const l2Group = focus === "terra-luna";
  const occl = F.kind === "body" ? { c: L.P[focus], r: BODY_R[focus] * (bodyScale[focus] || 1) } : null;
  const cand = [];
  for (const m of markers) {
    if (m.summaryBody) m.group.position.copy(m.baseW.copy(L.P[m.summaryBody]).add(_c.set(0, BODY_R[m.summaryBody] * (bodyScale[m.summaryBody] || 1) * 1.08, 0)));
    let facing = 1;
    if (!m.free) { _d.copy(camera.position).sub(m.baseW).normalize(); facing = m.normal.dot(_d); }
    else if (occl && occludedBy(m.baseW, occl.c, occl.r)) facing = -1;
    m.facing = facing;
    const sel = selectedCluster === m.cluster;
    m.group.visible = facing > 0.04;
    m.sg.scale.setScalar(s * (m.lit ? litK : dimK) * (sel ? 1.3 : hoverMarker === m ? 1.15 : 1));
    if (m.lit) { // luce che pulsa piano (~2 s)
      const k = 0.5 + 0.5 * Math.sin(t * Math.PI + m.phase), fx = m.fx;
      for (const mt of fx.mats) mt.emissiveIntensity = 0.75 + 0.5 * k;
      if (fx.ground) fx.ground.material.opacity = 0.45 + 0.3 * k;
      if (fx.beam) fx.beam.material.opacity = 0.22 + 0.24 * k;
      if (fx.halo) {
        fx.halo.material.opacity = (m.summaryBody ? 0.6 : 0.34) + 0.28 * k;
        if (m.summaryBody) { const Rb = BODY_R[m.summaryBody] * (bodyScale[m.summaryBody] || 1); fx.halo.position.y = -Rb * 1.08; fx.halo.scale.setScalar(Rb * (2.9 + 0.2 * k)); }
      }
    }
    if (facing <= 0.12) { m.label.style.visibility = "hidden"; continue; }
    _p.copy(m.baseW).project(camera);
    if (_p.z > 1 || Math.abs(_p.x) > 1.03 || Math.abs(_p.y) > 1.05) { m.label.style.visibility = "hidden"; continue; }
    m.sx = (_p.x * 0.5 + 0.5) * W; m.sy = (-_p.y * 0.5 + 0.5) * H;
    const grouped = l2Group && m.cluster.body === "l2"; // vista Terra–Luna: i telescopi in L2 hanno un'unica etichetta di gruppo
    if (!grouped) cand.push(m); else m.label.style.visibility = "hidden";
  }
  updateL2Label(l2Group, s * litK);
  const ppu = H / (2 * dist * Math.tan((FOV * Math.PI) / 360));
  const placed = [];
  cand.sort((a, b) => priority(b) - priority(a));
  const level = F.kind !== "body";
  for (const m of cand) {
    const pr = priority(m);
    let show = (level && !(focus === "completo" && !m.summaryBody && m.baseW.length() < 150 && pr < 900)) || (!level && pr >= 400) || (dist < 3.4 * (F.R || 1) && pr >= 150) || (dist < 2.7 * (F.R || 1) && m.facing > 0.35);
    const hit = (b) => placed.some((q) => b.x < q.x + q.w && b.x + b.w > q.x && b.y < q.y + q.h && b.y + b.h > q.y);
    const cx = Math.min(Math.max(m.sx, m.lw / 2 + 6), W - m.lw / 2 - 6);
    const below = { x: cx - m.lw / 2 - 3, y: m.sy + 10, w: m.lw + 6, h: 20 };
    const above = { x: below.x, y: m.sy - 14 - (m.topH + 0.3) * s * ppu, w: below.w, h: 20 };
    const right = { x: m.sx + 12, y: m.sy - 10, w: below.w, h: 20 }, left = { x: m.sx - 12 - below.w, y: m.sy - 10, w: below.w, h: 20 };
    let box = below;
    if (show && hit(below)) box = (m.summaryBody ? [right, left, above] : [above, right, left]).find((b) => !hit(b) && b.x > 2 && b.x + b.w < W - 2) || null;
    if (show && pr >= 900) box = box || below;
    if (!box) show = false;
    if (show) { placed.push(box); const lx = box === right || box === left ? box.x + box.w / 2 : cx; m.label.style.transform = `translate(${lx}px, ${box.y}px) translateX(-50%)`; }
    m.label.style.visibility = show ? "visible" : "hidden";
  }
}

function tick() {
  requestAnimationFrame(tick);
  clock.getDelta();
  if (camAnim) {
    const A = camAnim, k = Math.min(1, (performance.now() - A.t0) / A.dur);
    if (A.type === "orbit") {
      const e = easeOut(k), lat = A.from.lat + (A.to.lat - A.from.lat) * e;
      let dl = A.to.lon - A.from.lon; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      camera.position.copy(controls.target).add(latLonToVec(lat, A.from.lon + dl * e, A.from.d + (A.to.d - A.from.d) * e));
    } else if (A.type === "lerp") {
      const e = easeOut(k); controls.target.lerpVectors(A.tg0, A.tg1, e); camera.position.lerpVectors(A.p0, A.p1, e);
    } else { // volo ad arco tra due focus (o cambio di livello)
      const e = easeIO(k), u = 1 - e;
      camera.position.set(0, 0, 0).addScaledVector(A.p0, u * u).addScaledVector(A.pc, 2 * u * e).addScaledVector(A.p1, e * e);
      controls.target.lerpVectors(A.tg0, A.tg1, e);
      for (const [b, g] of Object.entries(bodyObj)) { const r = BODY_R[b] * (bodyScale[b] || 1) * 1.6, dd = camera.position.distanceTo(g.position); if (dd < r) camera.position.sub(g.position).setLength(r).add(g.position); }
    }
    camera.lookAt(controls.target);
    if (k >= 1) { const done = A.onDone; camAnim = null; controls.enabled = true; done?.(); controls.update(); applyPendingZoom(); }
  } else {
    controls.autoRotate = baseAutoRotate && focus === "earth" && !hoverMarker && !selectedCluster;
    { const F = FOCI[focus], k = touchMode ? INPUT.touch.rotate : INPUT.mouse.rotate; controls.rotateSpeed = k * (F.kind === "body" ? THREE.MathUtils.clamp(camDist() / F.view, 0.4, 1) : 1); } // più vicino = rotazione più fine
    controls.update();
    checkZoomLevel();
  }
  if (orbitLines) { const want = FOCI[focus].kind === "body" ? 0.05 : 0.22; orbitLines.children.forEach((l) => { if (l.material.opacity !== undefined && !l.material.dashSize) l.material.opacity += (want - l.material.opacity) * 0.08; }); }
  updateBodyScales();
  updateMarkers(clock.elapsedTime, camDist());
  renderer.render(scene, camera);
}

// ---- zoom continuo: superata la distanza di uscita si passa al livello superiore, e viceversa ----
function checkZoomLevel() {
  if (transitioning || performance.now() < focusLockUntil) return;
  const F = FOCI[focus], d = camDist();
  if (d > F.out && F.parent) return retarget(F.parent, true);
  if (F.kind === "level" && F.inner && d < F.innerAt) return retarget(F.inner, false);
}
function retarget(id, outward) { // cambio di livello "sul posto": il target scivola verso il nuovo centro
  const F = FOCI[id];
  if (id === "moon" || id === "mars") ensureDetail(id);
  const tg1 = focusCenter(id), p0 = camera.position.clone(), tg0 = controls.target.clone();
  const dir = p0.clone().sub(tg1); let dist = dir.length();
  if (outward) dist = Math.max(dist, F.view * 0.6); else dist = Math.min(Math.max(dist, F.min * 1.2), (F.out || 1e9) * 0.8);
  const p1 = tg1.clone().addScaledVector(dir.normalize(), dist);
  setFocus(id);
  controls.enabled = false;
  camAnim = { type: "lerp", tg0, tg1, p0, p1, t0: performance.now(), dur: outward ? 1100 : 800, onDone: () => { focusLockUntil = performance.now() + 500; applyLimits(); rebuildMarkers(); } };
}
function setFocus(id) {
  focus = id; document.documentElement.dataset.focus = id;
  selectedCluster = null; selectedId = null; hoverMarker = null; cardEl.classList.remove("open"); showTip(null);
  clearMarkers(); setNote(noteFor(id)); refreshPanel();
}
async function goFocus(id) { // volo con transizione di camera (pulsanti, clic su un corpo, zoom verso un corpo)
  if (transitioning || !FOCI[id]) return;
  if (id === focus && !camAnim) { const c = focusCam(id); controls.enabled = false; camAnim = { type: "lerp", tg0: controls.target.clone(), tg1: c.target, p0: camera.position.clone(), p1: c.pos, t0: performance.now(), dur: 900, onDone: () => {} }; return; }
  if ((id === "moon" || id === "mars") && !detail[id]) { toast(`Carico ${NAMES[id]}…`); await nextFrame(); await nextFrame(); ensureDetail(id); toastHide(); }
  transitioning = true; baseAutoRotate = false;
  setFocus(id);
  const dst = focusCam(id), p0 = camera.position.clone(), tg0 = controls.target.clone();
  const span = p0.distanceTo(dst.pos);
  const pc = p0.clone().add(dst.pos).multiplyScalar(0.5).add(V3(0, span * 0.3, 0));
  controls.enabled = false;
  camAnim = {
    type: "scene", t0: performance.now(), dur: Q.has("fast") ? 60 : Math.min(3600, 1400 + 420 * Math.log2(1 + span / 8)), p0, pc, p1: dst.pos, tg0, tg1: dst.target,
    onDone: () => {
      transitioning = false; focusLockUntil = performance.now() + 600; applyLimits(); rebuildMarkers();
      if (pendingOpen) { const [l, i, c] = pendingOpen; pendingOpen = null; openCard(l, i, c); }
    },
  };
}
function setNote(text) { const n = $("scene-note"); n.textContent = text; n.classList.toggle("show", !!text); }

// ---- zoom verso un corpo con rotella / pinch nelle viste d'insieme ----
const CHILD_TARGET = {
  "terra-luna": { earth: "earth", moon: "moon", l2: "l2" },
  interno: { sun: "sun", mercury: "mercury", venus: "venus", earth: "terra-luna", moon: "terra-luna", mars: "mars", jupiter: "jupiter" },
  completo: { sun: "interno", mercury: "interno", venus: "interno", earth: "interno", mars: "interno", jupiter: "jupiter", saturn: "saturn", uranus: "uranus", neptune: "neptune" },
};
function bodyUnder(x, y) {
  const map = CHILD_TARGET[focus]; if (!map) return null;
  let best = null, bestD = 1e9;
  const ppuAt = (d) => H / (2 * d * Math.tan((FOV * Math.PI) / 360));
  for (const b of Object.keys(map)) {
    const c = b === "l2" ? L.P.l2 : L.P[b]; _p.copy(c).project(camera); if (_p.z > 1) continue;
    const sx = (_p.x * 0.5 + 0.5) * W, sy = (-_p.y * 0.5 + 0.5) * H;
    const pr = (b === "l2" ? 1.5 : BODY_R[b] * (bodyScale[b] || 1)) * ppuAt(camera.position.distanceTo(c));
    const dpx = Math.hypot(sx - x, sy - y);
    if (dpx < Math.max(26, pr + 12) && dpx < bestD) { best = map[b]; bestD = dpx; }
  }
  return best;
}
// ---- zoom: rotella e pinch non devono MAI arrivare al browser (zoom della pagina) ----
// Causa del bug: OrbitControls chiama preventDefault solo se è abilitato; durante i cambi di scena (zoom in da «Sistema completo» →
// interno → Terra…) è disabilitato per ~1 s, quindi il ctrl+rotella del pinch passava al browser. Inoltre gli overlay (barra, etichette)
// non intercettavano nulla e Safari macOS usa gesturestart/gesturechange invece del ctrl+wheel.
let pendingZoom = 1;
const wheelFactor = (e) => { const d = e.deltaY * (e.deltaMode === 1 ? 16 : 1) * (e.ctrlKey ? 10 : 1), s = Math.pow(0.95, controls.zoomSpeed * Math.abs(d) * 0.01); return d < 0 ? s : 1 / s; }; // >1 = ci si allontana (come OrbitControls: deltaY<0 avvicina)
function dolly(f) { const off = camera.position.clone().sub(controls.target); camera.position.copy(controls.target).add(off.setLength(THREE.MathUtils.clamp(off.length() * f, controls.minDistance, controls.maxDistance))); }
function applyPendingZoom() { if (pendingZoom === 1) return; const f = THREE.MathUtils.clamp(pendingZoom, 0.25, 4); pendingZoom = 1; dolly(f); controls.update(); }
function queueOrApplyZoom(f) { // f>1 allontana; durante un cambio di livello lo zoom viene messo in coda e applicato appena finisce (niente scatti persi)
  if (camAnim) { if (camAnim.type === "lerp") pendingZoom *= f; return; }
  if (transitioning || controls.enabled === false) return;
  dolly(f); controls.update();
}
function bindZoomGuards() {
  const canvas = renderer.domElement, inMenu = (t) => !!t?.closest?.(".panel, select");
  window.addEventListener("wheel", (e) => {
    if (inMenu(e.target)) { if (e.ctrlKey) e.preventDefault(); return; } // liste e menu scorrono normalmente; il pinch no
    e.preventDefault(); // mappa e overlay: la pagina non scorre né zooma mai
    if (e.target !== canvas) { e.stopPropagation(); canvas.dispatchEvent(new WheelEvent("wheel", e)); return; } // overlay (barra, etichette, breadcrumb) → zoom della mappa
    if (camAnim || controls.enabled === false) { e.stopPropagation(); queueOrApplyZoom(wheelFactor(e)); } // OrbitControls è spento: lo zoom lo gestisco io
  }, { passive: false, capture: true });
  // Safari macOS: il pinch del trackpad arriva come gesture*, non come wheel
  let g0 = 1;
  document.addEventListener("gesturestart", (e) => { e.preventDefault(); g0 = 1; }, { passive: false });
  document.addEventListener("gesturechange", (e) => { e.preventDefault(); const s = e.scale || 1, f = g0 / s; g0 = s; if (!touchMode) queueOrApplyZoom(f); }, { passive: false }); // su iPhone il pinch lo gestiscono già i controlli touch
  document.addEventListener("gestureend", (e) => e.preventDefault(), { passive: false });
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 && !inMenu(e.target)) e.preventDefault(); }, { passive: false }); // niente pinch-zoom della pagina su iOS
}
function bindZoomToBody() {
  const el = renderer.domElement;
  el.addEventListener("wheel", (e) => {
    if (e.deltaY >= 0 || camAnim || transitioning || FOCI[focus].kind !== "level") return;
    const r = el.getBoundingClientRect(), t = bodyUnder(e.clientX - r.left, e.clientY - r.top);
    if (t) { e.preventDefault(); e.stopImmediatePropagation(); goFocus(t); }
  }, { capture: true, passive: false });
  const pts = new Map(); let pinch0 = 0;
  el.addEventListener("pointerdown", (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } }, { capture: true });
  el.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size !== 2 || !pinch0 || camAnim || FOCI[focus].kind !== "level") return;
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d / pinch0 > 1.18) { const r = el.getBoundingClientRect(), t = bodyUnder((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch0 = d; if (t) goFocus(t); }
  }, { capture: true });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; };
  el.addEventListener("pointerup", up, { capture: true }); el.addEventListener("pointercancel", up, { capture: true });
}

// ======================= interazione =======================
const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2();
function pick(ev) {
  if (transitioning || camAnim) return null;
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const bodyHit = raycaster.intersectObjects(bodyPick.map((p) => p.obj), false)[0] || null;
  const hits = raycaster.intersectObjects(hitMeshes).filter((h) => h.object.userData.marker.facing > 0.12 && (!bodyHit || h.distance < bodyHit.distance + 0.12 * camDist()));
  if (hits[0]) return { marker: hits[0].object.userData.marker };
  const touch = ev.pointerType === "touch";
  if (touch) { const m = markerNear(ev.clientX - r.left, ev.clientY - r.top, 26); if (m) return { marker: m }; } // area di tocco ≥ 52 px
  if (bodyHit) { const b = bodyPick.find((p) => p.obj === bodyHit.object)?.body; if (b) return { body: b }; }
  if (touch && FOCI[focus].kind === "level") { const g = bodyUnder(ev.clientX - r.left, ev.clientY - r.top); if (g) return { goto: g }; }
  return null;
}
const _w = new THREE.Vector3();
function markerNear(x, y, rad) { // marcatore visibile più vicino al tocco, in pixel dello schermo
  let best = null, bd = rad;
  for (const m of markers) {
    if (!m.group.visible || m.facing <= 0.12) continue;
    m.group.updateWorldMatrix(true, false); _w.set(0, m.topH * 0.5, 0).applyMatrix4(m.sg.matrixWorld).project(camera);
    if (_w.z > 1) continue;
    const d = Math.hypot((_w.x * 0.5 + 0.5) * W - x, (-_w.y * 0.5 + 0.5) * H - y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
const tip = $("tip");
function showTip(h, ev) {
  if (!h) { tip.style.display = "none"; return; }
  if (h.body) {
    if (h.body === focus) { tip.style.display = "none"; return; }
    tip.innerHTML = `<b>${esc(NAMES[h.body])}</b><span>Clic o zoom per andarci</span>`;
  } else {
    const m = h.marker, n = m.list.length, top = m.top, p0 = m.cluster.members?.[0];
    const name = m.summaryBody ? NAMES[m.summaryBody] : m.cluster.name;
    tip.innerHTML = `<b>${esc(name)}</b>` + (top ? `<span>${n} ${n === 1 ? "notizia" : "notizie"} · ${esc(CATEGORY_BY_ID[top.category].label)}</span><em>${esc(top.title)}</em>` : `<span>${esc(p0?.stato || (m.summaryBody ? "Clic per andarci" : SITE_LABEL[m.cluster.siteType] || ""))}</span>`);
  }
  tip.style.display = "block";
  tip.style.left = Math.min(ev.clientX + 14, innerWidth - 300) + "px"; tip.style.top = Math.min(ev.clientY + 14, innerHeight - 120) + "px";
}
function handleTap(ev) {
  const h = pick(ev); if (!h) { if (mode !== "closed") setMode("closed"); return; } // tocco sul vuoto: chiude menu e scheda
  if (h.marker) { const m = h.marker; if (m.summaryBody) { const g = CHILD_TARGET[focus]?.[m.summaryBody] || m.summaryBody; goFocus(g); } else if (m.list.length) openCard(m.list, 0, m.cluster); else openSiteCard(m.cluster); }
  else if (h.goto) goFocus(h.goto);
  else if (h.body) { if (h.body !== focus) goFocus(CHILD_TARGET[focus]?.[h.body] || h.body); else if (mode !== "closed") setMode("closed"); }
}
function bindPointer() {
  const el = renderer.domElement;
  el.addEventListener("pointermove", (ev) => { if (ev.pointerType === "touch") return; const h = pick(ev); hoverMarker = h?.marker || null; el.style.cursor = h ? "pointer" : "grab"; showTip(h, ev); });
  el.addEventListener("pointerleave", () => { hoverMarker = null; showTip(null); });
  // tap ≠ trascinamento: conta solo un dito, spostamento < 12 px (5 px col mouse) e durata breve
  const downs = new Map(); let multi = false;
  el.addEventListener("pointerdown", (ev) => { downs.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: performance.now() }); multi = downs.size > 1; });
  el.addEventListener("pointercancel", (ev) => { downs.delete(ev.pointerId); if (!downs.size) multi = false; });
  el.addEventListener("pointerup", (ev) => {
    const d = downs.get(ev.pointerId); downs.delete(ev.pointerId); const was = multi; if (!downs.size) multi = false;
    if (!d || was) return;
    const touch = ev.pointerType === "touch";
    if (Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > (touch ? 12 : 5) || performance.now() - d.t > (touch ? 800 : 5000)) return;
    handleTap(ev);
  });
}
// Touch: soglia minima di movimento (10 px) prima che OrbitControls inizi a ruotare, così un tocco breve non muove la scena.
function bindTouchGuard() {
  const DEAD = 10, st = new Map();
  root.addEventListener("pointerdown", (e) => {
    setInputMode(e.pointerType === "touch");
    if (e.pointerType !== "touch" || e.target !== renderer.domElement) return;
    st.set(e.pointerId, { x: e.clientX, y: e.clientY, armed: false });
    if (st.size > 1) st.forEach((s) => (s.armed = true)); // pinch: nessuna soglia
  }, { capture: true });
  root.addEventListener("pointermove", (e) => {
    const s = st.get(e.pointerId); if (!s || s.armed) return;
    if (Math.hypot(e.clientX - s.x, e.clientY - s.y) < DEAD) e.stopImmediatePropagation(); else s.armed = true;
  }, { capture: true });
  const end = (e) => st.delete(e.pointerId);
  root.addEventListener("pointerup", end, { capture: true }); root.addEventListener("pointercancel", end, { capture: true });
}

// ======================= scheda, pannello =======================
const cardEl = $("card");
const srcPill = (it) => { const s = SOURCES[it.source] || { label: it.source, cls: "" }; return it.curated ? "" : `<span class="pill src ${s.cls}">${logoImg(logoKey(it))}${esc(s.label)}</span>`; };
const badges = (it) => srcPill(it) + (it.curated ? `<span class="pill gold">${logoImg("curated")}Scelta da Andrea</span>` : "") + (it.example ? `<span class="pill ghost">Esempio</span>` : "");
const focusOfItem = (it) => { const p = placeOf(it); if (!p) return null; if (p.body === "orbit") return "earth"; if (p.body === "space") return NEAR_EARTH.has(p.id) ? "terra-luna" : "interno"; return p.body; };
function focusCluster(c) {
  if (!c || transitioning) return;
  if (!c.free && FOCI[focus].kind === "body") { const ll = { lat: c.lat, lon: c.lon }; const d = Math.min(2.8 * FOCI[focus].R, FOCI[focus].view); const cur = vecToLatLon(camera.position.clone().sub(controls.target)); controls.enabled = false; camAnim = { type: "orbit", from: { ...cur, d: camDist() }, to: { ...ll, d }, t0: performance.now(), dur: 900 }; }
}
function openCard(list, idx, cluster) {
  const it = list[idx], f = focusOfItem(it);
  if (f && !inFocus(it) && FOCI[f]) { pendingOpen = [list, idx, cluster]; goFocus(f); return; }
  if (transitioning) { pendingOpen = [list, idx, cluster]; return; }
  selectedId = it.id; selectedCluster = cluster || clusterOf(it) || null;
  const cat = CATEGORY_BY_ID[it.category], p = placeOf(it);
  const where = p ? `${selectedCluster?.name || p.name}${p.body !== "earth" && p.body !== "orbit" ? " · " + NAMES[p.body] : ""}` : "Luogo non determinato";
  cardEl.innerHTML = `
    <div class="card-top"><span class="cat" style="color:${cat.color}">${CAT_SVG[cat.id]}${esc(cat.label)}</span>${badges(it)}<button class="x" id="card-close" aria-label="Chiudi">✕</button></div>
    ${it.image ? `<img class="card-img" src="${esc(it.image)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ""}
    <h3>${esc(it.title)}</h3>
    ${it.summary ? `<p>${esc(it.summary)}</p>` : ""}
    <div class="meta">${logoImg(logoKey(it), "slogo")}${it.curated ? "Scelta da Andrea" : "Fonte: " + esc(SOURCES[it.source]?.label || it.source)}${it.date ? " · " + esc(fmt(dtLong, it.date)) + " (ora di Roma)" : ""}<br>📍 ${esc(where)}${p?.stato && p.type !== "body" ? `<br><small>${esc(p.stato)}</small>` : ""}</div>
    <div class="card-actions">
      ${it.url ? `<a class="btn" href="${esc(it.url)}" target="_blank" rel="noopener">Leggi su ${esc(SOURCES[it.source]?.label || "il sito")}</a>` : ""}
      ${list.length > 1 ? `<span class="pager"><button id="card-prev" aria-label="Precedente">‹</button>${idx + 1} / ${list.length}<button id="card-next" aria-label="Successiva">›</button></span>` : ""}
    </div>`;
  cardEl.classList.add("open"); setMode("card");
  $("card-close").onclick = closeCard;
  if (list.length > 1) { $("card-prev").onclick = () => openCard(list, (idx + list.length - 1) % list.length, selectedCluster); $("card-next").onclick = () => openCard(list, (idx + 1) % list.length, selectedCluster); }
  focusCluster(selectedCluster); renderList();
}
function openSiteCard(c) { // luogo spento: scheda breve (nome, tipo, stato, «Nessuna notizia recente»)
  selectedId = null; selectedCluster = c;
  const p0 = c.members[0], note = (m) => m.stato || m.area || "";
  const body = c.members.length === 1 ? (note(p0) ? `<p>${esc(note(p0))}</p>` : "") : `<ul class="members">${c.members.map((m) => `<li><b>${esc(m.name)}</b>${note(m) ? ` – ${esc(note(m))}` : ""}</li>`).join("")}</ul>`;
  cardEl.innerHTML = `
    <div class="card-top"><span class="cat site">${CAT_SVG.site}${esc(SITE_LABEL[c.siteType] || "Sito")}</span>${p0.agency ? `<span class="pill ghost">${esc(p0.agency)}</span>` : ""}<span class="pill off">○ Spento</span><button class="x" id="card-close" aria-label="Chiudi">✕</button></div>
    <h3>${esc(c.name)}</h3>${body}
    <div class="meta"><b class="none">Nessuna notizia recente</b>${c.lat != null ? `<br>Coordinate: ${c.lat.toFixed(3)}, ${c.lon.toFixed(3)}` : p0.type === "spacecraft" && p0.body !== "l2" ? "<br>Posizione nella scena: indicativa" : ""}${p0.source ? `<br><small>Fonte: ${esc(p0.source)}</small>` : ""}</div>`;
  cardEl.classList.add("open"); setMode("card"); $("card-close").onclick = closeCard;
  focusCluster(c); renderList();
}
function closeCard() { setMode("closed"); renderList(); }

function renderTabs() {
  const vis = items.filter(itemMatchesFilters), cnt = groupCounts(vis);
  const tabFocus = { earth: "earth", moon: "moon", mars: "mars", l2: "l2", sistema: "interno" };
  document.querySelectorAll(".bodies button").forEach((b) => {
    const g = b.dataset.body, lbl = { earth: "Terra", moon: "Luna", mars: "Marte", l2: "L2", sistema: "Sistema" }[g];
    b.innerHTML = `${lbl}<span class="n">${cnt[g]}</span>`;
    b.classList.toggle("active", g === "sistema" ? !["earth", "moon", "mars", "l2"].includes(focus) : focus === tabFocus[g]);
  });
  const sel = $("goto"), opts = [["", "Vai a…"], ["sun", "Sole"], ["mercury", "Mercurio"], ["venus", "Venere"], ["jupiter", "Giove"], ["saturn", "Saturno"], ["uranus", "Urano"], ["neptune", "Nettuno"], ["terra-luna", "Terra–Luna"], ["interno", "Sistema interno"], ["completo", "Sistema completo"]];
  sel.innerHTML = opts.map(([v, t]) => { const n = FOCI[v]?.kind === "body" ? bodyCount(vis, v) : null; return `<option value="${v}"${v === focus ? " selected" : ""}>${t}${n ? ` (${n})` : ""}</option>`; }).join("");
  const lv = LEVEL_OF(focus);
  $("ladder").innerHTML = LADDER.map(([id, t]) => `<button type="button" data-f="${id}" class="${id === lv ? "on" : ""}">${t}</button>`).join('<span>›</span>');
  $("ladder").querySelectorAll("button").forEach((b) => (b.onclick = () => goFocus(b.dataset.f)));
}
function renderChips() {
  const counts = {}; items.forEach((i) => (counts[i.category] = (counts[i.category] || 0) + 1));
  $("chips").innerHTML = CATEGORIES.map((c) => `<button type="button" class="chip${filters.cats.has(c.id) ? " on" : ""}" data-cat="${c.id}" style="--c:${c.color}">${CAT_SVG[c.id]}<span>${esc(c.label)}</span><i>${counts[c.id] || 0}</i></button>`).join("");
  $("chips").querySelectorAll(".chip").forEach((b) => (b.onclick = () => {
    const id = b.dataset.cat;
    if (filters.cats.size === CATEGORIES.length) filters.cats = new Set([id]); else if (filters.cats.has(id)) filters.cats.delete(id); else filters.cats.add(id);
    if (!filters.cats.size) filters.cats = new Set(CATEGORIES.map((x) => x.id));
    refresh();
  }));
  const sc = {}; items.forEach((i) => (sc[i.source] = (sc[i.source] || 0) + 1));
  $("srcchips").innerHTML = ["astrospace", "nasa", "esa"].map((s) => `<button type="button" class="chip src ${SOURCES[s].cls}${filters.sources.has(s) ? " on" : ""}" data-src="${s}">${logoImg(s)}<span>${SOURCES[s].label}</span><i>${sc[s] || 0}</i></button>`).join("");
  $("srcchips").querySelectorAll(".chip").forEach((b) => (b.onclick = () => { const s = b.dataset.src; filters.sources.has(s) ? filters.sources.delete(s) : filters.sources.add(s); if (!["astrospace", "nasa", "esa"].some((x) => filters.sources.has(x))) ["astrospace", "nasa", "esa"].forEach((x) => filters.sources.add(x)); refresh(); }));
  $("f-all").classList.toggle("on", filters.cats.size === CATEGORIES.length && !filters.onlyCurated);
}
function renderList() {
  const all = visibleItems(), list = all.slice(0, 90), el = $("news-list");
  $("news-count").textContent = all.length;
  $("list-title").textContent = `${focus === "completo" ? "Tutte le notizie" : FOCI[focus].label}${focus === "earth" ? " e non geolocalizzate" : ""} · ${all.length}`;
  const mis = missionsBox();
  if (!list.length) { el.innerHTML = mis + `<div class="empty">Nessuna notizia con questi filtri qui.</div>`; bindMissions(el); return; }
  el.innerHTML = mis + list.map((it) => {
    const cat = CATEGORY_BY_ID[it.category], p = placeOf(it), c = clusterOf(it);
    const where = p ? (c?.name || p.name) + (p.body !== "earth" && p.body !== "orbit" && p.type !== "body" && p.body !== "space" ? " · " + NAMES[p.body] : "") : "Non geolocalizzata";
    return `<button type="button" class="news-item${it.curated ? " curated" : ""}${selectedId === it.id ? " active" : ""}" data-id="${esc(it.id)}">
      <div class="r1"><span class="cat" style="color:${cat.color}">${CAT_SVG[cat.id]}${esc(cat.label)}</span>${badges(it)}<time>${esc(fmt(dtShort, it.date))}</time></div>
      <h4>${esc(it.title)}</h4>
      <div class="r3"><span class="${p ? (p.body === "earth" ? "where" : "else") : "none"}">${esc(where)}</span></div></button>`;
  }).join("");
  el.querySelectorAll(".news-item").forEach((b) => (b.onclick = () => {
    const it = items.find((x) => x.id === b.dataset.id), c = clusterOf(it);
    const sib = c ? items.filter((x) => itemMatchesFilters(x) && clusterOf(x) === c) : [it];
    openCard(sib, Math.max(0, sib.indexOf(it)), c);
  }));
  bindMissions(el);
}
// riquadro "missioni" nella vista di un corpo del Sistema Solare (stato verificato + fonte)
function missionsBox() {
  if (FOCI[focus].kind !== "body" || SURFACE_BODIES.has(focus)) return "";
  const gen = allPlaces.find((p) => p.type === "body" && p.body === focus);
  const crafts = allPlaces.filter((p) => p.type === "spacecraft" && p.body === focus);
  if (!crafts.length && !gen?.stato) return "";
  const rows = crafts.map((p) => `<button type="button" class="mission" data-pid="${esc(p.id)}"><b>${esc(p.name)}</b>${p.agency ? ` <span class="pill ghost">${esc(p.agency)}</span>` : ""}<span>${esc(p.stato || "")}</span><small>Fonte: ${esc(p.source || "")}</small></button>`).join("");
  return `<div class="missions"><h5>Missioni a ${esc(NAMES[focus])}</h5>${rows || `<p>${esc(gen.stato)}</p>`}</div>`;
}
function bindMissions(el) {
  el.querySelectorAll(".mission").forEach((b) => (b.onclick = () => { const c = placeToCluster.get(b.dataset.pid); if (c) { openSiteCard(c); focusCluster(c); } }));
}
function refreshPanel() { renderTabs(); renderChips(); renderList(); }
function refresh() { refreshPanel(); rebuildMarkers(); updateFiltersDot(); }
let toastT;
function toast(msg) { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 3600); }
function toastHide() { clearTimeout(toastT); $("toast").classList.remove("show"); }
function bindUI() {
  $("f-all").onclick = () => { filters.cats = new Set(CATEGORIES.map((c) => c.id)); filters.onlyCurated = false; syncToggles(); refresh(); };
  $("f-curated").onclick = () => { filters.onlyCurated = !filters.onlyCurated; syncToggles(); refresh(); };
  $("f-lit").onclick = () => { filters.onlyLit = !filters.onlyLit; syncToggles(); refresh(); };
  $("f-sites").onclick = () => { filters.showSites = !filters.showSites; syncToggles(); refresh(); };
  $("reset-view").onclick = () => { closeCard(); goFocus(focus); };
  document.querySelectorAll(".bodies button").forEach((b) => (b.onclick = () => goFocus({ earth: "earth", moon: "moon", mars: "mars", l2: "l2", sistema: "interno" }[b.dataset.body])));
  $("goto").onchange = (e) => { if (e.target.value) goFocus(e.target.value); };
}
function syncToggles() { $("f-curated").classList.toggle("on", filters.onlyCurated); $("f-sites").classList.toggle("on", filters.showSites); $("f-lit").classList.toggle("on", filters.onlyLit); }

// ======================= avvio =======================

// ======================= bottom sheet (telefono) =======================
const panelEl = $("panel"), handleEl = $("sheet-handle"), mqMobile = matchMedia("(max-width: 860px)");
let sheetState = "closed", mode = "closed"; // mode: closed | filters | news | card
const probe = Object.assign(document.createElement("div"), {}); probe.style.cssText = "position:fixed;left:0;top:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)"; document.body.appendChild(probe);
const DOCK = 62; // altezza della barra Filtri/Notizie in basso su telefono
function sheetHeights() { const cs = getComputedStyle(probe), top = parseFloat(cs.paddingTop) || 0, bot = parseFloat(cs.paddingBottom) || 0, vh = window.innerHeight; return { closed: 0, half: Math.round(vh * 0.5), full: Math.round(vh - top - 56), dock: DOCK + bot }; }
function applySheet(state) {
  sheetState = state; panelEl.dataset.sheet = state;
  const h = sheetHeights(), st = document.documentElement.style;
  st.setProperty("--sheet-h", h[state] + "px"); st.setProperty("--root-bottom", (state === "closed" ? h.dock : h.half) + "px");
  resize();
}
// Menu a tendina (desktop) / bottom sheet (telefono): un solo contenitore con tre contenuti: filtri, elenco notizie, scheda di un luogo.
function setMode(m) {
  if (m !== "card") { cardEl.classList.remove("open"); selectedId = null; selectedCluster = null; }
  mode = m; panelEl.dataset.mode = m; if (m !== "closed") tip.style.display = "none";
  $("panel-title").textContent = m === "filters" ? "Filtri e legenda" : "Ultime notizie";
  for (const [id, k] of [["btn-filters", "filters"], ["btn-news", "news"]]) { $(id).classList.toggle("active", m === k); $(id).setAttribute("aria-expanded", String(m === k)); }
  if (mqMobile.matches) applySheet(m === "closed" ? "closed" : m === "card" ? "half" : sheetState === "closed" ? "half" : sheetState);
  if (m === "news") renderList();
}
function filtersActive() { const f = filters, src = ["astrospace", "nasa", "esa"]; return (f.cats.size < CATEGORIES.length ? 1 : 0) + (f.onlyCurated ? 1 : 0) + (f.showSites ? 0 : 1) + (f.onlyLit ? 1 : 0) + (src.some((s) => !f.sources.has(s)) ? 1 : 0); }
function updateFiltersDot() { const n = filtersActive(), d = $("filters-dot"); d.textContent = n || ""; $("btn-filters").classList.toggle("has-filters", n > 0); }
function bindMenus() {
  $("btn-filters").onclick = () => setMode(mode === "filters" ? "closed" : "filters");
  $("btn-news").onclick = () => setMode(mode === "news" ? "closed" : "news");
  $("panel-close").onclick = () => setMode("closed");
  document.addEventListener("pointerdown", (e) => { if ((mode === "filters" || mode === "news") && !panelEl.contains(e.target) && !$("tools").contains(e.target)) setMode("closed"); }, true); // clic fuori = chiude
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && mode !== "closed") setMode("closed"); });
}
function bindSheet() {
  let drag = null;
  handleEl.addEventListener("pointerdown", (e) => {
    if (!mqMobile.matches) return;
    drag = { y0: e.clientY, h0: panelEl.getBoundingClientRect().height, last: e.clientY, lt: performance.now(), v: 0, moved: false };
    handleEl.setPointerCapture(e.pointerId); panelEl.classList.add("dragging");
  });
  handleEl.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dy = drag.y0 - e.clientY; if (Math.abs(dy) > 6) drag.moved = true;
    const now = performance.now(), dt = Math.max(1, now - drag.lt); drag.v = 0.6 * drag.v + 0.4 * ((drag.last - e.clientY) / dt); drag.last = e.clientY; drag.lt = now;
    const h = sheetHeights(); panelEl.style.height = THREE.MathUtils.clamp(drag.h0 + dy, 0, h.full) + "px";
  });
  const settle = (st) => (st === "closed" ? setMode("closed") : applySheet(st));
  const end = (e) => {
    if (!drag) return; const d = drag; drag = null; panelEl.classList.remove("dragging");
    const cur = panelEl.getBoundingClientRect().height; panelEl.style.height = "";
    if (!d.moved) { applySheet(sheetState === "full" ? "half" : "full"); return; } // tap sulla maniglia: metà ↔ tutto
    const h = sheetHeights(), proj = cur + d.v * 180; // la velocità del gesto conta
    settle(["closed", "half", "full"].reduce((a, b) => (Math.abs(h[b] - proj) < Math.abs(h[a] - proj) ? b : a)));
  };
  handleEl.addEventListener("pointerup", end); handleEl.addEventListener("pointercancel", end);
  handleEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); applySheet(sheetState === "full" ? "half" : "full"); } });
  const refit = () => { applySheet(sheetState); };
  mqMobile.addEventListener("change", refit); window.addEventListener("orientationchange", () => setTimeout(refit, 250));
  window.addEventListener("resize", () => { if (!drag) applySheet(sheetState); });
  applySheet("closed");
}

async function main() {
  addLights(); addStars(); resize();
  earthSample = await loadMask();
  buildWorld(); buildEarth();
  updateBodyFits();
  const c = focusCam("earth"); controls.target.copy(c.target); camera.position.copy(c.pos); camera.lookAt(c.target); applyLimits(); controls.update();
  window.addEventListener("resize", resize);
  bindPointer(); bindTouchGuard(); bindZoomToBody(); bindZoomGuards(); bindUI(); syncToggles(); bindSheet(); bindMenus(); updateFiltersDot();
  await loadData();
  setFocus("earth"); rebuildMarkers();
  const forced = Q.get("focus") || { moon: "moon", mars: "mars", l2: "l2" }[Q.get("scene")];
  if (forced && FOCI[forced] && forced !== "earth") goFocus(forced);
  const sel = Q.get("select");
  if (sel) { const it = items.find((x) => x.id === sel); if (it) { const cl = clusterOf(it); const sib = cl ? items.filter((x) => itemMatchesFilters(x) && clusterOf(x) === cl) : [it]; openCard(sib, Math.max(0, sib.indexOf(it)), cl); } }
  tick();
  const ready = () => { if (transitioning || camAnim) return setTimeout(ready, 150); window.__READY = true; document.documentElement.dataset.ready = "1"; };
  setTimeout(ready, 700);
}
window.__goScene = window.__goFocus = goFocus;
window.__state = () => ({ focus, transitioning, anim: !!camAnim, markers: markers.length, dist: +camDist().toFixed(2) });
window.__zoom = (factor) => { const d = camera.position.clone().sub(controls.target).multiplyScalar(factor); camera.position.copy(controls.target).add(d); }; // per i test
main().catch((e) => { $("status").textContent = "Errore in Arcadia: " + e.message; console.error(e); });
window.__screenOf = (b) => { const v = L.P[b].clone().project(camera); return { x: (v.x * 0.5 + 0.5) * W + root.getBoundingClientRect().left, y: (-v.y * 0.5 + 0.5) * H + root.getBoundingClientRect().top, z: v.z }; }; // per i test

window.__markers = () => { const r = renderer.domElement.getBoundingClientRect(); return markers.filter((m) => m.group.visible).map((m) => { m.group.updateWorldMatrix(true, false); const v = new THREE.Vector3(0, m.topH * 0.5, 0).applyMatrix4(m.sg.matrixWorld).project(camera); return { name: m.summaryBody ? "sum:" + m.summaryBody : m.cluster.name, n: m.list.length, x: r.left + (v.x * 0.5 + 0.5) * W, y: r.top + (-v.y * 0.5 + 0.5) * H, z: v.z }; }); }; // per i test
window.__sheet = () => ({ state: sheetState, h: panelEl.getBoundingClientRect().height, root: root.getBoundingClientRect().height, touchMode });
window.__cam = () => camera.position.clone().sub(controls.target).toArray().map((v) => +v.toFixed(3));
