// Keeps progress in two places: this browser, and the player's Claude account when the page can reach it.
import { newSave, normalise, ahead, played } from '../sim/save.js';

export const KEY = 'go-the-distance-1'; // never rename: existing players' progress lives here
const BACKUP = KEY + '-backup', OTHER = KEY + '-other', BROKEN = KEY + '-unreadable';
const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const parse = (t) => { try { return normalise(JSON.parse(t)); } catch { return null; } };

export function load() {
  const text = read(KEY), main = text ? parse(text) : null, old = parse(read(BACKUP));
  if (text && !main) write(BROKEN, text); // keep it, so a later fix can still recover it
  try { navigator.storage?.persist?.().catch(() => {}); } catch {}
  return main && old ? (ahead(old, main) ? old : main) : main || old || newSave();
}
function writeLocal(s) { const before = read(KEY); if (before && parse(before)) write(BACKUP, before); write(KEY, JSON.stringify(s)); }

let latest = null, ref = null, ready = false, busy = false, dirty = false, wiped = false, tell = () => {};
// wipe: the player just chose to start over, so whatever the account holds must lose.
export function persist(s, wipe = false) {
  if (wipe && !ready) wiped = true;
  if (latest && latest !== s && latest.epoch >= s.epoch && wipe) s.epoch = latest.epoch + 1;
  if (latest && latest.epoch > s.epoch) return; // started over on another device during this run: the garage will switch to that save
  s.savedAt = Date.now(); latest = s; writeLocal(s); push(); }

async function push() {
  if (!ready) return;
  if (busy) { dirty = true; return; }
  busy = true;
  for (let tries = 0; ready; ) {
    dirty = false;
    try { await ref.set(JSON.parse(JSON.stringify(latest))); tries = 0; tell('account'); if (!dirty) break; }
    catch (e) {
      if (e?.code !== 'unavailable' && e?.code !== 'resource_exhausted') { ready = false; tell('device'); again(); break; }
      if (++tries > 4) { tell('device'); break; }
      await new Promise((r) => setTimeout(r, 1500 * tries + Math.random() * 800));
    }
  }
  busy = false;
}
// adopt(save) is called when the account holds a save that is further along than this browser's.
// choose(theirs, mine, pick) is called when the two are separate games, so neither may quietly replace the other.
let subscribe = null, tries = 0;
const later = (f, ms) => { setTimeout(f, ms)?.unref?.(); };
const again = () => { if (subscribe && tries < 6) later(subscribe, 4000 * 2 ** tries++); };
export async function connect(current, adopt, status, choose) {
  let where = '', other = null; tell = (w) => { where = w; status(w); }; latest = current; tell('wait');
  later(() => { if (where === 'wait') tell('device'); }, 12000);
  try {
    const c = globalThis.claude; if (!c?.use) return tell('device');
    const [db, user] = await Promise.all([c.use('db'), c.use('user')]), id = await user?.id();
    if (!db || !id) return tell('device');
    ref = db.doc(`data/users/${id}/save`);
    const settle = (mine) => {
      const theirs = other, top = Math.max(theirs.epoch, latest.epoch), keep = mine ? latest : theirs, drop = mine ? theirs : latest; other = null;
      write(OTHER, JSON.stringify(drop)); db.doc(`data/users/${id}/other`).set(JSON.parse(JSON.stringify(drop))).catch(() => {}); // the one not chosen can still be recovered
      if (keep.epoch < top) keep.epoch = top + 1;
      ready = true; latest = keep; writeLocal(keep); if (!mine) adopt(keep); push();
    };
    let stop = null;
    subscribe = () => { stop?.(); stop = ref.onSnapshot((snap) => {
      // Wait for the store's own answer. Writing before it could bury newer progress.
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      const theirs = snap.exists ? normalise(snap.data()) : null;
      if (snap.exists && !theirs) { ready = false; tell('device'); return; }
      if (other) { if (theirs) other = theirs; return; } // the player is still choosing
      if (!ready && !wiped && choose && theirs && theirs.epoch !== latest.epoch && played(theirs) && played(latest)) { other = theirs; choose(theirs, latest, settle); return; }
      ready = true; tries = 0;
      if (wiped) { wiped = false; if (theirs) latest.epoch = Math.max(latest.epoch, theirs.epoch + 1); writeLocal(latest); push(); return; }
      if (theirs && ahead(theirs, latest)) { latest = theirs; writeLocal(theirs); adopt(theirs); tell('account'); }
      else if (theirs ? ahead(latest, theirs) : latest.runs > 0 || latest.epoch > 0) push();
      else tell('account');
    }, () => { ready = false; tell('device'); again(); }); };
    subscribe();
  } catch { tell('device'); }
}
