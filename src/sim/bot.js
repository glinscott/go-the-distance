import { Run, DT, MAX_TURN } from './run.js';
import { carStats, LEVELS, META } from './config.js';
import { makeRng, clamp } from './rng.js';
import { cur, cost, buy, buyGems, gemPrice, buyMeta, metaState, metaCost, settle } from './economy.js';

// Three kinds of player. react = seconds between decisions, see = seconds of road they read.
export const SKILLS = {
  sloppy: { react: 0.4, see: 0.9, noise: 0.3, road: 0.7, coins: 0.3, climb: 0, power: 0.85 },
  average: { react: 0.25, see: 1.2, noise: 0.18, road: 1, coins: 0.7, climb: 0.5, power: 0.95 },
  skilled: { react: 0.1, see: 1.9, noise: 0.05, road: 1, coins: 1, climb: 1, power: 1 },
};

export function drive(world, stats, skill, rnd, gemsTaken = []) {
  const run = new Run(world, stats, gemsTaken), k = SKILLS[skill];
  run.launch(clamp(k.power + (rnd() - 0.5) * 0.1, 0, 1), (rnd() - 0.5) * 0.1);
  let next = 0, want = 0;
  while (!run.done && run.t < 400) {
    if (run.t >= next) { next = run.t + k.react; want = decide(run, k, rnd) * MAX_TURN; useRocket(run, k, rnd); }
    run.input = clamp((want - run.aim) * 4, -1, 1); // steer until it points the right way, then let go
    run.step(); run.events.length = 0;
  }
  return run;
}
function decide(run, k, rnd) {
  const { obs, coins } = run.w, v = Math.max(8, run.speed), reach = v * k.see;
  let best = -1e9, pick = 0;
  // Pick a way over the next river: bridge, jump, or the narrow side bridge when too slow to jump.
  const T = run.w.T, r = T.rivers.find((q) => q.z + q.hw > run.z && q.z - run.z < Math.max(110, reach * 2));
  let cross = null;
  if (r) { const need = Math.sqrt((r.w * run.g) / 0.62) + 2; cross = r.log && v < need && r.z - run.z > 60 ? r.log.x : r.log && Math.abs(run.x - r.log.x) < 9 ? r.log.x : r.x; }
  for (let i = -4; i <= 4; i++) {
    const st = i / 4, a = st * MAX_TURN, sx = Math.sin(a) * 0.85, cz = Math.cos(a);
    let score = -Math.abs(st) * 0.6 - Math.abs(st - run.aim / MAX_TURN) * 0.4;
    for (let j = run.oi; j < obs.length && obs[j].z < run.z + reach + 4; j++) {
      const o = obs[j], dz = o.z - run.z;
      if (dz < 0 || run.hit[j]) continue;
      const px = run.x + (sx / cz) * dz, miss = Math.abs(px - o.x) - o.r - 1.3;
      if (miss < 0) score -= (o.kind === 'house' ? 30 : o.kind === 'tree' || o.kind === 'rock' ? 12 : 2.5) * (1.3 - dz / (reach + 4));
    }
    for (let j = run.ci; j < coins.length && coins[j].z < run.z + reach; j++) {
      const c = coins[j], dz = c.z - run.z;
      if (dz > 0 && !run.taken[j] && Math.abs(run.x + (sx / cz) * dz - c.x) < 1.8) score += 0.8 * k.coins;
    }
    for (const q of [0.4, 0.8]) { const z = run.z + cz * reach * q, off = Math.abs(run.x + sx * reach * q - T.roadX(z)); if (cross === null || cross === r.x) score -= k.road * (off > 4.6 ? 2.5 + (off - 4.6) * 0.25 : off * 0.08); }
    if (cross !== null) { const dz = r.z - r.hw - run.z, at = run.x + (sx / cz) * Math.max(dz, 8); score -= Math.min(40, Math.abs(at - cross) * 1.6) * (dz < reach ? 2 : 0.7); }
    const ex = run.x + sx * reach, far = Math.abs(ex) - 44;
    if (far > 0) score -= far * 1.5;
    if (k.climb) score -= k.climb * 0.25 * (run.H(ex, run.z + cz * reach) - run.H(run.x, run.z));
    if (score > best) { best = score; pick = st; }
  }
  return clamp(pick + (rnd() - 0.5) * 2 * k.noise, -1, 1);
}
function useRocket(run, k, rnd) {
  if (!run.rockets || run.burn > 0) return;
  const j = run.w.T.ramps.find((q) => q.river && q.z0 + q.len > run.z);
  if (j && j.z0 - run.z < 25 && Math.abs(run.x - j.x) < 4 && run.v < Math.sqrt((j.river.w * run.g) / 0.62) + 2) return void run.fire();
  if (run.stall > 0.3 || (run.slope > 0.06 && run.v < 11 && !run.air) || (k.react > 0.4 && rnd() < 0.01)) run.fire();
}

// Buys like a person: whatever is cheapest, with money upgrades weighted by taste. Saves up for gem
// upgrades it can only buy once before piling onto the endless ones.
// packs: also buy gems with cash once that is the cheapest way forward.
export function shop(s, taste = 1.2, packs = false) {
  let n = 0;
  for (;;) {
    const w = (q) => metaCost(s, q) * (q.step ? 2 : 1), pick = META.filter((q) => ['ready', 'poor'].includes(metaState(s, q))).sort((a, b) => w(a) - w(b))[0], m = pick && metaState(s, pick) === 'ready' ? pick : null;
    if (m) { buyMeta(s, m.id); continue; }
    const c = [['sling', cost(s, 'sling')], ['car', cost(s, 'car')], ['money', cost(s, 'money') * taste]].sort((a, b) => a[1] - b[1])[0];
    if (packs && pick) { const need = metaCost(s, pick) - s.gems, bill = need * gemPrice(s); if (bill < c[1] * 1.5 && s.cash >= bill) { while (s.gems < metaCost(s, pick)) buyGems(s, 1); continue; } }
    if (!isFinite(c[1]) || !buy(s, c[0])) return n;
    n++;
  }
}
export function playRun(s, world, skill, rnd) {
  const r = cur(s), run = drive(world, carStats(r.sling, r.car, s.meta, LEVELS[s.level]), skill, rnd, r.gems);
  return { run, pay: settle(s, run) };
}
export { makeRng, DT };
