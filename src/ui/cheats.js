// The cheat menu: edits a draft, and only writes it to the save when asked.
import { LEVELS, MAX_LV, MAX_MONEY_LV } from '../sim/config.js';
import { isOpen } from '../sim/economy.js';
import { $ } from './ui.js';

let d = null, tap = () => {};
const unlocked = (s) => { let n = 1; while (n < LEVELS.length && isOpen(s, n)) n++; return n; };
const fields = () => { const L = LEVELS[d.at], r = d.lv[d.at]; return [
  ['Everywhere', [['cash', 'Cash', d, 1000, 0, 1e12], ['gems', 'Gems', d, 5, 0, 999], ['money', 'Money level', d, 1, 0, MAX_MONEY_LV], ['open', 'Levels unlocked', d, 1, d.min, LEVELS.length]]],
  [L.name, [['sling', 'Slingshot level', r, 1, 0, MAX_LV], ['car', 'Car level', r, 1, 0, MAX_LV], ['best', 'Record (m)', r, 100, 0, L.length - 1]]]]; };
export function openCheats(save, onTap) {
  tap = onTap; const n = unlocked(save);
  d = { cash: Math.floor(save.cash), gems: save.gems, money: save.money, open: n, min: n, at: save.level, lv: save.lv.map((r) => ({ sling: r.sling, car: r.car, best: Math.floor(r.best) })) }; draw();
}
openCheats.apply = (save) => {
  Object.assign(save, { cash: d.cash, gems: d.gems, money: d.money });
  for (let i = 0; i < d.open; i++) if (!isOpen(save, i)) save.lv[i].open = true;
  // A record set here counts its distance gems as already collected, since gems have their own box.
  d.lv.forEach((n, i) => { const r = save.lv[i], changed = n.best !== Math.floor(r.best); r.sling = n.sling; r.car = n.car; if (changed) { r.best = n.best; r.marks = Math.max(r.marks, Math.floor((n.best / LEVELS[i].length) * 10)); } });
};
function draw() {
  const groups = fields();
  $('cForm').innerHTML = groups.map(([name, fs], g) => `<fieldset><legend>${name}</legend>${g ? `<div class="cLv" role="group" aria-label="Level to change">${LEVELS.map((l, i) => `<button data-at="${i}" aria-label="${l.name}" aria-pressed="${i === d.at}">${i + 1}</button>`).join('')}</div>` : ''}${fs.map(([k, label]) => `<div class="cRow"><label for="c-${k}">${label}</label><button data-k="${k}" data-by="-1" aria-label="Less: ${label}">&minus;</button><input id="c-${k}" inputmode="numeric" autocomplete="off"><button data-k="${k}" data-by="1" aria-label="More: ${label}">+</button></div>`).join('')}</fieldset>`).join('');
  const all = groups.flatMap((g) => g[1]);
  for (const [k, , o, step, lo, hi] of all) {
    const e = $('c-' + k), set = (v) => { o[k] = Math.min(hi, Math.max(lo, Math.floor(v) || 0)); }, put = () => (e.value = o[k].toLocaleString('en-US')); put();
    e.oninput = () => set(+e.value.replace(/[^0-9]/g, '')); e.onfocus = () => { e.value = o[k]; e.select(); }; e.onblur = put;
    $('cForm').querySelectorAll(`[data-k=${k}]`).forEach((b) => (b.onclick = () => { tap(); set(o[k] + step * b.dataset.by); put(); }));
  }
  $('cForm').querySelectorAll('[data-at]').forEach((b) => (b.onclick = () => { tap(); d.at = +b.dataset.at; draw(); }));
}
