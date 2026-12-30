// Three missions at a time. Each asks for a little less or a little more than this player's own best in this
// world, so they stay doable at any skill, and one that sits unfinished for a while swaps itself out.
import { POWERUPS, LEVELS } from './config.js';
import { gemPrice } from './economy.js';

const km = (n) => n.toLocaleString('en-US');
// get: the score from one run. all: adds up over runs. from: the first target. step: targets are multiples of this.
export const MISSIONS = {
  coins: { text: (n) => `Collect ${n} coins in one run`, get: (r) => r.coins, from: 8, step: 1 },
  smash: { text: (n) => `Smash ${n} crates, bushes or fences in one run`, get: (r) => r.tally.smash, from: 2, step: 1 },
  jumps: { text: (n) => (n > 1 ? `Do ${n} big jumps in one run` : 'Do a big jump'), get: (r) => r.tally.jumps, from: 1, step: 1 },
  air: { text: (n) => `Stay in the air for ${n} seconds`, get: (r) => r.tally.air, from: 1.5, step: 0.5 },
  speed: { text: (n) => `Go ${n} km/h`, get: (r) => r.top * 3.6, from: 80, step: 10 },
  dist: { text: (n) => `Drive ${km(n)} m in one run`, get: (r) => r.dist, from: 150, step: 50, max: (L) => L.length },
  cross: { text: (n) => (n > 1 ? `Cross ${n} rivers in one run` : 'Cross a river'), get: (r) => r.tally.cross, from: 1, step: 1, max: (L) => L.rivers.length },
  allCoins: { text: (n) => `Collect ${km(n)} coins`, get: (r) => r.coins, all: 'coins', runs: 4, from: 40, step: 10 },
  allSmash: { text: (n) => `Smash ${n} things`, get: (r) => r.tally.smash, all: 'smash', runs: 4, from: 10, step: 5 },
  jelly: { text: (n) => (n > 1 ? `Bounce on ${n} jellies in one run` : 'Bounce on a jelly'), get: (r) => r.tally.pads, from: 1, step: 1, only: 'jelly' },
  geyser: { text: (n) => (n > 1 ? `Ride ${n} geysers in one run` : 'Ride a geyser'), get: (r) => r.tally.pads, from: 1, step: 1, only: 'geyser' },
  boost: { text: (n) => (n > 1 ? `Hit ${n} speed strips in one run` : 'Hit a speed strip'), get: (r) => r.tally.pads, from: 1, step: 1, only: 'boost' },
  ghosts: { text: (n) => `Get past ${n} ghosts in one run`, get: (r) => r.tally.ghosts, from: 2, step: 1, only: 'ghost' },
  use: { text: (n, id) => `Use a ${POWERUPS.find((p) => p.id === id)?.name.toLowerCase()}`, get: (r, m) => (r.used[m.id] ? 1 : 0) },
};
export const CHEST = { every: 5, gems: 3, ultimate: 0.15 };
export const missionCash = (s) => gemPrice(s); // a cash prize is worth one gem
export const missionText = (m) => MISSIONS[m.k].text(m.n, m.id);
// Which power-up a prize holds. The ultimate only ever comes out of a treasure chest, and not often.
const PLAIN = POWERUPS.filter((p) => !p.ultimate), ULT = POWERUPS.filter((p) => p.ultimate), any = (l, rnd) => l[Math.floor(rnd() * l.length)].id;
export const newMissions = () => ({ list: [], done: 0, at: '' });

const trick = (L) => L.pads?.kind || (L.ghosts ? 'ghost' : '');
function make(s, rnd) {
  const L = LEVELS[s.level], top = s.lv[s.level].tops || {}, have = s.missions.list.map((m) => m.k);
  const owned = PLAIN.filter((p) => s.items[p.id] > 0);
  const can = Object.keys(MISSIONS).filter((k) => !have.includes(k) && (!MISSIONS[k].only || MISSIONS[k].only === trick(L)) && (k !== 'use' || owned.length));
  const own = can.filter((k) => MISSIONS[k].only), k = own.length && rnd() < 0.5 ? own[0] : can[Math.floor(rnd() * can.length)], M = MISSIONS[k];
  // Prizes: mostly gems, sometimes a power-up to try.
  const luck = rnd(), prize = luck < 0.35 ? { item: any(PLAIN, rnd) } : luck < 0.65 ? { cash: true } : { gems: 1 };
  if (k === 'use') { const id = any(owned, rnd); return { k, id, n: 1, p: 0, age: 0, item: id, count: 2 }; }
  const best = (top[M.all || k] || 0) * (M.runs || 1), goal = Math.max(M.from, best * (0.8 + rnd() * 0.35));
  const n = Math.min(M.max ? M.max(L) : Infinity, Math.max(M.from, Math.round(goal / M.step) * M.step));
  return { k, n, p: 0, age: 0, ...prize };
}
// Call before showing them: fills empty places, and starts fresh ones on arriving in another world.
export function deal(s, rnd = Math.random) {
  const q = (s.missions ||= newMissions()), here = LEVELS[s.level].id;
  q.list = (Array.isArray(q.list) ? q.list : []).filter((m) => m && MISSIONS[m.k] && m.n > 0 && (q.at === here || MISSIONS[m.k].all || m.k === 'use')); q.at = here;
  while (q.list.length < 3) q.list.push(make(s, rnd));
  return q.list;
}
export const progress = (m, run) => { const M = MISSIONS[m.k], v = M.get(run, m); return Math.min(m.n, M.all ? m.p + v : v); };
export function give(s, m) {
  if (m.gems) s.gems += m.gems;
  if (m.cash) { m.cash = missionCash(s); s.cash += m.cash; }
  if (m.item) s.items[m.item] = (s.items[m.item] || 0) + (m.count || 1);
}
// After a run: pays finished missions and deals new ones. Returns what was won.
export function finishRun(s, run, rnd = Math.random) {
  const won = [], q = s.missions || newMissions(); s.missions = q; deal(s, rnd);
  for (const m of [...q.list]) {
    const p = progress(m, run);
    if (p >= m.n) { won.push(m); give(s, m); q.done++; q.list.splice(q.list.indexOf(m), 1); if (q.done % CHEST.every === 0) { const c = { chest: true, gems: CHEST.gems, item: any(rnd() < CHEST.ultimate ? ULT : PLAIN, rnd) }; won.push(c); give(s, c); } continue; }
    if (MISSIONS[m.k].all) m.p = p;
    if (++m.age > 9) q.list.splice(q.list.indexOf(m), 1);
  }
  if (run.used.nova) { deal(s, rnd); return won; } // a Big Crunch is no guide to what this player can usually do
  const r = s.lv[s.level], t = (r.tops ||= {}); for (const [k, M] of Object.entries(MISSIONS)) if (!M.all && k !== 'use' && (!M.only || M.only === trick(LEVELS[s.level]))) t[k] = +Math.max(t[k] || 0, M.get(run)).toFixed(1);
  deal(s, rnd); return won;
}
