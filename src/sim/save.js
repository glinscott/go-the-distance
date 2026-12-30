// Reads any save ever written, by this version, an older one or a newer one.
// Rules that keep progress safe across updates:
//  - levels are matched by id, never by position, so they can be added or reordered
//  - fields we don't recognise are kept, not dropped
//  - SAVE_V only goes up, and normalise() must still read every earlier version
import { LEVELS, MAX_LV, MAX_MONEY_LV } from './config.js';

export const SAVE_V = 2;
const V1_LEVELS = ['hills', 'jungle', 'desert', 'snow', 'moon']; // v1 stored levels by position in this order
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const num = (v, max = Infinity) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
const int = (v, max) => Math.floor(num(v, max));

const freshLevel = (id) => ({ id, sling: 0, car: 0, best: 0, marks: 0, gems: [], done: false, open: false, runs: 0 });
export const newSave = (levels = LEVELS) => ({ v: SAVE_V, epoch: 0, savedAt: 0, level: 0, levelId: levels[0].id, cash: 0, money: 0, gems: 0, meta: {}, items: {}, missions: { list: [], done: 0, at: '' }, seen: {}, runs: 0, lv: levels.map((l) => freshLevel(l.id)), retired: [] });

export function normalise(raw, levels = LEVELS) {
  if (!isObj(raw) || !Array.isArray(raw.lv) || typeof raw.v !== 'number') return null;
  const d = JSON.parse(JSON.stringify(raw)), found = new Map();
  [...d.lv, ...(Array.isArray(d.retired) ? d.retired : [])].forEach((r, i) => { if (!isObj(r)) return; const id = r.id || V1_LEVELS[i]; if (id && !found.has(id)) found.set(id, { ...r, id }); });
  const lv = levels.map((l) => {
    const r = found.get(l.id) || {}; found.delete(l.id);
    return { ...freshLevel(l.id), ...r, sling: int(r.sling, MAX_LV), car: int(r.car, MAX_LV), best: int(r.best, l.length), marks: int(r.marks), runs: int(r.runs), gems: Array.isArray(r.gems) ? [...new Set(r.gems)] : [], done: !!r.done, open: !!r.open };
  });
  const at = levels.findIndex((l) => l.id === (d.levelId || V1_LEVELS[d.level])), level = at < 0 ? 0 : at;
  return { ...newSave(levels), ...d, v: Math.max(SAVE_V, d.v), epoch: int(d.epoch), savedAt: num(d.savedAt), level, levelId: levels[level].id, cash: num(d.cash), money: int(d.money, MAX_MONEY_LV), gems: int(d.gems), runs: int(d.runs), meta: isObj(d.meta) ? d.meta : {}, seen: isObj(d.seen) ? d.seen : {}, items: isObj(d.items) ? Object.fromEntries(Object.entries(d.items).map(([k, v]) => [k, int(v, 999)])) : {}, missions: isObj(d.missions) ? { ...d.missions, list: Array.isArray(d.missions.list) ? d.missions.list.filter((m) => isObj(m) && num(m.n) > 0) : [], done: int(d.missions.done) } : { list: [], done: 0, at: '' }, lv, retired: [...found.values()] };
}
// Which of two saves is further along? Starting over raises epoch, so an old save can't undo it.
export function ahead(a, b) {
  for (const k of ['epoch', 'runs', 'savedAt']) if (a[k] !== b[k]) return a[k] > b[k];
  return false;
}
// A time, not a counter: two devices that both start over must not end up with the same number.
export const startOver = (old) => ({ ...newSave(), epoch: Math.max(old.epoch + 1, Date.now()) });
// Anything worth keeping?
export const played = (s) => s.runs > 0 || s.cash > 0 || s.gems > 0 || s.money > 0 || Object.values(s.items || {}).some((n) => n > 0) || s.lv.some((r) => r.sling || r.car);

// Save codes: a whole save as a short text the player can copy somewhere safe.
const TAG = 'GTD1-', sum = (t) => { let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return (h % 46656).toString(36).padStart(3, '0'); };
export function toCode(s) {
  const lv = s.lv.filter((r) => r.sling || r.car || r.best || r.runs || r.open || r.done || r.marks || r.gems.length).map((r) => [r.id, r.sling, r.car, Math.floor(r.best), r.marks, r.gems, +r.done, +r.open, r.runs]);
  const t = btoa(JSON.stringify([Math.floor(s.cash), s.money, s.gems, s.runs, s.levelId, Object.keys(s.meta).filter((k) => s.meta[k]).map((k) => (s.meta[k] > 1 ? `${k}:${s.meta[k]}` : k)), lv, s.items, [s.missions.done, s.missions.at, s.missions.list]])).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return TAG + t + sum(t);
}
// Returns null unless the code is complete and undamaged.
export function fromCode(text, now) {
  try {
    const c = String(text).replace(/\s+/g, ''); if (!c.startsWith(TAG)) return null;
    const t = c.slice(TAG.length, -3); if (sum(t) !== c.slice(-3)) return null;
    const [cash, money, gems, runs, levelId, meta, lv, items, q] = JSON.parse(atob(t.replace(/-/g, '+').replace(/_/g, '/')));
    return normalise({ ...newSave(), cash, money, gems, runs, levelId, meta: Object.fromEntries(meta.map((k) => { const [id, n] = k.split(':'); return [id, +n || 1]; })), items, missions: Array.isArray(q) ? { done: q[0], at: q[1], list: q[2] } : undefined, epoch: Math.max(now.epoch + 1, Date.now()),
      lv: lv.map(([id, sling, car, best, marks, g, done, open, n]) => ({ id, sling, car, best, marks, gems: g, done: !!done, open: !!open, runs: n })) });
  } catch { return null; }
}
