// A coin you grab hops up with a flash, then flies to the counter, which jumps when it lands.
// It all moves in the camera's space, so speed never leaves a coin behind.
import * as THREE from 'three';
import { part, merge, cyl } from './build.js';

export function coinGeo() {
  const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * 0.6283 + 1.5708, r = i % 2 ? 0.14 : 0.31; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const star = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false }); star.translate(0, 0, -0.11);
  return merge([part(cyl(0.62, 0.62, 0.16, 16), '#ffffff', [0, 0, 0], [1.5708, 0, 0]), part(cyl(0.47, 0.47, 0.18, 16), '#bdbdbd', [0, 0, 0], [1.5708, 0, 0]), part(star, '#ffffff')]);
}
const N = 48, RINGS = 12, HOP = 0.12, TIME = 0.52, DEPTH = 5;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), A = new THREE.Vector3(), C = new THREE.Color();
const clamp = (v) => Math.min(1, Math.max(0, v));

// The glow follows the metal, so silver looks silver and emerald looks green.
export const coinTint = (mat, color) => { mat.color.set(color); mat.emissive.copy(mat.color).multiplyScalar(0.3); };

export class Pickups {
  constructor(scene) {
    this.m = new THREE.InstancedMesh(coinGeo(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, fog: false }), N);
    this.r = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 32), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), RINGS);
    for (const m of [this.m, this.r]) { m.frustumCulled = false; m.count = 0; scene.add(m); } for (let i = 0; i < RINGS; i++) this.r.setColorAt(i, C.set('#fff'));
    this.fly = []; this.rings = []; this.pop = 0; this.icon = document.querySelector('#purse svg'); this.num = document.getElementById('cNum'); this.at = null; addEventListener('resize', () => (this.at = null));
  }
  clear() { this.fly.length = this.rings.length = 0; this.m.count = this.r.count = 0; this.pop = 0; this.at = null; this.icon.style.transform = this.num.style.transform = this.num.style.color = ''; }
  // c: the coin in the world. color: this money level's metal.
  grab(c, cam, color, total) {
    coinTint(this.m.material, color); this.metal = color;
    const s = cam.worldToLocal(new THREE.Vector3(c.x, c.y, c.z)); s.z = Math.min(s.z, -3.5);
    if (this.fly.length === N) this.fly.shift(); this.fly.push({ s, t: 0, a: Math.random() * 6, big: total % 10 === 0 });
    if (this.rings.length === RINGS) this.rings.shift(); this.rings.push({ s: s.clone(), t: 0 });
  }
  // How many are still on their way: the counter waits for them.
  get coming() { return this.fly.length; }
  update(dt, cam) {
    if (this.fly.length || this.rings.length) {
      if (!this.at) { const b = this.icon.getBoundingClientRect(); if (b.width) this.at = [((b.left + b.width / 2) / innerWidth) * 2 - 1, 1 - ((b.top + b.height / 2) / innerHeight) * 2, b.width]; }
      cam.updateMatrixWorld(); const h = Math.tan((cam.fov * Math.PI) / 360) * DEPTH, [nx, ny, w] = this.at || [-0.9, -0.6, 32], end = A.set(nx * h * cam.aspect, ny * h, -DEPTH), small = ((w / innerHeight) * 2 * h) / 1.24;
      this.fly = this.fly.filter((f) => { f.t += dt; if (f.t < TIME) return true; this.pop = f.big ? 1.7 : Math.max(this.pop, 1); this.gold = f.big; return false; });
      this.fly.forEach((f, i) => {
        const u = clamp((f.t - HOP) / (TIME - HOP)), k = u * u * (2.2 - 1.2 * u), up = Math.sin(clamp(f.t / 0.36) * Math.PI) * 1.5;
        P.copy(f.s).lerp(end, k); P.y += up * (1 - k); const size = (1 + 0.45 * Math.sin(clamp(f.t / 0.24) * Math.PI)) * (1 - k) + small * k;
        this.m.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0.15, f.a + f.t * 21, 0)), S.setScalar(size)).premultiply(cam.matrixWorld));
      });
      this.rings = this.rings.filter((r) => (r.t += dt) < 0.3);
      this.rings.forEach((r, i) => { const q = r.t / 0.3; this.r.setMatrixAt(i, M.compose(P.copy(r.s), Q.identity(), S.setScalar(0.4 + 1 * (1 - (1 - q) ** 2))).premultiply(cam.matrixWorld)); this.r.setColorAt(i, C.set(this.metal).lerp(new THREE.Color('#fff'), 0.35).multiplyScalar(1 - q)); });
      this.m.count = this.fly.length; this.r.count = this.rings.length; this.m.instanceMatrix.needsUpdate = this.r.instanceMatrix.needsUpdate = this.r.instanceColor.needsUpdate = true;
    }
    if (this.pop > 0) { this.pop *= Math.exp(-9 * dt); if (this.pop < 0.02) this.pop = 0; this.icon.style.transform = this.pop ? `scale(${1 + this.pop * 0.45})` : ''; this.num.style.transform = this.pop ? `scale(${1 + this.pop * 0.28})` : ''; this.num.style.color = this.gold && this.pop > 0.15 ? '#ffd23f' : ''; }
  }
}
