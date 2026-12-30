// Buying an upgrade: a wrench cranks and sparks fly. A new look gets a turntable, a flash and a proper reveal.
import * as THREE from 'three';
import { part, mesh, box, cyl, painted } from './build.js';
import { coinGeo, coinTint } from './coins.js';
const N = 26, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), clamp = (x) => Math.min(1, Math.max(0, x));
const LEN = 2.3, SWAP = 0.6, FIX = 0.62;

export class Workshop {
  constructor(scene, fx) {
    this.fx = fx; this.t = -1; this.job = null; this.old = null;
    const w = (this.wrench = painted([part(box(0.2, 1.5, 0.12), '#c9d2da', [0, 0.95, 0]), part(cyl(0.34, 0.34, 0.13, 10), '#c9d2da', [0, 0.05, 0], [1.5708, 0, 0]), part(cyl(0.24, 0.24, 0.13, 10), '#c9d2da', [0, 1.75, 0], [1.5708, 0, 0]), part(box(0.26, 0.62, 0.18), '#d6232b', [0, 1.05, 0])])); w.visible = false; w.scale.setScalar(1.15); scene.add(w);
    const seg = []; for (let i = 0; i < 16; i++) { const g = new THREE.CylinderGeometry(4.1, 4.3, 0.3, 3, 1, false, (i / 16) * Math.PI * 2, Math.PI / 8); seg.push(part(g, i % 2 ? '#dfe4e8' : '#15161a')); }
    this.disc = mesh([...seg, part(cyl(3.5, 3.5, 0.34, 32), '#aeb8c2'), part(cyl(4.4, 4.5, 0.2, 32), '#ffc917', [0, -0.1, 0])]); this.disc.visible = false; this.disc.receiveShadow = true; this.disc.castShadow = false; scene.add(this.disc);
    this.glow = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 9, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float y; void main(){ y = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }', fragmentShader: 'varying float y; uniform float k; void main(){ gl_FragColor = vec4(vec3(1.,.86,.45) * k * pow(1.-y, 1.6), 1.); }' })); this.glow.visible = false; scene.add(this.glow);
    this.m = new THREE.InstancedMesh(coinGeo(), new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90 }), N); this.m.count = 0; this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.rain = [];
  }
  get busy() { return this.job === 'reveal'; }
  // Where the work happens: the near side of the car, or the near post.
  fix(k, pos, sling, orbit, color, sfx) {
    if (k === 'money') { coinTint(this.m.material, color); for (let i = 0; i < 9; i++) this.drop(pos, i * 0.045); return; }
    this.job = 'fix'; this.t = 0; this.n = 0; this.sfx = sfx; const s = Math.sin(orbit) >= 0 ? 1 : -1; this.wrench.visible = true; this.wrench.rotation.set(0, Math.PI / 2 * s, 0);
    this.at = k === 'sling' ? P.set(s * (2.5 + sling.tier * 0.12 + 0.9), sling.group.position.y + 1.5, 2.6).clone() : P.set(s * 1.45, pos.y + 0.75, -1.35).clone(); this.s = s;
  }
  drop(pos, wait) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 2; if (this.rain.length === N) this.rain.shift(); this.rain.push({ x: pos.x + Math.cos(a) * r, y: pos.y + 6 + Math.random(), z: pos.z + Math.sin(a) * r, f: pos.y, vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, v: -4, a, t: -wait, hits: 0 }); }
  // swap() puts the new part on. It is called exactly once, even if this is cut short.
  reveal(k, pos, swap, color, sfx) { this.end(); Object.assign(this, { job: 'reveal', k, t: 0, swap, sfx, color, pos: pos.clone(), coins: 0 }); this.disc.visible = this.glow.visible = k !== 'sling'; if (k === 'money') coinTint(this.m.material, color); }
  end() { if (this.swap) { const f = this.swap; this.swap = null; f(); } this.job = null; this.t = -1; this.wrench.visible = this.disc.visible = this.glow.visible = false; }
  clear() { this.end(); this.rain.length = 0; this.m.count = 0; }
  // Returns the turn of the car and the size of the slingshot while a reveal plays.
  update(dt) {
    let yaw = 0, grow = 1, flash = 0; const { fx } = this;
    if (this.job) this.t += dt; const t = this.t;
    if (this.job === 'fix') {
      const u = t / FIX, c = u * 3, i = Math.floor(c), q = c - i, w = this.wrench; w.position.copy(this.at); w.rotation.z = -0.5 + (i + Math.min(1, q * 1.7)) * 0.9; // three cranks, each with a stop
      if (i >= this.n && i < 3) { this.n = i + 1; this.sfx.crank(i); for (let j = 0; j < 12; j++) fx.one(this.at.x + this.s * 0.15, this.at.y, this.at.z, this.s * (1 + Math.random() * 5), 1 + Math.random() * 5, Math.random() * 8 - 4, 0.13, 0.45, j % 3 ? '#ffd23f' : '#ffffff', 16); }
      w.scale.setScalar(1.15 * Math.min(1, u * 8, (1 - u) * 6 + 0.001)); if (u >= 1) this.end();
    } else if (this.job === 'reveal') {
      const k = this.k, u = clamp(t / LEN), turns = 1 - (1 - u) ** 2.4; yaw = k === 'sling' ? 0 : turns * Math.PI * 4; const rise = clamp(t / 0.3), drop = clamp((LEN - t) / 0.25);
      this.disc.position.set(this.pos.x, this.pos.y - 0.42 + 0.35 * rise * drop, this.pos.z); this.disc.rotation.y = yaw; this.glow.position.set(this.pos.x, this.pos.y + 4.4, this.pos.z); this.glow.material.uniforms.k.value = 0.2 * rise * drop;
      if (this.swap && t >= SWAP) { const f = this.swap; this.swap = null; f(); flash = 1; }
      if (k === 'money' && t < 1.3 && t > this.coins * 0.055) { this.coins++; this.drop(this.pos, 0); }
      if (k === 'sling') { const q = t - SWAP; grow = q < 0 ? 1 - 0.75 * (t / SWAP) ** 2 : 1 - 0.75 * Math.exp(-7 * q) * Math.cos(q * 15); }
      if (t >= LEN) this.end();
    }
    if (this.rain.length || this.m.count) {
      this.rain = this.rain.filter((c) => (c.t += dt) < 1.5); this.rain.forEach((c, i) => {
        if (c.t > 0) { c.v -= 24 * dt; c.y += c.v * dt; c.x += c.vx * dt; c.z += c.vz * dt; const top = c.f + (Math.hypot(c.x, c.z) < 1.4 && c.hits < 1 ? 1.7 : 0.3); if (c.y < top && c.v < 0) { c.y = top; c.v *= -0.5; c.vx *= 1.6; c.vz *= 1.6; c.hits++; } }
        this.m.setMatrixAt(i, M.compose(P.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.t * 7, c.a + c.t * 9, 0)), S.setScalar(c.t > 0 ? 0.62 * Math.min(1, (1.5 - c.t) * 4) : 0)));
      }); this.m.count = this.rain.length; this.m.instanceMatrix.needsUpdate = true;
    }
    return { yaw, grow, flash };
  }
}
