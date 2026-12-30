// The Big Crunch: a short film in which the car swallows the solar system. It has its own scene and camera.
// The music (nova and novaGo in tools/studio/synth.js) is cut to these times, in seconds.
import * as THREE from 'three';
import { noise2 } from '../sim/rng.js';
const LIFT = 1.8, FIRST = 4, BEAT = 0.6, SUN = 8.8, GONE = 11, BURP = 12.3, BOOM = 13, END = 14.8;
export const TIMES = { LIFT, FIRST, BEAT, SUN, GONE, BURP, BOOM, END };

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t), span = (t, a, b) => clamp((t - a) / (b - a));
const $ = (id) => document.getElementById(id);
const PLANETS = [
  { name: 'Mercury', r: 3, c: ['#a79c92', '#83786f', '#c4bab0'], spots: 1 },
  { name: 'Venus', r: 5, c: ['#f0c677', '#dba04b', '#fbe3ac'], bands: 5 },
  { name: 'Earth. Sorry!', r: 5.6, c: ['#2b7de0', '#3fae55', '#ffffff'], land: 1 },
  { name: 'Mars', r: 4.2, c: ['#d9572f', '#a93c22', '#f29a68'], spots: 1 },
  { name: 'Jupiter', r: 13, c: ['#e2b98c', '#b8794c', '#f8e5c8'], bands: 9, spot: '#d2452c' },
  { name: 'Saturn', r: 10, c: ['#edd28f', '#cfa85e', '#fbedc2'], bands: 7, ring: '#d9b878' },
  { name: 'Uranus', r: 8, c: ['#8fe6ea', '#63c9d6', '#c9fbf8'], bands: 3, ring: '#c9fbf8', tilt: 1.45 },
  { name: 'Neptune', r: 8, c: ['#3f63ee', '#2a41bd', '#7b9bff'], bands: 4 },
];
const P2 = [0, 0, 1.15]; // Earth starts with a green side up, not the ice
const POWER = ['12', '900', '45,000', '3 million', '80 million', '6 billion', '900 billion', '70 trillion', '5 gazillion'];

function ball(r, detail, colour) {
  const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, c = new Float32Array(p.count * 3), n = V(), k = new THREE.Color();
  for (let i = 0; i < p.count; i += 3) { // one flat colour a face
    n.set(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2), p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)).normalize();
    k.set(colour(n)); for (let j = 0; j < 3; j++) c.set([k.r, k.g, k.b], (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const blot = (n, f, s = 0) => noise2(n.x * f + 7 + s, n.y * f + n.z * f * 1.7 + 3 + s);
const skin = (P) => (n) => {
  const [a, b, hi] = P.c;
  if (P.land) return Math.abs(n.y) > 0.86 ? hi : blot(n, 1.6) > 0.08 ? b : blot(n, 2.6, 40) > 0.42 ? hi : a;
  if (P.spot && (n.x - 0.55) ** 2 * 2 + (n.y + 0.35) ** 2 * 6 < 0.16 && n.z > 0) return P.spot;
  if (P.bands) { const v = Math.sin(n.y * P.bands * 1.9 + blot(n, 1.5) * 0.9); return v > 0.45 ? hi : v < -0.35 ? b : a; }
  const q = blot(n, 2.4); return q > 0.3 ? b : q < -0.3 ? hi : a;
};
const black = new THREE.MeshBasicMaterial({ color: '#17131f', fog: false }), white = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }), pink = new THREE.MeshBasicMaterial({ color: '#ff6f86', fog: false });
const dot = new THREE.SphereGeometry(1, 14, 10);
// A worried face that always looks at the camera.
function face(r) {
  const g = new THREE.Group(), add = (m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(dot, m); o.position.set(x * r, y * r, z * r); o.scale.set(sx * r, sy * r, sz * r); g.add(o); return o; };
  for (const s of [-1, 1]) { add(white, s * 0.32, 0.22, 0.88, 0.22, 0.27, 0.12); add(black, s * 0.3, 0.2, 0.985, 0.09, 0.11, 0.05); const b = add(black, s * 0.36, 0.58, 0.82, 0.18, 0.035, 0.05); b.rotation.z = -s * 0.45; }
  g.userData.mouth = add(black, 0, -0.32, 0.93, 0.15, 0.2, 0.08); g.userData.tongue = add(pink, 0, -0.4, 0.985, 0.08, 0.07, 0.04); return g;
}
// Sunglasses, worn first by the sun and then by the car.
export function shades() {
  const g = new THREE.Group(), lens = new THREE.Shape(); lens.moveTo(-0.52, 0.27); lens.lineTo(0.5, 0.27); lens.quadraticCurveTo(0.5, -0.36, 0.05, -0.36); lens.quadraticCurveTo(-0.46, -0.36, -0.52, 0.27);
  const geo = new THREE.ExtrudeGeometry(lens, { depth: 0.09, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 1 }), box = (w, h, d, m, x, y, z, r = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = r; g.add(o); };
  for (const s of [-1, 1]) { const m = new THREE.Mesh(geo, black); m.position.x = s * 0.62; m.scale.x = s; g.add(m); box(0.1, 0.5, 0.02, white, s * 0.62 - 0.2, -0.02, 0.135, -0.5); box(0.05, 0.42, 0.02, white, s * 0.62 - 0.04, -0.01, 0.135, -0.5); box(0.08, 0.1, 1.1, black, s * 1.17, 0.2, -0.5); }
  box(0.3, 0.1, 0.1, black, 0, 0.17, 0.05); return g;
}
export function wearShades(g, tier) { if (tier < 2) { g.position.set(0, 2.02, -0.1); g.scale.setScalar(0.52); } else { g.position.set(0, 1.42, tier === 6 ? 0.95 : 0.86); g.scale.setScalar(0.86); g.rotation.x = -0.35; } return g; }

const canvas = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const glow = () => canvas(128, (x, n) => { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(0.18, '#ffffffb8'); g.addColorStop(0.45, '#ffffff38'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, n, n); });
// The mark under the car: a map of the solar system.
const seal = () => canvas(1024, (x, n) => {
  x.translate(n / 2, n / 2); x.strokeStyle = x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 16;
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
  ring(488, 10); ring(452, 4); for (let i = 0; i < 72; i++) { x.save(); x.rotate(i * 0.08727); x.fillRect(-2, 456, 4, i % 6 ? 12 : 28); x.restore(); }
  for (let i = 0; i < 16; i++) { const a = i * 0.3927; x.lineWidth = 9; x.beginPath(); x.moveTo(Math.cos(a) * 62, Math.sin(a) * 62); x.lineTo(Math.cos(a) * (i % 2 ? 80 : 98), Math.sin(a) * (i % 2 ? 80 : 98)); x.stroke(); }
  x.beginPath(); x.arc(0, 0, 50, 0, 7); x.fill();
  PLANETS.forEach((p, i) => { const r = 126 + i * 42, a = i * 2.4; ring(r, 3); x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 8 + p.r * 1.3, 0, 7); x.fill(); if (p.ring) { x.lineWidth = 5; x.beginPath(); x.ellipse(Math.cos(a) * r, Math.sin(a) * r, 34, 10, 0.5, 0, 7); x.stroke(); } });
});

export class Ultimate {
  constructor() { this.t = -1; this.ready = false; }
  get on() { return this.t >= 0; }
  get inWorld() { return this.t < LIFT; }
  build(stage) {
    this.ready = true; this.stage = stage; const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, 0.5, 4000); this.glow = glow();
    this.scene.add(new THREE.HemisphereLight('#bfc8ff', '#4b3a80', 1.7)); this.key = new THREE.DirectionalLight('#fff1d8', 2.6); this.scene.add(this.key, this.key.target);
    const sprite = (color, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color, ...add })); m.scale.setScalar(s); return m; };
    // Space: a cloudy purple shell and two thousand stars, which get swallowed too.
    this.space = new THREE.Group(); this.scene.add(this.space);
    const deep = new THREE.Color('#0a0620'), A = new THREE.Color('#7a2aa6'), B = new THREE.Color('#1450a8'), sh = ball(1800, 26, (n) => { const v = blot(n, 1.7) + blot(n, 4.3, 20) * 0.45; return deep.clone().lerp(v > 0 ? A : B, Math.min(0.6, v * v * 1.5)); });
    this.space.add(new THREE.Mesh(sh, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })));
    for (const [n, size] of [[1500, 5], [420, 11]]) { const p = [], c = [], k = new THREE.Color(); for (let i = 0; i < n; i++) { const v = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(700 + Math.random() * 900); p.push(v.x, v.y, v.z); k.set(['#ffffff', '#bfd4ff', '#ffe3b0', '#ffc0e8'][i % 4]); c.push(k.r, k.g, k.b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); this.space.add(new THREE.Points(g, new THREE.PointsMaterial({ map: this.glow, size, vertexColors: true, ...add }))); }
    this.planets = PLANETS.map((P) => {
      const o = new THREE.Group(), i = new THREE.Group(), b = new THREE.Mesh(ball(P.r, P.r > 7 ? 11 : 8, skin(P)), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1c1630', fog: false })), f = face(P.r); i.add(b, f); o.add(i);
      if (P.ring) { const m = new THREE.Mesh(new THREE.RingGeometry(P.r * 1.35, P.r * (P.tilt ? 1.5 : 2.15), 56, 1), new THREE.MeshLambertMaterial({ color: P.ring, emissive: '#4a3a20', side: THREE.DoubleSide, fog: false })); m.rotation.set(P.tilt || 1.25, 0.25, 0); i.add(m); }
      this.scene.add(o); return { ...P, o, i, b, f };
    });
    // The sun, which thinks it is very cool.
    this.sun = new THREE.Group(); this.scene.add(this.sun); this.sunBall = new THREE.Mesh(ball(95, 9, (n) => { const v = blot(n, 2.8); return v > 0.28 ? '#fff0a0' : v < -0.25 ? '#ff9417' : '#ffc42e'; }), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
    this.rays = new THREE.Group(); for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(11, i % 2 ? 34 : 54, 4), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb01f' : '#ff7d1a', fog: false })), a = i * 0.349; m.position.set(Math.cos(a) * 112, Math.sin(a) * 112, 0); m.rotation.z = a - 1.571; this.rays.add(m); }
    this.sunFace = new THREE.Group(); this.sunShades = shades(); this.sunShades.scale.setScalar(52); this.sunShades.position.set(0, 22, 88); const grin = new THREE.Mesh(new THREE.TorusGeometry(30, 4, 6, 20, 2.3), black); grin.position.set(4, -18, 84); grin.rotation.z = 3.55; this.sunFace.add(this.sunShades, grin);
    this.halo = sprite('#ffae3a', 430); this.sun.add(this.halo, this.rays, this.sunBall, this.sunFace);
    this.funnel = new THREE.Group(); this.scene.add(this.funnel); for (const [r, o] of [[1, 0.5], [0.62, 0.8]]) { const g = new THREE.CylinderGeometry(r, 0.015, 1, 28, 14, true), q = g.attributes.position, c = [], k = new THREE.Color(); for (let i = 0; i < q.count; i++) { const h = q.getY(i) + 0.5, a = Math.atan2(q.getZ(i), q.getX(i)), w = 0.03 + 0.97 * h * h * h; const l = Math.hypot(q.getX(i), q.getZ(i)) || 1; q.setXYZ(i, (q.getX(i) / l) * r * w, h, (q.getZ(i) / l) * r * w); k.set(Math.sin(a * 5 + h * 16) > 0 ? '#ffd84a' : '#ff5a12').multiplyScalar(0.35 + 0.65 * h); c.push(k.r, k.g, k.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, opacity: o, ...add })), t = new THREE.Group(); t.rotation.x = 1.571; m.frustumCulled = false; t.add(m); this.funnel.add(t); }
    // Everything that rushes: thin streaks, spiralling in or flying past.
    const N = (this.N = 620); this.sg = new THREE.BufferGeometry(); this.sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); this.sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    this.streaks = new THREE.LineSegments(this.sg, new THREE.LineBasicMaterial({ vertexColors: true, ...add })); this.streaks.frustumCulled = false; this.scene.add(this.streaks);
    this.sd = Array.from({ length: N }, (_, i) => ({ a: Math.random() * 6.283, h: (Math.random() - 0.5) * 2, p: Math.random(), v: 0.6 + Math.random() * 0.8, r: 14 + Math.random() * 90, c: new THREE.Color().setHSL(0.5 + Math.random() * 0.42, 1, 0.68), hot: new THREE.Color().setHSL(0.04 + Math.random() * 0.09, 1, 0.62), z: i / N }));
    this.rings = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 64), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, ...add })); m.visible = false; this.scene.add(m); return { m, t: 9, s: 1, d: 1 }; });
    this.bits = Array.from({ length: 90 }, () => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ fog: false })); m.visible = false; this.scene.add(m); return { m, v: V(), t: 9 }; }); this.bi = 0;
    this.hero = new THREE.Group(); this.scene.add(this.hero); this.aura = sprite('#8f7bff', 30); this.core = sprite('#ffffff', 3); this.scene.add(this.aura, this.core);
    this.tail = new THREE.Group(); ['#ff4f5e', '#ff9d2e', '#ffe14a', '#4fe07a', '#48b8ff', '#a86bff'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 300), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, fog: false, transparent: true, opacity: 0.9 })); m.rotation.x = -1.571; m.position.set((i - 2.5) * 0.44, 0.45, -152); this.tail.add(m); });
    this.mark = new THREE.Mesh(new THREE.PlaneGeometry(15, 15), new THREE.MeshBasicMaterial({ map: seal(), color: '#9fd8ff', side: THREE.DoubleSide, ...add })); this.mark.rotation.x = -1.571; this.markG = new THREE.Group(); this.markG.add(this.mark); this.markG.visible = false; stage.scene.add(this.markG);
    this.r2 = V(); this.look = V();
  }
  start(stage, car, holder, canSkip) {
    if (!this.ready) this.build(stage);
    this.t = 0; this.next = 0; this.pulse = 0; this.said = ''; this.sunDown = this.boomed = this.burped = this.gone = false;
    this.hero.clear(); const c = car.group.clone(); c.scale.setScalar(1); c.traverse((o) => { o.castShadow = false; }); this.flame = c.getObjectByName('flame'); this.hero.add(c, this.tail); this.body = c;
    this.cool = wearShades(shades(), car.tier); c.add(this.cool); this.cool.visible = false; this.tail.visible = false;
    for (const p of this.planets) p.o.visible = true; for (const r of this.rings) { r.t = 9; r.m.visible = false; } for (const b of this.bits) { b.t = 9; b.m.visible = false; }
    this.sunShades.visible = true; this.space.scale.setScalar(1); this.markG.position.copy(holder.position); this.markG.quaternion.copy(holder.quaternion);
    $('ult').hidden = false; $('ult').className = ''; void $('ult').offsetWidth; $('ult').className = 'go world'; $('uSkip').hidden = !canSkip; $('uPow').hidden = true; this.say(''); this.flash(0);
  }
  stop() { this.t = -1; $('ult').hidden = true; if (this.markG) this.markG.visible = false; }
  say(s, cls = '') { if (s === this.said) return; this.said = s; const e = $('uSay'); e.textContent = s; e.className = ''; void e.offsetWidth; e.className = cls; }
  flash(v, c = '#fff') { const e = $('uFlash'); e.style.opacity = v; e.style.background = c; }
  ring(color, s, d = 0.7, at = null) { const r = this.rings.find((q) => q.t >= q.d) || this.rings[0]; Object.assign(r, { t: 0, s, d }); r.m.material.color.set(color); r.m.visible = true; r.m.position.copy(at || V()); r.tilt = (Math.random() - 0.5) * 0.9; }
  spray(colors, n, sp, size) { for (let i = 0; i < n; i++) { const b = this.bits[this.bi++ % this.bits.length]; b.t = 0; b.s = size * (0.4 + Math.random()); b.m.visible = true; b.m.position.set(0, 0, 0); b.m.material.color.set(colors[i % colors.length]); b.v.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(sp * (0.4 + Math.random())); if (this.boomed) b.v.z = -Math.abs(b.v.z); } } // never into the lens
  // The opening, still on the road: the car floats up over a glowing map of the solar system.
  world(dt, pos, camPos, look, base) {
    const t = (this.t += dt), k = ease(span(t, 0, LIFT)), a = base + Math.PI + k * 3.5, R = 9.5 - k * 3; this.markG.visible = true;
    this.mark.rotation.z = -t * 0.9; const s = ease(span(t, 0, 0.5)) * (1 + 0.04 * Math.sin(t * 14)); this.markG.scale.setScalar(Math.max(0.01, s)); this.markG.position.y = pos.y + 0.6; this.mark.material.opacity = 0.95;
    camPos.set(pos.x + Math.sin(a) * R, pos.y + 4.2 - k * 2.6, pos.z + Math.cos(a) * R); look.set(pos.x, pos.y + 1 + k * 3.2, pos.z);
    this.flash(span(t, LIFT - 0.22, LIFT) * 0.95); return ease(span(t, 0.3, LIFT)) * 3.6;
  }
  // Space, from lift-off to the blast. fire(name) plays a sound at the right moment.
  film(dt, fire) {
    const t = (this.t += dt), cam = this.cam, tall = this.stage.cam.aspect < 1 ? 1.55 : 1; if (this.markG.visible) { this.markG.visible = false; $('ult').classList.remove('world'); }
    this.pulse *= Math.exp(-6 * dt); let shake = 0;
    // ---- where everything is
    const out = ease(span(t, LIFT, 3.7)), size = lerp(1, 3, out) * (1 + this.next * 0.045), dead = span(t, GONE, GONE + 0.22);
    if (t < GONE) this.flash(t < LIFT + 0.5 ? 0.95 * (1 - span(t, LIFT, LIFT + 0.5)) : 0);
    // ---- the camera: cuts on the beat, with a push in for the giants
    const n = Math.floor((t - FIRST + BEAT) / BEAT), cut = clamp(n, 0, 8), u = span(t, FIRST + (cut - 1) * BEAT, FIRST + cut * BEAT);
    let ang, up, dist, fov = 62; const from = this.r2.set(0, 0, 0);
    if (t < FIRST - BEAT) { const q = span(t, LIFT, FIRST - BEAT); ang = lerp(0.75, 2.5, ease(q)); up = lerp(0.2, 0.42, q); dist = 7 * Math.pow(11, ease(q)); }
    else if (t < SUN - 0.35) { const G = [[2.5, 0.4, 66], [2.75, 0.25, 62], [0.6, 0.3, 58], [0.85, 0.15, 60], [-2.6, 0.12, 74], [-2.2, 0.62, 76], [1.9, 0.3, 66], [2.4, 0.2, 64], [2.9, 0.15, 64]][cut]; ang = G[0] + u * 0.16; up = G[1]; dist = G[2] * (1 - u * 0.12); }
    else { const q = span(t, SUN - 0.35, GONE); ang = Math.PI + 0.16 * Math.sin(q * 3); up = lerp(0.13, 0.2, q); dist = lerp(44, 56, q); fov = lerp(62, 74, q); from.y = lerp(9, 3, q); }
    dist *= tall; cam.position.set(Math.sin(ang) * Math.cos(up) * dist, Math.sin(up) * dist, Math.cos(ang) * Math.cos(up) * dist); this.look.copy(from);
    // ---- planets queue up in view, then get dragged in one by one, stretching like toffee
    this.planets.forEach((p, i) => {
      const at = FIRST + i * BEAT; if (t >= at) { p.o.visible = false; return; }
      const G = [2.5, 2.75, 0.6, 0.85, -2.6, -2.2, 1.9, 2.4][i], side = i % 2 ? 1 : -1, a = G + Math.PI + side * 0.62, home = V(Math.sin(a) * (92 + p.r * 2), side * -9 + 16, Math.cos(a) * (92 + p.r * 2));
      const q = span(t, at - 1.15, at), pull = q * q * q, w = V().copy(home).multiplyScalar(1 - pull).applyAxisAngle(V(0, 1, 0), pull * 2.4 * side); w.x += Math.sin(t * 31 + i) * q * 0.7; w.y += Math.sin(t * 2 + i) * 1.2 * (1 - q);
      let s = 1; if (i === 2) { const f = 1 - ease(span(t, LIFT, 3.5)); if (f > 0) { s = 1 + 10 * f * f; w.lerp(V(0, -5.6 * s - 0.4 - 9 * (1 - f), 0), Math.min(1, f * 5)); } }
      p.o.position.copy(w); p.o.lookAt(0, 0, 0); const long = 1 + pull * 2.4, thin = Math.max(0.05, 1 - pull * 0.93); p.o.scale.set(thin * s, thin * s, thin * long * s);
      p.f.visible = s < 2; p.i.quaternion.copy(p.o.quaternion).invert(); p.f.lookAt(cam.position); p.f.quaternion.premultiply(p.i.getWorldQuaternion(new THREE.Quaternion()).invert()); p.b.rotation.set(P2[i] || 0, t * 0.6 + q * q * 9, 0); const m = p.f.userData.mouth; m.scale.y = p.r * (0.1 + q * 0.26); m.scale.x = p.r * (0.13 + q * 0.09);
    });
    while (this.next < 8 && t >= FIRST + this.next * BEAT) { const p = this.planets[this.next++]; this.pulse = p.r > 9 ? 1.5 : 1; this.ring(p.c[0], 34 + p.r * 4, 0.6); this.ring('#ffffff', 22 + p.r * 2, 0.4); this.spray(p.c, 9 + Math.round(p.r), 60, 0.9); this.say(p.name); $('uPow').hidden = false; $('uPowN').textContent = POWER[this.next - 1]; }
    // ---- the sun
    const sq = span(t, SUN + 0.35, GONE), S = this.sun; S.visible = t < GONE; S.position.set(0, lerp(26, 0, Math.pow(sq, 0.8)), 330 * (1 - Math.pow(sq, 1.35)) + 2); const ss = Math.max(0.01, (1 - Math.pow(sq, 2.2)) * lerp(1, 1.75, ease(span(t, SUN - 0.36, SUN - 0.1)))); S.scale.set(ss * (1 - sq * 0.12), ss * (1 - sq * 0.12), ss); S.lookAt(cam.position);
    if (sq > 0) { S.position.x += Math.sin(t * 47) * sq * 2.5; shake += sq * 1.5; } this.sunBall.rotation.y = t * 0.12; this.rays.rotation.z = t * (0.25 + sq * 3); this.rays.scale.setScalar(1 + 0.05 * Math.sin(t * 9)); this.halo.scale.setScalar(430 + 25 * Math.sin(t * 5));
    // Its fire pours down a spinning funnel into the car.
    const F = this.funnel, fl = span(sq, 0.12, 0.4) * (1 - span(sq, 0.97, 1)); F.visible = fl > 0 && t < GONE; if (F.visible) { const d = S.position.length(); F.lookAt(S.position); F.scale.set(ss * 74, ss * 74, d * fl + 0.1); F.children[0].children[0].rotation.y = t * 9; F.children[1].children[0].rotation.y = t * 14; }
    this.key.position.copy(t < SUN ? S.position : cam.position).add(V(0, 60, t < SUN ? -240 : 0));
    if (t > SUN && !this.sunDown) { this.sunDown = true; this.say('And now... the sun!', 'sun'); this.ring('#ffb21f', 130, 1.1); }
    if (sq > 0.93 && this.sunShades.visible) { this.sunShades.visible = false; this.cool.visible = true; }
    if (sq > 0.45) $('uPowN').textContent = POWER[8];
    // ---- the car, humming with everything it has eaten
    const wob = 1 + this.pulse * 0.32, hot = sq * 0.35; this.body.rotation.set(Math.sin(t * 1.3) * 0.12, t < SUN - 0.35 ? t * 0.9 : Math.sin(t * 2) * 0.12, Math.sin(t * 1.7) * 0.14 + Math.sin(t * 60) * hot * 0.1);
    this.hero.position.set(0, 0, 0); this.hero.scale.setScalar(Math.max(0.001, size * wob * (1 + hot) * (1 - dead))); this.body.position.y = -0.8; this.tail.visible = false; if (this.flame) this.flame.visible = false;
    this.aura.material.color.set(sq > 0.2 ? '#ff9a2e' : this.next ? this.planets[this.next - 1].c[0] : '#8f7bff'); this.aura.scale.setScalar((16 + this.next * 4 + this.pulse * 22 + sq * 60) * out * (1 - dead) + 0.01); this.aura.position.set(0, 0, 0);
    this.space.scale.setScalar(Math.max(0.001, 1 - Math.pow(span(t, SUN + 1.2, GONE + 0.05), 3))); this.space.rotation.y = t * 0.02;
    // ---- silence. Then a burp.
    if (t >= GONE && !this.gone) { this.gone = true; this.say(''); $('uPow').hidden = true; for (const r of this.rings) r.t = 9; for (const b of this.bits) b.t = 9; }
    const quiet = t >= GONE && t < BOOM; this.core.position.set(0, 0, 0); this.core.visible = t > SUN + 1.4;
    if (quiet) { this.space.visible = false; const beat = Math.exp(-6 * ((t - 11.65 + 9) % 0.3)) * (t > 11.6 && t < 12.2 ? 1 : 0), b = Math.exp(-7 * Math.abs(t - BURP - 0.12)); dist = 40; cam.position.set(0, 0, -40); this.look.set(0, 0, 0); fov = 40; this.core.scale.setScalar(1.5 + beat * 1.3 + b * 2.4 - span(t, BOOM - 0.35, BOOM) * 1.1); this.core.position.x = b * Math.sin(t * 90) * 0.35; }
    else { this.space.visible = true; this.core.scale.setScalar(4 + sq * 26 + this.pulse * 10); }
    if (t >= BURP && !this.burped) { this.burped = true; this.say('burp', 'tiny'); this.spray(['#8fe6ea', '#fbe3ac', '#ff9de8'], 7, 5, 0.12); }
    // ---- BOOM
    if (t >= BOOM) {
      if (!this.boomed) { this.boomed = true; fire('boom'); this.say('Big Crunch!', 'boom'); for (const [c, s, d] of [['#ffffff', 260, 0.7], ['#ffd23f', 200, 0.9], ['#ff5a9d', 150, 1.1], ['#5ad1ff', 110, 1.3]]) this.ring(c, s, d); this.spray(['#ffffff', '#ffd23f', '#ff5a9d', '#5ad1ff', '#8dff6a'], 80, 130, 1.6); this.cool.visible = true; }
      const q = t - BOOM, z = q / (END - BOOM), rush = 1 - Math.exp(-q * 3.2); this.core.visible = false; this.space.scale.setScalar(ease(span(q, 0, 0.35)) || 0.001);
      // Head on: the car bursts out of the light, straight at you.
      this.hero.scale.setScalar(3); this.hero.position.set(lerp(-10, 1.5, rush), lerp(10, -1, rush), lerp(-170, 4, rush) + z * 9); this.body.position.y = 0; this.body.rotation.set(-0.06 + Math.sin(t * 40) * 0.012, Math.sin(t * 3) * 0.1, lerp(1.1, -0.12, rush) + Math.sin(t * 5) * 0.05);
      this.tail.visible = true; this.tail.rotation.z = this.body.rotation.z; if (this.flame) { this.flame.visible = true; this.flame.scale.set(1.8, 1.8, 2.4 + Math.random()); }
      cam.position.set(7, 3.4, 25 * (tall > 1 ? 1.25 : 1)); this.look.set(0.5, 2.2, 0); fov = 78; shake = 0.55; this.aura.position.copy(this.hero.position).add(V(0, 0, -14)); this.aura.scale.setScalar(80 * (1 - z * 0.4)); this.aura.material.color.set('#ffd06a'); this.key.position.set(20, 40, 60);
      this.flash(Math.max(0.97 * Math.exp(-q * 5.5), span(t, END - 0.2, END) * 0.95));
    } else if (t > GONE - 0.12) this.flash(t < GONE ? span(t, GONE - 0.12, GONE) * 0.75 : 0.75 * (1 - span(t, GONE, GONE + 0.16)));
    // ---- moving parts
    const P = this.sg.attributes.position.array, C = this.sg.attributes.color.array, go = t >= BOOM, str = go ? 1 : span(t, 2.4, FIRST) * (0.45 + sq * 0.55); this.streaks.visible = !quiet;
    if (!quiet) this.sd.forEach((d, i) => {
      const j = i * 6, c = sq > 0.1 && i % 3 ? d.hot : d.c; d.p += dt * d.v * (go ? 1.5 : 0.55 + sq * 1.1); if (d.p >= 1) d.p -= 1; const q = d.p; let k;
      if (go) { const x = Math.cos(d.a) * d.r * 0.8, y = Math.sin(d.a) * d.r * 0.8, z = -260 + q * 300; P.set([x, y, z, x, y, z - 34], j); k = Math.min(1, q * 4); }
      else { const f = (v) => { const e = 1 - v * v, r = d.r * (1 + sq * 0.6) * e, a = d.a + v * v * 4.2; return [Math.cos(a) * r, d.h * d.r * 0.5 * e * e, Math.sin(a) * r]; }; P.set([...f(q), ...f(Math.min(1, q + 0.035 + sq * 0.03))], j); k = str * Math.min(1, q * 5) * (1 - q * 0.3); }
      C.set([c.r * k, c.g * k, c.b * k, c.r * k * (go ? 0 : 1), c.g * k * (go ? 0 : 1), c.b * k * (go ? 0 : 1)], j);
    });
    this.sg.attributes.position.needsUpdate = this.sg.attributes.color.needsUpdate = true;
    for (const r of this.rings) { r.t += dt; const q = r.t / r.d; r.m.visible = q < 1; if (q < 1) { r.m.scale.setScalar(r.s * (1 - (1 - q) ** 3) + 0.01); r.m.material.opacity = (1 - q) * 0.9; r.m.lookAt(cam.position); r.m.rotateX(r.tilt); } }
    for (const b of this.bits) { b.t += dt; b.m.visible = b.t < 0.9; if (b.m.visible) { b.m.position.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.exp(-2 * dt)); b.m.scale.setScalar(b.s * (1 - b.t / 0.9) * (t > GONE && t < BOOM ? 1 : 1.4)); b.m.rotation.x += dt * 5; b.m.rotation.y += dt * 4; } }
    shake += this.pulse * 1.1; if (t < BOOM && t >= GONE) shake = 0; cam.position.add(V((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0));
    if (cam.fov !== fov || cam.aspect !== this.stage.cam.aspect) { cam.fov = fov; cam.aspect = this.stage.cam.aspect; cam.updateProjectionMatrix(); } cam.lookAt(this.look);
    this.stage.r.render(this.scene, cam); return t >= END;
  }
}

// Afterwards, on the road: the stolen planets whirl round the car, which keeps the sunglasses.
export class Loot {
  constructor(scene) {
    this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.k = 0;
    this.m = PLANETS.map((P) => { const o = new THREE.Group(), r = 0.22 + P.r * 0.035; o.add(new THREE.Mesh(ball(r, 2, skin(P)), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#2a2438' }))); if (P.ring) { const q = new THREE.Mesh(new THREE.RingGeometry(r * 1.35, r * 1.95, 24), new THREE.MeshBasicMaterial({ color: P.ring, side: THREE.DoubleSide })); q.rotation.x = 1.2; o.add(q); } this.g.add(o); return o; });
    this.tail = new THREE.Group(); this.mats = ['#ff4f5e', '#ff9d2e', '#ffe14a', '#4fe07a', '#48b8ff', '#a86bff'].map((c, i) => { const mt = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }), m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1), mt); m.rotation.x = -1.571; m.position.set((i - 2.5) * 0.34, 0.75, -0.5); this.tail.add(m); return mt; });
  }
  update(dt, t, run, pos, holder, car) {
    const on = run && !run.done && run.used.nova && run.star > 0; this.k += ((on ? 1 : 0) - this.k) * (1 - Math.exp(-5 * dt)); this.g.visible = this.k > 0.02;
    if (on && this.car !== car) { this.cool?.removeFromParent(); this.cool = wearShades(shades(), car.tier); car.body.add(this.cool); this.car = car; holder.add(this.tail); }
    if (!run && this.cool) { this.cool.removeFromParent(); this.cool = this.car = null; }
    const hot = run && !run.done ? clamp(run.nova * 2) : 0; this.tail.visible = hot > 0.02; this.tail.scale.set(1, 1, 5 + 9 * hot); this.tail.position.z = -1.9; for (const m of this.mats) m.opacity = 0.85 * hot;
    if (!this.g.visible) return; this.g.position.set(pos.x, pos.y + 1.5, pos.z);
    this.m.forEach((m, i) => { const a = t * (4.2 - i * 0.2) + i * 0.785, r = (2.5 + i * 0.2) * this.k; m.position.set(Math.cos(a) * r, Math.sin(a * 1.3 + i) * 0.7, Math.sin(a) * r); m.scale.setScalar(this.k); m.rotation.y = t * 3; });
  }
}
