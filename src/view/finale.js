// How a run ends. Finish line: slow motion, a swing round to the front, a double spin and fireworks.
// Crash or splash: a quick beat of slow motion, then the camera circles to wherever the view is clear.
import * as THREE from 'three';
import { part, mesh, box, cone, ico } from './build.js';
import { ROAD_W } from '../sim/terrain.js';
const COLORS = ['#ffc917', '#d6232b', '#2f8fff', '#ffffff', '#2fd07a', '#ff6ad5'], P = new THREE.Vector3();
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TALL = { house: 8, tree: 8, rock: 2.5, crate: 1.5, bush: 1.4, fence: 1.4 };

export class Finale {
  constructor(stage, fx) {
    this.stage = stage; this.fx = fx; this.on = false;
    this.duck = mesh([part(ico(0.62, 1), '#ffd21f', [0, 0.25, 0], [0, 0, 0], [0.95, 0.72, 1.25]), part(ico(0.42, 1), '#ffd21f', [0, 0.95, 0.42]), part(cone(0.2, 0.42, 6), '#ff7a1a', [0, 0.88, 0.95], [1.57, 0, 0], [1.3, 1, 0.55]), part(cone(0.24, 0.5, 5), '#f5b400', [0, 0.55, -0.85], [-0.8, 0, 0]), part(box(0.1, 0.12, 0.08), '#15161a', [0.24, 1.04, 0.74]), part(box(0.1, 0.12, 0.08), '#15161a', [-0.24, 1.04, 0.74])]);
    this.duck.visible = false; stage.scene.add(this.duck);
  }
  start(run, car, holder, pos, camPos, calm) {
    this.stop(); const W = run.w, k = (this.kind = run.why); this.t = 0; this.next = 1; this.spun = 0; this.calm = calm; this.run = run; this.on = k === 'finish' || k === 'water' || k === 'wreck'; if (!this.on) return; if (!calm) this.stage.lookBack(true);
    this.a0 = Math.atan2(camPos.x - pos.x, camPos.z - pos.z); this.r0 = Math.hypot(camPos.x - pos.x, camPos.z - pos.z); this.h0 = camPos.y - pos.y; this.side = Math.random() < 0.5 ? -1 : 1;
    const wide = innerWidth < innerHeight ? 1.3 : 1; this.r1 = (k === 'finish' ? 10.5 : 11.5) * wide; this.h1 = (k === 'finish' ? 3.1 : 5.4) * wide;
    if (k === 'finish') { this.a1 = 0.6 * this.side; this.da = turn(this.a1 - this.a0) || 1; if (!calm) this.stage.cheer = 1; } else { this.a1 = this.clear(run, pos); this.da = turn(this.a1 - this.a0); }
    if (calm) { this.da = 0; this.r1 = this.r0; this.h1 = this.h0; }
    if (k === 'wreck' && !calm) { const w = (this.wheel = car.wheels[run.x > W.T.roadX(run.z) ? 0 : 1]); w.userData.wob = 0; this.stage.scene.attach(w); this.wv = { x: Math.sign(W.T.roadX(run.z) - run.x || 1) * 3.5, y: 9, z: 6, w: 14 }; }
  }
  // The angle with the least in the way: houses, trees and the rails of a bridge.
  clear(run, pos) {
    const T = run.w.T, block = run.w.obs.filter((o, i) => Math.abs(o.z - pos.z) < 34 && !run.hit[i] && Math.hypot(o.x - pos.x, o.z - pos.z) > 0.5).map((o) => ({ x: o.x, z: o.z, r: o.r + (o.kind === 'house' ? 2.5 : 0.8), h: (TALL[o.kind] || 2) * o.s })), v = T.riverNear(pos.z);
    if (v && !v.ramp) for (const s of [-1, 1]) for (let z = -v.hw - 5; z <= v.hw + 5; z += 1.5) block.push({ x: v.x + s * (ROAD_W + 0.6), z: v.z + z, r: 0.9, h: 2.6 });
    let best = this.a0, top = -1e9;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); let gap = 3;
      for (const o of block) for (let q = 0.12; q <= 1.05; q += 0.08) { const d = this.r1 * q, y = 1 + (this.h1 - 1) * q; if (o.h > y - 0.6) gap = Math.min(gap, Math.hypot(pos.x + x * d - o.x, pos.z + z * d - o.z) - o.r); }
      const hill = Math.max(0, T.height(pos.x + x * this.r1, pos.z + z * this.r1) + 1.5 - pos.y - this.h1), score = Math.min(gap, 3) * 2 - hill * 1.5 - Math.abs(Math.abs(turn(a - this.a0)) - 1.45) * 0.9; // a side view, if it is open
      if (score > top) { top = score; best = a; }
    }
    return best;
  }
  // How fast the world runs, 1 being normal.
  pace() { if (!this.on || this.calm) return 1; const [low, a, b] = { finish: [0.28, 0.8, 1.3], wreck: [0.3, 0.45, 0.75], water: [0.4, 0.35, 0.65] }[this.kind]; return low + (1 - low) * ease((this.t - a) / (b - a)); }
  get ready() { return this.t > (this.kind === 'finish' ? (this.calm ? 2 : 3.7) : this.on ? (this.calm ? 1.5 : 2.3) : 0.7); }
  // Yaw of the car's victory spin.
  get yaw() { return this.kind === 'finish' && !this.calm ? 4 * Math.PI * (1 - (1 - clamp((this.t - 1.15) / 1.75)) ** 3) * this.side : 0; }
  // Skip straight to the results.
  skip() { if (this.t > 0.7 && !this.ready) this.t = 9; }
  update(real, dt, time, car, pos, H, sfx) {
    this.t += real; const { fx, t } = this, th = this.stage.th; if (!this.on) return;
    if (this.kind === 'finish' && !this.calm && t < 9) {
      if (t > 1.15 && t < 2.8) for (const s of [-1, 1]) fx.one(pos.x + Math.sin(this.yaw) * -1.6 + s, pos.y + 0.3, pos.z - Math.cos(this.yaw) * 1.6, Math.random() * 4 - 2, 2, Math.random() * 4 - 2, 0.42, 0.7, Math.random() < 0.5 ? '#ffffff' : th.dust, -1);
      const hop = clamp((t - 2.75) / 0.5); car.group.position.y = Math.sin(hop * Math.PI) * 1.5; if (hop === 1 && !this.spun) { this.spun = 1; sfx.land(0.7); fx.burst(pos.x, pos.y + 0.3, pos.z, 18, [th.dust], 6, 0.5, 0, 6); }
      if (t > this.next * 0.42 + 0.4 && this.next < 9) { const s = this.next++ % 2 ? 1 : -1, c = COLORS[this.next % 6]; fx.burst(pos.x + s * (6 + Math.random() * 9), pos.y + 9 + Math.random() * 6, pos.z - 16, 30, [c, c, '#ffffff'], 11, 0.5, 0, 6, 1.3); }
    }
    if (this.kind === 'wreck' && !this.calm) {
      const s = clamp(t / 1.05), e = 1 - (1 - s) ** 2; car.group.rotation.x = -Math.PI * 2 * e; car.group.position.y = Math.sin(e * Math.PI) * 4; car.body.rotation.z = s * 0.24; car.body.position.y = -0.12 * s;
      if (s === 1 && !this.spun) { this.spun = 1; sfx.land(1); fx.burst(pos.x, pos.y + 0.3, pos.z, 26, [th.dust, '#3a3a40'], 7, 0.5, 0, 6); }
      const w = this.wheel, v = this.wv, q = w.position, g = H(q.x, q.z) + w.userData.r; v.y -= 22 * dt; q.x += v.x * dt; q.y += v.y * dt; q.z += v.z * dt; w.rotation.x += v.w * dt;
      if (q.y < g) { q.y = g; if (v.y < -3) { sfx.bump(Math.min(0.4, -v.y / 30)); v.y *= -0.55; } else v.y = 0; const k = Math.exp(-1.1 * dt); v.x *= k; v.z *= k; v.w *= k; }
      if (Math.random() < dt * 14) fx.one(pos.x, pos.y + 1.6, pos.z + 0.6, Math.random() - 0.5, 2.5, 0, 0.8, 1.3, '#55565c', -2);
    }
    if (this.kind === 'water') {
      const w = this.run.w.T.waterAt(pos.x, pos.z), hot = this.run.w.level.lava; if (Math.random() < dt * 20) fx.one(pos.x + Math.random() * 2 - 1, w, pos.z + Math.random() * 2 - 1, 0, hot ? 4 : 1.5, 0, hot ? 0.6 : 0.25, 0.7, hot ? '#6a6a70' : '#ffffff', -1);
      if (!hot && !this.calm) { // A rubber duck pops up where the car went down.
        const u = clamp((t - 0.95) / 0.35), d = this.duck; if (u > 0 && !this.spun) { this.spun = 1; sfx.quack(); fx.burst(pos.x, w + 0.3, pos.z, 16, [th.water, '#ffffff'], 4, 0.3, 0, 12); }
        d.visible = u > 0; d.position.set(pos.x, w - 1 + ease(u) * 1.15 + Math.sin(clamp((t - 0.95) / 0.7) * Math.PI) * 1.3 + Math.sin(time * 3.4) * 0.09, pos.z); d.rotation.set(Math.sin(time * 2.6) * 0.12, this.a1 + 0.35 + Math.sin(time * 0.9) * 0.4, Math.sin(time * 3.4) * 0.14); d.scale.setScalar(1.15);
      }
    }
  }
  camera(camPos, look, pos, H, water = -1e9) {
    const t = Math.min(this.t, 60), k = ease(t / (this.kind === 'finish' ? 1.5 : 1.25)), a = this.a0 + this.da * k + (this.calm ? 0 : 0.09 * Math.max(0, t - 1) * Math.sign(this.da || 1) * (this.kind === 'finish' ? 1 : 0.6)), r = this.r0 + (this.r1 - this.r0) * k, h = this.h0 + (this.h1 - this.h0) * k;
    camPos.set(pos.x + Math.sin(a) * r, pos.y + h, pos.z + Math.cos(a) * r); camPos.y = Math.max(camPos.y, H(camPos.x, camPos.z) + 1.5, water + 2); if (this.kind === 'water') camPos.y = Math.max(camPos.y, water + h);
    P.set(pos.x, (this.kind === 'water' ? Math.max(pos.y, water) : pos.y) + 1.5, pos.z); look.lerp(P, 1 - (1 - k) ** 2);
  }
  // True if the car needs rebuilding: a wheel came off.
  stop() { this.on = false; this.duck.visible = false; this.stage.cheer = 0; this.stage.lookBack(false); const w = this.wheel; this.wheel = null; if (w) this.stage.scene.remove(w); return !!w; }
}
