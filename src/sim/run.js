import { clamp } from './rng.js';
import { HALF_W } from './terrain.js';
import { BOOST, PADS } from './config.js';
import { ghostX } from './world.js';

export const DT = 1 / 120;
export const MAX_TURN = 0.62; // steepest angle away from straight ahead, radians
const TURN = 0.4; // how fast full steering turns the car, times grip

// One launch from the slingshot. No rendering in here: the game and the bot share it.
export class Run {
  constructor(world, stats, gemsTaken = []) {
    this.w = world; this.st = stats; this.g = world.level.g; this.H = world.T.height;
    this.x = 0; this.z = 0; this.y = this.H(0, 0);
    this.v = 0; this.vh = 0; this.vy = 0; this.head = 0; this.aim = 0; this.slip = 0; this.steer = 0; this.input = 0;
    this.air = false; this.airTime = 0; this.t = 0; this.slope = 0; this.cross = 0;
    this.road = true; this.offTime = 0; this.rockets = stats.rockets; this.burn = 0; this.saves = stats.saves;
    this.coins = 0; this.taken = new Uint8Array(world.coins.length); this.newGems = [];
    this.gemsTaken = new Set(gemsTaken);
    this.hit = new Uint8Array(world.obs.length);
    this.oi = 0; this.ci = 0; this.stall = 0; this.done = false; this.finished = false; this.why = '';
    this.top = 0; this.events = [];
    this.tally = { smash: 0, jumps: 0, air: 0, cross: 0, pads: 0, ghosts: 0 }; this.pi = 0; this.gi = 0; this.gHit = new Set(); // for missions, and each world's trick
    this.used = {}; this.chili = 0; this.star = 0; this.nova = 0; this.lane = 0; this.chute = ''; this.flag = false; this.spare = false; // power-ups
  }
  get dist() { return clamp(this.z, 0, this.w.level.length); }
  get speed() { return this.air ? Math.hypot(this.vh, this.vy) : this.v; }
  launch(power, aim) {
    this.head = this.aim = clamp(aim, -0.45, 0.45); this.slip = 0;
    this.v = this.st.launch * (0.35 + 0.65 * clamp(power, 0, 1));
  }
  fire() {
    if (this.rockets < 1 || this.burn > 0 || this.done) return false;
    this.rockets--; this.burn = this.st.rocketTime; this.stall = 0;
    this.events.push({ t: 'rocket' });
    return true;
  }
  // A power-up. Each kind works once per run.
  use(kind) {
    if (this.done || this.used[kind]) return false;
    if (kind === 'jump') {
      if (!this.air) { this.vh = this.v; this.vy = Math.max(0, this.v * this.slope); this.air = true; this.airTime = 0; }
      this.vy = Math.max(0, this.vy) + Math.sqrt(2 * this.g * BOOST.jump);
    } else if (kind === 'chili') this.chili = BOOST.chiliTime;
    else if (kind === 'star') this.star = BOOST.star;
    else if (kind === 'chute') this.chute = 'armed';
    else if (kind === 'flag') this.flag = true;
    else if (kind === 'nova') { this.nova = BOOST.novaTime; this.lane = this.x - this.w.T.roadX(this.z); this.v = this.speed; this.air = false; this.airTime = 0; this.chute = ''; }
    else return false;
    this.used[kind] = 1; this.stall = 0; this.events.push({ t: 'use', k: kind });
    return true;
  }
  // The Big Crunch: so much gravity that the car is glued to the road, pulls in every coin and flattens all it meets.
  crunch() {
    const dt = DT, T = this.w.T;
    this.nova -= dt; this.v += (BOOST.novaV - this.v) * Math.min(1, 4 * dt); this.star = Math.max(this.star, 2.5);
    this.lane = clamp(this.lane - this.lane * 1.5 * dt + this.steer * 14 * dt, -30, 30);
    this.z += this.v * dt; this.x = clamp(T.roadX(this.z) + this.lane, -HALF_W, HALF_W);
    this.head = this.aim = clamp(Math.atan((T.roadX(this.z + 6) - T.roadX(this.z - 6)) / 12), -MAX_TURN, MAX_TURN); this.slip = 0;
    const over = (z) => Math.max(this.H(this.x, z), T.waterAt(this.x, z) + 0.3), y = over(this.z);
    this.y = Math.max(y, this.y - 45 * dt); this.slope = clamp((over(this.z + 5) - y) / 5, -0.5, 0.5); this.cross = 0; this.road = true; this.stall = 0;
    if (this.nova <= 0) { this.v = BOOST.novaOut; this.events.push({ t: 'spent' }); }
    this.tricks(); this.collide(); this.collect();
    if (this.z >= this.w.level.length) { this.finished = true; this.end('finish'); }
  }
  end(why) { if (!this.done) { this.done = true; this.why = why; this.events.push({ t: why }); } }

  // Slope ahead. At the lip of a ramp or bridge, use the slope behind instead of the cliff.
  slopeAt(x, z, sh, ch, h) {
    const e = 0.4, a = (this.H(x + sh * e, z + ch * e) - h) / e;
    return Math.abs(a) > 1.6 ? clamp((h - this.H(x - sh * e, z - ch * e)) / e, -1.2, 1.2) : a;
  }
  step() {
    if (this.done) return;
    const dt = DT, s = this.st, g = this.g;
    this.t += dt;
    this.steer += clamp(this.input - this.steer, -5 * dt, 5 * dt);

    if (this.nova > 0) return this.crunch();

    // Steering turns the car, and it keeps the new direction when released (aim).
    // Bumps and side slopes knock it off that line for a moment (slip), then it settles back.
    const auth = this.air && this.chute !== 'open' ? s.airSteer : 1;
    const rate = clamp(2.6 * s.grip, 0.8, 4) * auth;
    const before = this.head;
    this.aim = clamp(this.aim + this.steer * TURN * rate * dt, -MAX_TURN, MAX_TURN);
    this.slip -= this.slip * Math.min(1, rate * dt);
    this.head = this.aim + this.slip;
    const turn = Math.abs(this.head - before) / dt;

    const sh = Math.sin(this.head), ch = Math.cos(this.head);
    const boost = (this.burn > 0 ? s.rocketAcc : 0) + (this.chili > 0 ? BOOST.chiliAcc : 0);
    if (this.burn > 0) this.burn -= dt;
    if (this.chili > 0) this.chili -= dt;
    if (this.star > 0) this.star -= dt;

    if (!this.air) {
      const h0 = this.H(this.x, this.z);
      const sl = this.slopeAt(this.x, this.z, sh, ch, h0);
      const cr = clamp((this.H(this.x + ch * 0.4, this.z - sh * 0.4) - h0) / 0.4, -0.8, 0.8);
      this.slope = sl; this.cross = cr;
      const ca = 1 / Math.sqrt(1 + sl * sl), sa = sl * ca;
      this.road = this.w.T.onRoad(this.x, this.z);
      if (!this.road) this.offTime += dt;
      // Off the road everything drags: worst with a bare car, half as bad with a finished one.
      const rough = this.road || this.star > 0 ? 0 : s.offRoad * this.v;
      this.v += (-g * sa - s.roll * (this.road ? 1 : 1.5) * g * ca - rough - (this.v < 5 ? 0.9 * (1 - this.v / 5) : 0) - s.drag * this.v * this.v - 0.16 * turn * this.v * 0.5 + s.engine + boost) * dt;
      if (this.v < 0) this.v = 0;
      // Side slopes nudge the car downhill.
      this.slip -= clamp((g * cr) / Math.max(this.v, 10), -0.6, 0.6) * 0.5 * dt / s.grip;
      const hv = this.v * ca;
      this.x += sh * hv * dt; this.z += ch * hv * dt;
      const h1 = this.H(this.x, this.z);
      const sl1 = this.slopeAt(this.x, this.z, sh, ch, h1);
      const vy0 = this.v * sa, vy1 = (this.v * sl1) / Math.sqrt(1 + sl1 * sl1);
      const drop = h0 + vy0 * dt - h1 > 0.35;
      this.y = drop ? h0 : h1;
      if (drop || this.v > 9 && (vy1 - vy0) / dt < -g * 1.1) { this.air = true; this.airTime = 0; this.vh = hv; this.vy = vy0; }
    } else {
      this.airTime += dt;
      const sp = Math.hypot(this.vh, this.vy);
      if (this.chute === 'armed' && this.vy < 0 && this.y - this.H(this.x, this.z) > 2) { this.chute = 'open'; this.events.push({ t: 'chute' }); }
      const open = this.chute === 'open';
      this.vh += (boost - s.drag * (open ? 0.3 : 1) * sp * this.vh) * dt;
      this.vy += (-g * (this.vy < 0 ? s.glide : 1) + boost * 0.12) * dt;
      if (open) this.vy = Math.max(this.vy, -BOOST.fall);
      this.x += sh * this.vh * dt; this.z += ch * this.vh * dt; this.y += this.vy * dt;
      const h = this.H(this.x, this.z);
      if (this.y <= h) {
        const sl = this.slopeAt(this.x, this.z, sh, ch, h), ca = 1 / Math.sqrt(1 + sl * sl);
        const vn = Math.max(0, -(this.vy - this.vh * sl) * ca);
        this.v = Math.max(0, (this.vh + this.vy * sl) * ca) * (1 - clamp((vn - 3) * 0.012, 0, 0.25) * (1 - s.tough));
        this.y = h; this.air = false; this.slope = sl; if (open) this.chute = '';
        this.tally.air = Math.max(this.tally.air, this.airTime); if (this.airTime > 1) this.tally.jumps++;
        if (this.airTime > 0.25) this.events.push({ t: 'land', p: vn, air: this.airTime });
      }
    }
    if (Math.abs(this.x) > HALF_W) {
      this.x = Math.sign(this.x) * HALF_W; this.head = this.aim = -Math.sign(this.x) * 0.15; this.slip = 0;
      if (this.air) this.vh *= 0.97; else this.v *= 0.97;
    }
    const water = this.w.T.waterAt(this.x, this.z);
    if (this.y < water && this.star > 0) { // a superstar skips like a stone
      if (!this.air) { this.vh = this.v; this.air = true; this.airTime = 0; }
      this.y = water; this.vy = 0.55 * this.g; this.events.push({ t: 'skip' });
    }
    if (this.y < water) { this.v = this.vh = 0; this.events.push({ t: 'splash' }); this.end('water'); return; }
    this.top = Math.max(this.top, this.speed);
    this.tricks();
    this.collide();
    this.collect();

    if (this.z >= this.w.level.length) { this.finished = true; this.end('finish'); return; }
    if (!this.air && this.v < 1.2 && this.t > 0.5 && this.burn <= 0 && this.chili <= 0) {
      // Out of energy. With a rocket left, hold on the brakes for a moment.
      this.v = Math.min(this.v, 0.4); this.stall += dt;
      if (this.stall > (this.rockets > 0 || this.spare ? 3.5 : 0.35)) this.end('stop');
    } else this.stall = 0;
  }

  tricks() {
    const { T, pads = [], ghosts = [] } = this.w, R = T.rivers || [];
    while (this.tally.cross < R.length && this.z > R[this.tally.cross].z + R[this.tally.cross].hw + 3) this.tally.cross++;
    while (this.pi < pads.length && pads[this.pi].z < this.z - 4) this.pi++;
    const p = pads[this.pi], P = p && PADS[p.kind];
    if (p && !this.air && !(this.nova > 0) && (p.x - this.x) ** 2 + (p.z - this.z) ** 2 < (P.r + 0.8) ** 2) {
      this.pi++; this.tally.pads++; this.stall = 0; this.events.push({ t: 'pad', k: p.kind, o: p });
      if (P.up) { this.vh = this.v; this.vy = Math.sqrt(2 * this.g * P.up); this.air = true; this.airTime = 0; } else this.v = Math.max(this.v, Math.min(P.top, this.v + P.push));
    }
    while (this.gi < ghosts.length && ghosts[this.gi].z < this.z - 3) { if (!this.gHit.has(this.gi)) this.tally.ghosts++; this.gi++; }
    const g = ghosts[this.gi], gx = g && ghostX(g, this.t);
    if (g && !this.gHit.has(this.gi) && (gx - this.x) ** 2 + (g.z - this.z) ** 2 < (g.r + 0.9) ** 2 && this.y < this.H(gx, g.z) + g.h) {
      this.gHit.add(this.gi); if (!(this.star > 0)) this.scale(1 - 0.22 * (1 - 0.5 * this.st.tough)); this.events.push({ t: 'boo', i: this.gi, x: gx, z: g.z, star: this.star > 0 });
    }
  }
  scale(f) { if (this.air) this.vh *= f; else this.v *= f; }

  collide() {
    const O = this.w.obs, R = this.nova > 0 ? 3 : 1.0;
    while (this.oi < O.length && O[this.oi].z < this.z - 8) this.oi++;
    for (let i = this.oi; i < O.length && O[i].z < this.z + 8; i++) {
      if (this.hit[i]) continue;
      const o = O[i], dx = this.x - o.x, dz = this.z - o.z, rr = o.r + R, d2 = dx * dx + dz * dz;
      if (d2 > rr * rr || this.y > o.y + o.h) continue;
      const tough = this.st.tough, sp = this.speed;
      if (this.star > 0) { this.hit[i] = 1; this.tally.smash++; this.events.push({ t: 'smash', i, o, p: sp, star: true }); continue; }
      if (SOFT[o.kind]) {
        this.hit[i] = 1; this.tally.smash++; this.scale(1 - SOFT[o.kind] * (1 - tough));
        this.events.push({ t: 'smash', i, o, p: sp }); continue;
      }
      const d = Math.sqrt(d2) || 0.01, nx = dx / d, nz = dz / d;
      const headOn = Math.max(0, -(nx * Math.sin(this.head) + nz * Math.cos(this.head)));
      if (o.kind === 'house' && headOn > 0.78 && sp > 9) {
        if (this.saves > 0) { this.saves--; this.hit[i] = 1; this.scale(0.75); this.events.push({ t: 'saved', i, o, p: sp }); continue; }
        this.v = 0; this.vh = 0; this.events.push({ t: 'crash', o, p: sp }); this.end('wreck'); return;
      }
      this.scale(1 - (headOn > 0.85 ? 0.6 : 0.42 * headOn) * (1 - 0.6 * tough));
      const side = nx >= 0 ? 1 : -1;
      this.head = clamp(this.head + side * (0.15 + 0.35 * headOn), -0.8, 0.8); this.slip = this.head - this.aim;
      this.x = o.x + side * Math.sqrt(Math.max(0, rr * rr - dz * dz)) + side * 0.05;
      this.hit[i] = 1;
      this.events.push({ t: 'bump', i, o, p: sp * headOn });
    }
  }
  collect() {
    const C = this.w.coins, pull = this.st.magnet + (this.nova > 0 ? BOOST.novaPull : 0), reach = 2.1 + pull;
    while (this.ci < C.length && C[this.ci].z < this.z - 9) this.ci++;
    for (let i = this.ci; i < C.length && C[i].z < this.z + 9; i++) {
      if (this.taken[i]) continue;
      const c = C[i];
      if ((c.x - this.x) ** 2 + (c.z - this.z) ** 2 < reach * reach && Math.abs(c.y - 1 - this.y) < 3 + pull) {
        this.taken[i] = 1; this.coins++; this.events.push({ t: 'coin', i, n: this.coins });
      }
    }
    for (const q of this.w.gems) {
      if (this.gemsTaken.has(q.id) || Math.abs(q.z - this.z) > 4) continue;
      if ((q.x - this.x) ** 2 + (q.z - this.z) ** 2 < 7 && Math.abs(q.y - this.y) < 4) {
        this.gemsTaken.add(q.id); this.newGems.push(q.id); this.events.push({ t: 'gem', id: q.id });
      }
    }
  }
}
const SOFT = { bush: 0.07, crate: 0.1, fence: 0.08 };
