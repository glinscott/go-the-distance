import * as THREE from 'three';
import { Stage } from './view/stage.js';
import { buildCar } from './view/car.js';
import { buildSling } from './view/sling.js';
import { filmGem } from './view/gem.js';
import { Fx } from './view/fx.js';
import { Boosts } from './view/boosts.js';
import { Pickups, coinTint } from './view/coins.js';
import { Finale } from './view/finale.js';
import { Workshop } from './view/workshop.js';
import { Chest } from './view/chest.js';
import { hurry } from './ui/payday.js';
import { Ultimate, Loot } from './view/ultimate.js';
import { LEVELS, TIER, POWERUPS, CAR_TIERS, SLING_TIERS, MONEY_TIERS, carStats } from './sim/config.js';
import { makeWorld } from './sim/world.js';
import { Run, DT, MAX_TURN } from './sim/run.js';
import { ahead, startOver, toCode, fromCode } from './sim/save.js';
import { load, persist, connect } from './ui/store.js';
import { cur, buy, buyGems, buyMeta, buyItem, useItem, settle, travel, levelOf, gemAt } from './sim/economy.js';
import { clamp, lerp } from './sim/rng.js';
import { deal, progress, missionText } from './sim/missions.js';
import * as ui from './ui/ui.js';
import { $, show, toast, hint } from './ui/ui.js';
import { openCheats } from './ui/cheats.js';
import { unlock, audioPref, setPref, prepare, music, mix, stretch, drive as hum, sfx, audioDebug, heard } from './ui/audio.js';

let save = load(), incoming = null;
const store = () => persist(save);

const stage = new Stage($('c'));
try { document.documentElement.style.setProperty('--film', `url(${filmGem(stage.r)})`); } catch (e) { console.warn('No gem film', e); }
const fx = new Fx(stage.scene), cam = stage.cam;
let mode = '', world, run, car, sling, pay, time = 0, modeT = 0, acc = 0;
let pull = 0, aim = 0, drag = null, steerPt = null, keys = {}, charging = false;
const holder = new THREE.Group(); stage.scene.add(holder);
const boosts = new Boosts(stage.scene, holder);
const ult = new Ultimate(), loot = new Loot(stage.scene), pickups = new Pickups(stage.scene), finale = new Finale(stage, fx), shop = new Workshop(stage.scene, fx), chest = new Chest(stage.scene.environment), calm = matchMedia('(prefers-reduced-motion: reduce)');
stage.puff = (x, y, z, big) => fx.one(x, y, z, Math.random() - 0.5, big ? 16 : 5, 0, big ? 1 : 0.55, 1, Math.random() < 0.7 ? '#ffffff' : '#ffd9b0', -1);
const pos = new THREE.Vector3(), prev = { x: 0, y: 0, z: 0, head: 0 }, camPos = new THREE.Vector3(0, 14, -14), look = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const bf = new THREE.Vector3(), br = new THREE.Vector3(), bu = new THREE.Vector3(), bm = new THREE.Matrix4(), tq = new THREE.Quaternion();
let markN = 0, beat = false, wasAir = false, lastPull = 0, shake = 0, spin = 0, squash = 0, coast = 0, fling = 0, orbit = 0.6, fov = 60;
const COLORS = ['#ffc917', '#d6232b', '#0b4ea2', '#ffffff', '#00a05a'];

function setMode(m) {
  if (m !== 'garage') shop.clear(); away(false);
  mode = m; modeT = 0; steerPt = null; drag = null; charging = false;
  show('garage', m === 'garage'); if (m === 'fling') ui.tray(save, run); show('hud', m === 'run' || m === 'fling'); show('result', false); show('meter', m !== 'garage'); hint(''); aimHint();
}
// The garage signs step aside while something new is shown off.
function away(on) { $('garage').classList.toggle('away', on); $('toast').classList.toggle('low', on); $('toast').classList.remove('up'); }
function dress() {
  const r = cur(save);
  if (car) holder.remove(car.group); car = buildCar(r.car); car.group.traverse((o) => { if (o.isMesh && o !== car.flame) o.castShadow = o.material.transparent !== true; }); holder.add(car.group);
  if (sling) stage.world.remove(sling.group); sling = buildSling(r.sling); sling.group.position.set(0, world.T.height(0, 2.6), 2.6); stage.world.add(sling.group);
  coinTint(stage.coinM.material, ui.COIN[Math.min(6, Math.floor(save.money / TIER))]);
}
function loadLevel() {
  shop.clear(); finale.stop(); prepare(LEVELS[save.level].id); world = makeWorld(LEVELS[save.level]); sling = null; stage.load(world); dress();
}
const aimHint = () => $('hint').classList.toggle('high', mode === 'aim');
function toGarage() {
  if (incoming) { const s = incoming; incoming = null; if (ahead(s, save)) { save = s; loadLevel(); toast('Progress loaded', 'green'); } }
  if (finale.stop()) dress(); shop.clear(); chest.stop(); show('loot', false);
  const r = cur(save); setMode('garage'); music('garage'); hum(); stretch(0); run = null; pull = aim = 0; spin = 0; coast = 0;
  pos.set(0, world.T.height(0, 0), 0); stage.resetRun(r.gems); stage.setBest(r.best); holder.quaternion.identity(); car.group.rotation.set(0, 0, 0); car.group.position.set(0, 0, 0); car.body.rotation.set(0, 0, 0); car.body.position.set(0, 0, 0); car.flame.visible = false;
  camPos.set(9, pos.y + 5, 9); look.set(0, pos.y, 1); deal(save); ui.garage(save, on);
  nudge();
}
// A treasure chest: the results step aside, it drops in, and a tap opens it. then() runs once the prize is taken.
let taken = null;
function openChest(prizes, then) {
  ui.chest(prizes); chest.start({ sfx, calm: calm.matches, open: () => { ui.chest(prizes, true); if (prizes.item === 'nova') { sfx.star(); shake = 1; } } });
  taken = () => { taken = null; chest.stop(); show('loot', false); sfx.tap(); then(); };
}
$('loot').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) chest.tap(); });
$('xGo').onclick = () => { if (chest.p < 0) chest.tap(); else if (chest.p > 1.1) taken?.(); };
$('result').addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) hurry(); });
const on = {
  buy(k) {
    if (shop.busy) return; unlock(); if (!buy(save, k)) return sfx.no();
    const lv = levelOf(save, k); store(); sfx.buy(); squash = 1; const color = ui.COIN[Math.min(6, Math.floor(lv / TIER))]; if (k === 'money') coinTint(stage.coinM.material, color);
    if (lv % TIER === 0) {
      const n = lv / TIER, name = { sling: SLING_TIERS, car: CAR_TIERS, money: MONEY_TIERS }[k][n];
      const ta = () => { if (k !== 'money') dress(); if (mode !== 'garage') return; sfx.tier(); toast(k === 'money' ? `${name} coins: 25% more pay` : `New: ${name}!`, { sling: 'orange', car: 'blue', money: 'green' }[k], 1800); $('toast').classList.toggle('low', shop.busy); for (const s of k === 'sling' ? [-3, 3] : [0]) fx.burst(s, pos.y + 2.5, k === 'sling' ? 2.6 : 0, 50, COLORS, 8, 0.3); squash = 1; if (!calm.matches) { $('glare').className = ''; void $('glare').offsetWidth; $('glare').className = 'go soft'; } };
      if (calm.matches) ta(); else { sfx.crank(0); away(true); shop.reveal(k, pos, ta, color); }
    } else { if (k !== 'money') dress(); if (!calm.matches) shop.fix(k, pos, sling, orbit, color, sfx); }
    ui.garage(save, on);
  },
  travel(i) { if (i === save.level) return; unlock(); if (travel(save, i)) { sfx.tap(); store(); loadLevel(); toGarage(); toast(LEVELS[i].name, 'green', 1500); } },
};
$('go').onclick = () => { unlock(); sfx.tap(); setMode('aim'); music('aim', LEVELS[save.level].id); ui.meter(LEVELS[save.level], 0, cur(save).best, cur(save).marks); hint('Pull back, then let go'); };
$('gemBtn').onclick = () => { unlock(); sfx.tap(); const b = { buy(id) { if (buyMeta(save, id)) { store(); sfx.gem(); } ui.tree(save, b); ui.garage(save, on); }, pack(n) { if (buyGems(save, n)) { store(); sfx.gem(); } else sfx.no(); ui.tree(save, b); ui.garage(save, on); }, item(id) { if (buyItem(save, id)) { store(); sfx.buy(); } else sfx.no(); ui.tree(save, b); ui.garage(save, on); } }; ui.tree(save, b); show('tree'); };
$('treeX').onclick = () => { sfx.tap(); show('tree', false); };
const soundText = () => { for (const [id, k, name] of [['music', 'music', 'Music'], ['mute', 'sound', 'Sound']]) { const v = audioPref[k]; $(id).innerHTML = `<svg class="ico"><use href="#${k === 'music' ? 'note' : v ? 'son' : 'soff'}"/></svg><span>${name} ${v ? 'on' : 'off'}</span>`; $(id).setAttribute('aria-pressed', v); } }; soundText();
$('music').onclick = () => { unlock(); setPref('music', !audioPref.music); sfx.tap(); soundText(); };
$('mute').onclick = () => { unlock(); setPref('sound', !audioPref.sound); sfx.tap(); soundText(); };
$('reset').onclick = () => { sfx.tap(); show('ask'); }; $('askNo').onclick = () => { sfx.tap(); show('ask', false); };
$('askYes').onclick = () => { save = startOver(save); incoming = null; persist(save, true); show('ask', false); loadLevel(); toGarage(); toast('Fresh start!', 'orange'); };
// Every way to put a whole new state in place goes through here.
const swap = (s, whole) => { save = s; incoming = null; persist(save, whole); loadLevel(); toGarage(); };
$('cheat').onclick = () => { unlock(); sfx.tap(); $('cSay').textContent = ''; $('cCode').value = toCode(save); openCheats(save, sfx.tap); show('cheats'); };
$('cNo').onclick = () => { sfx.tap(); show('cheats', false); };
$('cSave').onclick = () => { openCheats.apply(save); swap(save, false); show('cheats', false); sfx.tier(); toast('Cheats saved!', 'orange'); };
const copy = async (say, box) => { const c = toCode(save); let ok = true; try { await navigator.clipboard.writeText(c); } catch { ok = false; if (box) { box.value = c; box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch {} } } say.textContent = ok ? 'Copied. Paste it into Notes to keep it.' : "This device didn't allow copying. Open Cheats, then hold the code to select and copy it."; };
$('cCopy').onclick = () => { sfx.tap(); $('cCode').value = toCode(save); copy($('cSay'), $('cCode')); };
$('kCopy').onclick = () => { sfx.tap(); copy($('kSay')); };
$('kNo').onclick = () => { sfx.tap(); show('risk', false); };
$('cLoad').onclick = () => { const s = fromCode($('cCode').value, save); if (!s) { sfx.no(); $('cSay').textContent = "That code isn't complete. Copy all of it, starting with GTD1, and try again."; return; } swap(s, true); show('cheats', false); sfx.tier(); toast('Game loaded!', 'green'); };
let place = 'wait', warned = false;
const inFrame = (() => { try { return window.top !== window; } catch { return true; } })();
// iPad and iPhone: a page left in Safari can be forgotten, and the home screen app does not share its saves.
const loose = !inFrame && navigator.standalone === false && navigator.maxTouchPoints > 1;
if (loose) {
  $('kHead').textContent = 'Put the game on your home screen';
  $('kHow').innerHTML = 'Tap Safari\'s <b>Share</b> button, then <b>Add to Home Screen</b>. Always play from that icon, and your progress stays on this device by itself.';
  $('kWhy').textContent = 'The home screen game starts fresh. To bring this game along, copy its save code, then load it from Cheats over there.';
}
if (import.meta.env.PROD && !inFrame && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}); // lets the game open with no internet
function nudge() { if (place === 'device' && !warned && mode === 'garage' && (loose || (inFrame && save.runs > 0))) { warned = true; $('kSay').textContent = ''; show('risk'); } }
function showPlace(w) { place = w; if (loose) nudge(); const risky = w === 'device' && (inFrame || loose), e = $('where'); e.textContent = w === 'wait' ? 'Connecting' : w === 'account' ? 'Saved to your account' : !risky ? 'Saved on this device' : loose ? 'Add to home screen' : 'Sign in to save'; e.className = risky ? 'risky' : ''; e.disabled = !risky; }
$('where').onclick = () => { sfx.tap(); $('kSay').textContent = ''; show('risk'); };
$('rocket').onclick = null; $('rocket').addEventListener('pointerdown', (e) => { e.stopPropagation(); fire(); });
$('quit').onclick = () => { if (run && !run.done) run.end('stop'); };
function use(id) {
  if (mode !== 'run' || !useItem(save, run, id)) return;
  store(); hint('');
}
$('tray').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (b) { e.stopPropagation(); use(b.dataset.k); } });
function fire() { if (mode === 'run' && run.fire()) { hint(''); } }

// Touch: pull back to launch, then hold either side of the screen to steer. Farther out steers harder.
const T = $('touch');
T.addEventListener('pointerdown', (e) => {
  unlock(); try { T.setPointerCapture(e.pointerId); } catch {}
  if (mode === 'garage') { if (shop.busy) shop.end(); } else if (mode === 'outro') finale.skip();
  if (mode === 'aim') drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  else if (mode === 'run' || mode === 'fling') steerPt = { id: e.pointerId, x: e.clientX };
});
T.addEventListener('pointermove', (e) => {
  if (drag?.id === e.pointerId) { pull = clamp((e.clientY - drag.y) / (innerHeight * 0.32), 0, 1); aim = clamp((e.clientX - drag.x) / (innerWidth * 0.35), -1, 1); }
  if (steerPt?.id === e.pointerId) steerPt.x = e.clientX;
});
const up = (e) => { if (drag?.id === e.pointerId) { drag = null; release(); } if (steerPt?.id === e.pointerId) steerPt = null; };
T.addEventListener('pointerup', up); T.addEventListener('pointercancel', (e) => { if (drag?.id === e.pointerId) { drag = null; pull = 0; } up(e); });
for (const ev of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(ev, (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  if (e.repeat) return; keys[e.code] = 1;
  if (e.code === 'Space') { if (mode === 'aim') { charging = true; unlock(); e.preventDefault(); } else if (mode === 'run') { fire(); e.preventDefault(); } }
  const n = /^Digit([1-9])$/.exec(e.code); if (n && mode === 'run' && POWERUPS[n[1] - 1]) use(POWERUPS[n[1] - 1].id);
});
addEventListener('keyup', (e) => { keys[e.code] = 0; if (e.code === 'Space' && charging) { charging = false; release(); } });
addEventListener('blur', () => { keys = {}; steerPt = null; });

function release() {
  if (mode !== 'aim') return;
  if (pull < 0.15) { pull = 0; aim = 0; return; }
  const r = cur(save); run = new Run(world, carStats(r.sling, r.car, save.meta, LEVELS[save.level]), r.gems); markN = r.marks;
  setMode('fling'); music('run', LEVELS[save.level].id); stretch(0); beat = r.best < 60; wasAir = false; fling = 0; pickups.clear(); told.clear(); if (!r.runs && LEVELS[save.level].tip) toast(LEVELS[save.level].tip, 'yellow', 2600); sfx.sling(pull); prev.x = 0; prev.y = pos.y; prev.z = 0; prev.head = aim * 0.4;
}
// Say so the moment a mission is done, not only at the end of the run.
const told = new Set(); let missT = 0;
function missions(dt) {
  if ((missT += dt) < 0.25) return; missT = 0;
  for (const m of save.missions.list) if (!told.has(m) && progress(m, run) >= m.n) { told.add(m); sfx.quest(); ui.done(missionText(m)); fx.burst(pos.x, pos.y + 2.5, pos.z, 14, COLORS, 7, 0.25, run.speed); }
}
function events() {
  for (const e of run.events) {
    const x = run.x, y = run.y, z = run.z, d = stage.th.dust;
    if (e.t === 'coin') { sfx.coin(); const c = world.coins[e.i], tint = stage.coinM.material.color; if (!calm.matches) { cam.updateMatrixWorld(); pickups.grab(c, cam, tint, e.n); for (let i = 0; i < 4; i++) fx.one(c.x, c.y, c.z, Math.random() * 8 - 4, 2 + Math.random() * 4, run.speed * 0.95, 0.16, 0.45, i % 2 ? '#ffffff' : tint, 14); } }
    if (e.t === 'gem') { sfx.gem(); toast('Gem found!', 'blue'); stage.winGem(e.id); fx.burst(x, y + 1.5, z, 24, ['#3be0ff', '#fff'], 7, 0.3, run.speed * 0.8); }
    if (e.t === 'smash') { sfx.smash(); stage.hide(e.i); fx.burst(e.o.x, e.o.y + 0.6, e.o.z, 16, { bush: ['#4d9a38', '#e86a8a'], crate: ['#d9a441', '#8a5a2e'], fence: ['#f4f1e8', '#a87c42'], tree: ['#4d9a38', '#8a5a2e', '#6fbf4a'], house: ['#c23b2e', '#f7f0de', '#8a5a38'], rock: ['#9a9a9a', '#c9c4b8'] }[e.o.kind] || ['#ffe14a', '#ffffff'], e.star ? 10 : 6, 0.4, run.speed * 0.6); shake = Math.max(shake, 0.25); }
    if (e.t === 'bump') { sfx.bump(clamp(e.p / 25, 0, 1)); shake = Math.max(shake, clamp(e.p / 25, 0.2, 1)); fx.burst((x + e.o.x) / 2, y + 1, z + 0.5, 16, ['#ffc917', '#fff', d], 7, 0.25, run.speed * 0.5); }
    if (e.t === 'saved') { sfx.crash(); shake = 1; stage.hide(e.i); toast('Crash cage saved you!', 'orange'); fx.burst(e.o.x, e.o.y + 2, e.o.z, 60, ['#c23b2e', '#f7f0de', '#8a5a38'], 12, 0.8, run.speed * 0.6); }
    if (e.t === 'land') { if (e.p > 2) { sfx.land(clamp(e.p / 14, 0, 1)); squash = clamp(e.p / 8, 0.3, 1); fx.burst(x, y + 0.2, z, 14, [d], 5, 0.45, run.speed * 0.6, 6); shake = Math.max(shake, clamp(e.p / 30, 0, 0.6)); } if (e.air > 1.6) toast(`${e.air.toFixed(1)} s of air`, 'yellow', 900); }
    if (e.t === 'pad') {
      stage.squish(e.o); squash = 1;
      if (e.k === 'jelly') { sfx.boing(); fx.burst(x, y + 0.3, z, 22, ['#ff3f8f', '#4fd06a', '#a05cff', '#ffffff'], 8, 0.35, run.speed * 0.6, 9); }
      if (e.k === 'geyser') { sfx.geyser(); shake = Math.max(shake, 0.7); toast('Whoosh!', 'orange', 800); fx.burst(x, y + 0.3, z, 60, ['#ffffff', '#ffe9d0', '#ffb35a'], 11, 0.6, run.speed * 0.4, -2, 1.3); }
      if (e.k === 'boost') { sfx.boost(); shake = Math.max(shake, 0.35); fx.burst(x, y + 0.4, z - 1, 36, ['#ff5a6a', '#ffd23f', '#4fe08a', '#4fb8ff', '#c070ff'], 8, 0.35, run.speed * 0.5, 2); }
    }
    if (e.t === 'boo') { sfx.boo(); stage.scare(e.i); if (!e.star) { shake = Math.max(shake, 0.5); toast('Boo!', 'blue', 800); } fx.burst(e.x, y + 1.5, e.z, 24, ['#ffffff', '#c9b8ff'], 6, 0.4, run.speed * 0.5, -3); }
    if (e.t === 'use') {
      if (e.k === 'jump') { sfx.boing(); squash = 1; toast('Boing!', 'green', 800); fx.burst(x, y + 0.2, z, 26, [d, '#ffffff'], 8, 0.4, run.speed * 0.5, 8); }
      if (e.k === 'chili') { sfx.chili(); shake = Math.max(shake, 0.7); toast('Red hot!', 'red', 1000); fx.burst(x, y + 1, z - 1, 40, ['#ff3a14', '#ffb21f', '#fff3b0'], 9, 0.5, run.speed * 0.5, 2); }
      if (e.k === 'star') { sfx.star(); toast('Superstar!', 'yellow', 1200); fx.burst(x, y + 1.5, z, 50, ['#ffe14a', '#ff6ad5', '#5ae8ff', '#8dff6a'], 9, 0.4, run.speed * 0.7); }
      if (e.k === 'nova') { if (calm.matches) blast(); else { mode = 'film'; pickups.clear(); ult.start(stage, car, holder, !!save.seen.nova); show('hud', false); show('meter', false); $('toast').hidden = true; hum(); sfx.nova(); shake = 0.8; save.seen.nova = 1; store(); } }
      if (e.k === 'flag') { sfx.flag(); toast('Double pay!', 'yellow', 1100); }
      if (e.k === 'chute') { sfx.tap(); toast(run.air ? 'Parachute ready!' : 'Opens on your next big jump', 'blue', 1100); }
    }
    if (e.t === 'spent') { sfx.boost(); fx.burst(x, y + 1, z, 50, COLORS, 10, 0.5, run.speed * 0.8); }
    if (e.t === 'chute') { sfx.chute(); toast('Wheee!', 'blue', 900); }
    if (e.t === 'skip') { sfx.skip(); fx.burst(x, y + 0.4, z, 34, [stage.th.water, '#ffffff'], 7, 0.4, run.speed * 0.5, 12); }
    if (e.t === 'rocket') sfx.rocket(); if (e.t === 'rocket') shake = Math.max(shake, 0.5);
    if (e.t === 'splash') { sfx.splash(); shake = 0.6; fx.burst(x, y + 0.6, z, 90, [stage.th.water, '#ffffff', stage.th.water], 9, 0.36, 2, 14, 1.3); toast(LEVELS[save.level].lava ? 'Sizzle!' : 'Splash!', LEVELS[save.level].lava ? 'orange' : 'blue'); }
    if (e.t === 'crash') { sfx.crash(); shake = 1.4; fx.burst(x, y + 1.5, z + 1, 70, ['#3a3a40', '#ff8a1f', '#c23b2e', '#ddd'], 11, 0.42, -4); }
    if (e.t === 'finish') { sfx.win(); toast('Finish!', 'red', 2400); coast = Math.min(60, run.air ? run.vh : run.v); for (let i = -3; i <= 3; i++) fx.burst(i * 8, y + 5, z + 14, 26, COLORS, 10, 0.45, coast * 0.5, 7, 2.2); }
  }
  run.events.length = 0;
}
// The film is over, or was skipped: back on the road, at a silly speed.
function blast() {
  if (ult.on) { if (!ult.boomed) sfx.novaGo(); ult.stop(); mode = 'run'; acc = 0; show('hud'); show('meter'); } else sfx.novaGo();
  pose(run.head, run.slope, 0, 1, 1e3); shake = 1.6; squash = 1; stage.render(); $('glare').className = ''; void $('glare').offsetWidth; $('glare').className = 'go';
  camPos.set(pos.x, pos.y + 5, pos.z - 10); look.set(pos.x, pos.y + 2, pos.z + 11); for (let i = 0; i < 3; i++) fx.burst(pos.x, pos.y + 1, pos.z + i * 6, 26, ['#ffffff', '#ffd23f', '#ff5a9d', '#5ad1ff', '#a86bff'], 14, 0.32, 60);
}
$('ult').addEventListener('pointerdown', (e) => { e.stopPropagation(); if (ult.on && ult.t > 0.6 && !$('uSkip').hidden) blast(); });
// Stand the car on the slope it is driving on.
function pose(head, sl, cr, dt, k = 14) {
  const sh = Math.sin(head), ch = Math.cos(head); bf.set(sh, sl, ch).normalize(); br.set(ch, cr, -sh).normalize(); bu.crossVectors(bf, br).normalize(); br.crossVectors(bu, bf);
  bm.makeBasis(br, bu, bf); tq.setFromRotationMatrix(bm); holder.quaternion.slerp(tq, 1 - Math.exp(-k * dt));
}
function wheels(dist, steer) { car.wheels.forEach((w, i) => { w.rotation.order = 'YXZ'; w.rotation.x += dist / w.userData.r; w.rotation.y = (i < 2 ? steer * 0.45 : 0) + w.userData.wob * Math.sin(w.rotation.x); }); }

function frame(dt) {
  if (mode === 'film') {
    if (ult.inWorld) {
      time += dt; const up = ult.world(dt, pos, camPos, look, run.head); holder.position.set(pos.x, pos.y + up, pos.z); holder.rotateY(dt * 1.4 * Math.min(1, ult.t)); fov = 58;
      for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, r = 3 + Math.random() * 4; fx.one(pos.x + Math.cos(a) * r, pos.y + 0.4, pos.z + Math.sin(a) * r, 0, 5 + Math.random() * 6, 0, 0.22, 0.8, ['#9fd8ff', '#ffffff', '#c9a0ff'][i], -6); }
      shake *= Math.exp(-6 * dt); shake = Math.max(shake, ult.t * 0.12); cam.position.copy(camPos).add(v1.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(shake * 0.6)); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(look);
      fx.update(dt, cam.position); stage.update(pos, time, dt, run.taken, run.t); stage.render(); return;
    }
    if (ult.film(dt, () => sfx.novaGo())) blast();
    return;
  }
  const real = dt, H = world.T.height;
  if (mode === 'outro') dt *= finale.pace(); // the finish and the crashes play in slow motion
  else if (mode === 'run' && !calm.matches && !(run.nova > 0) && LEVELS[save.level].length - run.dist < run.speed * 0.2) dt *= 0.35; // and so does the last moment before the line
  time += dt; modeT += dt;
  if (mode === 'garage') {
    orbit += dt * 0.22; const narrow = innerWidth < innerHeight;
    const R = narrow ? 13 : 10.5; v1.set(Math.sin(orbit) * R, pos.y + 4.2, 1.2 + Math.cos(orbit) * R); camPos.lerp(v1, 1 - Math.exp(-3 * dt)); look.lerp(v2.set(0, pos.y + (narrow ? 0 : 0.2), 1), 1 - Math.exp(-6 * dt)); fov = lerp(fov, 50, 0.1);
    sling.stretch(0, 0.9, -4.6 + 0.0);
    const w = shop.update(dt); sling.group.scale.setScalar(w.grow); sling.group.visible = !(shop.busy && shop.k !== 'sling'); holder.quaternion.setFromAxisAngle(v1.set(0, 1, 0), w.yaw);
    if (shop.busy) { const big = shop.k === 'sling', D = (big ? 14.5 : 9.2) * (narrow ? 1.45 : 1); v1.set(Math.sin(orbit) * D, pos.y + (big ? 4.6 : 3.4), (big ? 2.2 : 0) + Math.cos(orbit) * D); camPos.lerp(v1, 1 - Math.exp(-7 * dt)); look.lerp(v2.set(0, pos.y + (big ? 2.4 : 0.9), big ? 2 : 0), 1 - Math.exp(-9 * dt)); }
    else if ($('garage').classList.contains('away')) away(false);
  } else if (mode === 'aim') {
    if (charging) pull = Math.min(1, pull + dt * 1.1);
    if (charging) aim = clamp(aim + ((keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0)) * dt, -1, 1);
    const px = -aim * pull * 2.6, pz = -pull * 6.5; pos.set(px, H(px, pz), pz); holder.quaternion.setFromAxisAngle(v1.set(0, 1, 0), aim * pull * 0.4);
    sling.stretch(px, 0.9, pz - 4.6);
    v1.set(px * 0.6, pos.y + 6.2 + pull * 1.5, -15 - pull * 5); camPos.lerp(v1, 1 - Math.exp(-5 * dt)); look.lerp(v2.set(0, pos.y + 1.5, 12), 1 - Math.exp(-6 * dt)); fov = lerp(fov, 60 - pull * 6, 0.12);
    if (pull > 0.02) hint(pull < 0.15 ? 'Pull farther back' : `Power ${Math.round(pull * 100)}%`); else hint('Pull back, then let go');
    if (pull > 0.95) shake = Math.max(shake, 0.06);
    stretch(pull, Math.abs(pull - lastPull) > dt * 0.08); mix({ pull }); lastPull = pull;
  } else if (mode === 'fling') {
    fling = Math.min(1, fling + dt / 0.16); const q = fling * fling, px = -aim * pull * 2.6 * (1 - q), pz = -pull * 6.5 * (1 - q); pos.set(px, H(px, pz), pz);
    sling.stretch(px, 0.9, Math.min(1, pz - 4.6 + q * 5.6)); look.lerp(v2.set(0, pos.y + 1.5, 20), 1 - Math.exp(-6 * dt));
    if (fling >= 1) { ui.distance(0, false); run.launch(pull, aim * 0.4); mode = 'run'; show('hud'); acc = 0; fx.burst(0, pos.y + 0.3, 0, 26, [stage.th.dust], 6, 0.5, 6, 6); if (save.runs < 3) hint('Hold left or right to turn, let go to drive on'); }
  }
  if (mode === 'run' || mode === 'outro') {
    if (mode === 'run') {
      const k = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
      const scr = steerPt ? clamp((steerPt.x - innerWidth / 2) / (innerWidth * 0.36), -1, 1) : k * 0.8;
      run.input = -scr; // the camera looks along +z, so screen right is -x
      acc += dt; while (acc >= DT && !run.done) { prev.x = run.x; prev.y = run.y; prev.z = run.z; prev.head = run.head; run.step(); acc -= DT; }
      const a = run.done ? 1 : clamp(acc / DT, 0, 1), oz = pos.z, ox = pos.x;
      pos.set(lerp(prev.x, run.x, a), lerp(prev.y, run.y, a), lerp(prev.z, run.z, a)); wheels(Math.hypot(pos.z - oz, pos.x - ox), run.steer);
      events(); if (mode === 'film') return; missions(dt);
      const gem = gemAt(save, markN + 1); // each new tenth of the level pays a gem, so say so as it happens
      if (gem && run.dist >= gem) { markN++; if (markN < 10) { sfx.gem(); stage.winGem(); toast(`Gem for ${gem.toLocaleString('en-US')} m!`, 'blue', 1300); fx.burst(pos.x, pos.y + 2, pos.z, 22, ['#3be0ff', '#fff'], 7, 0.3, run.speed); } }
      const sl = run.air ? clamp(run.vy / Math.max(run.vh, 6), -0.7, 0.7) * 0.7 : run.slope; pose(run.head, sl, run.air ? 0 : run.cross, dt, run.air ? 4 : 14);
      car.body.rotation.z = lerp(car.body.rotation.z, run.steer * 0.09, 0.15);
      const burn = run.burn > 0 || run.chili > 0; car.flame.visible = burn; if (burn) { const p = Math.min(2.2, Math.sqrt(run.st.rocketAcc / 18)); car.flame.scale.set(p, p, p * (0.8 + Math.random() * 0.5)); fx.one(pos.x, pos.y + 0.9, pos.z - 3.5, Math.random() * 3 - 1.5, 1, 0, 0.7, 0.6, Math.random() < 0.5 ? '#ff8a1f' : '#f3f3f3', -3); shake = Math.max(shake, 0.14); }
      if (run.nova > 0) shake = Math.max(shake, 0.3);
      if (!run.air && run.v > 8 && Math.random() < run.v * dt * (run.road ? 0.35 : 2)) fx.one(pos.x + (Math.random() - 0.5) * 2, pos.y + 0.2, pos.z - 1.6, Math.random() * 2 - 1, 1.6, run.v * 0.35, 0.2, 0.5, stage.th.dust, 3);
      const rough = !run.air && !run.road && run.v > 6; if (rough) shake = Math.max(shake, 0.05 + run.v * 0.0016);
      $('speed').classList.toggle('off', rough); $('sUnit').textContent = rough ? 'off road' : 'km/h';
      if (run.air && !wasAir && run.v > 14 && run.vy > 1.5) sfx.jump(clamp(run.vy / 9, 0.35, 1)); wasAir = run.air;
      const best = cur(save).best, len = LEVELS[save.level].length;
      if (!beat && run.dist > best) { beat = true; if (!run.done) { sfx.record(); toast('New record!', 'yellow', 1300); } }
      hum({ speed: run.speed, air: run.air, burn, rough, tier: Math.floor(cur(save).car / TIER) });
      ui.distance(run.dist, run.dist > best && best > 0);
      mix({ speed: run.speed, air: run.air, burn: burn || run.star > 0, dt, near: Math.max(clamp((run.dist / len - 0.8) / 0.12, 0, 1), best > 60 ? clamp(1 - (best - run.dist) / 90, 0, 1) * (run.dist < best + 160 ? 1 : 0) : 0) });
      $('sNum').textContent = Math.round(run.speed * 3.6); $('cNum').textContent = run.coins - pickups.coming; $('rNum').textContent = run.rockets || (burn ? '' : 0); $('rNum').hidden = run.st.rockets < 2;
      $('rocket').className = 'round' + (run.rockets < 1 ? ' off' : run.stall > 0 ? ' now' : ''); $('wheel').firstElementChild.style.transform = `translateX(${-run.aim / MAX_TURN * 100}px)`;
      run.spare = (save.items.chili > 0 && !run.used.chili) || (save.items.nova > 0 && !run.used.nova); ui.tray(save, run);
      if (run.stall > 0.1 && run.rockets > 0) hint('Fire your rocket!'); else if (run.stall > 0.1 && run.spare) hint(save.items.nova > 0 && !run.used.nova ? 'Swallow the solar system!' : 'Eat your chili pepper!'); else if (save.runs < 4 && rough && run.t > 3) hint('The road is faster'); else if (run.t > 4 || save.runs >= 3) hint('');
      if (run.done) { mode = 'outro'; modeT = 0; pickups.clear(); hint(''); show('hud', false); pay = settle(save, run); store(); hum(); music(run.finished ? 'won' : 'lost', LEVELS[save.level].id); if (run.why === 'stop') sfx.sad(); car.flame.visible = false; ui.done(); finale.start(run, car, holder, pos, camPos, calm.matches); if (finale.on) { show('meter', false); $('toast').classList.add('up'); } if (run.finished) { spin = run.head; sfx.cheer(); } }
    } else {
      finale.update(real, dt, time, car, pos, H, sfx);
      if (run.finished) { // Roll on down the road past the crowd, and stop within 50 m however fast it was.
        coast -= coast * Math.min(1, Math.max(0.8, run.speed / 46) * dt); pos.z += coast * dt; pos.x += (world.T.roadX(pos.z) - pos.x) * Math.min(1, 1.2 * dt); spin *= Math.exp(-3 * dt);
        const g = H(pos.x, pos.z), w = finale.yaw; pos.y = Math.max(g, pos.y - 12 * dt); pose(spin + w, (H(pos.x + Math.sin(spin + w), pos.z + Math.cos(spin + w)) - g), 0, dt, w ? 60 : 14); wheels(coast * dt, 0);
      }
      if (run.why === 'water') { const w = world.T.waterAt(pos.x, pos.z); pos.y = Math.max(w - 1.1, pos.y - dt * 1.3); pose(run.head, 0.5 * Math.min(1, modeT), 0.15, dt, 3); }
      if (finale.ready && $('result').hidden) {
        show('meter', false); $('toast').hidden = true;
        ui.result(save, pay, run, { back: toGarage, next() { on.travel(save.level + 1); }, chest: openChest }, calm.matches);
      }
    }
    // Chase camera
    const nova = mode === 'run' && run.nova > 0, sp = nova ? 20 : mode === 'run' ? run.speed : run.finished ? coast : 0, hd = mode === 'run' ? run.head : 0, back = 8.6 + sp * 0.045, hi = 4.1 + sp * 0.022, port = innerWidth < innerHeight ? 1.35 : 1;
    v1.set(pos.x - Math.sin(hd * 0.75) * back * port, pos.y + hi * port, pos.z - Math.cos(hd * 0.75) * back * port); const kx = 1 - Math.exp(-7 * dt), kz = 1 - Math.exp(-(nova ? 90 : 16) * dt);
    camPos.x += (v1.x - camPos.x) * kx; camPos.y += (v1.y - camPos.y) * kx; camPos.z = mode === 'run' && modeT + (run.t || 0) < 0.6 ? camPos.z + (v1.z - camPos.z) * (1 - Math.exp(-9 * dt)) : v1.z + (camPos.z - v1.z) * (1 - kz);
    camPos.y = Math.max(camPos.y, H(camPos.x, camPos.z) + 1.8);
    v2.set(pos.x + Math.sin(hd) * 9, pos.y + 1.6, pos.z + 11); look.x += (v2.x - look.x) * kx; look.y += (v2.y - look.y) * kx; look.z = v2.z; fov = lerp(fov, 58 + clamp(sp * 0.32, 0, 22) + (nova ? 26 : mode === 'run' && run.burn > 0 ? 8 : 0), 1 - Math.exp(-4 * dt));
    if (mode === 'outro' && finale.on) { finale.camera(camPos, look, pos, H, run.why === 'water' ? world.T.waterAt(pos.x, pos.z) : undefined); fov = lerp(fov, 52, 1 - Math.exp(-4 * real)); }
    ui.meter(LEVELS[save.level], run.dist, mode === 'run' ? cur(save).best : Math.max(pay.old, 0), markN);
    if (run.t > 0.4) sling.stretch(0, 0.9, 0.4 + Math.sin(run.t * 26) * Math.exp(-run.t * 2.5));
  }
  squash *= Math.exp(-7 * dt); const sq = Math.sin(squash * 6) * squash * 0.2; car.group.scale.set(1 + sq, 1 - sq, 1 + sq);
  holder.position.copy(pos); shake *= Math.exp(-6 * dt);
  cam.position.copy(camPos); if (shake > 0.01) cam.position.add(v1.set(Math.random() - 0.5, Math.random() - 0.5, 0).multiplyScalar(shake * 0.8));
  if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.lookAt(look); chest.update(real); pickups.update(dt, cam); boosts.update(dt, time, run, pos, car, fx); loot.update(dt, time, run, pos, holder, car); fx.update(dt, cam.position); stage.update(pos, time, dt, run?.taken, run && !run.done ? run.t : time); stage.render(chest.on ? chest : null);
}
const size = () => stage.resize(innerWidth, innerHeight); addEventListener('resize', size); size();
let lastT = 0; const loop = (t) => { requestAnimationFrame(loop); const raw = (t - lastT) / 1000; lastT = t; const dt = Math.min(raw, 0.05); if (dt <= 0) return; if (raw < 0.2) stage.watch(raw); frame(dt); };
// Signs in the world are drawn with the same lettering, so wait for it.
Promise.race([document.fonts.load('900 40px Overpass'), new Promise((r) => setTimeout(r, 1500))]).catch(() => {}).then(() => {
  loadLevel(); toGarage(); requestAnimationFrame((t) => { lastT = t; loop(t); });
  connect(save, (s) => { incoming = s; if (mode === 'garage') toGarage(); }, showPlace, (theirs, mine, pick) => { ui.twoSaves(theirs, mine, (m) => { sfx.tap(); show('two', false); pick(m); }); show('two'); });
  if (import.meta.env.DEV) window.game = { chest, finale, shop, get save() { return save; }, get run() { return run; }, get mode() { return mode; }, audio: audioDebug, heard, use, stage, frame, on, store, setSave(f) { f(save); store(); loadLevel(); toGarage(); }, set cam(v) { camPos.set(...v); } };
});
