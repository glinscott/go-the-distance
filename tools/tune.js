// Plays the whole game with bots and prints how long each level takes.
// npm run bot                 full playthroughs for all three skill levels
// npm run bot -- -v           also print every run of one average player
// npm run bot -- packs        the same, with bots that also buy gems for cash
// npm run bot -- reach        how far the average bot gets at each upgrade level
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { LEVELS, carStats } from '../src/sim/config.js';
import { makeWorld } from '../src/sim/world.js';
import { newSave, travel, moneyMult } from '../src/sim/economy.js';
import { playRun, shop, drive, makeRng, SKILLS } from '../src/sim/bot.js';

const SEEDS = 5, CAP = 100;
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const pad = (v, n) => String(v).padStart(n);

function playGame({ skill, seed, log, packs }) {
  const s = newSave(), rnd = makeRng(seed * 977), out = [], lines = [];
  for (let i = 0; i < LEVELS.length; i++) {
    if (!travel(s, i)) break;
    const world = makeWorld(LEVELS[i]), L = LEVELS[i].length, q = { n: 0, secs: 0, wreck: 0, wet: 0, close: 0 };
    while (!s.lv[i].done && q.n < CAP) {
      shop(s, 1.2, packs);
      const { run, pay } = playRun(s, world, skill, rnd);
      q.n++; q.secs += run.t; q.wreck += run.why === 'wreck'; q.wet += run.why === 'water'; q.close += run.dist / L > 0.8;
      if (q.n === 1) q.first = run.dist / L;
      if (log) lines.push(`${LEVELS[i].id} run ${pad(q.n, 3)}  ${pad(pay.dist, 4)}m ${pad(Math.round((pay.dist / L) * 100), 3)}%  ${pad(Math.round(run.t), 3)}s top ${pad(Math.round(run.top), 3)}  +$${pad(pay.total, 6)}  sling ${pad(s.lv[i].sling, 2)} car ${pad(s.lv[i].car, 2)} money ${pad(s.money, 2)}  gems ${s.gems}  ${run.why}`);
    }
    out.push({ ...q, sling: s.lv[i].sling, car: s.lv[i].car, money: s.money, done: s.lv[i].done });
  }
  return { out, lines };
}
function reach({ i, meta }) {
  const w = makeWorld(LEVELS[i]);
  return [0, 5, 10, 15, 20, 25, 30].map((n) => {
    const d = [], t = [];
    for (let k = 0; k < 7; k++) { const r = drive(w, carStats(n, n, meta, LEVELS[i]), 'average', makeRng(k * 31 + n)); d.push(r.dist / LEVELS[i].length); t.push(r.t); }
    return [Math.min(...d), med(d), Math.max(...d), med(t)];
  });
}

if (!isMainThread) {
  parentPort.on('message', (job) => parentPort.postMessage(job.type === 'reach' ? reach(job) : playGame(job)));
} else {
  const pool = (jobs) => new Promise((ok, bad) => {
    const res = [], size = Math.min(jobs.length, Math.max(1, availableParallelism() - 2)); let next = 0, left = jobs.length;
    for (let w = 0; w < size; w++) {
      const wk = new Worker(fileURLToPath(import.meta.url)); let at;
      const give = () => { if (next < jobs.length) { at = next++; wk.postMessage(jobs[at]); } else wk.terminate(); };
      wk.on('message', (m) => { res[at] = m; if (--left === 0) ok(res); give(); }); wk.on('error', bad); give();
    }
  });
  if (process.argv.includes('reach')) {
    const metas = [0, 0, 1, 2, 3].map((n) => ({ ...(n > 0 && { burn: 1, air: 1 }), ...(n > 1 && { rocket2: 1 }), ...(n > 2 && { rocket3: 1 }) }));
    const res = await pool(LEVELS.map((l, i) => ({ type: 'reach', i, meta: metas[i] })));
    console.log('% of level reached by the average bot (min / median / max, seconds) with slingshot = car = N');
    console.log('N'.padEnd(8) + [0, 5, 10, 15, 20, 25, 30].map((n) => pad(n, 17)).join(''));
    res.forEach((r, i) => console.log(LEVELS[i].id.padEnd(8) + r.map(([a, b, c, t]) => pad(`${Math.round(a * 100)}/${Math.round(b * 100)}/${Math.round(c * 100)} ${Math.round(t)}s`, 17)).join('')));
  } else {
    const verbose = process.argv.includes('-v'), skills = Object.keys(SKILLS).filter((k) => k !== 'kid'), jobs = [];
    for (const skill of skills) for (let seed = 1; seed <= SEEDS; seed++) jobs.push({ skill, seed, packs: process.argv.includes('packs'), log: verbose && skill === 'average' && seed === 1 });
    const res = await pool(jobs);
    res.forEach((r) => r.lines.forEach((l) => console.log(l)));
    for (const skill of skills) {
      const games = res.filter((_, j) => jobs[j].skill === skill).map((r) => r.out);
      console.log(`\n${skill} (median of ${SEEDS})\nlevel     first run  runs (min-max)      driving  past 80%  wrecks  water  sling  car  money (x pay)`);
      LEVELS.forEach((l, i) => {
        const r = games.map((g) => g[i]).filter(Boolean);
        if (!r.length) return console.log(l.id.padEnd(8) + '  never reached');
        const m = (k) => med(r.map((q) => q[k])), runs = r.map((q) => q.n);
        console.log(l.id.padEnd(8) + pad(Math.round(m('first') * 100) + '%', 10) + pad(`${m('n')} (${Math.min(...runs)}-${Math.max(...runs)})`, 17) + pad((m('secs') / 60).toFixed(0) + ' min', 13) + pad(m('close'), 10) + pad(m('wreck'), 8) + pad(m('wet'), 7) + pad(m('sling'), 7) + pad(m('car'), 5) + pad(`${m('money')} (x${moneyMult(m('money')).toFixed(1)})`, 12) + (r.every((q) => q.done) && r.length === SEEDS ? '' : `  finished by ${r.filter((q) => q.done).length}/${SEEDS}`));
      });
    }
  }
}
