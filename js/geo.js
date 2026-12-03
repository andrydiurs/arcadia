import * as THREE from "three";
// Convenzione: lat/lon in gradi, longitudine EST positiva, vista da fuori con +Y su.
export function latLonToVec(lat, lon, r = 1) {
  const phi = (lat * Math.PI) / 180, lam = (lon * Math.PI) / 180, c = Math.cos(phi);
  return new THREE.Vector3(r * c * Math.sin(lam), r * Math.sin(phi), r * c * Math.cos(lam));
}
export function vecToLatLon(v) {
  const n = v.clone().normalize();
  return { lat: (Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) * 180) / Math.PI, lon: (Math.atan2(n.x, n.z) * 180) / Math.PI };
}
export const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
