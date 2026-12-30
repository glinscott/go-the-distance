import * as THREE from 'three';
import { part, box, cyl, cone, ico, profile, painted, paint } from './build.js';
import { TIER } from '../sim/config.js';

const GOLD = '#f5b71c', TYRE = '#23252b';
function wheel(r, w, rim, hub, spokes = 5) {
  const g = [part(cyl(r, r, w, 14), TYRE, [0, 0, 0], [0, 0, 1.5708]), part(cyl(r * 0.66, r * 0.66, w + 0.05, 10), rim, [0, 0, 0], [0, 0, 1.5708]), part(cyl(r * 0.2, r * 0.2, w + 0.12, 8), hub, [0, 0, 0], [0, 0, 1.5708])];
  for (let i = 0; i < spokes; i++) g.push(part(box(w + 0.09, r * 1.2, r * 0.15), hub, [0, 0, 0], [(i / spokes) * 3.14, 0, 0]));
  return g;
}
const wood = (r, w) => [part(cyl(r, r, w, 9), '#9a6b3c', [0, 0, 0], [0, 0, 1.5708]), part(box(w + 0.06, r * 1.7, 0.14), '#6d4726'), part(box(w + 0.06, 0.14, r * 1.7), '#6d4726')];

// Returns a group facing +z whose wheels touch y = 0.
export function buildCar(lv) {
  const t = Math.min(6, Math.floor(lv / TIER)), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const wheels = [], P = [];
  const spec = { r: [0.42, 0.46, 0.48, 0.5, 0.52, 0.55, 0.56][t], w: [0.2, 0.3, 0.32, 0.36, 0.4, 0.48, 0.5][t] };
  const track = t === 6 ? 1.05 : 0.95, base = t === 6 ? 1.4 : 1.22;
  [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz], i) => {
    let geo, r = spec.r;
    if (t === 0) { r = [0.42, 0.34, 0.46, 0.4][i]; geo = i === 1 ? wheel(r, 0.18, '#8b8f94', '#5b4a3c', 3) : wood(r, 0.18); }
    else geo = wheel(r, spec.w * (sz < 0 ? 1.12 : 1), t >= 3 ? GOLD : '#aeb4ba', t >= 3 ? '#ffe08a' : '#6d737a', t >= 3 ? 5 : 4);
    const m = painted(geo); m.position.set(sx * track, r, sz * base); m.userData.r = r; m.userData.wob = t === 0 ? [0.12, -0.2, 0.08, 0.16][i] : 0;
    g.add(m); wheels.push(m);
  });
  const axle = (z, y) => part(cyl(0.07, 0.07, track * 2, 6), '#4a4d52', [0, y, z], [0, 0, 1.5708]);
  P.push(axle(base, spec.r), axle(-base, spec.r));

  if (t < 2) {
    // Bare rusty frame with a plank, a kitchen chair and one headlight.
    const R = t ? '#9c4a24' : '#8a3f1f';
    P.push(part(box(0.14, 0.14, 3.4), R, [-0.55, 0.62, 0]), part(box(0.14, 0.14, 3.4), R, [0.55, 0.62, 0]), part(box(1.5, 0.12, 0.14), R, [0, 0.62, 1.6]), part(box(1.5, 0.12, 0.14), R, [0, 0.62, -1.6]),
      part(box(1.1, 0.08, 1.7), '#a87b48', [0, 0.72, -0.35], [0, 0.04, 0]), part(box(0.8, 0.12, 0.7), '#4f7f8f', [0, 0.95, -0.5]), part(box(0.8, 0.9, 0.12), '#4f7f8f', [0, 1.35, -0.86], [-0.15, 0, 0]),
      part(cyl(0.05, 0.05, 0.9, 5), '#55585d', [0, 1.05, 0.35], [-0.7, 0, 0]), part(new THREE.TorusGeometry(0.27, 0.05, 5, 10), '#2b2d31', [0, 1.35, 0.12], [-0.6, 0, 0]),
      part(profile([[0.9, 0.7], [1.75, 0.7], [1.7, 1.05], [0.9, 1.2]], 1.3, 0.03), t ? '#b5653a' : '#a2532b', [0, 0, 0], [0, 0, t ? 0 : 0.07]),
      part(cyl(0.17, 0.17, 0.14, 8), '#ffe9a0', [-0.45, 0.98, 1.78], [1.57, 0, 0]), part(box(1.7, 0.16, 0.12), '#8f9499', [0, 0.5, 1.85], [0, 0, t ? 0 : -0.14]));
    // The driver
    P.push(part(box(0.62, 0.72, 0.42), '#ffc917', [0, 1.38, -0.55]), part(ico(0.36, 1), '#d6232b', [0, 1.98, -0.5]), part(box(0.5, 0.2, 0.2), '#22303d', [0, 1.98, -0.24]), part(box(0.16, 0.16, 0.75), '#ffc917', [-0.32, 1.42, -0.2], [0.1, 0.15, 0]), part(box(0.16, 0.16, 0.75), '#ffc917', [0.32, 1.42, -0.2], [0.1, -0.15, 0]), part(box(0.2, 0.1, 0.7), '#ffffff', [0.1, 1.72, -1], [-0.25, 0.2, 0]));
    if (t === 0) P.push(part(box(0.5, 0.35, 0.06), '#6f7a52', [0.3, 1, 1.79], [0, 0, 0.3]));
  } else if (t < 6) {
    const c = ['', '', '#e2572b', '#d62f3a', '#c61f45', '#7d2be0'][t], dark = ['', '', '#b8431f', '#a81f2b', '#94142f', '#5a1ab0'][t], y = 0.32;
    P.push(part(profile([[-1.95, y], [1.95, y], [2, y + 0.42], [0.95, y + 0.68], [-1.9, y + 0.74]], 1.78), c),
      part(profile([[-1.65, 1], [0.95, 0.96], [0.25, 1.62], [-1.2, 1.62]], 1.5, 0.08), '#22303d'), part(box(1.42, 0.09, 1.35), c, [0, 1.71, -0.48]),
      part(box(1.86, 0.16, 3.4), dark, [0, 0.36, 0]), part(box(1.9, 0.2, 0.18), '#d9dde0', [0, 0.46, 2]), part(box(1.9, 0.2, 0.18), '#d9dde0', [0, 0.46, -1.98]));
    for (const s of [-1, 1]) P.push(part(cyl(0.17, 0.17, 0.12, 10), '#fff3b8', [s * 0.62, 0.74, 1.98], [1.57, 0, 0]), part(box(0.4, 0.16, 0.08), '#ff2d2d', [s * 0.62, 0.86, -1.99]),
      ...[base, -base].map((z) => part(cyl(spec.r + 0.13, spec.r + 0.13, 0.3, 12), dark, [s * 0.82, spec.r + 0.04, z], [0, 0, 1.5708])));
    if (t >= 4) {
      P.push(part(box(0.22, 0.03, 1.1), '#fff', [-0.2, 1.12, 1.4], [0.24, 0, 0]), part(box(0.22, 0.03, 1.1), '#fff', [0.2, 1.12, 1.4], [0.24, 0, 0]), part(box(0.22, 0.03, 1.36), '#fff', [-0.2, 1.77, -0.48]), part(box(0.22, 0.03, 1.36), '#fff', [0.2, 1.77, -0.48]),
        part(box(0.1, 0.6, 0.2), '#26282e', [-0.6, 1.3, -1.7]), part(box(0.1, 0.6, 0.2), '#26282e', [0.6, 1.3, -1.7]), part(box(2.1, 0.09, 0.6), t >= 5 ? GOLD : '#26282e', [0, 1.62, -1.78], [0.14, 0, 0]), part(box(0.07, 0.36, 0.7), dark, [-1.05, 1.62, -1.78]), part(box(0.07, 0.36, 0.7), dark, [1.05, 1.62, -1.78]));
    }
    if (t >= 5) {
      P.push(part(box(0.75, 0.45, 0.85), '#8e949b', [0, 1.2, 1.2]), part(box(0.62, 0.3, 0.7), '#d6dade', [0, 1.52, 1.2]), part(box(0.8, 0.24, 0.4), GOLD, [0, 1.76, 1.28]));
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.push(part(cyl(0.08, 0.1, 0.62, 7), '#d6dade', [s * 0.62, 1.25, 0.95 + i * 0.24], [0, 0, s * -0.8]));
    }
  } else {
    const c = '#00b8c9', d = '#0c1a2b';
    P.push(part(profile([[-2.15, 0.24], [2.35, 0.2], [2.4, 0.36], [1.1, 0.72], [-1.9, 0.92], [-2.2, 0.8]], 2), c), part(profile([[-1.5, 0.86], [1.05, 0.7], [0.15, 1.22], [-0.7, 1.26]], 1.45, 0.1), d),
      part(box(2.14, 0.14, 3.9), d, [0, 0.24, 0]), part(box(0.34, 0.04, 1.5), '#ffffff', [0, 0.64, 1.65], [0.27, 0, 0]), part(box(0.1, 0.5, 0.3), d, [-0.7, 1.12, -1.85]), part(box(0.1, 0.5, 0.3), d, [0.7, 1.12, -1.85]), part(box(2.4, 0.08, 0.75), GOLD, [0, 1.42, -1.95], [0.16, 0, 0]),
      part(box(0.08, 0.5, 0.95), c, [-1.2, 1.35, -1.95]), part(box(0.08, 0.5, 0.95), c, [1.2, 1.35, -1.95]), part(box(0.8, 0.26, 0.9), '#aeb6bf', [0, 1.02, -1.2]), part(box(1.7, 0.1, 0.06), '#ff2d50', [0, 0.72, -2.22]));
    for (const s of [-1, 1]) P.push(part(box(0.5, 0.08, 0.12), '#eaffff', [s * 0.68, 0.5, 2.2], [0.3, s * 0.2, 0]), part(box(0.3, 0.34, 0.9), d, [s * 0.92, 0.62, -0.5], [0, s * 0.12, 0]),
      ...[base, -base].map((z) => part(cyl(spec.r + 0.1, spec.r + 0.1, 0.36, 14), c, [s * 0.88, spec.r + 0.02, z], [0, 0, 1.5708])));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.8), new THREE.MeshBasicMaterial({ color: '#35f2ff', transparent: true, opacity: 0.4, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.1; body.add(glow);
  }
  // The rocket is always strapped on. It lights up when fired.
  const ry = t < 2 ? 0.95 : t === 6 ? 0.62 : 0.72, rz = t < 2 ? -1.35 : -2.0;
  P.push(part(cyl(0.2, 0.24, 0.9, 9), '#e9ecef', [0, ry, rz], [1.5708, 0, 0]), part(cyl(0.3, 0.2, 0.25, 9), '#d6232b', [0, ry, rz - 0.52], [-1.5708, 0, 0]));
  body.add(painted(P));
  const flame = new THREE.Group();
  const f1 = new THREE.Mesh(cone(0.42, 2.6, 8), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: 0.9 })), f2 = new THREE.Mesh(cone(0.22, 1.7, 8), new THREE.MeshBasicMaterial({ color: '#fff3b0' }));
  f1.rotation.x = f2.rotation.x = -Math.PI / 2; f1.position.z = -1.3; f2.position.z = -0.85; flame.add(f1, f2); flame.position.set(0, ry, rz - 0.6); flame.visible = false; flame.name = 'flame'; body.add(flame);
  return { group: g, body, wheels, flame, tier: t };
}
