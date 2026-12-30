// npm run kid: an eight-year-old plays the whole game. Reports real play time, not just driving, and where it could get boring.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { LEVELS, TIER } from '../src/sim/config.js';
import { makeWorld } from '../src/sim/world.js';
import { newSave, travel, cur } from '../src/sim/economy.js';
import { playRun, kidShop, makeRng } from '../src/sim/bot.js';

// Seconds a child spends away from the road, per run: aiming, watching the finish and the pay-out, reading the garage; then per thing bought.
export const AWAY = { run: 16, buy: 3, level: 25, film: 15 };
const CAP = 250, KIDS = 24;
function life(seed) {
  const s = newSave(), rnd = makeRng(seed * 7717), out = [];
  for (let i = 0; i < LEVELS.length; i++) {
    if (!travel(s, i)) break;
    const w = makeWorld(LEVELS[i]), q = { n: 0, drive: 0, all: AWAY.level, dry: 0, water: 0, wreck: 0, stop: 0, used: 0, quick: 0, won: 0, nova: 0 }; let dry = 0;
    while (!s.lv[i].done && q.n < CAP) {
      const look = () => [Math.floor(s.money / TIER), Math.floor(cur(s).sling / TIER), Math.floor(cur(s).car / TIER), Object.values(s.meta).join()].join('|'), was = look();
      const n = kidShop(s, rnd), fresh = look() !== was, { run, pay } = playRun(s, w, 'kid', rnd);
      q.n++; q.drive += run.t; q.all += run.t + AWAY.run + n * AWAY.buy + (run.used.nova ? AWAY.film : 0); q.nova += run.used.nova || 0; q[{ stop: 'stop', water: 'water', wreck: 'wreck' }[run.why]]++; q.used += Object.keys(run.used).length; q.quick += run.t < 10; q.won += pay.won.filter((m) => !m.chest).length;
      dry = pay.isRecord || pay.gems || pay.won.length || fresh ? 0 : dry + 1; q.dry = Math.max(q.dry, dry); // runs in a row with no record, no gem, no mission and nothing new
    }
    q.done = s.lv[i].done; q.money = s.money; q.car = cur(s).car; q.sling = cur(s).sling; out.push(q);
    if (!q.done) break;
  }
  return out;
}
if (!isMainThread) parentPort.postMessage(workerData.map(life));
else {
  const T = Math.max(1, availableParallelism() - 2), seeds = [...Array(KIDS)].map((_, i) => i + 1);
  const all = (await Promise.all([...Array(T)].map((_, t) => new Promise((ok, bad) => new Worker(fileURLToPath(import.meta.url), { workerData: seeds.filter((s) => s % T === t) }).on('message', ok).on('error', bad))))).flat();
  const med = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1], pad = (v, n) => String(v).padStart(n), hm = (m) => `${Math.floor(m / 60)}h ${pad(Math.round(m % 60), 2)}m`;
  console.log(`${KIDS} eight-year-olds, middle result\nlevel      runs (min-max)   play time   driving  tiny runs  water  wrecks  dull streak  power-ups/run  missions/run  sling car money  finished`);
  LEVELS.forEach((l, i) => {
    const r = all.map((g) => g[i]).filter(Boolean), m = (k) => med(r.map((q) => q[k])); if (!r.length) return console.log(l.id.padEnd(10) + ' never reached');
    console.log(l.id.padEnd(10) + pad(`${m('n')} (${Math.min(...r.map((q) => q.n))}-${Math.max(...r.map((q) => q.n))})`, 15) + pad(hm(m('all') / 60), 12) + pad(hm(m('drive') / 60), 10) + pad(m('quick'), 11) + pad(m('water'), 7) + pad(m('wreck'), 8) + pad(m('dry'), 13) + pad((r.reduce((a, q) => a + q.used / q.n, 0) / r.length).toFixed(1), 15) + pad((r.reduce((a, q) => a + q.won / q.n, 0) / r.length).toFixed(2), 14) + pad(m('sling'), 7) + pad(m('car'), 4) + pad(m('money'), 6) + pad(`${r.filter((q) => q.done).length}/${KIDS}`, 10));
  });
  const tot = all.map((g) => g.reduce((a, q) => a + q.all, 0) / 60);
  console.log(`\nWhole game: ${hm(med(tot))} (${hm(Math.min(...tot))} to ${hm(Math.max(...tot))}), ${med(all.map((g) => g.reduce((a, q) => a + q.n, 0)))} runs`);
  console.log('Each child: ' + tot.map((t) => t / 60).sort((a, b) => a - b).map((t) => t.toFixed(1)).join('  ') + ' hours');
  console.log(`Big Crunches: ${med(all.map((g) => g.reduce((a, q) => a + q.nova, 0)))} in a whole game`);
  const end = {}; for (const g of all) g.forEach((q) => { end.water = (end.water || 0) + q.water; end.n = (end.n || 0) + q.n; end.wreck = (end.wreck || 0) + q.wreck; }); console.log(`Runs that end in water: ${Math.round((end.water / end.n) * 100)}%, in a wreck: ${Math.round((end.wreck / end.n) * 100)}%`);
}
