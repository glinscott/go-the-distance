import { makeRng, noise2, clamp, smooth, lerp } from './rng.js';

export const HALF_W = 52;     // driveable half width
export const START_H = 9;     // the slingshot sits on a hill
export const ROAD_W = 5.5;    // road half width
export const RAMP_W = 4.2;
export const LOG_W = 2.6;     // half width of the narrow side bridge

export function makeTerrain(level) {
  const rnd = makeRng(level.seed * 7919);
  const p1 = rnd() * 6.28, p2 = rnd() * 6.28, p3 = rnd() * 6.28, p4 = rnd() * 6.28;
  const L = level.length;
  const wave = (z) => (14 * Math.sin(z * 0.0095 + p3) + 6 * Math.sin(z * 0.021 + p4)) * smooth(40, 200, z) * (1 - smooth(L - 160, L - 30, z));
  // The road runs straight at every crossing, so bridges and ramps line up.
  const roadX = (z) => {
    for (const r of level.rivers) {
      const c = L * r.at, d = Math.abs(z - c);
      if (d < r.w / 2 + 95) return lerp(wave(c), wave(z), smooth(r.w / 2 + 26, r.w / 2 + 95, d));
    }
    return wave(z);
  };
  // Four big ridges. The road takes the pass through each one; going over the top costs more.
  const gates = level.gateH.map((h, i) => { const z = L * (0.2 + i * 0.21); return { z, h, w: 34 + h * 1.5, gap: roadX(z), gapW: 13 }; });

  function rolling(x, z) {
    const start = smooth(25, 150, z), end = 1 - smooth(L - 60, L + 10, z);
    const grow = (0.7 + 0.6 * clamp(z / L, 0, 1)) * start * end;
    let h = level.amp * grow * (0.6 * Math.sin(z * 0.043 + p1) + 0.4 * Math.sin(z * 0.079 + p2 + x * 0.012));
    h += level.lat * start * end * noise2(x / 34, z / 75, level.seed) + START_H * (1 - smooth(18, 130, z));
    for (const g of gates) {
      const d = (z - g.z) / g.w;
      if (d > 3 || d < -3) continue;
      const q = (x - g.gap) / g.gapW;
      h += g.h * Math.exp(-d * d) * (1 - 0.5 * Math.exp(-q * q));
    }
    return h;
  }
  // The road is level from side to side and blends into the hills.
  function graded(x, z) {
    const rx = roadX(z), d = Math.abs(x - rx);
    if (d <= ROAD_W + 3) return rolling(rx, z);
    if (d >= ROAD_W + 14) return rolling(x, z);
    return lerp(rolling(rx, z), rolling(x, z), smooth(ROAD_W + 3, ROAD_W + 14, d));
  }
  const rivers = level.rivers.map((r) => {
    const z = L * r.at, x = roadX(z), bank = rolling(x, z), hw = r.w / 2;
    const side = x > 0 ? -1 : 1;
    return { ...r, z, x, hw, bank, water: bank - 1.3, bend: rnd() * 6.28, log: r.ramp ? { x: x + side * 24 } : null };
  });
  const midZ = (r, x) => r.z + 7 * (Math.sin((x - r.x) * 0.045 + r.bend) - Math.sin(r.bend)) * smooth(7, 30, Math.abs(x - r.x));
  const riverNear = (z) => { for (const r of rivers) if (Math.abs(z - r.z) < r.hw + 60) return r; return null; };

  // Ground only: what the terrain mesh shows.
  function ground(x, z) {
    let h = graded(x, z), edge = 0;
    const e = Math.abs(x) - 40;
    if (e > 0) edge = e < 40 ? 0.014 * e * e : 22.4 + (e - 40) * 0.5;
    const r = riverNear(z);
    if (r) {
      const d = Math.abs(z - midZ(r, x)), t = 1 - smooth(r.hw + 4, r.hw + 44, d);
      h = lerp(h, r.bank, t); edge *= 1 - 0.88 * t;
      h -= 4 * (1 - smooth(r.hw - 3, r.hw + 1.5, d));
    }
    return h + edge;
  }
  const ramps = [];
  for (const r of rivers) if (r.ramp) ramps.push({ x: r.x, z0: r.z - r.hw - 19, len: 17, h: 3, river: r });
  // Bonus jumps beside the road.
  for (const f of level.jumps) { const z = L * f; ramps.push({ x: roadX(z) + (rnd() < 0.5 ? -1 : 1) * 14, z0: z, len: 15, h: 2.8 }); }

  // What the car drives on: ground, bridge decks and ramps.
  function height(x, z) {
    const r = riverNear(z);
    if (r) {
      if (!r.ramp && Math.abs(x - r.x) < ROAD_W + 0.6 && Math.abs(z - r.z) < r.hw + 5) return Math.max(r.bank, ground(x, z));
      if (r.log && Math.abs(x - r.log.x) < LOG_W && Math.abs(z - midZ(r, r.log.x)) < r.hw + 5) return Math.max(r.bank, ground(x, z));
    }
    let h = ground(x, z);
    for (const q of ramps) {
      const t = (z - q.z0) / q.len, d = Math.abs(x - q.x);
      if (t > 0 && t < 1 && d < RAMP_W + 1) h += q.h * t * (0.35 + 0.65 * t) * (1 - smooth(RAMP_W, RAMP_W + 1, d));
    }
    return h;
  }
  const waterAt = (x, z) => { const r = riverNear(z); return r && Math.abs(z - midZ(r, x)) < r.hw + 3 ? r.water : -1e9; };
  const onRoad = (x, z) => Math.abs(x - roadX(z)) < ROAD_W + 0.4;
  return { height, ground, gates, level, roadX, rivers, ramps, riverNear, midZ, waterAt, onRoad };
}
