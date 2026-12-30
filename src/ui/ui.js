import '@fontsource/overpass/latin-700.css';
import '@fontsource/overpass/latin-900.css';
import './style.css';
import { LEVELS, META, POWERUPS, TIER, SLING_TIERS, CAR_TIERS, MONEY_TIERS, MAX_LV, carStats, PACKS } from '../sim/config.js';
import { missionText, progress, MISSIONS, CHEST } from '../sim/missions.js';
import { payday, hurry, stop as stopPay } from './payday.js';
import { cost, cur, levelOf, maxOf, moneyMult, metaState, metaCost, isOpen, gemAt, gemPrice } from '../sim/economy.js';

export const $ = (id) => document.getElementById(id);
export const show = (id, on = true) => { $(id).hidden = !on; };
export const money = (v) => '$' + (v < 1e5 ? Math.round(v).toLocaleString('en-US') : v < 1e6 ? (v / 1e3).toFixed(0) + 'K' : (v / 1e6).toFixed(2) + 'M');
const text = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
export const COIN = ['#c9703a', '#cd8a3f', '#d5dbe2', '#ffc21a', '#35c878', '#f0405f', '#a8f0ff'];
const TIERS = { sling: SLING_TIERS, car: CAR_TIERS, money: MONEY_TIERS };

let ticks = '';
export function meter(level, dist, best, marks = 0) {
  const L = level.length, left = Math.max(0, Math.ceil(L - dist)), p = Math.min(100, (dist / L) * 100);
  text('mName', level.name); text('mLeft', left ? `${left.toLocaleString('en-US')} m to finish` : 'Finished!');
  $('mFill').style.width = $('mCar').style.left = p + '%'; $('mBest').style.left = Math.min(100, (best / L) * 100) + '%'; $('mBest').hidden = best < 1;
  const key = level.id + marks; // a gem waits at each tenth you have not reached before
  if (ticks !== key) { ticks = key; $('mTicks').innerHTML = [...Array(9)].map((_, i) => `<i class="${i < marks ? '' : 'g'}" style="left:${(i + 1) * 10}%">${i < marks ? '' : `<gem-ico class="${i === marks ? 'spin' : ''}"></gem-ico>`}</i>`).join(''); }
}
// The big number: it kicks at every 100 m, harder at every 500, and turns gold past your record.
let shown = -1, mark = 0;
export function distance(d, record) {
  const n = Math.max(0, Math.floor(d)), e = $('dist'); if (n === shown) return;
  if (n < shown) mark = 0; shown = n; $('dNum').textContent = n.toLocaleString('en-US'); e.classList.toggle('gold', record);
  const h = Math.floor(n / 100); if (h > mark) { mark = h; e.classList.remove('kick', 'big'); void e.offsetWidth; e.classList.add(h % 5 ? 'kick' : 'big'); }
}
function effect(s, k) {
  const r = cur(s), L = LEVELS[s.level], a = carStats(r.sling, r.car, s.meta, L);
  if (k === 'sling') return `Launch at ${Math.round(a.launch * 3.6)} km/h`;
  if (k === 'car') return `Rolls ${Math.round((carStats(0, 0, {}, L).roll / a.roll) * 100)}% as far, ${Math.round(a.tough * 100)}% tougher`;
  return `Every run pays x${moneyMult(s.money).toFixed(2)}`;
}
const prize = (m) => (m.item ? `<svg class="pz"><use href="#p-${m.item}"/></svg>${m.count > 1 ? 'x' + m.count : ''}` : m.cash ? `<svg class="ico"><use href="#coin"/></svg>${money(m.cash === true ? gemPrice(cash) : m.cash)}` : `<gem-ico></gem-ico>${m.gems}`);
let cash = null; // the save whose prices a cash prize is quoted in
export function quests(s) {
  cash = s; const n = s.missions.done % CHEST.every;
  $('quests').innerHTML = `<h2>Missions<span aria-label="${n} of ${CHEST.every} to a treasure chest">${[...Array(CHEST.every)].map((_, i) => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}<svg><use href="#chest"/></svg></span></h2>` + s.missions.list.map((m) => `<div><p>${missionText(m)}${MISSIONS[m.k].all ? `<u style="--p:${(m.p / m.n) * 100}%">${m.p} of ${m.n}</u>` : ''}</p><em>${prize(m)}</em></div>`).join('');
}
export function garage(s, on) {
  quests(s);
  text('cash', money(s.cash)); text('gems', String(s.gems));
  $('gemBtn').classList.toggle('hot', META.some((m) => metaState(s, m) === 'ready'));
  const own = Object.values(s.items).reduce((a, n) => a + n, 0); text('own', own ? `${own} power-up${own > 1 ? 's' : ''}` : 'Gem shop');
  document.documentElement.style.setProperty('--coin', COIN[Math.min(6, Math.floor(s.money / TIER))]);
  const names = { sling: ['Slingshot', 'orange'], car: ['Car', 'blue'], money: ['Money', 'green'] };
  $('ups').innerHTML = Object.entries(names).map(([k, [n, c]]) => {
    const lv = levelOf(s, k), t = Math.floor(lv / TIER), max = lv >= maxOf(k), p = cost(s, k), T = TIERS[k], next = T[t + 1], left = TIER - (lv % TIER);
    const news = max ? 'Fully upgraded' : next && next !== T[t] ? `${next} in ${left}` : `Pay jump in ${left}`;
    return `<button class="up sign ${c}" data-k="${k}" ${s.cash < p ? 'disabled' : ''}><h2><svg class="badge"><use href="#i-${k}"/></svg><b>${n}<small>${T[Math.min(t, T.length - 1)]}</small></b><span>Lv ${lv}</span></h2>
      <div class="pips">${[0, 1, 2, 3, 4].map((i) => `<i class="${max || i < lv % TIER ? 'f' : ''}"></i>`).join('')}</div><p>${news}</p><p class="eff">${effect(s, k)}</p><div class="price" style="--have:${max ? 100 : Math.min(100, (s.cash / p) * 100).toFixed(1)}%">${max ? 'Max' : money(p)}</div></button>`;
  }).join('');
  $('ups').querySelectorAll('button').forEach((b) => (b.onclick = () => on.buy(b.dataset.k)));
  $('levels').innerHTML = LEVELS.map((l, i) => `<button data-i="${i}" aria-label="${isOpen(s, i) ? l.name : l.name + ', locked'}" class="${i === s.level ? 'on' : ''} ${s.lv[i].done ? 'done' : ''}" ${isOpen(s, i) ? '' : 'disabled'}><svg viewBox="0 0 52 54" aria-hidden="true"><path class="edge" d="M26 2c5 3 12 3 17 0 5 6 8 14 7 23-1 13-11 21-24 27C13 46 3 38 2 25 1 16 4 8 9 2c5 3 12 3 17 0z"/><path class="face" d="M26 6.500c5 2.300 11 2.500 16 .3 4 5 5.500 11.500 4.800 18C45.800 35.500 37 42.500 26 47.800 15 42.500 6.200 35.500 5.200 24.800 4.500 18.300 6 11.800 10 6.800c5 2.200 11 2 16-.3z"/></svg><span>${i + 1}</span></button>`).join('');
  $('levels').querySelectorAll('button').forEach((b) => (b.onclick = () => on.travel(+b.dataset.i)));
  const g = gemAt(s); $('goSub').innerHTML = `<span>${cur(s).best ? `Record ${cur(s).best.toLocaleString('en-US')} m` : LEVELS[s.level].name}</span>` + (g ? `<em><gem-ico class="spin"></gem-ico>at ${g.toLocaleString('en-US')} m</em>` : '');
}
// Two separate games: show what each holds so the choice is easy.
export function twoSaves(theirs, mine, pick) {
  const line = (s) => `${LEVELS[s.level].name}, ${money(s.cash)}, ${s.gems} ${s.gems === 1 ? 'gem' : 'gems'}, ${s.runs} ${s.runs === 1 ? 'run' : 'runs'}`;
  $('twoBtns').innerHTML = [['On this device', mine], ['In your account', theirs]].map(([n, s]) => `<button class="sign plain pick"><b>${n}</b><small>${line(s)}</small></button>`).join('');
  $('twoBtns').querySelectorAll('button').forEach((b, i) => (b.onclick = () => pick(i === 0)));
}
// The power-up buttons in a run. Only redrawn when something changes.
let trayKey = '';
export function tray(s, run) {
  const L = POWERUPS.filter((p) => s.items[p.id] > 0 || run.used[p.id]), key = L.map((p) => p.id + s.items[p.id] + (run.used[p.id] ? 'u' : '')).join();
  if (key === trayKey) return; trayKey = key;
  $('tray').innerHTML = L.map((p) => `<button data-k="${p.id}" class="${p.ultimate ? 'ult ' : ''}${run.used[p.id] ? 'used' : ''}" ${run.used[p.id] ? 'disabled' : ''} aria-label="Use ${p.name}, ${s.items[p.id]} left"><svg><use href="#p-${p.id}"/></svg>${s.items[p.id] > 1 ? `<b>${s.items[p.id]}</b>` : ''}</button>`).join('');
}
const pct = (f, n) => `${Math.round((f(n) - 1) * 100)}%`;
const describe = (s, m) => { if (!m.step) return m.desc; const n = +s.meta[m.id] || 0; return n ? `Now +${pct(m.now, n)}, next +${pct(m.now, n + 1)}` : `${m.id === 'burn' ? 'Rockets burn' : 'Rockets push'} ${pct(m.now, 1)} ${m.id === 'burn' ? 'longer' : 'harder'}`; };
export function tree(s, on) {
  text('gems2', String(s.gems));
  const price = gemPrice(s); text('cash2', money(s.cash));
  $('packs').innerHTML = PACKS.sizes.map((n) => `<button class="pack ${s.cash >= price * n ? '' : 'poor'}" data-n="${n}" aria-label="Buy ${n} gem${n > 1 ? 's' : ''} for ${money(price * n)}"><b><gem-ico></gem-ico>${n}</b><span>${money(price * n)}</span></button>`).join('');
  $('packs').querySelectorAll('button').forEach((b) => (b.onclick = () => on.pack(+b.dataset.n)));
  $('items').innerHTML = POWERUPS.map((p) => `<button class="item ${p.ultimate ? 'ult' : ''} ${s.gems >= p.cost ? '' : 'poor'}" data-id="${p.id}"><svg><use href="#p-${p.id}"/></svg><b>${p.name}</b><small>${p.desc}</small><span><em><gem-ico></gem-ico>${p.cost}</em><i>${s.items[p.id] ? `You have ${s.items[p.id]}` : 'Buy one'}</i></span></button>`).join('');
  $('items').querySelectorAll('button').forEach((b) => (b.onclick = () => on.item(b.dataset.id)));
  $('branches').innerHTML = [...new Set(META.map((m) => m.branch))].map((b) => `<div class="br"><h2>${b}</h2>${META.filter((m) => m.branch === b).map((m) => {
    const st = metaState(s, m);
    return `<button class="node ${st}" data-id="${m.id}" ${st === 'ready' ? '' : 'disabled'}><span><b>${m.name}${m.step && s.meta[m.id] ? ` <u>Lv ${+s.meta[m.id]}</u>` : ''}</b><small>${st === 'locked' ? `Needs ${META.find((q) => q.id === m.needs).name}` : describe(s, m)}</small></span><em>${st === 'owned' ? 'Owned' : `<gem-ico class="${st === 'ready' ? 'spin' : ''}"></gem-ico>${metaCost(s, m)}`}</em></button>`;
  }).join('')}</div>`).join('');
  $('branches').querySelectorAll('button').forEach((b) => (b.onclick = () => on.buy(b.dataset.id)));
}
export function result(s, pay, run, on, quick) {
  const L = LEVELS[s.level], nxt = LEVELS[s.level + 1];
  text('rTitle', pay.firstFinish ? (nxt ? `You beat ${L.name}!` : 'You went the distance!') : run.finished ? 'Finished again!' : run.why === 'water' ? (L.lava ? 'Into the lava!' : 'In the drink!') : run.why === 'wreck' ? 'Wrecked!' : pay.isRecord ? 'New record!' : 'Out of steam');
  text('rSub', pay.firstFinish ? (nxt ? `${nxt.name} is open. Your slingshot and car start fresh there. Your cash, gems and money upgrades come with you.` : 'You have finished every world there is. Replay any of them from the garage.')
    : run.finished ? `${L.name} pays out every time you finish.` : pay.isRecord ? `${pay.dist.toLocaleString('en-US')} m, up from ${pay.old.toLocaleString('en-US')} m.` : `${pay.dist.toLocaleString('en-US')} m this run. Your record is ${pay.old.toLocaleString('en-US')} m.`);
  const rows = [['Distance', pay.distance], [`Coins (${pay.coinCount})`, pay.coins], ['New record bonus', pay.record], ['Finish line', pay.finish], ['Lucky flag', pay.flag]].filter((r) => r[1] > 0), won = [...pay.won].sort((a, b) => !!a.chest - !!b.chest), box = won.find((m) => m.chest);
  $('rRows').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${money(v)}</dd></div>`).join('') + (pay.gems ? `<div class="rg"><dt><gem-ico class="spin"></gem-ico>Gems: ${pay.gemWhy.join(', ')}</dt><dd>+${pay.gems}</dd></div>` : '') + (cash = s, won.map((m) => `<div class="rg rq"><dt><svg class="pz"><use href="#${m.chest ? 'chest' : 'tick'}"/></svg>${m.chest ? 'Treasure chest!' : missionText(m)}</dt><dd>${m.chest ? `${prize({ gems: m.gems })} ${prize({ item: m.item })}` : prize(m)}</dd></div>`).join(''));
  $('rNote').innerHTML = pay.nextGem ? `<gem-ico class="spin"></gem-ico><span>Next gem at ${pay.nextGem.toLocaleString('en-US')} m. ${(pay.nextGem - pay.dist).toLocaleString('en-US')} m farther than this run.</span>` : '<gem-ico class="spin"></gem-ico><span>Every distance gem here is yours. Finishing again pays 3 more.</span>';
  $('rBtns').innerHTML = (pay.firstFinish && nxt ? `<button class="sign red" id="rNext">Drive to ${nxt.name}</button>` : '') + `<button class="sign plain" id="rBack">Go to garage</button>`;
  const card = pay.firstFinish && nxt; show('rCard', !!card); if (card) { $('rPic').src = `./postcards/${nxt.id}.jpg`; text('rCap', `Next stop: ${nxt.name}`); } $('rNote').hidden = !!card;
  // Every line pays in turn. A chest waits for the end, and nobody can leave without opening it.
  const els = [...$('rRows').children], lines = [...rows.map((r) => ({ cash: r[1] })), ...(pay.gems ? [{ gems: pay.gems }] : []), ...won.map((m) => ({ cash: +m.cash || 0, gems: m.gems || 0, chest: m.chest }))].map((l, i) => ({ ...l, el: els[i] })), last = lines.filter((l) => l.chest);
  const sum = (k, L) => L.reduce((a, l) => a + (l[k] || 0), 0), draw = (c, g, e) => { text('bCash', money(c)); text('bGems', String(Math.round(g))); $('rTotal').innerHTML = `<span>Earned</span><span>${money(e)}</span>`; };
  let locked = !!box; const start = { cash: s.cash - sum('cash', lines), gems: s.gems - sum('gems', lines) }, main = lines.filter((l) => !l.chest), earned = sum('cash', main);
  for (const l of last) l.el.classList.add('wait');
  const unlock = (then) => { if (!locked) return then?.(); locked = false; hurry(); $('result').classList.add('gone'); on.chest(box, () => { $('result').classList.remove('gone'); if (then) return then(); payday(last, { cash: s.cash, gems: s.gems - box.gems }, (c, g) => draw(c, g, earned), null, quick); }); };
  const leave = (f) => () => { if (locked) return unlock(f); stopPay(); f(); };
  $('rBack').onclick = leave(on.back); if ($('rNext')) $('rNext').onclick = leave(on.next);
  $('result').querySelector('.card').className = 'sign card ' + (run.finished || run.why === 'water' ? 'blue' : run.why === 'wreck' ? 'orange' : 'green') + (card ? ' pic' : '');
  show('result');
  $('result').classList.remove('gone'); $('result').scrollTop = 0;
  payday(main, start, draw, () => { if (locked) setTimeout(() => { if (locked && !$('result').hidden) unlock(); }, 650); }, quick);
}
// The chest's own screen. Opened, it shows what was inside.
export function chest(c, open = false) {
  const p = POWERUPS.find((q) => q.id === c.item); show('loot'); $('loot').classList.toggle('open', open);
  text('xHead', !open ? 'Treasure chest!' : p.ultimate ? 'Wow! A Big Crunch!' : 'You found treasure!'); text('xGo', open ? 'Take it' : 'Open it');
  $('xWin').innerHTML = open ? `<div><gem-ico class="spin"></gem-ico><b>${c.gems} gems</b></div><div class="${p.ultimate ? 'big' : ''}"><svg><use href="#p-${p.id}"/></svg><b>${p.name}</b></div>` : '';
}
// A small sign at the side when a mission is done. With no text, clears them.
export function done(msg) {
  const box = $('did'); if (!msg) return box.replaceChildren();
  const e = document.createElement('div'); e.className = 'sign green'; e.innerHTML = '<svg class="pz"><use href="#tick"/></svg><span></span>'; e.lastChild.textContent = msg; box.append(e); if (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => e.classList.add('bye'), 2400); setTimeout(() => e.remove(), 2750);
}
let tt;
export function toast(msg, color = 'green', ms = 1600) { const e = $('toast'); e.className = `sign ${color}${e.classList.contains('up') ? ' up' : ''}`; e.textContent = msg; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => (e.hidden = true), ms); }
export const hint = (m) => { $('hint').hidden = !m; if (m) text('hint', m); };
export { MAX_LV };
