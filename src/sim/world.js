import { makeRng, noise2 } from './rng.js';
import { makeTerrain, HALF_W, ROAD_W } from './terrain.js';

// r: hit radius, h: height you must clear to jump it
export const KINDS = {
  tree: { r: 0.7, h: 6 },
  rock: { r: 1.4, h: 1.7 },
  house: { r: 3.5, h: 5, wreck: true },
  bush: { r: 1.2, h: 1.0, soft: 0.07 },
  crate: { r: 1.0, h: 1.3, soft: 0.1 },
  fence: { r: 1.6, h: 1.1, soft: 0.08 },
};

// Where a ghost is, t seconds into the run.
export const ghostX = (g, t) => g.x + g.amp * Math.sin(t * g.w + g.ph);

export function makeWorld(level) {
  const T = makeTerrain(level), rnd = makeRng(level.seed * 104729), L = level.length, G = T.ground;
  const coins = [], gems = [], obs = [], scenery = [], tufts = [];
  const wet = (z, pad = 12) => { const r = T.riverNear(z); return !!r && Math.abs(z - r.z) < r.hw + pad; };

  // Two thirds of the coins weave down the road. The rest tempt you off it.
  for (let z = 90; z < L - 60; z += 55 + rnd() * 45) {
    const road = rnd() < 0.66, off = road ? (rnd() * 2 - 1) * 3 : (rnd() < 0.5 ? -1 : 1) * (13 + rnd() * 16);
    const bend = (rnd() * 2 - 1) * (road ? 3 : 8), n = 5 + Math.floor(rnd() * 4);
    for (let i = 0; i < n; i++) {
      const cz = z + i * 5, cx = T.roadX(cz) + off + bend * Math.sin((i / n) * 3.14);
      if (Math.abs(cx) > HALF_W - 5 || wet(cz, road ? 3 : 8)) continue;
      coins.push({ x: cx, z: cz, y: T.height(cx, cz) + 1.1 });
    }
  }
  // An arc of coins in the air past every ramp.
  for (const q of T.ramps) for (let i = 0; i < 6; i++) { const z = q.z0 + q.len + 2 + i * 4, t = i / 5; coins.push({ x: q.x, z, y: T.height(q.x, q.z0 + q.len - 0.1) + 1.4 + 3.2 * t * (1 - t) * 1.6 - 1.4 * t, air: true }); }
  // Three gems, away from the road.
  for (let i = 0; i < 3; i++) {
    const z = L * (0.16 + 0.29 * i) + rnd() * 50, side = T.roadX(z) > 0 ? -1 : 1, x = side * (30 + rnd() * 10);
    gems.push({ x, z, y: G(x, z) + 1.5, id: i });
  }

  const cell = 12, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  const near = (x, z, d) => {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++)
      for (const o of grid.get(cx + i + ',' + (cz + j)) || []) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (d + o.d) ** 2) return true;
    return false;
  };
  const mark = (x, z, d) => { const k = key(x, z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push({ x, z, d }); };
  for (const c of coins) mark(c.x, c.z, 1.2);
  for (const c of gems) mark(c.x, c.z, 3);
  for (const q of T.ramps) for (let z = q.z0 - 30; z < q.z0 + q.len + 45; z += 5) mark(q.x, z, 4.5);

  // Pads sit on the road, clear of crossings. Ghosts drift from one side of it to the other and back.
  const pads = [], ghosts = [], rnd2 = makeRng(level.seed * 7001), calm = (z, d) => !wet(z, d) && !T.ramps.some((q) => z > q.z0 - 35 && z < q.z0 + q.len + 45 && Math.abs(q.x - T.roadX(z)) < 9);
  if (level.pads) for (let z = 130; z < L - 120; z += level.pads.every * (0.7 + rnd2() * 0.6)) { if (!calm(z, 45)) continue; const x = T.roadX(z) + (rnd2() * 2 - 1) * 2.6; pads.push({ kind: level.pads.kind, x, z, y: T.height(x, z) }); mark(x, z, 4); }
  for (let i = 0; i < (level.ghosts || 0); i++) { const z = 200 + ((L - 320) * (i + rnd2() * 0.7)) / level.ghosts; if (calm(z, 14)) ghosts.push({ kind: 'ghost', x: T.roadX(z), z, amp: 7 + rnd2() * 6, w: 0.7 + rnd2() * 0.6, ph: rnd2() * 6.28, r: 1.2, h: 3 }); }

  const add = (kind, x, z, rot = rnd() * 6.28, s = 1, pad = 1.2) => {
    const k = KINDS[kind];
    if (wet(z) || near(x, z, k.r * s + pad)) return;
    mark(x, z, k.r * s);
    obs.push({ kind, x, z, y: G(x, z), r: k.r * s, h: k.h * s, s, rot, v: rnd() });
  };

  // Villages: the road runs between the houses.
  for (const f of [0.3, 0.5, 0.71, 0.92]) for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const z = L * f + i * 16 + rnd() * 4, x = T.roadX(z) + side * (ROAD_W + 7 + rnd() * 3);
    add('house', x, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.9 + rnd() * 0.25);
  }
  // Runs of fence along the road edge, broken by gaps so you can still leave it.
  for (let z = 170; z < L - 90; z += 70 + rnd() * 110) {
    const side = rnd() < 0.5 ? -1 : 1, n = 3 + Math.floor(rnd() * 5);
    for (let i = 0; i < n; i++) { const fz = z + i * 3.4, a = Math.atan((T.roadX(fz + 1) - T.roadX(fz - 1)) / 2); add('fence', T.roadX(fz) + side * (ROAD_W + 1.6), fz, a + Math.PI / 2, 1, -1.9); }
  }
  // Things left in one lane. More of them the farther you get.
  for (let z = 260; z < L - 100; z += (150 + rnd() * 130) * level.hazard * (1.25 - 0.5 * (z / L))) {
    const lane = (rnd() < 0.5 ? -1 : 1) * (1.8 + rnd() * 1.9), t = rnd();
    add(t < 0.45 ? 'fence' : t < 0.8 ? 'crate' : 'rock', T.roadX(z) + lane, z, t < 0.45 ? 0 : undefined, t < 0.45 ? 1 : 0.85, 0.3);
  }
  const count = Math.floor((L - 120) * HALF_W * 2 * level.dens);
  for (let i = 0; i < count; i++) {
    const z = 100 + rnd() * (L - 170), x = (rnd() * 2 - 1) * HALF_W;
    if (rnd() > 0.55 + 0.45 * (z / L) || Math.abs(x - T.roadX(z)) < ROAD_W + 3.5) continue;
    // Woods grow in the low ground; ridges stay clearer.
    if (noise2(x / 34, z / 75, level.seed) > 0.15 && rnd() < 0.6) continue;
    const t = rnd();
    const kind = t < 0.52 ? 'tree' : t < 0.68 ? 'rock' : t < 0.84 ? 'bush' : t < 0.92 ? 'crate' : t < 0.97 ? 'fence' : 'house';
    add(kind, x, z, kind === 'fence' ? (rnd() - 0.5) * 0.8 : undefined, kind === 'house' ? 1 : 0.8 + rnd() * 0.5);
  }
  // Decoration outside the driveable strip.
  for (let z = -60; z < L + 400; z += 5) for (const side of [-1, 1]) {
    if (rnd() < 0.35 || wet(z, 16)) continue;
    const x = side * (HALF_W + 7 + Math.pow(rnd(), 1.4) * 55);
    scenery.push({ kind: rnd() < 0.8 ? 'tree' : 'rock', x, z: z + rnd() * 5, y: G(x, z), s: 1 + rnd() * 1.1, rot: rnd() * 6.28, v: rnd() });
  }
  for (let i = 0; i < L * 1.8; i++) {
    const x = (rnd() * 2 - 1) * (HALF_W + 4), z = -30 + rnd() * (L + 250);
    if (Math.abs(x - T.roadX(z)) < ROAD_W + 0.8 || wet(z, 3)) continue;
    tufts.push({ kind: 'tuft', x, z, y: G(x, z), s: 0.8 + rnd(), rot: rnd() * 6.28, v: rnd() });
  }
  const byZ = (a, b) => a.z - b.z;
  for (const a of [obs, coins, gems, scenery, tufts]) a.sort(byZ);
  return { level, T, coins, gems, obs, scenery, tufts, pads, ghosts };
}
