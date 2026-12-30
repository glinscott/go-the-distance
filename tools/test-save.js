// npm test: progress must survive updates, damage and moving between devices.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/sim/config.js';
import { normalise, newSave, ahead, SAVE_V, toCode, fromCode } from '../src/sim/save.js';

// A save exactly as the first released version wrote it.
const v1 = () => ({ v: 1, level: 1, cash: 331, money: 12, gems: 4, meta: { burn: 1 }, runs: 40, lv: [
  { sling: 25, car: 26, best: 2000, marks: 10, gems: [0, 2], done: true, open: false, runs: 33 },
  { sling: 3, car: 4, best: 700, marks: 3, gems: [], done: false, open: true, runs: 7 },
  ...[0, 0, 0].map(() => ({ sling: 0, car: 0, best: 0, marks: 0, gems: [], done: false, open: false, runs: 0 }))] });
const shelf = (init = {}) => { const m = new Map(Object.entries(init)); globalThis.localStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; return m; };
const KEY = 'go-the-distance-1', wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
let n = 0; const fresh = () => import('../src/ui/store.js?' + n++);

test('reads a version 1 save with nothing lost', () => {
  const s = normalise(v1());
  assert.equal(s.v, SAVE_V); assert.equal(s.levelId, 'jungle'); assert.equal(s.cash, 331); assert.equal(s.money, 12); assert.equal(s.gems, 4); assert.deepEqual(s.meta, { burn: 1 });
  v1().lv.forEach((r, i) => { for (const k in r) assert.deepEqual(s.lv[i][k], r[k]); });
});
test('levels can be added, reordered and removed', () => {
  const next = [LEVELS[2], { ...LEVELS[0], id: 'volcano' }, LEVELS[1], LEVELS[0]], s = normalise(normalise(v1()), next);
  assert.equal(next[s.level].id, 'jungle'); assert.equal(s.lv[3].sling, 25); assert.equal(s.lv[1].sling, 0); assert.equal(s.lv[2].best, 700);
  const cut = normalise(normalise(v1()), [LEVELS[1]]); assert.equal(cut.lv[0].best, 700);
  assert.equal(normalise(cut).lv[0].car, 26, 'a removed level comes back intact');
});
test('keeps fields from a newer version', () => { const s = normalise({ ...normalise(v1()), v: 9, paint: 'red', meta: { burn: 1, boat: 1 } }); assert.equal(s.v, 9); assert.equal(s.paint, 'red'); assert.equal(s.meta.boat, 1); });
test('repairs bad numbers and rejects junk', () => { const s = normalise({ ...v1(), cash: null, money: 'x', gems: -3 }); assert.deepEqual([s.cash, s.money, s.gems], [0, 0, 0]); for (const j of [null, 5, [], {}, { v: 1 }]) assert.equal(normalise(j), null); });
test('a damaged save falls back to the backup and is kept', async () => {
  const m = shelf({ [KEY]: '{"v":1,"lv":[', [KEY + '-backup']: JSON.stringify(v1()) }), s = (await fresh()).load();
  assert.equal(s.runs, 40); assert.equal(m.get(KEY + '-unreadable'), '{"v":1,"lv":[');
});
test('loads the released key', async () => { shelf({ [KEY]: JSON.stringify(v1()) }); assert.equal((await fresh()).load().cash, 331); });

// A stand-in for the account store.
function account(doc) {
  const a = { doc, sets: 0, cb: null, snap: (fromCache = false) => ({ exists: !!a.doc, data: () => a.doc, metadata: { fromCache, hasPendingWrites: false } }) };
  const ref = { onSnapshot: (f) => { a.cb = f; }, set: async (d) => { a.sets++; a.doc = d; a.cb(a.snap()); } };
  globalThis.claude = { use: async (k) => (k === 'db' ? { doc: (p) => { assert.equal(p, 'data/users/u1/save'); return ref; } } : { id: async () => 'u1' }) };
  return a;
}
async function start(local, doc) { shelf(local ? { [KEY]: JSON.stringify(local) } : {}); const a = account(doc), st = await fresh(), s = st.load(), got = []; let where; await st.connect(s, (x) => got.push(x), (w) => (where = w)); return { a, st, s, got, where: () => where }; }

test('existing progress moves up to an empty account', async () => { const t = await start(v1(), null); assert.equal(t.a.sets, 0); t.a.cb(t.a.snap()); await wait(); assert.equal(t.a.doc.cash, 331); assert.equal(t.a.sets, 1); assert.equal(t.where(), 'account'); });
test('a new device picks up account progress and never overwrites it', async () => {
  const t = await start(null, normalise(v1())); t.st.persist(t.s); t.a.cb({ exists: false, data: () => undefined, metadata: { fromCache: true, hasPendingWrites: false } }); await wait(); assert.equal(t.a.sets, 0);
  t.a.cb(t.a.snap()); await wait(); assert.equal(t.got[0].runs, 40); assert.equal(t.a.sets, 0); assert.equal(JSON.parse(localStorage.getItem(KEY)).runs, 40);
});
test('an account save we cannot read is left alone', async () => { const t = await start(v1(), { odd: 1 }); t.a.cb(t.a.snap()); t.st.persist(t.s); await wait(); assert.equal(t.a.sets, 0); assert.equal(t.where(), 'device'); });
test('quick changes all reach the account', async () => { const t = await start(v1(), null); t.a.cb(t.a.snap()); for (let i = 0; i < 5; i++) { t.s.cash = i; t.st.persist(t.s); } await wait(); assert.equal(t.a.doc.cash, 4); });
test('starting over beats an older save', () => { const a = { ...newSave(), epoch: 1 }; assert.ok(ahead(a, normalise(v1()))); });
test('works with no account', async () => { shelf(); globalThis.claude = undefined; const st = await fresh(), s = st.load(); let w; await st.connect(s, () => {}, (x) => (w = x)); st.persist(s); assert.equal(w, 'device'); assert.ok(localStorage.getItem(KEY)); });
test('starting over before the account answers still wins', async () => {
  // The account was already reset once, on another device, and has been played since.
  const t = await start(null, normalise({ ...v1(), epoch: 1 }));
  const { startOver } = await import('../src/sim/save.js');
  const clean = startOver(t.s); t.st.persist(clean, true); t.a.cb(t.a.snap()); await wait();
  assert.equal(t.got.length, 0, 'old progress must not come back'); assert.equal(t.a.doc.cash, 0); assert.equal(t.a.doc.runs, 0);
});
test('starting over wins even against a clock that runs ahead', async () => {
  const t = await start(null, normalise({ ...v1(), epoch: Date.now() + 9e8 }));
  const { startOver } = await import('../src/sim/save.js');
  t.st.persist(startOver(t.s), true); t.a.cb(t.a.snap()); await wait(); assert.equal(t.a.doc.cash, 0); assert.equal(t.got.length, 0);
});
test('a run under way elsewhere cannot bring back what was erased', async () => {
  const t = await start(v1(), normalise(v1())); t.a.cb(t.a.snap()); await wait();
  t.a.doc = { ...newSave(), epoch: 7 }; t.a.cb(t.a.snap()); // the other device starts over
  t.s.cash = 9999; t.s.runs++; t.st.persist(t.s); await wait();
  assert.equal(t.a.doc.cash, 0); assert.equal(JSON.parse(localStorage.getItem(KEY)).cash, 0); assert.equal(t.got.at(-1).epoch, 7);
});

// The home screen app plays unconnected for a while, then finds an old account save that was once reset.
const wideAccount = (t) => { const m = new Map(); globalThis.claude = { use: async (k) => (k === 'db' ? { doc: (p) => ({ onSnapshot: (f) => { t.cb = f; }, set: async (d) => { m.set(p.split('/').at(-1), d); } }) } : { id: async () => 'u1' }) }; return m; };
test('two separate games: neither is replaced without asking, and both survive the choice', async () => {
  for (const mine of [true, false]) {
    const m = shelf({ [KEY]: JSON.stringify({ ...normalise(v1()), epoch: 0 }) }), t = {}, docs = wideAccount(t), st = await fresh(), s = st.load(), got = []; let pick;
    await st.connect(s, (x) => got.push(x), () => {}, (a, b, p) => { pick = p; });
    const theirs = { ...newSave(), epoch: 2, runs: 2, cash: 491 }; t.cb({ exists: true, data: () => theirs, metadata: {} }); await wait();
    assert.ok(pick, 'asks'); assert.equal(docs.size, 0); assert.equal(got.length, 0); st.persist(s); await wait(); assert.equal(docs.size, 0, 'nothing sent while choosing');
    pick(mine); await wait();
    assert.equal(docs.get('save').runs, mine ? 40 : 2); assert.equal(docs.get('other').runs, mine ? 2 : 40); assert.equal(JSON.parse(m.get(KEY)).runs, mine ? 40 : 2); assert.equal(got.length, mine ? 0 : 1); assert.ok(docs.get('save').epoch >= 2);
  }
});
test('a save code brings back the whole game', () => {
  const s = normalise(v1()), c = toCode(s), b = fromCode(` ${c.slice(0, 20)}\n${c.slice(20)} `, newSave());
  for (const k of ['cash', 'money', 'gems', 'runs', 'levelId', 'meta', 'lv']) assert.deepEqual(b[k], s[k], k);
  assert.ok(ahead(b, s)); assert.ok(c.length < 400, String(c.length));
  for (const bad of ['', 'hello', c.slice(0, -5), c.replace('GTD1-', ''), c.slice(0, 30) + 'x' + c.slice(31)]) assert.equal(fromCode(bad, s), null);
});
