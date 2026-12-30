// The treasure chest: drops in, rattles, and bursts open when tapped. Drawn over the world in a scene of its own.
import * as THREE from 'three';
import { part, box, cyl, painted, mesh } from './build.js';
import { coinGeo, coinTint } from './coins.js';
import { Fx } from './fx.js';
const clamp = (x) => Math.min(1, Math.max(0, x)), WAIT = 3.2, RATTLE = 0.55;

export class Chest {
  constructor(env) {
    const s = (this.scene = new THREE.Scene()); s.environment = env || null; this.cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80); this.on = false; this.env = env;
    s.add(new THREE.HemisphereLight('#fff6e0', '#6a4a80', 2.2)); const d = new THREE.DirectionalLight('#fff', 2.6); d.position.set(3, 6, 6); s.add(d);
    const W = 3.2, WOOD = '#a85c1f', DARK = '#7a3f12', G = '#f5b71c';
    const bands = (y, h) => [-1.25, 0, 1.25].map((x) => part(box(0.26, h, 2.16), G, [x, y, 0]));
    this.box = new THREE.Group(); s.add(this.box); this.box.add(painted([part(box(W, 1.35, 2), WOOD, [0, 0.72, 0]), part(box(W + 0.1, 0.16, 2.1), DARK, [0, 0.1, 0]), part(box(W + 0.06, 0.16, 2.08), G, [0, 1.36, 0]), ...bands(0.7, 1.42), part(box(0.7, 0.62, 0.16), G, [0, 1.16, 1.06]), part(box(0.16, 0.26, 0.1), '#15161a', [0, 1.1, 1.13])]));
    const gold = []; for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26); gold.push(part(cyl(0.3, 0.3, 0.09, 10), i % 3 ? '#ffd23f' : '#ffb400', [Math.cos(a) * r * 1.3, 1.36 + (1 - r) * 0.42, Math.sin(a) * r * 0.75], [Math.sin(i * 5) * 0.6, 0, Math.cos(i * 3) * 0.6])); }
    this.gold = mesh(gold, new THREE.MeshPhongMaterial({ vertexColors: true, emissive: '#7a4a00', shininess: 90 })); this.box.add(this.gold);
    this.lid = new THREE.Group(); this.lid.position.set(0, 1.44, -1); this.box.add(this.lid); const arc = (r, w, x, c) => part(new THREE.CylinderGeometry(r, r, w, 14, 1, false, 0, Math.PI), c, [x, 0, 1], [0, 0, 1.5708]);
    this.lid.add(painted([arc(1, W, 0, WOOD), ...[-1.25, 0, 1.25].map((x) => arc(1.07, 0.26, x, G)), part(box(W, 0.06, 2), DARK, [0, 0.02, 1]), part(box(0.5, 0.42, 0.14), G, [0, 0, 2.08])]));
    this.back = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshBasicMaterial({ color: '#04140e', transparent: true, depthWrite: false })); this.back.position.z = -9; s.add(this.back);
    const v = [], n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, b = a + 0.22; v.push(0, 0, 0, Math.cos(a) * 26, Math.sin(a) * 26, 0, Math.cos(b) * 26, Math.sin(b) * 26, 0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    this.rays = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ffc93c', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); this.rays.position.set(0, 1.8, -8); s.add(this.rays);
    this.fx = new Fx(s); this.m = new THREE.InstancedMesh(coinGeo(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90 }), 30); this.m.count = 0; this.m.frustumCulled = false; coinTint(this.m.material, '#ffc21a'); s.add(this.m); this.co = []; this.o = new THREE.Object3D();
  }
  start({ sfx, open, calm }) { this.on = true; this.t = 0; this.p = -1; this.hits = 0; this.sfx = sfx; this.whenOpen = open; this.calm = calm; this.co = []; this.m.count = 0; this.lid.rotation.x = 0; }
  tap() { if (this.on && this.p < 0 && this.t > 0.5) this.p = 0; }
  stop() { this.on = false; }
  update(dt) {
    if (!this.on) return; const t = (this.t += dt), b = this.box, port = innerWidth < innerHeight, cam = this.cam;
    if (this.p < 0 && t > WAIT) this.p = 0; if (this.p >= 0) this.p += dt; const p = this.p, open = clamp((p - RATTLE) / 0.28);
    const D = port ? 17 : 11.5; cam.aspect = innerWidth / innerHeight; cam.position.set(0, 4.4, D); cam.lookAt(0, port ? 2 : 2.05, 0); cam.updateProjectionMatrix();
    // Falls in, bounces twice, then hops about wanting to be opened.
    let y = 0, tilt = 0, sq = 0; if (this.calm) y = 0; else if (t < 0.42) y = 11 * (1 - (t / 0.42) ** 2); else if (t < 0.78) { const q = (t - 0.42) / 0.36; y = 1.3 * 4 * q * (1 - q); sq = 0.16 * (1 - q); } else if (p < 0) { const q = ((t - 0.78) % 0.95) / 0.95; if (q < 0.42) { y = 0.4 * Math.abs(Math.sin((q / 0.42) * 6.28)); tilt = Math.sin((q / 0.42) * 12.5) * 0.07; } }
    if (!this.hits && t > 0.42) { this.hits = 1; this.sfx.drop(); this.fx.burst(0, 0.1, 0.6, 26, ['#c9b39a', '#ffffff'], 5, 0.32, 0, 6); }
    if (p >= 0 && open < 1 && !this.calm) { tilt = Math.sin(p * 62) * 0.11 * clamp(p / RATTLE); y = Math.abs(Math.sin(p * 40)) * 0.2; sq = -0.12 * clamp(p / RATTLE); }
    if (p >= RATTLE && this.hits === 1) {
      this.hits = 2; this.sfx.open(); this.whenOpen(); const C = ['#ffd23f', '#ffffff', '#3be0ff', '#ff6ad5', '#8dff6a']; this.fx.burst(0, 1.9, 0, 110, C, 9, 0.24, 1, 9, 1.7);
      if (!this.calm) this.co = Array.from({ length: 30 }, () => { const a = Math.random() * 6.28, r = 1 + Math.random() * 4; return { x: 0, y: 1.8, z: 0, a: Math.cos(a) * r, b: 7 + Math.random() * 6, c: Math.sin(a) * r * 0.6 + 1, s: Math.random() * 6 }; });
    }
    const pop = open > 0 ? Math.exp(-6 * (p - RATTLE)) : 0; b.position.y = y; b.rotation.set(0.06, 0.22 * Math.sin(t * 0.7) * (this.calm ? 0 : 1), tilt); b.scale.set(1 + sq + pop * 0.12, 1 - sq + pop * 0.2, 1 + sq); this.lid.rotation.x = -1.95 * (1 - (1 - open) ** 3) + (open === 1 ? Math.sin((p - RATTLE) * 20) * pop * 0.5 : 0);
    this.back.material.opacity = 0.74 * clamp(t / 0.25); this.rays.rotation.z = t * (this.calm ? 0 : 0.25); this.rays.material.opacity = 0.05 + 0.34 * open; this.rays.scale.setScalar(0.3 + 0.7 * open);
    this.co.forEach((c, i) => { c.b -= 17 * dt; c.x += c.a * dt; c.y += c.b * dt; c.z += c.c * dt; if (c.y < 0.35 && c.b < 0) { c.y = 0.35; c.b *= -0.45; c.a *= 0.7; c.c *= 0.7; } const o = this.o; o.position.set(c.x, c.y, c.z); o.rotation.set(c.s + t * 4 * Math.min(1, Math.abs(c.b)), c.s, 0); o.scale.setScalar(0.42); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); });
    this.m.count = this.co.length; this.m.instanceMatrix.needsUpdate = true; this.fx.update(dt, cam.position);
  }
}
