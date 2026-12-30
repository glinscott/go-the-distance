import * as THREE from 'three';
import { part, merge, box, cyl, cone, ico, lump, skirt, shade, cap } from './build.js';

// Trees come as [near, far]: full detail beside the road, a light version in the distance.
const trunk = (c, h, r = 0.28) => part(cyl(r * 0.62, r, h, 7), c, [0, h / 2, 0]);
const roots = (c, r) => [0, 1, 2, 3].map((i) => part(cone(r * 0.42, r * 2.6, 4), c, [Math.cos(i * 1.57 + 0.4) * r * 1.05, r * 0.55, Math.sin(i * 1.57 + 0.4) * r * 1.05], [Math.sin(i * 1.57 + 0.4) * -0.5, 0, Math.cos(i * 1.57 + 0.4) * 0.5]));
const limb = (c, y, a, l, r = 0.11) => part(cyl(r * 0.6, r, l, 5), c, [Math.cos(a) * l * 0.36, y + l * 0.33, Math.sin(a) * l * 0.36], [Math.sin(a) * 0.85, 0, -Math.cos(a) * 0.85]);
const oak = (a, b, t, hi, dots) => {
  const B = [[0, 4.3, 0, 1.75, a], [1.25, 3.55, 0.45, 1.2, b], [-1.15, 3.7, -0.5, 1.25, b], [0.25, 3.5, -1.25, 1.1, a], [-0.3, 3.4, 1.25, 1.1, b], [0.35, 5.3, 0.2, 1.05, hi]];
  const leaves = B.map(([x, y, z, r, c], i) => part(lump(r, 1, 0.13, i + 3), c, [x, y, z], [i, i * 2, 0], [1, 0.86, 1]));
  if (dots) for (let i = 0; i < 12; i++) { const q = i * 2.4, w = 1.9 + (i % 3) * 0.12; leaves.push(part(ico(0.17), dots, [Math.cos(q) * w, 3 + (i % 5) * 0.45, Math.sin(q) * w])); }
  return [merge([trunk(t, 3.1, 0.34), ...roots(t, 0.34), limb(t, 2, 0.3, 1.5), limb(t, 2.2, 3.4, 1.4), shade(merge(leaves), 0.6, 1.16)]),
    shade(merge([trunk(t, 2.6), part(ico(2.15), a, [0, 4.1, 0]), part(ico(1.3), b, [1, 3.5, 0.4])]), 0.7, 1.1)];
};
const birch = (a, b, hi) => {
  const L = [[0, 5.1, 0, 1.15, a], [0.6, 4.2, 0.3, 0.95, b], [-0.55, 4, -0.3, 1, a], [0.1, 6.1, 0, 0.75, hi], [0.2, 3.4, -0.6, 0.7, b]].map(([x, y, z, r, c], i) => part(lump(r, 1, 0.14, i + 9), c, [x, y, z], [i, 0, i], [0.92, 1.1, 0.92]));
  return [merge([part(cyl(0.12, 0.2, 4.6, 7), '#efe9dc', [0, 2.3, 0]), ...[0.7, 1.5, 2.1, 3].map((y, i) => part(box(0.3, 0.1, 0.16), '#4b443c', [i % 2 ? 0.08 : -0.08, y, 0.1], [0, i, 0])), shade(merge(L), 0.68, 1.14)]),
    shade(merge([part(cyl(0.13, 0.2, 4, 5), '#efe9dc', [0, 2, 0]), part(ico(1.4), a, [0, 4.6, 0], [0, 0, 0], [0.95, 1.35, 0.95])]), 0.75, 1.1)];
};
const pine = (a, b, t, snow) => {
  const T = [[2.1, 2.2, 1.9], [1.75, 2, 3.05], [1.38, 1.8, 4.15], [1, 1.6, 5.15], [0.6, 1.4, 6.05]];
  const near = [trunk(t, 2.2, 0.3), ...roots(t, 0.28), shade(merge(T.map(([r, h, y], i) => part(skirt(r, h, i * 5 + 1), i % 2 ? b : a, [0, y, 0], [0, i * 0.9, 0]))), 0.62, 1.15)];
  if (snow) T.forEach(([r, h, y], i) => near.push(part(skirt(r * 0.66, h * 0.62, i * 3 + 2), snow, [0, y + h * 0.235, 0], [0, i * 0.9 + 0.3, 0])));
  const far = [trunk(t, 1.6), part(cone(1.9, 2.9), a, [0, 2.4, 0]), part(cone(1.45, 2.5), b, [0, 4, 0], [0, 0.5, 0]), part(cone(0.9, 2.2), a, [0, 5.6, 0])];
  if (snow) far.push(part(cone(1.05, 1.5), snow, [0, 4.75, 0], [0, 0.5, 0]), part(cone(0.66, 1.6), snow, [0, 6.05, 0]));
  return [merge(near), shade(merge(far), 0.75, 1.08)];
};
const palm = (a, b, t) => {
  const p = [], at = (k) => [0.12 * k * k * 0.16, k];
  for (let k = 0; k < 6; k++) { const [x0, y0] = at(k), [x1, y1] = at(k + 1); p.push(part(cyl(0.2 - k * 0.012, 0.26 - k * 0.014, 1.06, 7), k % 2 ? t : '#7d5830', [(x0 + x1) / 2, (y0 + y1) / 2 - 0.1, 0], [0, 0, -Math.atan2(x1 - x0, 1)])); }
  const X = at(6)[0], leaves = [];
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * 6.28, c = i % 2 ? a : b;
    [[0.75, 0.18, 0.25, 0.62], [1.9, -0.12, -0.5, 0.5], [2.75, -0.85, -1, 0.3]].forEach(([d, dy, tilt, w], k) => leaves.push(part(box(1.2, 0.05, w), c, [X + Math.cos(q) * d, 6 + dy, Math.sin(q) * d], [0, -q, tilt], [1, 1, 1 - k * 0.1])));
  }
  for (let i = 0; i < 3; i++) p.push(part(ico(0.2, 1), '#6b4322', [X + Math.cos(i * 2.1) * 0.3, 5.72, Math.sin(i * 2.1) * 0.3]));
  const far = [part(cyl(0.18, 0.28, 5.8, 5), t, [0.3, 2.9, 0], [0, 0, -0.1])];
  for (let i = 0; i < 6; i++) { const q = (i / 6) * 6.28; far.push(part(cone(0.45, 3, 3), i % 2 ? a : b, [X + Math.cos(q) * 1.3, 5.7, Math.sin(q) * 1.3], [0, -q, -1.95], [1, 1, 0.4])); }
  return [merge([...p, shade(merge(leaves), 0.72, 1.14)]), merge(far)];
};
const kapok = (a, b, t, hi) => {
  const L = [[0, 6.4, 0, 1.9, hi], [1.9, 5.7, 0.5, 1.35, a], [-1.8, 5.8, -0.4, 1.45, b], [0.4, 5.6, -1.9, 1.3, a], [-0.3, 5.6, 1.9, 1.3, b]].map(([x, y, z, r, c], i) => part(lump(r, 1, 0.12, i + 21), c, [x, y, z], [0, i, 0], [1.15, 0.52, 1.15]));
  const vines = [0, 1, 2, 3, 4].map((i) => part(cyl(0.03, 0.03, 1.7, 3), '#4f8a3a', [Math.cos(i * 1.3) * 1.9, 4.6, Math.sin(i * 1.3) * 1.9]));
  return [merge([part(cyl(0.28, 0.5, 5.6, 7), t, [0, 2.8, 0]), ...roots(t, 0.6), limb(t, 4, 0.2, 2, 0.14), limb(t, 4.1, 3.3, 2, 0.14), limb(t, 3.9, 1.8, 1.8, 0.14), ...vines, shade(merge(L), 0.58, 1.18)]),
    shade(merge([part(cyl(0.3, 0.6, 5, 5), t, [0, 2.5, 0]), part(ico(2.6, 1), a, [0, 5.9, 0], [0, 0, 0], [1.1, 0.42, 1.1])]), 0.7, 1.12)];
};
const ribbed = (r, h) => { const g = cyl(r, r * 1.06, h, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.round((Math.atan2(p.getZ(i), p.getX(i)) / 6.2832 + 1) * 14) % 2 ? 0.82 : 1.05; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return g; };
const cactus = (a, b, f) => [merge([shade(merge([part(ribbed(0.5, 4.4), a, [0, 2.2, 0]), part(lump(0.5, 1, 0.06), a, [0, 4.4, 0], [0, 0, 0], [1, 0.8, 1]),
  part(ribbed(0.29, 1.1), a, [0.75, 2, 0], [0, 0, 1.57]), part(ribbed(0.29, 1.6), b, [1.25, 2.7, 0]), part(lump(0.3, 1, 0.05), b, [1.25, 3.5, 0]),
  part(ribbed(0.27, 0.9), a, [-0.65, 2.7, 0], [0, 0, 1.57]), part(ribbed(0.27, 1.25), b, [-1.05, 3.25, 0]), part(lump(0.28, 1, 0.05), b, [-1.05, 3.88, 0])]), 0.7, 1.14),
  ...[[0, 4.86, 0], [1.25, 3.84, 0], [-1.05, 4.18, 0], [0.3, 4.7, 0.25]].map((p) => part(cone(0.17, 0.2, 6), f, p, [3.14, 0, 0]))]),
  shade(merge([part(cyl(0.45, 0.5, 4.8, 6), a, [0, 2.4, 0]), part(cyl(0.27, 0.27, 1.5, 5), b, [1.15, 2.8, 0]), part(cyl(0.25, 0.25, 1.2, 5), b, [-1, 3.3, 0]), part(box(2.2, 0.4, 0.4), a, [0, 2.4, 0])]), 0.75, 1.1)];
const joshua = (t, a, b) => {
  const tips = [[1.15, 3.9, 0.2], [-1.05, 3.7, 0.3], [0.1, 4.5, -0.3], [0.5, 3.4, -1], [-0.4, 3.2, 1]], p = [part(cyl(0.2, 0.32, 2.4, 6), t, [0, 1.2, 0])];
  for (const [x, y, z] of tips) { const l = Math.hypot(x, y - 2.2, z); p.push(part(cyl(0.12, 0.17, l, 5), t, [x / 2, (y + 2.2) / 2, z / 2], [Math.atan2(z, y - 2.2), 0, -Math.atan2(x, y - 2.2)])); for (let i = 0; i < 9; i++) p.push(part(cone(0.09, 0.95, 3), i % 2 ? a : b, [x + Math.cos(i * 0.7) * 0.3, y + 0.15 + (i % 3) * 0.12, z + Math.sin(i * 0.7) * 0.3], [Math.sin(i * 0.7) * 1.05, 0, -Math.cos(i * 0.7) * 1.05])); }
  return [shade(merge(p), 0.75, 1.12), merge([trunk(t, 3, 0.3), ...tips.map((q) => part(ico(0.55), a, q))])];
};
const crystal = (a, b, c) => [shade(merge([[0, 0, 5.4, 0.72, 0, 0, a], [0.85, 0.25, 3.4, 0.5, 0.1, -0.35, b], [-0.75, -0.2, 2.9, 0.45, -0.1, 0.45, c], [0.2, 0.8, 2.3, 0.36, 0.5, 0, b], [-0.2, -0.8, 1.9, 0.34, -0.5, 0.1, a]].flatMap(([x, z, h, r, rx, rz, k]) => { const g = cyl(r * 0.8, r, h * 0.72, 6); g.translate(0, h * 0.36, 0); const t = cone(r * 0.8, h * 0.28, 6); t.translate(0, h * 0.86, 0); return [part(g, k, [x, -0.2, z], [rx, 0, rz]), part(t, '#e9fbff', [x, -0.2, z], [rx, 0, rz])]; })), 0.55, 1.3),
  merge([part(cone(0.75, 5, 5), a, [0, 2.4, 0]), part(cone(0.5, 3.2, 5), b, [0.8, 1.4, 0.2], [0, 0, -0.35])])];
const antenna = (a, b) => [merge([part(cyl(0.09, 0.2, 5, 6), a, [0, 2.5, 0]), ...[0, 2.1, 4.2].map((q) => part(cyl(0.04, 0.04, 2.9, 4), a, [Math.cos(q) * 0.55, 1.3, Math.sin(q) * 0.55], [Math.sin(q) * -0.4, 0, Math.cos(q) * 0.4])), part(cyl(1.35, 0.35, 0.6, 14), b, [0, 4.9, 0.4], [1, 0, 0]), part(cyl(1.18, 0.3, 0.5, 14), '#aeb4c8', [0, 5.02, 0.5], [1, 0, 0]), part(cyl(0.03, 0.03, 1, 4), a, [0, 5.3, 0.8], [1, 0, 0]), part(ico(0.16, 1), '#ff4b3e', [0, 5.6, 1.2]), part(cyl(0.9, 1.15, 0.4, 8), '#ff8a2b', [0, 0.2, 0])]),
  merge([part(cyl(0.1, 0.22, 5, 4), a, [0, 2.5, 0]), part(cone(1.3, 0.8, 7), b, [0, 4.8, 0.3], [2.2, 0, 0])])];
const rock = (a, b, top) => { const g = shade(merge([part(lump(1.35, 1, 0.2, 5), a, [0, 0.55, 0], [0.4, 0.3, 0], [1, 0.82, 1.1]), part(lump(0.72, 1, 0.22, 8), b, [1, 0.3, 0.6], [1, 0, 0]), part(lump(0.45, 0, 0.2, 2), a, [-0.95, 0.2, 0.8])]), 0.7, 1.12); return top ? cap(g, top, 0.62) : g; };
const bush = (a, b, berries) => merge([shade(merge([part(lump(0.95, 1, 0.16, 4), a, [0, 0.5, 0], [0, 0, 0], [1.1, 0.8, 1]), part(lump(0.62, 1, 0.16, 6), a, [0.8, 0.4, 0.3]), part(lump(0.6, 1, 0.16, 7), a, [-0.7, 0.4, -0.3])]), 0.6, 1.15), ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => part(ico(0.12), b, [Math.cos(i * 2.4) * 0.85, 0.65 + (i % 3) * 0.2, Math.sin(i * 2.4) * 0.8]))]);
const crate = (a, b) => merge([part(box(1.4, 1.2, 1.4), a, [0, 0.6, 0]), part(box(1.5, 0.16, 1.5), b, [0, 0.1, 0]), part(box(1.5, 0.16, 1.5), b, [0, 1.12, 0]), part(box(0.16, 1.2, 1.5), b, [0, 0.6, 0])]);
const fence = (a, b) => merge([-1.4, 0, 1.4].map((x) => part(box(0.18, 1.2, 0.18), a, [x, 0.6, 0])).concat([part(box(3.3, 0.17, 0.09), b, [0, 0.9, 0]), part(box(3.3, 0.17, 0.09), b, [0, 0.5, 0])]));
const tuft = (a, b, f) => { const p = []; for (let i = 0; i < 7; i++) { const q = i * 2.4, r = 0.05 + i * 0.045, h = 0.95 - i * 0.07; const g = cone(0.055, h, 3); g.translate(0, h / 2, 0); p.push(part(g, i % 2 ? a : b, [Math.cos(q) * r, -0.02, Math.sin(q) * r], [Math.sin(q) * (0.12 + i * 0.07), 0, -Math.cos(q) * (0.12 + i * 0.07)])); }
  const g = shade(merge(p), 0.75, 1.3); return f ? merge([g, ...[0, 1, 2, 3, 4].map((i) => part(ico(0.09), f, [0.05 + Math.cos(i * 1.257) * 0.1, 0.92, Math.sin(i * 1.257) * 0.1])), part(ico(0.075), '#ffb52e', [0.05, 0.95, 0])]) : g; };
const pebble = (a, b) => merge([part(ico(0.26), a, [0, 0.12, 0], [0.5, 0, 0], [1.3, 0.7, 1]), part(ico(0.15), b, [0.5, 0.08, 0.2])]);
const roofGeo = (() => { const g = cyl(3.7, 3.7, 6.4, 3); g.rotateX(Math.PI / 2); g.rotateZ(Math.PI); return g; })();
const cottage = (wall, roof, door, win) => {
  const trim = '#fffaf0', p = [part(box(5.6, 3.2, 5.4), wall, [0, 1.4, 0]), part(box(5.9, 0.5, 5.7), '#8d8a84', [0, 0.1, 0]), part(roofGeo, roof, [0, 4, 0], [0, 0, 0], [1.06, 0.56, 1.06]), part(roofGeo, trim, [0, 3.93, 0], [0, 0, 0], [1.03, 0.54, 1.09]),
    part(box(0.9, 2.2, 0.9), '#9b5a44', [1.6, 4.9, -1]), part(box(1.1, 0.25, 1.1), '#6f4335', [1.6, 6, -1]), part(box(1.5, 2.3, 0.1), trim, [0, 1.1, 2.72]), part(box(1.15, 2.05, 0.16), door, [0, 1.02, 2.74]), part(ico(0.09), '#f5c542', [0.38, 1, 2.86]), part(box(1.9, 0.2, 0.9), '#a7a29a', [0, 0.12, 3.1])];
  for (const x of [-1.85, 1.85]) p.push(part(box(1.3, 1.3, 0.1), trim, [x, 1.9, 2.72]), part(box(1, 1, 0.14), win, [x, 1.9, 2.73]), part(box(0.08, 1, 0.18), trim, [x, 1.9, 2.74]), part(box(1, 0.08, 0.18), trim, [x, 1.9, 2.74]), part(box(1.4, 0.24, 0.4), '#8a5a38', [x, 1.16, 2.86]), ...[-0.4, 0, 0.4].map((d, i) => part(ico(0.17), ['#ff6f8f', '#ffd23f', '#ff6f8f'][i], [x + d, 1.36, 2.92])));
  for (const s of [-1, 1]) for (const z of [-1.4, 1.2]) p.push(part(box(0.1, 1.2, 1.2), trim, [s * 2.81, 1.9, z]), part(box(0.14, 0.95, 0.95), win, [s * 2.82, 1.9, z]));
  return merge(p);
};
const hut = (wall, roof, door) => merge([part(cyl(2.7, 2.9, 2.6, 9), wall, [0, 1.3, 0]), part(cone(3.9, 3, 9), roof, [0, 4, 0]), part(box(1.2, 1.9, 0.3), door, [0, 1, 2.75]), part(cyl(0.12, 0.12, 1, 5), door, [0, 5.7, 0])]);
const adobe = (a, b, c) => merge([part(box(6, 3, 5), a, [0, 1.4, 0]), part(box(3.6, 1.9, 3.6), b, [-0.9, 3.8, -0.4]), part(box(6.2, 0.3, 5.2), b, [0, 2.95, 0]), part(box(1.1, 1.9, 0.12), c, [1, 1, 2.54]), part(box(0.9, 0.8, 0.12), c, [-1.4, 1.8, 2.54]), ...[-2, -0.7, 0.7, 2].map((x) => part(cyl(0.12, 0.12, 0.8, 5), c, [x, 2.5, 2.7], [1.57, 0, 0]))]);
const dome = (a, b, c) => merge([part(ico(3.3, 1), a, [0, 0.5, 0], [0, 0, 0], [1, 1.1, 1]), part(cyl(3.4, 3.6, 0.8, 12), b, [0, 0.3, 0]), part(box(1.8, 2.2, 1.6), b, [0, 1, 3]), part(box(1.1, 1.6, 0.1), c, [0, 0.9, 3.82]), part(cyl(0.06, 0.06, 2, 4), b, [0, 5, 0])]);
const solar = (a, b) => merge([part(box(3.2, 0.1, 1.4), a, [0, 0.95, 0], [0.5, 0, 0]), part(box(0.14, 0.9, 0.14), b, [-1, 0.45, 0]), part(box(0.14, 0.9, 0.14), b, [1, 0.45, 0])]);

// ---- Candy Land
const ball = (r, c, p, s) => part(ico(r, 1), c, p, [0, 0, 0], s);
const lolly = (a, b) => { // a striped disc on a stick, facing down the road
  const p = [part(cyl(0.13, 0.13, 3.6, 7), '#fffaf0', [0, 1.8, 0])];
  for (let i = 0; i < 12; i++) p.push(part(new THREE.CylinderGeometry(1.75, 1.75, 0.55, 3, 1, false, i * 0.5236, 0.5236), i % 2 ? a : b, [0, 4.8, 0], [1.57, 0, 0]));
  p.push(part(cyl(0.45, 0.45, 0.7, 10), '#ffffff', [0, 4.8, 0], [1.57, 0, 0]));
  return [merge(p), merge([part(cyl(0.13, 0.13, 3.6, 4), '#fffaf0', [0, 1.8, 0]), part(cyl(1.7, 1.7, 0.5, 10), a, [0, 4.8, 0], [1.57, 0, 0]), part(cyl(1, 1, 0.56, 10), b, [0, 4.8, 0], [1.57, 0, 0])])];
};
const cane = (a, b) => {
  const at = (t) => (t < 0.62 ? [0, (t / 0.62) * 4.4] : [1 - Math.cos(((t - 0.62) / 0.38) * 3.5), 4.4 + Math.sin(((t - 0.62) / 0.38) * 3.5)]), p = [], n = 18;
  for (let i = 0; i < n; i++) { const [x0, y0] = at(i / n), [x1, y1] = at((i + 1) / n); p.push(part(cyl(0.3, 0.3, Math.hypot(x1 - x0, y1 - y0) + 0.06, 8), i % 2 ? a : b, [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, -Math.atan2(x1 - x0, y1 - y0)])); }
  const g = merge(p); return [g, g.clone()];
};
const floss = (a, hi) => { const L = [[0, 4.4, 0, 1.7], [1.1, 3.8, 0.3, 1.15], [-1.1, 3.9, -0.3, 1.2], [0.1, 3.7, 1.1, 1.1], [0.1, 5.6, 0, 1.15]].map(([x, y, z, r], i) => part(lump(r, 1, 0.1, i + 60), i === 4 ? hi : a, [x, y, z])); return [merge([part(cone(0.85, 3.4, 9), '#e2a35c', [0, 1.7, 0], [3.14, 0, 0]), shade(merge(L), 0.82, 1.1)]), merge([part(cone(0.7, 3.4, 5), '#e2a35c', [0, 1.7, 0], [3.14, 0, 0]), part(ico(2, 1), a, [0, 4.3, 0])])]; };
const gumdrop = (a) => merge([shade(merge([part(cyl(0.75, 1.35, 1.5, 12), a, [0, 0.7, 0]), ball(0.78, a, [0, 1.42, 0], [1, 0.6, 1])]), 0.75, 1.2), ...[...Array(14)].map((_, i) => part(box(0.1, 0.1, 0.1), '#ffffff', [Math.cos(i * 2.4) * (1.22 - (i % 5) * 0.09), 0.25 + (i % 5) * 0.27, Math.sin(i * 2.4) * (1.22 - (i % 5) * 0.09)], [i, i, 0]))]);
const cupcake = (a) => merge([part(cyl(0.85, 0.6, 0.75, 10), '#7ad0e8', [0, 0.35, 0]), ball(0.92, a, [0, 0.9, 0], [1, 0.55, 1]), ball(0.62, a, [0, 1.25, 0], [1, 0.6, 1]), ball(0.2, '#e8202e', [0, 1.65, 0])]);
const sweet = (a, b) => merge([part(box(1.35, 1.2, 1.35), a, [0, 0.62, 0]), part(box(1.4, 1.24, 0.34), b, [0, 0.62, 0]), part(box(0.34, 1.24, 1.4), b, [0, 0.62, 0]), part(cone(0.34, 0.6, 5), b, [0.28, 1.45, 0], [0, 0, 1.2]), part(cone(0.34, 0.6, 5), b, [-0.28, 1.45, 0], [0, 0, -1.2])]);
const stripes = (a, b, r = 0.12) => merge([-1.4, 0, 1.4].flatMap((x) => [0, 1, 2, 3].map((i) => part(cyl(r, r, 0.31, 7), i % 2 ? a : b, [x, 0.15 + i * 0.3, 0]))).concat([0.45, 0.9].flatMap((y) => [...Array(10)].map((_, i) => part(cyl(r * 0.7, r * 0.7, 0.33, 6), i % 2 ? a : b, [-1.49 + i * 0.33, y, 0], [0, 0, 1.57])))));
const sprinkle = (a, b) => merge([part(box(0.5, 0.12, 0.12), a, [0, 0.07, 0], [0, 0.6, 0]), part(box(0.5, 0.12, 0.12), b, [0.4, 0.07, 0.35], [0, -0.7, 0]), part(box(0.5, 0.12, 0.12), '#ffffff', [-0.3, 0.07, 0.4], [0, 1.9, 0])]);
const ginger = (icing, door) => merge([cottage('#b9743a', icing, door, '#fff3a8'), ...[...Array(9)].map((_, i) => ball(0.27, ['#ff4f7d', '#4fd08a', '#ffd23f', '#5ab8ff'][i % 4], [-2.8 + i * 0.7, 3.1, 2.85])), ...[-2.75, 2.75].flatMap((x) => [0, 1, 2, 3, 4].map((i) => part(cyl(0.2, 0.2, 0.62, 8), i % 2 ? '#e8303f' : '#ffffff', [x, 0.35 + i * 0.6, 2.85])))]);

// ---- Spooky Woods
const deadTree = (t, hi) => { const p = [trunk(t, 3.6, 0.42), ...roots(t, 0.42)], arm = (x, y, z, a, tilt, l, r) => { const g = cyl(r * 0.45, r, l, 5); g.translate(0, l / 2, 0); p.push(part(g, r > 0.12 ? t : hi, [x, y, z], [Math.sin(a) * tilt, 0, -Math.cos(a) * tilt])); return [x + Math.cos(a) * Math.sin(tilt) * l, y + Math.cos(tilt) * l, z + Math.sin(a) * Math.sin(tilt) * l]; };
  [[0.3, 0.75, 2.2, 2.4], [2.4, 0.85, 2, 2.9], [4.4, 0.65, 2.3, 3.2], [1.4, 0.3, 2.3, 3.4], [5.5, 1.05, 1.7, 2.1]].forEach(([a, tilt, l, y]) => { const e = arm(0, y, 0, a, tilt, l, 0.2); arm(...e, a + 0.7, tilt * 0.4, l * 0.55, 0.1); arm(...e, a - 0.6, tilt * 1.35, l * 0.5, 0.09); });
  return [shade(merge(p), 0.75, 1.15), merge([trunk(t, 3.6, 0.4), ...[0.3, 2.4, 4.4].map((a) => part(cyl(0.07, 0.2, 3, 4), t, [Math.cos(a) * 0.9, 4.2, Math.sin(a) * 0.9], [Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7]))])]; };
const pumpkin = (a, b, face) => merge([...[...Array(8)].map((_, i) => ball(0.62, i % 2 ? a : b, [Math.cos(i * 0.785) * 0.42, 0.66, Math.sin(i * 0.785) * 0.42], [0.8, 1.05, 0.8])), part(cyl(0.1, 0.17, 0.42, 5), '#4f7a35', [0, 1.42, 0], [0.2, 0, 0.2]),
  ...(face ? [part(cone(0.2, 0.3, 3), face, [-0.36, 0.95, -1], [-0.2, 0, 0], [1, 1, 0.35]), part(cone(0.2, 0.3, 3), face, [0.36, 0.95, -1], [-0.2, 0, 0], [1, 1, 0.35]), part(box(0.8, 0.14, 0.2), face, [0, 0.5, -0.95]), part(box(0.16, 0.2, 0.2), face, [-0.2, 0.6, -0.97]), part(box(0.16, 0.2, 0.2), face, [0.2, 0.42, -0.97])] : [])]);
const grave = (a, b) => merge([shade(merge([part(box(1.7, 1.7, 0.5), a, [0, 0.8, 0], [-0.06, 0, 0.05]), part(cyl(0.85, 0.85, 0.5, 14), a, [-0.04, 1.65, -0.03], [1.51, 0, 0]), part(box(2.2, 0.35, 1), b, [0, 0.1, 0])]), 0.7, 1.15), part(box(0.2, 0.9, 0.1), b, [-0.02, 1.4, -0.3]), part(box(0.62, 0.2, 0.1), b, [-0.02, 1.55, -0.3])]);
const eyeBush = (a, e) => merge([bush(a, a), ...[[-0.3, 0.75, -0.9], [0.12, 0.78, -0.95], [0.7, 0.5, -0.45], [1, 0.55, -0.35]].map((p) => ball(0.13, e, p))]);
const iron = (a) => merge([-1.4, -0.95, -0.47, 0, 0.47, 0.95, 1.4].flatMap((x, i) => [part(cyl(0.05, 0.05, i % 3 ? 1.1 : 1.35, 5), a, [x, 0.6, 0]), part(cone(0.1, 0.26, 4), a, [x, i % 3 ? 1.25 : 1.4, 0])]).concat([part(box(3.2, 0.09, 0.07), a, [0, 0.3, 0]), part(box(3.2, 0.09, 0.07), a, [0, 1, 0])]));
const haunted = (w, r) => merge([cottage(w, r, '#2a1a2e', '#ffb52e'), part(cyl(1, 1.15, 3.6, 6), w, [-2.2, 4.4, -0.6]), part(cone(1.6, 2.8, 6), r, [-2.2, 7.4, -0.6]), part(box(0.6, 0.8, 0.2), '#ffb52e', [-2.2, 5, 0.42])]);

// ---- Dino Volcano. Dinosaurs stand where other worlds have trees.
const longneck = (a, b) => { const p = [ball(1.25, a, [0, 2.3, -0.2], [0.95, 0.9, 1.5]), ...[[-0.62, 0.85], [0.62, 0.85], [-0.62, -1.15], [0.62, -1.15]].map(([x, z]) => part(cyl(0.34, 0.4, 1.9, 7), a, [x, 0.95, z]))];
  for (let i = 0; i < 9; i++) { const t = i / 8; p.push(ball(0.58 - t * 0.26, i % 2 ? a : b, [0, 2.7 + t * 3.7, 1.2 + Math.sin(t * 1.9) * 1])); }
  p.push(ball(0.45, a, [0, 6.6, 2.5], [0.85, 0.75, 1.45]), ball(0.1, '#15161a', [-0.33, 6.75, 2.6]), ball(0.1, '#15161a', [0.33, 6.75, 2.6])); for (let i = 0; i < 6; i++) p.push(ball(0.55 - i * 0.085, i % 2 ? a : b, [0, 2 - i * 0.28, -1.75 - i * 0.52]));
  for (let i = 0; i < 6; i++) p.push(ball(0.22, b, [Math.sin(i * 2.4) * 0.75, 3.05 + Math.cos(i * 2.4) * 0.12, -1.2 + i * 0.42]));
  return [shade(merge(p), 0.72, 1.12), merge([part(ico(1.5), a, [0, 2.2, -0.2], [0, 0, 0], [0.9, 0.85, 1.4]), part(cyl(0.3, 0.5, 4.3, 5), a, [0, 4.5, 1.7], [0.3, 0, 0]), part(ico(0.55), a, [0, 6.6, 2.5]), part(cone(0.5, 3, 5), a, [0, 1.4, -2.9], [-1.9, 0, 0]), part(cyl(0.7, 0.8, 1.8, 5), a, [0, 0.9, 0])])]; };
const rex = (a, b) => { const p = [ball(1.05, a, [0, 2.5, 0], [0.85, 1, 1.25]), ball(0.72, b, [0, 2.4, 0.55], [0.8, 0.95, 1]), ball(0.62, a, [0, 3.7, 0.75], [0.8, 1.1, 0.9]), part(box(0.95, 0.72, 1.5), a, [0, 4.55, 1.25]), part(box(0.85, 0.28, 1.25), b, [0, 4, 1.25], [0.22, 0, 0]),
    ...[-0.36, -0.12, 0.12, 0.36].map((x) => part(cone(0.09, 0.26, 4), '#ffffff', [x, 4.12, 1.93], [3.14, 0, 0])), ball(0.14, '#ffe14a', [-0.46, 4.75, 1.15]), ball(0.14, '#ffe14a', [0.46, 4.75, 1.15]), ball(0.07, '#15161a', [-0.57, 4.75, 1.2]), ball(0.07, '#15161a', [0.57, 4.75, 1.2])];
  for (const x of [-0.55, 0.55]) p.push(ball(0.55, a, [x, 1.7, -0.1], [0.7, 1.2, 0.9]), part(cyl(0.2, 0.26, 1.3, 6), a, [x, 0.75, 0.1]), part(box(0.5, 0.26, 0.95), b, [x, 0.13, 0.4]), part(cyl(0.1, 0.13, 0.7, 5), a, [x * 1.15, 2.95, 1.2], [1.1, 0, 0]));
  for (let i = 0; i < 7; i++) p.push(ball(0.62 - i * 0.078, a, [0, 2.2 + i * 0.04, -1 - i * 0.48])); for (let i = 0; i < 6; i++) p.push(part(cone(0.17, 0.42, 4), b, [0, 4.1 - i * 0.24, -0.05 - i * 0.44], [-0.5, 0, 0]));
  return [shade(merge(p), 0.72, 1.12), merge([part(ico(1.3), a, [0, 2.4, 0]), part(box(1, 1, 1.6), a, [0, 4.4, 1.1]), part(cone(0.7, 3.4, 5), a, [0, 2.3, -2.2], [-1.6, 0, 0]), part(cyl(0.5, 0.5, 1.8, 5), a, [0, 0.9, 0])])]; };
const fern = (a, b, t) => { const p = [part(cyl(0.24, 0.36, 2.6, 7), t, [0, 1.3, 0])], q = []; for (let i = 0; i < 11; i++) { const w = i * 0.571, c = i % 2 ? a : b; [[0.7, 0.25, 0.35], [1.7, 0.25, -0.35], [2.5, -0.35, -0.9]].forEach(([d, y, tilt], k) => q.push(part(box(1.1, 0.06, 0.55 - k * 0.13), c, [Math.cos(w) * d, 2.7 + y + (i % 3) * 0.12, Math.sin(w) * d], [0, -w, tilt]))); } return [merge([...p, shade(merge(q), 0.7, 1.15)]), merge([p[0], part(cone(2.5, 1.1, 7), a, [0, 2.8, 0])])]; };
const nest = (a, e) => merge([part(cyl(1.15, 0.85, 0.5, 9), a, [0, 0.22, 0]), part(cyl(0.9, 0.7, 0.3, 9), '#4a3524', [0, 0.4, 0]), ...[[0, 0, 0.1], [0.42, 0.3, -0.2], [-0.4, 0.2, 0.3]].map(([x, z, r], i) => part(ico(0.38, 1), e[i], [x, 0.72, z], [r, 0, r], [0.8, 1.15, 0.8]))]);
const bones = (a) => merge([-1.4, 0, 1.4].flatMap((x) => [part(cyl(0.1, 0.1, 1.1, 6), a, [x, 0.55, 0]), ball(0.17, a, [x - 0.1, 1.15, 0]), ball(0.17, a, [x + 0.1, 1.15, 0])]).concat([part(cyl(0.08, 0.08, 3, 6), a, [0, 0.8, 0], [0, 0, 1.57]), part(cyl(0.08, 0.08, 3, 6), a, [0, 0.42, 0], [0, 0, 1.5])]));
const cave = (a, b, d) => merge([shade(merge([part(lump(3.4, 1, 0.13, 3), a, [0, 1.1, 0], [0, 0.4, 0], [1, 0.95, 0.95]), part(lump(1.5, 1, 0.16, 6), b, [2.4, 0.7, 1.6]), part(lump(1.3, 1, 0.16, 9), b, [-2.5, 0.6, 1.5])]), 0.7, 1.15), part(cyl(1.05, 1.05, 0.5, 12), d, [0, 1.3, 3.05], [1.57, 0, 0]), part(box(2.1, 1.4, 0.5), d, [0, 0.6, 3.05]), part(cyl(0.13, 0.13, 3, 6), '#fff6e0', [-1.35, 1.5, 3.3], [0, 0, 0.15]), part(cyl(0.13, 0.13, 3, 6), '#fff6e0', [1.35, 1.5, 3.3], [0, 0, -0.15])]);

// ---- Rainbow Galaxy
const starShape = (r, d) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 1.5708, q = i % 2 ? r * 0.48 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
const starTree = (a, b) => [merge([part(cyl(0.1, 0.18, 3.6, 6), '#e8ecff', [0, 1.8, 0]), part(starShape(1.75, 0.5), a, [0, 4.9, 0]), part(starShape(1.1, 0.62), b, [0, 4.9, 0]), part(starShape(0.5, 0.2), b, [0.6, 2.4, 0.1])]), merge([part(cyl(0.1, 0.18, 3.6, 4), '#e8ecff', [0, 1.8, 0]), part(starShape(1.75, 0.5), a, [0, 4.9, 0])])];
const planet = (a, b, ring) => { const g = [part(cyl(0.1, 0.22, 3, 6), '#e8ecff', [0, 1.5, 0]), part(ico(1.3, 2), a, [0, 4.2, 0]), part(ico(1.32, 1), b, [0, 4.2, 0], [0.5, 0.4, 0], [1, 0.4, 1]), part(new THREE.TorusGeometry(2.05, 0.16, 5, 22), ring, [0, 4.2, 0], [1.25, 0.3, 0])]; return [merge(g), merge([g[0], part(ico(1.3), a, [0, 4.2, 0]), part(new THREE.TorusGeometry(2.05, 0.18, 3, 10), ring, [0, 4.2, 0], [1.25, 0.3, 0])])]; };
const neon = (c) => merge([-1.4, 0, 1.4].map((x, i) => part(cyl(0.11, 0.11, 1.2, 6), '#e8ecff', [x, 0.6, 0])).concat(c.map((q, i) => part(cyl(0.09, 0.09, 3.1, 6), q, [0, 0.35 + i * 0.3, 0], [0, 0, 1.57]))));
const ship = (a, b, w) => merge([part(cyl(1.5, 1.9, 5, 12), a, [0, 3.4, 0]), part(cone(1.5, 2.6, 12), b, [0, 7.2, 0]), part(cyl(1.55, 1.55, 0.3, 12), b, [0, 5.4, 0]), part(cyl(1.3, 1.7, 0.9, 12), '#5a6080', [0, 0.6, 0]), ...[0, 1, 2, 3].map((i) => part(box(0.3, 2.6, 1.8), b, [Math.sin(i * 1.571) * 2.2, 1.3, Math.cos(i * 1.571) * 2.2], [0, i * 1.571, 0])), ...[1.2, -1.2].map((z) => part(cyl(0.62, 0.62, 1.3, 12), w, [0, 4.3, z], [1.57, 0, 0]))]);

export const THEMES = {
  hills: {
    bank: '#d9c48a', cloud: '#ffffff', peaks: ['#7fae9f', '#a9cbc6'], peakTop: null,
    road: ['#5b5f68', '#ffffff', '#ffd23f'], water: '#2f9fe0', bridge: ['#b07a45', '#9a6738', '#f4f1e8'],
    skyTop: '#2f86d8', skyLow: '#d9f0f2', fog: '#cbe7ea', sun: '#fff6d6', sunDir: [0.6, 0.65, -0.4], hemi: ['#dff1ff', '#7f9f63', 1.5], light: 2.9,
    ground: ['#6fb83c', '#5ca535', '#93cc4c'], steep: '#a08450', dust: '#c9b183',
    make: () => ({ tuft: [tuft('#4c9a2c', '#5bab35'), tuft('#4c9a2c', '#5bab35', '#fff5d0'), tuft('#4c9a2c', '#5bab35', '#ffd23f')], tree: [oak('#4c9a36', '#5fae40', '#6d4a2c', '#86c44c'), pine('#2f7f4a', '#3f9453', '#6d4a2c'), birch('#8fc247', '#a5cf52', '#c5de68'), oak('#4f9c3c', '#62ad43', '#6d4a2c', '#7fc04c', '#e8453c')], rock: [rock('#a3a8a6', '#8b9090', '#7fae52')], bush: [bush('#4d9a38', '#e86a8a')], crate: [crate('#e3b341', '#c08f25')], fence: [fence('#f4f1e8', '#ffffff')],
      house: [cottage('#c23b2e', '#5a4038', '#f5efe2', '#fff3c4'), cottage('#f7f0de', '#3f6f8f', '#8f3b2c', '#9fd4e8')] }),
  },
  jungle: {
    bank: '#b99a5e', cloud: '#fffbe0', peaks: ['#5da98a', '#97c9a0'], peakTop: null,
    road: ['#a8764a', '#8f613a', '#c39363'], water: '#1fb5a0', bridge: ['#8f6236', '#7a512b', '#d9b85f'],
    skyTop: '#18a3a0', skyLow: '#f6f3b0', fog: '#d3e8a6', sun: '#fff2b8', sunDir: [-0.55, 0.7, -0.4], hemi: ['#f0ffd0', '#4f8a40', 2], light: 2.8,
    ground: ['#38a046', '#2d8f42', '#56b34a'], steep: '#7a5630', dust: '#7f6a3e',
    make: () => ({ tuft: [tuft('#1c6e33', '#5dbb4a'), tuft('#5dbb4a', '#1c6e33', '#ff5f8f')], tree: [palm('#4fc152', '#33a048', '#9a6f40'), kapok('#2b8a42', '#3da14a', '#7a5636', '#63bd4e'), palm('#7fca4a', '#5cb447', '#8a6238')], rock: [rock('#8a8f78', '#74806a', '#5cae4a')], bush: [bush('#1f7f45', '#ff7f3f')], crate: [crate('#b9854a', '#7d552a')], fence: [fence('#7d5a30', '#a87c42')],
      house: [hut('#b98a4f', '#d9b85f', '#5b3b20'), hut('#a0703c', '#c79a45', '#4a3018')] }),
  },
  desert: {
    bank: '#f0cd92', cloud: '#fff1dc', peaks: ['#c9805a', '#e3ab80'], peakTop: null, mesa: true,
    road: ['#6e5f5e', '#f3dcb4', '#ffc917'], water: '#2aa7b8', bridge: ['#d08f58', '#bd7c48', '#8f3f26'],
    skyTop: '#2c79bd', skyLow: '#ffdca6', fog: '#f7cf9a', sun: '#ffe9b0', sunDir: [0.75, 0.5, -0.35], hemi: ['#ffeccf', '#b06a3c', 1.6], light: 2.7,
    ground: ['#e6ac5e', '#dc9b4e', '#efbb70'], steep: '#b9552f', dust: '#eac58c',
    make: () => ({ tuft: [pebble('#c07a45', '#a85f35'), tuft('#a88a4a', '#c4a45e')], tree: [cactus('#3f9560', '#58ad72', '#ff5f8f'), joshua('#8a6446', '#7fa04e', '#95b45c'), cactus('#5a9e58', '#74b567', '#ffd23f')], rock: [rock('#c05a30', '#d5733f', '#e59a5c')], bush: [bush('#a88a4a', '#c4a45e')], crate: [crate('#c98f4f', '#8a5a2e')], fence: [fence('#8a5f3c', '#a97a4e')],
      house: [adobe('#e0b07a', '#d19a62', '#3f7f8a'), adobe('#efd0a0', '#dba66a', '#a03f2a')] }),
  },
  snow: {
    bank: '#b9cbe2', cloud: '#fff4f2', peaks: ['#8ea6cc', '#b7c3de'], peakTop: '#ffffff',
    road: ['#5f7394', '#ffffff', '#ffc917'], water: '#3f7fd0', bridge: ['#c0463a', '#a83a30', '#ffffff'],
    skyTop: '#4a7cc4', skyLow: '#ffe3e0', fog: '#e3e6f2', sun: '#ffd9c0', sunDir: [-0.7, 0.45, -0.4], hemi: ['#e6f0ff', '#a9bbda', 1.9], light: 2.5,
    ground: ['#f4f8fc', '#e4eef8', '#ffffff'], steep: '#8398b4', dust: '#ffffff', flakes: true,
    make: () => ({ tuft: [pebble('#b9d6ea', '#cfe4f2'), tuft('#7f9a86', '#a5bbab')], tree: [pine('#2c6b62', '#357a6c', '#5f4634', '#f7fbff'), pine('#3b7f86', '#2f6d78', '#5f4634', '#f7fbff')], rock: [rock('#7d93b8', '#96abc9', '#ffffff')], bush: [bush('#dfeaf6', '#e0404a')], crate: [crate('#c0463a', '#f2e3c8')], fence: [fence('#6a4a34', '#8a6446')],
      house: [cottage('#8a5a38', '#f7fbff', '#4a3020', '#ffd36b'), cottage('#a86f42', '#f7fbff', '#7a2f28', '#ffd36b')] }),
  },
  moon: {
    bank: '#6fbf5f', cloud: null, peaks: ['#3a3d66', '#2a2d52'], peakTop: null,
    road: ['#34375a', '#5ff2ff', '#ff8a2b'], water: '#7dff5a', glow: true, bridge: ['#dfe3f2', '#c3c9e0', '#ff8a2b'],
    skyTop: '#05060f', skyLow: '#23264d', fog: '#1b1d3a', sun: '#ffffff', sunDir: [0.7, 0.5, -0.45], hemi: ['#8f9ae0', '#4a4a66', 1.5], light: 3.1, stars: true,
    ground: ['#a7a8b8', '#9899aa', '#b7b8c6'], steep: '#74758c', dust: '#c9cad8',
    make: () => ({ tuft: [pebble('#7f8094', '#6d6e82'), pebble('#8d8ea0', '#5fe0c0')], tree: [crystal('#35c9e8', '#8a6bff', '#5f8bff'), antenna('#d8dbe6', '#f4f6ff'), crystal('#d65cff', '#ff6fb5', '#a45cff')], rock: [rock('#7d7e92', '#94959f')], bush: [bush('#5fe0c0', '#a0ffe0')], crate: [crate('#ff8a2b', '#d8dbe6')], fence: [solar('#2b4fb8', '#d8dbe6')],
      house: [dome('#eef1fa', '#ff8a2b', '#4fd0ff'), dome('#cdd6f0', '#5a63a8', '#ffe06b')] }),
  },
  candy: {
    bank: '#fff1dc', cloud: '#ffe3f1', peaks: ['#c58be0', '#e9b8ea'], peakTop: '#ffffff',
    road: ['#7a4a32', '#fff6ea', '#ff8fbd'], water: '#38bdf2', bridge: ['#f7d9a8', '#eec386', '#e8303f'],
    skyTop: '#5fb4f5', skyLow: '#ffe0ef', fog: '#fbd6e8', sun: '#fff4e0', sunDir: [0.55, 0.65, -0.4], hemi: ['#fff0fa', '#d99ab8', 1.8], light: 2.5,
    ground: ['#ff9fc6', '#fb8dba', '#ffb7d4'], steep: '#9a5a3c', dust: '#ffe3ef',
    make: () => ({ tuft: [sprinkle('#5ad1ff', '#ffe14a'), sprinkle('#7be07b', '#ff5f6f'), tuft('#5fcf9a', '#8fe0b0', '#ffffff')], tree: [lolly('#ff3f6f', '#ffffff'), cane('#e8303f', '#ffffff'), floss('#a9e4ff', '#d5f3ff'), lolly('#7a5cff', '#ffe14a'), cane('#2fae6a', '#ffffff'), floss('#ffe7a0', '#fff6d5')], rock: [gumdrop('#52c96f'), gumdrop('#ffb02e'), gumdrop('#a06bff')], bush: [cupcake('#fff0f6'), cupcake('#8a5236')], crate: [sweet('#5ab8ff', '#ffffff'), sweet('#ffd23f', '#e8303f')], fence: [stripes('#e8303f', '#ffffff')],
      house: [ginger('#fff6fa', '#e8303f'), ginger('#ff9fc6', '#5a3222')] }),
  },
  spooky: {
    bank: '#6f6a7f', cloud: '#7d6aa8', peaks: ['#3a2a5c', '#5a3f7d'], peakTop: null, pumpkin: true,
    road: ['#4a4658', '#d9cfe8', '#ff9a2e'], water: '#59d97a', glow: true, bridge: ['#6a5348', '#58443b', '#2d2438'],
    skyTop: '#150c33', skyLow: '#b0568a', fog: '#6d4780', sun: '#d5dcff', sunDir: [-0.45, 0.6, -0.5], hemi: ['#b9a8f0', '#5c5a6a', 2], light: 2.3, stars: true, planet: 'moon',
    ground: ['#5f7a4c', '#546d47', '#708a55'], steep: '#5b4a5e', dust: '#8d8598',
    make: () => ({ tuft: [tuft('#4b6a3c', '#66864a'), tuft('#5a4a78', '#7a62a0'), pebble('#77728a', '#625d75')], tree: [deadTree('#5a4552', '#6d5564'), pine('#2f5a52', '#3a6b5c', '#4a3a40'), deadTree('#4b3b50', '#5f4c66')], rock: [grave('#9a99ad', '#77768c'), grave('#8a94a0', '#68727f')], bush: [eyeBush('#4a3a6e', '#ffe14a'), eyeBush('#35604c', '#ff7a3a')], crate: [pumpkin('#ff8a1f', '#f27512', '#fff09a'), pumpkin('#ffa033', '#f58a1a')], fence: [iron('#2a2433')],
      house: [haunted('#6a5a80', '#33284a'), haunted('#7a6a62', '#3f2a3a')] }),
  },
  volcano: {
    bank: '#4a3530', cloud: '#c9a08c', peaks: ['#5d3a38', '#8a4a3c'], peakTop: '#ff7a24',
    road: ['#524a4c', '#ffd9a0', '#ffc917'], water: '#ff5a14', glow: true, lava: true, bridge: ['#a58c74', '#8f7862', '#fff0d5'],
    skyTop: '#8a3a3e', skyLow: '#ffc27a', fog: '#e59a68', sun: '#ffe0b0', sunDir: [0.6, 0.55, -0.4], hemi: ['#ffe0c0', '#7a5a48', 1.8], light: 2.6,
    ground: ['#8fa055', '#7f9150', '#a3b062'], steep: '#5a4340', dust: '#c2a58a', ash: true,
    make: () => ({ tuft: [tuft('#5f8a3a', '#7aa548'), pebble('#5a4a46', '#463936'), tuft('#5f8a3a', '#7aa548', '#ff9a3a')], tree: [fern('#4fa048', '#63b354', '#6a4a34'), longneck('#5a9fd0', '#8fcdf0'), fern('#5cae5a', '#4a9450', '#6a4a34'), rex('#5fae4a', '#f0dc8a'), longneck('#b07ad0', '#dcb0f0'), fern('#4fa048', '#63b354', '#6a4a34')], rock: [rock('#5a4a4a', '#463a3c', '#ff7a24'), rock('#6b5852', '#54443f')], bush: [nest('#8a6a42', ['#f6e7c8', '#9adfe0', '#ffc9a0'])], crate: [crate('#c98f4f', '#7a4a2a')], fence: [bones('#fff3dc')],
      house: [cave('#8a7468', '#73604f', '#2a1c1c'), cave('#7a6a72', '#655660', '#2a1c1c')] }),
  },
  galaxy: {
    bank: '#7de8ff', cloud: null, peaks: ['#5b3fa8', '#8a5fd8'], peakTop: '#ff9de8',
    road: ['#ffffff', '#ffffff', '#ffffff'], rainbow: true, water: '#2fd8ff', glow: true, blueGlow: true, bridge: ['#e8ecff', '#cdd3fa', '#ffd23f'],
    skyTop: '#0a0628', skyLow: '#5a2f9a', fog: '#3a2478', sun: '#fff2ff', sunDir: [0.6, 0.6, -0.4], hemi: ['#cfc0ff', '#5a4a90', 2], light: 2.6, stars: true, planet: 'rings',
    ground: ['#5a49b8', '#4f3fa8', '#6a59c8'], steep: '#372a7a', dust: '#e0d5ff',
    make: () => ({ tuft: [pebble('#8a7ae0', '#6f5fd0'), tuft('#48d8d0', '#7af0e0'), tuft('#d070f0', '#f0a0ff', '#ffe14a')], tree: [starTree('#ffd23f', '#fff3a0'), planet('#ff7a9a', '#ffc0d0', '#ffe9a0'), crystal('#35c9e8', '#8a6bff', '#5f8bff'), starTree('#ff7ad5', '#ffd0f0'), planet('#4fd0c0', '#b0fff0', '#ff9de8')], rock: [rock('#7d74b8', '#9a90d5', '#c5bdf5')], bush: [bush('#48d8d0', '#ffffff'), bush('#d070f0', '#ffe14a')], crate: [sweet('#ffd23f', '#ffffff'), sweet('#4fd0ff', '#ffffff')], fence: [neon(['#ff5a6a', '#ffd23f', '#4fe08a'])],
      house: [ship('#f4f6ff', '#ff4f6a', '#4fd0ff'), ship('#ffe9b0', '#6a5cff', '#7af0e0')] }),
  },
};
