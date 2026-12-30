// Payday: each line of the results pours its cash or gems into the totals at the top.
// rows: [{ el, cash, gems }], el holds the amount in its <dd>. Tapping hurries it along.
import { sfx } from './audio.js';
const $ = (id) => document.getElementById(id), GAP = 260, FLY = 560, ease = (x) => x * x * (3 - 2 * x);
let job = null;

const mid = (e) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
const pop = (e) => e.animate?.([{ scale: 1 }, { scale: 1.22 }, { scale: 1 }], { duration: 170 });
function fling(kind, from, to, t, give) {
  const e = document.createElement(kind === 'gem' ? 'gem-ico' : 'i'); e.className = 'fly'; if (kind !== 'gem') e.innerHTML = '<svg class="ico"><use href="#coin"/></svg>';
  e.hidden = true; $('fly').append(e); return { e, kind, from, to, t, give, side: (Math.random() - 0.5) * 190, up: -40 - Math.random() * 110 };
}
// start: { cash, gems } before this run. show(cash, gems, earned) draws the totals.
export function payday(rows, start, show, done, quick) {
  stop(); const sum = (k) => rows.reduce((a, r) => a + (r[k] || 0), 0), end = { cash: start.cash + sum('cash'), gems: start.gems + sum('gems') };
  const j = (job = { rows, end, show, done, t0: performance.now(), i: 0, fl: [], cash: start.cash, gems: start.gems, earned: 0, goal: 0, base: start.cash, heard: 0 });
  for (const r of rows) r.el.classList.add('wait'); show(j.cash, j.gems, 0); if (quick) return hurry();
  const big = Math.max(1, ...rows.map((r) => r.cash || 0));
  const tick = () => {
    if (job !== j) return; const t = performance.now() - j.t0;
    while (j.i < rows.length && t >= 220 + j.i * GAP) {
      const r = rows[j.i++]; r.el.classList.remove('wait'); r.el.classList.add('in'); const at = mid(r.el.querySelector('dd')); j.goal += r.cash || 0;
      const n = r.cash ? Math.round(4 + 8 * Math.sqrt(r.cash / big)) : 0; for (let q = 0; q < n; q++) j.fl.push(fling('coin', at, 'bCash', t + 60 + q * 34, { cash: r.cash / n }));
      const g = Math.min(10, r.gems || 0); for (let q = 0; q < g; q++) j.fl.push(fling('gem', at, 'bGems', t + 60 + q * 70, { gems: r.gems / g }));
      if (!r.cash && !r.gems) sfx.tap();
    }
    j.fl = j.fl.filter((f) => {
      const u = (t - f.t) / FLY; if (u < 0) return true; f.e.hidden = false;
      if (u >= 1) { f.e.remove(); j.cash += f.give.cash || 0; j.gems += f.give.gems || 0; const p = $(f.to).parentElement; if (t - j.heard > 62) { j.heard = t; pop(p); f.kind === 'gem' ? sfx.gem() : sfx.coin(); } return false; }
      const b = (f.aim ||= mid($(f.to).previousElementSibling)), k = ease(u), h = Math.sin(Math.min(1, u * 1.25) * Math.PI) * (1 - u * 0.5);
      f.e.style.transform = `translate(${f.from[0] + (b[0] - f.from[0]) * k + f.side * h}px,${f.from[1] + (b[1] - f.from[1]) * k + f.up * h}px) scale(${0.7 + 0.8 * Math.sin(u * Math.PI)}) rotate(${f.side * u}deg)`; return true;
    });
    j.earned += (j.goal - j.earned) * 0.2; if (j.goal - j.earned < 1) j.earned = j.goal; show(j.cash, j.gems, j.earned);
    if (j.i === rows.length && !j.fl.length && j.earned === j.goal) return hurry(); requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
export function hurry() {
  const j = job; if (!j) return; stop(); for (const r of j.rows) { r.el.classList.remove('wait'); r.el.classList.add('in'); }
  j.show(j.end.cash, j.end.gems, j.end.cash - j.base); if (j.end.cash > j.base) sfx.buy(); j.done?.();
}
export function stop() { job = null; $('fly').replaceChildren(); }
