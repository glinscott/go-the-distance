import * as THREE from 'three';
import { part, mesh, box, cyl, cone, ico, painted } from './build.js';
import { TIER } from '../sim/config.js';

const BAND = ['#b0402e', '#c4552e', '#2f6f5a', '#1d2430', '#d6232b', '#5fd8ff', '#ff5fe0'];
export function buildSling(lv) {
  const t = Math.min(6, Math.floor(lv / TIER)), g = new THREE.Group(), P = [], w = 2.5 + t * 0.12, h = 3.4 + t * 0.35;
  for (const s of [-1, 1]) {
    const x = s * w;
    if (t === 0) P.push(part(cyl(0.12, 0.2, h * 0.6, 5), '#7a5533', [x, h * 0.28, 0], [0, 0, s * 0.1]), part(cyl(0.08, 0.13, h * 0.5, 5), '#8a6340', [x - s * 0.02, h * 0.75, 0], [0.12, 0, s * -0.12]), part(cyl(0.03, 0.07, 0.9, 4), '#8a6340', [x + s * 0.35, h * 0.7, 0], [0, 0, s * -0.9]), part(ico(0.25), '#5f9a3d', [x + s * 0.7, h * 0.8, 0]));
    if (t === 1) P.push(part(cyl(0.26, 0.4, h, 7), '#8f5f34', [x, h / 2, 0]), part(cyl(0.33, 0.33, 0.3, 7), '#d9b27a', [x, h, 0]), part(cyl(0.42, 0.42, 0.4, 7), '#6b4526', [x, 0.9, 0]));
    if (t === 2) { for (let i = 0; i < 4; i++) P.push(part(box(0.95 - i * 0.1, h / 4 - 0.05, 0.95 - i * 0.1), i % 2 ? '#9aa1a6' : '#7f868c', [x, (i + 0.5) * h / 4, 0], [0, i * 0.25, 0])); P.push(part(ico(0.45), '#5c6369', [x, h + 0.1, 0])); }
    if (t === 3) P.push(part(box(0.3, h, 0.3), '#2f6fb8', [x - 0.25, h / 2, 0]), part(box(0.3, h, 0.3), '#2f6fb8', [x + 0.25, h / 2, 0]), ...[0.2, 0.4, 0.6, 0.8].map((q, i) => part(box(0.75, 0.13, 0.2), '#c9d2da', [x, h * q, 0], [0, 0, i % 2 ? 0.6 : -0.6])), part(box(1, 0.35, 0.6), '#c9d2da', [x, h, 0]), part(box(1.5, 0.35, 1.5), '#454c55', [x, 0.18, 0]));
    if (t === 4) P.push(part(cyl(0.3, 0.45, h, 10), '#f5b71c', [x, h / 2, 0]), ...[0.1, 0.35, 0.6, 0.85].map((q) => part(cyl(0.52, 0.52, 0.22, 10), '#fff0b0', [x, h * q, 0])), part(ico(0.5), '#e0202e', [x, h + 0.25, 0]), part(cyl(0.9, 1.1, 0.4, 10), '#c98a10', [x, 0.2, 0]));
    if (t === 5) P.push(part(cyl(0.35, 0.6, h, 8), '#27324a', [x, h / 2, 0]), ...[0.3, 0.45, 0.6, 0.75, 0.9].map((q) => part(new THREE.TorusGeometry(0.62 - q * 0.15, 0.09, 6, 12), '#ff9a3c', [x, h * q, 0], [1.57, 0, 0])), part(ico(0.62, 1), '#8fe8ff', [x, h + 0.4, 0]), part(cyl(1, 1.2, 0.5, 8), '#3d4a68', [x, 0.25, 0]));
    if (t === 6) P.push(part(cone(0.75, h * 1.2, 5), '#2a1650', [x, h * 0.6, 0]), part(ico(0.6), '#ff5fe0', [x, h + 0.1, 0]), part(new THREE.TorusGeometry(0.95, 0.1, 6, 14), '#5ff2ff', [x, h * 0.55, 0], [1.2, 0, 0]), part(new THREE.TorusGeometry(0.75, 0.08, 6, 14), '#ff5fe0', [x, h * 0.8, 0], [1.9, 0, 0]), part(cyl(1.1, 1.4, 0.5, 6), '#4a2a8a', [x, 0.25, 0]));
  }
  if (t >= 2) P.push(part(box(w * 2, 0.22, 0.5), ['', '', '#7f868c', '#454c55', '#c98a10', '#3d4a68', '#4a2a8a'][t], [0, 0.1, 0]));
  g.add(t >= 3 ? painted(P) : mesh(P));
  const mat = t >= 5 ? new THREE.MeshBasicMaterial({ color: BAND[t] }) : new THREE.MeshLambertMaterial({ color: BAND[t] });
  const r = 0.07 + t * 0.018, bands = [-1, 1].map(() => { const m = new THREE.Mesh(cyl(r, r, 1, 6), mat); m.castShadow = true; g.add(m); return m; });
  const pad = new THREE.Mesh(box(1.7, 0.5, 0.16), mat); g.add(pad);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  // Stretch the bands to a point in the slingshot's own space.
  const stretch = (x, y, z) => {
    pad.position.set(x, y, z);
    bands.forEach((m, i) => { const s = i ? 1 : -1; A.set(s * w, h - 0.15, 0); B.set(x + s * 0.8, y, z); const d = B.clone().sub(A), l = d.length(); m.position.copy(A).addScaledVector(d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); });
  };
  return { group: g, stretch, tier: t, h };
}
