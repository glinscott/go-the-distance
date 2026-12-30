// npm test: missions, the later worlds' tricks and the Big Crunch, and that saves from before them still load.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Run } from '../src/sim/run.js';
import { carStats, LEVELS, POWERUPS, PADS, BOOST } from '../src/sim/config.js';
import { makeWorld, ghostX } from '../src/sim/world.js';
import { newSave, normalise, toCode, fromCode } from '../src/sim/save.js';
import { settle, buyItem, useItem } from '../src/sim/economy.js';
import { MISSIONS, CHEST, deal, finishRun, progress, missionText } from '../src/sim/missions.js';
import { makeRng } from '../src/sim/bot.js';
import MIX from '../src/ui/mix.json' with { type: 'json' };

const st = carStats(20, 20, {}, LEVELS[0]), go = (r, n) => { for (let i = 0; i < n && !r.done; i++) r.step(); return r; };
const flat = (o = {}) => ({ level: { g: 9.8, length: 1e5 }, coins: [], gems: [], obs: [], T: { height: () => 0, onRoad: () => true, waterAt: () => -99, roadX: () => 0 }, ...o });
const start = (w, power = 1) => { const r = new Run(w, st); r.launch(power, 0); r.step(); return r; };
const done = (o = {}) => ({ dist: 0, z: 0, coins: 0, top: 0, t: 5, used: {}, newGems: [], chute: '', finished: false, flag: false, tally: { smash: 0, jumps: 0, air: 0, cross: 0, pads: 0, ghosts: 0 }, ...o });

test('there are always three different missions, each one possible here', () => {
  for (let l = 0; l < LEVELS.length; l++) for (let n = 0; n < 40; n++) {
    const s = newSave(); s.level = l; const q = deal(s, makeRng(l * 100 + n + 1)); assert.equal(q.length, 3); assert.equal(new Set(q.map((m) => m.k)).size, 3);
    for (const m of q) { assert.ok(missionText(m).length > 4); const only = MISSIONS[m.k].only; if (only) assert.equal(only, LEVELS[l].pads?.kind || 'ghost'); if (m.k === 'dist') assert.ok(m.n <= LEVELS[l].length); assert.ok(m.gems || m.cash || m.item); }
  }
});
test('a finished mission pays once, and every fifth opens a chest', () => {
  const s = newSave(), rnd = makeRng(5); let chests = 0;
  for (let i = 0; i < CHEST.every; i++) { s.missions.at = LEVELS[0].id; s.missions.list = [{ k: 'coins', n: 5, p: 0, age: 0, gems: 1 }]; const g = s.gems, won = finishRun(s, done({ coins: 5 }), rnd), c = won.filter((m) => m.chest); chests += c.length; assert.equal(s.gems - g, 1 + c.length * CHEST.gems); assert.equal(s.missions.list.length, 3); }
  assert.equal(chests, 1); assert.equal(s.missions.done, CHEST.every);
});
test('a mission left unfinished swaps itself out', () => { const s = newSave(); s.missions = { at: LEVELS[0].id, done: 0, list: [{ k: 'air', n: 9, p: 0, age: 0, gems: 1 }] }; for (let i = 0; i < 10; i++) finishRun(s, done(), makeRng(i + 1)); assert.ok(!s.missions.list.some((m) => m.k === 'air' && m.n === 9)); });
test('adding-up missions remember earlier runs', () => { const s = newSave(); s.missions = { at: LEVELS[0].id, done: 0, list: [{ k: 'allCoins', n: 40, p: 0, age: 0, gems: 1 }] }; finishRun(s, done({ coins: 25 }), makeRng(2)); assert.equal(s.missions.list[0].p, 25); assert.equal(finishRun(s, done({ coins: 20 }), makeRng(3)).length, 1); });

test('jellies and geysers throw the car up, speed strips push it on', () => {
  for (const kind of ['jelly', 'geyser']) { const r = start(flat({ pads: [{ kind, x: 0, y: 0, z: 30 }] })); let top = 0; for (let i = 0; i < 900; i++) { r.step(); top = Math.max(top, r.y); } assert.equal(r.tally.pads, 1); assert.ok(top > PADS[kind].up * 0.85 && top < PADS[kind].up * 1.2, `${kind} ${top}`); }
  const v = (pads) => go(start(flat({ pads })), 150).v; assert.ok(v([{ kind: 'boost', x: 0, y: 0, z: 30 }]) > v([]) + 5);
});
test('a ghost slows the car once, and a superstar scares it off for nothing', () => {
  const g = { kind: 'ghost', z: 40, x: 0, amp: 0, w: 1, ph: 0, r: 1.2, h: 3 }, one = (ghosts, star) => { const r = start(flat({ ghosts })); if (star) r.use('star'); return go(r, 200); };
  assert.equal(ghostX(g, 3), 0); const plain = one([]).v, hit = one([g]); assert.ok(hit.v < plain - 2, `${hit.v} ${plain}`); assert.equal(hit.tally.ghosts, 0); assert.ok(one([g], true).v > plain - 0.5); assert.equal(one([{ ...g, x: 9 }]).tally.ghosts, 1);
});
test('every later world has its trick, and its song and sounds are recorded', () => {
  for (const L of LEVELS) assert.ok(MIX.songs[L.id], L.id); for (const f of ['nova', 'novaGo', 'boo', 'boost', 'geyser', 'quest']) assert.ok(MIX.fx[f], f);
  for (const L of LEVELS.slice(5)) { const w = makeWorld(L); assert.ok(L.pads ? w.pads.length > 10 : w.ghosts.length > 10); assert.ok(L.tip); }
});

test('the Big Crunch is safe in every world, from any spot', () => {
  for (const L of LEVELS) { const w = makeWorld(L); for (const f of [0.02, 0.12, 0.3, 0.52, 0.75, 0.88]) for (const dx of [0, 25]) {
    const r = new Run(w, st); r.launch(1, 0); r.step(); r.z = L.length * f; r.x = w.T.roadX(r.z) + dx; r.y = r.H(r.x, r.z); const z = r.z; assert.ok(r.use('nova')); assert.ok(!r.use('nova'));
    go(r, Math.round(BOOST.novaTime * 120) + 60); assert.ok(!r.done || r.finished, `${L.id} at ${f}: ${r.why}`); assert.ok(r.finished || r.z - z > 450, `${L.id} ${r.z - z}`); assert.ok(Number.isFinite(r.x + r.y + r.v));
  } }
});
test('the Big Crunch costs 20 gems, is used up, and does not make later missions harder', () => {
  const s = newSave(); s.gems = 25; assert.ok(buyItem(s, 'nova')); assert.equal(s.gems, 5); assert.ok(!buyItem(s, 'nova'));
  const w = makeWorld(LEVELS[0]), r = new Run(w, st); r.launch(1, 0); r.step(); assert.ok(useItem(s, r, 'nova')); assert.equal(s.items.nova, 0); go(r, 5000); settle(s, r, makeRng(1)); assert.ok(!(s.lv[0].tops?.speed > 200)); assert.ok(s.lv[0].best > 400);
});
test('the cutscene and its music agree on when things happen', () => {
  const src = readFileSync(new URL('../src/view/ultimate.js', import.meta.url), 'utf8'), at = (k) => +new RegExp(`${k} = ([\\d.]+)`).exec(src)[1];
  assert.equal(at('BOOM'), Math.round(MIX.fx.nova[1] * 100) / 100); assert.ok(at('END') - at('BOOM') < MIX.fx.novaGo[1]);
});

test('a save from before missions keeps everything', () => {
  const s = newSave(LEVELS.slice(0, 5)); Object.assign(s, { cash: 12345, money: 14, gems: 33, runs: 88, level: 4, levelId: 'moon', meta: { burn: 3, air: 1 }, items: { star: 2 } }); s.lv.forEach((r, i) => Object.assign(r, { sling: 10 + i, car: 9 + i, best: 700 + i, open: true, done: i < 4, marks: 3, gems: ['a' + i] })); delete s.missions; delete s.seen;
  for (const n of [normalise(JSON.parse(JSON.stringify(s)))]) {
    for (const k of ['cash', 'money', 'gems', 'runs', 'level', 'levelId']) assert.equal(n[k], s[k], k); assert.deepEqual(n.meta, s.meta); assert.deepEqual(n.items, s.items);
    s.lv.forEach((r, i) => { for (const k of ['sling', 'car', 'best', 'done', 'marks']) assert.equal(n.lv[i][k], r[k]); }); assert.equal(n.lv.length, LEVELS.length); assert.ok(!n.lv[5].open); assert.equal(deal(n, makeRng(4)).length, 3);
    const b = fromCode(toCode(n), newSave()); assert.deepEqual(b.missions, n.missions); assert.equal(b.cash, 12345);
  }
});
test('someone who had already finished the Moon can go on to Candy Land', async () => {
  const { travel } = await import('../src/sim/economy.js'); const s = newSave(LEVELS.slice(0, 5)); s.level = 4; s.levelId = 'moon'; s.lv.forEach((r) => { r.open = r.done = true; }); const n = normalise(JSON.parse(JSON.stringify(s))); assert.ok(travel(n, 5)); assert.equal(LEVELS[n.level].id, 'candy');
});
