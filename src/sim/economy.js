import { PACKS, POWERUPS, COST, PAY, GEMS, LEVELS, META, MAX_LV, MAX_MONEY_LV, TIER } from './config.js';

import { finishRun } from './missions.js';

export { newSave } from './save.js';
export const cur = (s) => s.lv[s.level];
export const levelOf = (s, kind) => (kind === 'money' ? s.money : cur(s)[kind]);
export const maxOf = (kind) => (kind === 'money' ? MAX_MONEY_LV : MAX_LV);

export function cost(s, kind) {
  const n = levelOf(s, kind);
  if (n >= maxOf(kind)) return Infinity;
  const c = COST[kind];
  // Money upgrades follow you between levels, so their price ignores the level.
  return nice(c.base * Math.pow(c.growth, n) * (kind === 'money' ? 1 : LEVELS[s.level].costMul));
}
const nice = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / p) * p; };

export function buy(s, kind) {
  const c = cost(s, kind);
  if (s.cash < c) return false;
  s.cash -= c;
  if (kind === 'money') s.money++; else cur(s)[kind]++;
  return true;
}
export const moneyMult = (n) => (1 + PAY.moneyStep * n) * Math.pow(PAY.moneyTier, Math.floor(n / TIER));

export const metaCost = (s, m) => m.cost + (m.step || 0) * (+s.meta[m.id] || 0);
export const metaState = (s, m) => s.meta[m.id] && !m.step ? 'owned' : m.needs && !s.meta[m.needs] ? 'locked' : s.gems >= metaCost(s, m) ? 'ready' : 'poor';
export function buyMeta(s, id) {
  const m = META.find((q) => q.id === id);
  if (metaState(s, m) !== 'ready') return false;
  s.gems -= metaCost(s, m); s.meta[id] = m.step ? (+s.meta[id] || 0) + 1 : 1; return true;
}
export function gemPrice(s) {
  const v = Math.max(PACKS.floor, PACKS.share * Math.max(...s.lv.map((r) => r.best))) * PAY.perMeter * moneyMult(s.money), p = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1));
  return Math.ceil(v / p - 1e-9) * p;
}
export function buyGems(s, n) {
  const c = gemPrice(s) * n;
  if (!PACKS.sizes.includes(n) || s.cash < c) return false;
  s.cash -= c; s.gems += n; return true;
}
export function buyItem(s, id) {
  const p = POWERUPS.find((q) => q.id === id);
  if (!p || s.gems < p.cost) return false;
  s.gems -= p.cost; s.items[id] = (s.items[id] || 0) + 1; return true;
}
// Spend one power-up on this run.
export function useItem(s, run, id) { if (!(s.items[id] > 0) || !run.use(id)) return false; s.items[id]--; return true; }

// Pay out a finished run and update the save.
export function settle(s, run, rnd = Math.random) {
  const L = LEVELS[s.level], r = cur(s), mult = moneyMult(s.money), d = Math.floor(run.dist);
  const out = {
    dist: d, mult, old: r.best, isRecord: d > r.best,
    distance: Math.round(d * PAY.perMeter * mult),
    coins: Math.round(run.coins * PAY.coin * mult), coinCount: run.coins,
    record: Math.round(Math.max(0, d - r.best) * PAY.record * (s.meta.fever ? 2 : 1) * mult),
    finish: run.finished ? Math.round(PAY.finish * mult) : 0,
    gems: run.newGems.length, firstFinish: run.finished && !r.done,
  };
  const paid = Math.max(d, r.best); // what the lucky flag pays for
  const marks = Math.floor((d / L.length) * GEMS.milestones + 1e-6);
  out.gemWhy = [];
  if (run.newGems.length) out.gemWhy.push(`${run.newGems.length} found on the road`);
  if (marks > r.marks) { out.gemWhy.unshift(`reached ${Math.ceil((marks / GEMS.milestones) * L.length).toLocaleString('en-US')} m`); out.gems += marks - r.marks; r.marks = marks; }
  if (run.finished) { out.gems += out.firstFinish ? GEMS.finish : GEMS.again; out.gemWhy.push('finished'); }
  if (run.flag) { out.gems++; out.gemWhy.push('lucky flag'); }
  if (run.chute === 'armed') s.items.chute = (s.items.chute || 0) + 1; // it never opened, so it comes back
  r.gems.push(...run.newGems);
  if (run.finished) r.done = true;
  r.best = Math.max(r.best, d); r.runs++; s.runs++;
  out.nextGem = gemAt(s);
  out.total = out.distance + out.coins + out.record + out.finish;
  out.flag = run.flag ? out.total + 2 * (Math.round(paid * PAY.perMeter * mult) - out.distance) : 0;
  out.total += out.flag;
  s.cash += out.total; s.gems += out.gems;
  out.won = run.tally ? finishRun(s, run, rnd) : [];
  return out;
}
// Distance of the next gem on this level, or 0 when all of them are claimed.
export const gemAt = (s, n = cur(s).marks + 1) => (n > GEMS.milestones ? 0 : Math.ceil((n / GEMS.milestones) * LEVELS[s.level].length));
export const isOpen = (s, i) => i === 0 || s.lv[i - 1].done || s.lv[i].open || s.lv[i].done;
export function travel(s, i) {
  if (!isOpen(s, i) || !LEVELS[i]) return false;
  s.level = i; s.levelId = LEVELS[i].id;
  const r = s.lv[i];
  if (!r.open) { r.open = true; if (s.meta.head && i > 0) { r.sling = Math.max(r.sling, 5); r.car = Math.max(r.car, 5); } }
  return true;
}
