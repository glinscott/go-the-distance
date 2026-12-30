// npm test: power-ups do what they say, get used up, and endless rocket upgrades keep old ones worth the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, DT } from '../src/sim/run.js';
import { carStats, LEVELS, POWERUPS } from '../src/sim/config.js';
import { makeWorld } from '../src/sim/world.js';
import { newSave, normalise, toCode, fromCode } from '../src/sim/save.js';
import { buyGems, gemPrice, moneyMult, buyItem, buyMeta, useItem, settle, metaCost } from '../src/sim/economy.js';
// Pay out with no missions in play, so a lucky prize can't change the sums.
const settleUp = (s, r) => { s.missions = { at: LEVELS[s.level].id, done: 0, list: [1, 2, 3].map(() => ({ k: 'air', n: 1e6, p: 0, age: 0, gems: 1 })) }; return settle(s, r); };
import { META, PACKS, MAX_MONEY_LV } from '../src/sim/config.js';

const flat = (o = {}) => ({ level: { g: 9.8, length: 1e5 }, coins: [], gems: [], obs: [], T: { height: () => 0, onRoad: () => true, waterAt: () => -99, roadX: () => 0 }, ...o });
const st = carStats(10, 10, {}, LEVELS[0]);
const start = (w = flat()) => { const r = new Run(w, st); r.launch(1, 0); r.step(); return r; };
const fly = (r) => { let top = 0, t = 0; while (r.air && t < 60) { r.step(); top = Math.max(top, r.y); t += DT; } return { top, t, z: r.z }; };

test('spring jump leaps, once per run', () => { const r = start(); assert.ok(r.use('jump')); assert.ok(!r.use('jump')); const f = fly(r); assert.ok(f.top > 7 && f.top < 9.5, `height ${f.top}`); });
test('chili blasts the car forward', () => { const go = (c) => { const r = start(); if (c) r.use('chili'); for (let i = 0; i < 360; i++) r.step(); return r.v; }; assert.ok(go(true) > go(false) + 15); });
test('parachute flies farther', () => { const go = (c) => { const r = start(); if (c) r.use('chute'); r.use('jump'); return fly(r).z; }; assert.ok(go(true) > go(false) * 1.5); });
test('superstar smashes a house and skips over water', () => {
  const house = { kind: 'house', x: 0, z: 40, r: 4, h: 6, y: 0 }, w = () => flat({ obs: [{ ...house }] });
  const a = start(w()); for (let i = 0; i < 360; i++) a.step(); assert.equal(a.why, 'wreck');
  const b = start(w()); b.use('star'); for (let i = 0; i < 360; i++) b.step(); assert.ok(!b.done && b.z > 60);
  const T = { height: (x, z) => (z > 30 && z < 60 ? -3 : 0), onRoad: () => true, waterAt: (x, z) => (z > 30 && z < 60 ? -1 : -99), roadX: () => 0 };
  const c = start(flat({ T })); for (let i = 0; i < 360; i++) c.step(); assert.equal(c.why, 'water');
  const d = start(flat({ T })); d.use('star'); for (let i = 0; i < 360; i++) d.step(); assert.ok(!d.done && d.z > 60);
});
test('lucky flag pays the record, doubled, plus a gem', () => {
  const pay = (flag) => { const s = newSave(); s.lv[0].best = 1000; s.lv[0].marks = 5; const r = { dist: 200, coins: 0, newGems: [], finished: false, flag, chute: '' }; return settleUp(s, r); };
  const a = pay(false), b = pay(true); assert.equal(a.total, 100); assert.equal(b.total, 1000); assert.equal(b.gems, a.gems + 1);
});
test('buying, using and getting back an unopened parachute', () => {
  const s = newSave(); assert.ok(!buyItem(s, 'chute')); s.gems = 3; assert.ok(buyItem(s, 'chute')); assert.equal(s.gems, 0);
  const r = start(); assert.ok(useItem(s, r, 'chute')); assert.equal(s.items.chute, 0); r.done = true; settleUp(s, r); assert.equal(s.items.chute, 1);
});
test('rocket upgrades never run out, and an old bigger tank is worth what it was', () => {
  const s = newSave(), burn = META.find((m) => m.id === 'burn'), base = carStats(0, 0, {}, LEVELS[0]);
  assert.ok(Math.abs(carStats(0, 0, { burn: 1 }, LEVELS[0]).rocketTime / base.rocketTime - 1.4) < 1e-9);
  s.gems = 1e6; let last = 0; for (let i = 0; i < 50; i++) { const c = metaCost(s, burn); assert.ok(c > last); last = c; assert.ok(buyMeta(s, 'burn')); } assert.equal(s.meta.burn, 50);
  const t = [1, 2, 3].map((burn) => carStats(0, 0, { burn }, LEVELS[0]).rocketTime); assert.ok(t[0] < t[1] && t[1] < t[2]);
});
test('power-ups and rocket levels survive saves and codes', () => {
  const s = newSave(); s.cash = 5; s.meta = { burn: 4, air: 1 }; s.items = { star: 2, jump: 1 };
  const a = normalise(JSON.parse(JSON.stringify(s))), b = fromCode(toCode(s), newSave()); for (const x of [a, b]) { assert.deepEqual(x.meta, s.meta); assert.deepEqual(x.items, s.items); }
  const old = { ...s }; delete old.items; assert.deepEqual(normalise(old).items, {});
  assert.equal(POWERUPS.length, 6); makeWorld(LEVELS[0]);
});

test('gem packs cost cash, and only the packs on sale', () => {
  const s = newSave(), p = gemPrice(s); s.cash = p * 16 - 1;
  assert.ok(buyGems(s, 5)); assert.ok(buyGems(s, 10)); assert.equal(s.gems, 15); assert.equal(s.cash, p - 1);
  assert.ok(!buyGems(s, 1)); for (const n of [0, -5, 3, NaN]) assert.ok(!buyGems({ ...s, cash: 1e9 }, n)); assert.equal(s.gems, 15);
  const back = normalise(JSON.parse(JSON.stringify(s))); assert.equal(back.gems, 15); assert.equal(back.cash, p - 1);
});
test('ending a run at once with a lucky flag never pays for its own gems', () => {
  for (let m = 0; m <= MAX_MONEY_LV; m++) for (let i = 0; i < LEVELS.length; i++) {
    const s = newSave(); s.level = i; s.money = m; s.lv[i].best = LEVELS[i].length; s.lv[i].marks = 10; const price = gemPrice(s);
    const out = settleUp(s, { dist: 0, coins: 0, newGems: [], finished: false, flag: true, chute: '' });
    assert.ok(out.total <= price * 4, `money ${m}, level ${i}: pays ${out.total}, costs ${price * 4}`);
  }
});
