// The mixer: plays the finished songs and effects, and moves the layers with the run.
// The recordings are made by tools/record.js from the score and instruments in tools/studio.
import MIX from './mix.json';
const { songs: SONGS, fx: FX, pre: PRE } = MIX, STEMS = ['bed', 'drums', 'lead'], SR = 32000;

const PREF = 'go-the-distance-sound', pref = { music: true, sound: true };
try { Object.assign(pref, JSON.parse(localStorage.getItem(PREF) || '{}')); } catch {}
export const audioPref = pref;
export function setPref(k, v) { pref[k] = v; try { localStorage.setItem(PREF, JSON.stringify(pref)); } catch {} if (A) { glide(musicOn.gain, pref.music ? 0.8 : 0, 0.05); glide(fxBus.gain, pref.sound ? 0.9 : 0, 0.03); } }

let A, master, musicOn, musicDuck, tone, fxBus, live = null;
const glide = (p, v, s = 0.2) => p.setTargetAtTime(v, A.currentTime, s);
const memo = new Map(); // only send the audio thread a change worth hearing
const ease = (id, p, v, s) => { const o = memo.get(id); if (o !== undefined && Math.abs(o - v) <= Math.abs(o) * 0.02 + 0.0004) return; memo.set(id, v); glide(p, v, s); };

// Load ahead of the first tap: effects, then the garage tune, then this level's song.
const fx = {}, songs = new Map(); let queue = Promise.resolve();
const later = (f) => (queue = queue.then(f).catch((e) => console.warn('Sound not loaded', e)));
const load = async (name) => { const r = await fetch(`./audio/${name}.mp3`); if (!r.ok) throw new Error(`${name} ${r.status}`); const b = await r.arrayBuffer(); return new Promise((ok, no) => { const p = new OfflineAudioContext(2, 1, SR).decodeAudioData(b, ok, no); p?.catch?.(no); }); };
function song(id) {
  if (!songs.has(id)) { songs.set(id, null); later(async () => { if (!songs.has(id)) return; try { const b = await Promise.all(STEMS.map((n) => load(`${id}-${n}`))); if (songs.has(id)) { songs.set(id, b); sync(); } } catch (e) { songs.delete(id); throw e; } }); }
  return songs.get(id);
}
let asked = false;
function effects() {
  if (asked) return; asked = true;
  later(async () => { try {
    // One recording holds every effect. It opens with a click, which shows exactly where this browser put the start.
    const b = await load(MIX.fxFile || 'fx'), d = b.getChannelData(0); let at = 0; while (at < SR && Math.abs(d[at]) < 0.35) at++;
    for (const [n, [from, len, peak]] of Object.entries(FX)) { const a = at + Math.round(from * SR), c = new AudioBuffer({ length: Math.round(len * SR), numberOfChannels: 2, sampleRate: SR }); for (let q = 0; q < 2; q++) c.copyToChannel(b.getChannelData(q).subarray(a, a + c.length), q); fx[n] = { buf: c, peak }; }
  } catch (e) { asked = false; throw e; } });
}
export function prepare(level) {
  effects(); song('garage');
  for (const id of [...songs.keys()]) if (id !== 'garage' && id !== level && id !== playing?.id) songs.delete(id); // songs are big: keep two
  song(level);
}

export function unlock() {
  if (A) { if (A.state !== 'running' && !document.hidden) A.resume().catch(() => {}); return; }
  try {
    A = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); const G = (v) => { const g = A.createGain(); g.gain.value = v; return g; };
    master = A.createDynamicsCompressor(); master.threshold.value = -11; master.ratio.value = 8; master.knee.value = 8; master.attack.value = 0.003; master.release.value = 0.2; const trim = G(0.86); master.connect(trim).connect(A.destination);
    musicOn = G(pref.music ? 0.8 : 0); musicDuck = G(1); tone = A.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 16000; tone.Q.value = 0.6; tone.connect(musicDuck).connect(musicOn).connect(master); fxBus = G(pref.sound ? 0.9 : 0); fxBus.connect(master);
    const loop = (buf, type, f, q = 0.7) => { const s = A.createBufferSource(), b = A.createBiquadFilter(), g = G(0); s.buffer = buf; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g).connect(fxBus); s.start(0, Math.random()); return { s, b, g }; };
    const n = new AudioBuffer({ length: A.sampleRate * 2, numberOfChannels: 1, sampleRate: A.sampleRate }); { const x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const osc = (type) => { const o = A.createOscillator(); o.type = type; o.frequency.value = 40; o.start(); return o; };
    // Gravel: noise with hard little knocks in it.
    const gr = new AudioBuffer({ length: A.sampleRate * 2, numberOfChannels: 1, sampleRate: A.sampleRate }), d = gr.getChannelData(0); let e = 0, l = 0; for (let i = 0; i < d.length; i++) { if (Math.random() < 34 / A.sampleRate) e = 0.4 + Math.random() * 0.6; e *= 1 - 90 / A.sampleRate; l += ((Math.random() * 2 - 1) - l) * 0.3; d[i] = l * (0.25 + e * 2.2); }
    const sq = new AudioBuffer({ length: Math.floor(A.sampleRate * 0.62), numberOfChannels: 1, sampleRate: A.sampleRate }), sd = sq.getChannelData(0); let ph = 0; for (let i = 0; i < sd.length; i++) { const t = i / A.sampleRate, k = t < 0.13 ? t / 0.13 : t > 0.3 && t < 0.4 ? (t - 0.3) / 0.1 : -1; if (k >= 0) { ph += ((t < 0.2 ? 1250 + 480 * k : 1720 - 420 * k) * 2 * Math.PI) / A.sampleRate; sd[i] = Math.sin(ph) * Math.sin(k * Math.PI) * 0.6; } }
    const eng = A.createBiquadFilter(), engG = G(0), e1 = osc('sawtooth'), e2 = osc('square'), e2g = G(0.5); eng.type = 'lowpass'; eng.Q.value = 3; e1.connect(eng); e2.connect(e2g).connect(eng); eng.connect(engG).connect(fxBus);
    const hot = osc('sawtooth'), hotF = A.createBiquadFilter(), hotG = G(0); hot.frequency.value = 38; hotF.type = 'lowpass'; hotF.frequency.value = 240; hot.connect(hotF).connect(hotG).connect(fxBus);
    const ten = osc('sawtooth'), tenF = A.createBiquadFilter(), tenG = G(0); tenF.type = 'lowpass'; tenF.Q.value = 6; ten.connect(tenF).connect(tenG).connect(fxBus);
    live = { wind: loop(n, 'bandpass', 300), roll: loop(n, 'lowpass', 120), gravel: loop(gr, 'lowpass', 1800), fire: loop(n, 'lowpass', 900), creak: loop(gr, 'bandpass', 900, 5), squeak: loop(sq, 'highpass', 500), eng, engG, e1, e2, hotG, ten, tenF, tenG };
    sync();
  } catch (e) { console.warn('No sound', e); A = null; live = null; }
}
// Safari only starts sound on the lifting half of a tap, and stops it when the page is hidden.
if (typeof document !== 'undefined') {
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!A) return; if (document.hidden) A.suspend().catch(() => {}); else A.resume().catch(() => {}); });
}

// ---- music
let want = 'garage', scene = 'garage', playing = null;
export function music(where, level) { scene = where; want = where === 'garage' ? 'garage' : level; if (A) { memo.clear(); sync(); mix({}); } }
function sync() {
  if (!A || playing?.id === want) return; let id = want, s = song(want);
  if (!s) { if (playing || !songs.get('garage')) return; id = 'garage'; s = songs.get(id); } // still loading: any music beats none
  const t = A.currentTime + 0.05, old = playing;
  if (old) { old.g.gain.setTargetAtTime(0, t, 0.25); for (const x of old.src) x.stop(t + 1.6); }
  const g = A.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + (old ? 0.5 : 0.15)); g.connect(tone); playing = { id, g, src: [], layer: {} };
  STEMS.forEach((n, i) => { const b = A.createBufferSource(), v = A.createGain(), fix = A.createGain(); b.buffer = s[i]; b.loop = true; b.loopStart = PRE / 2; b.loopEnd = PRE / 2 + SONGS[id].len; v.gain.value = 0; fix.gain.value = SONGS[id].gain[n]; b.connect(fix).connect(v).connect(g); b.start(t, PRE); playing.src.push(b); playing.layer[n] = v; });
  memo.clear(); mix({});
}
let airT = 0;
// speed in m/s; near: 0 to 1, how exciting this stretch is (close to the record or the finish).
export function mix({ speed = 0, air = false, burn = false, near = 0, pull = 0, dt = 0 }) {
  if (!A || !playing) return; const L = playing.layer, c = (v) => Math.min(1, Math.max(0, v)); airT = air ? airT + dt : 0; let bed = 1, drums = 1, lead = 1, cut = 16000, s = 0.25;
  if (scene === 'garage') { drums = 0.75; lead = 0.8; bed = 0.95; }
  else if (scene === 'aim') { drums = 0; lead = 0; bed = 0.75 + pull * 0.35; cut = 420 * 9 ** pull; s = 0.12; }
  else if (scene === 'run') {
    const go = c((speed - 3) / 9), heat = Math.max(c((speed - 17) / 13), near, burn ? 1 : 0), fly = airT > 0.45;
    drums = fly ? 0.12 : 0.25 + 0.8 * go; lead = 0.12 + 0.95 * heat; bed = 0.85 + 0.2 * go; cut = fly ? 1500 : 3000 + 13000 * Math.max(go, heat); s = fly ? 0.18 : air ? 0.2 : 0.14;
  } else if (scene === 'lost') { drums = 0; lead = 0; bed = 0.7; cut = 700; s = 0.35; } else if (scene === 'won') { drums = 0.8; lead = 0.9; }
  ease('bed', L.bed.gain, bed, s); ease('dr', L.drums.gain, drums, s); ease('ld', L.lead.gain, lead, s * 1.6); ease('cut', tone.frequency, cut, s);
}
function duck(to, hold) { if (!A) return; const t = A.currentTime, g = musicDuck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.03); g.setTargetAtTime(1, t + hold, 0.5); }

// ---- the car
export function drive({ speed = 0, air = false, burn = false, rough = false, tier = 0 } = {}) {
  if (!live) return; const q = live, on = speed > 0.3, g = !air && on;
  ease('wF', q.wind.b.frequency, 220 + speed * (air ? 34 : 20), 0.12); ease('wG', q.wind.g.gain, Math.min(0.42, speed * speed * 0.00022) * (air ? 1.8 : 1), 0.12);
  ease('rF', q.roll.b.frequency, 90 + speed * 9, 0.1); ease('rG', q.roll.g.gain, g && !rough ? Math.min(0.5, speed * 0.015) : 0, 0.06);
  ease('gR', q.gravel.s.playbackRate, 0.5 + speed * 0.035, 0.1); ease('gG', q.gravel.g.gain, g && rough ? Math.min(0.75, 0.12 + speed * 0.024) : 0, 0.05);
  ease('fG', q.fire.g.gain, burn ? 0.75 : 0, burn ? 0.04 : 0.15); ease('fF', q.fire.b.frequency, burn ? 1500 : 250, 0.12); ease('hG', q.hotG.gain, burn ? 0.4 : 0, 0.06);
  // The first car has a squeaky wheel. The last two have a real engine, which changes gear.
  ease('sR', q.squeak.s.playbackRate, Math.min(1.9, 0.45 + speed * 0.06), 0.1); ease('sG', q.squeak.g.gain, tier === 0 && g ? 0.1 * Math.max(0, 1 - speed / 34) : 0, 0.08);
  const gear = 11, top = Math.min(4, Math.floor(speed / gear)), rev = air ? 1.05 : 0.42 + 0.58 * ((speed - top * gear) / gear) + top * 0.05, f = (tier >= 6 ? 62 : 48) + 88 * rev;
  ease('eF', q.e1.frequency, f, 0.05); ease('e2', q.e2.frequency, f / 2, 0.05); ease('eC', q.eng.frequency, 260 + 1100 * rev, 0.06); ease('eG', q.engG.gain, tier >= 5 && on ? 0.13 : 0, 0.1);
}
// Pulling back the band: it groans louder and higher the farther you go.
export function stretch(pull, moving) { if (!live) return; const q = live; ease('tF', q.ten.frequency, 55 * 2 ** (pull * 1.6), 0.05); ease('tC', q.tenF.frequency, 180 + pull * 900, 0.06); ease('tG', q.tenG.gain, pull > 0.03 ? 0.03 + pull * 0.13 : 0, 0.06); ease('cR', q.creak.s.playbackRate, 0.4 + pull * 0.9, 0.08); ease('cG', q.creak.g.gain, moving ? 0.5 : 0, moving ? 0.03 : 0.12); }

// ---- effects
const VOL = { tap: 0.35, coin: 0.4, gem: 0.75, sling: 0.85, rocket: 0.85, jump: 0.45, land: 0.7, bump: 0.75, smash: 0.75, crash: 0.95, splash: 0.85, buy: 0.7, no: 0.5, payout: 0.55, record: 0.75, sad: 0.6, tier: 0.8, win: 0.95, boing: 0.7, chili: 0.9, chute: 0.75, star: 0.85, flag: 0.8, boo: 0.75, boost: 0.8, geyser: 0.85, quest: 0.75, crank: 0.55, drop: 0.85, open: 0.95, cheer: 0.7, quack: 0.7, nova: 1, novaGo: 1 };
export const heard = []; // for tools/film.js, which puts the sound on videos
function hit(n, vol = 1, rate = 1) { if (import.meta.env?.DEV) heard.push([n, vol, rate, performance.now()]); const b = fx[n]; if (!A || !b || !pref.sound) return; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b.buf; s.playbackRate.value = rate; g.gain.value = (VOL[n] * vol) / Math.max(0.25, b.peak); s.connect(g).connect(fxBus); s.start(); return { s, g }; }
let film = null;
const key = () => { const r = SONGS[playing?.id || want]?.root ?? 0; return 2 ** ((r > 6 ? r - 12 : r) / 12); }, vary = (x = 0.08) => 1 + (Math.random() - 0.5) * 2 * x;
let run = 0, last = 0;
export const sfx = {
  tap() { hit('tap', 1, vary(0.05)); },
  // Coins in a row climb the scale of whatever song is playing.
  coin() { const n = performance.now(); run = n - last < 700 ? Math.min(run + 1, 12) : 0; last = n; const p = SONGS[playing?.id]?.minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9]; hit('coin', 1, key() * 2 ** ((p[run % 5] + 12 * Math.floor(run / 5) - 5) / 12)); },
  gem() { hit('gem', 1, key()); duck(0.6, 0.5); }, sling(p = 1) { hit('sling', 0.5 + p * 0.5, 1.12 - p * 0.12); }, rocket() { hit('rocket'); duck(0.55, 0.35); }, jump(v = 1) { hit('jump', v, vary()); },
  land(p = 0.6) { hit('land', 0.45 + p * 0.55, 1.15 - p * 0.25); }, bump(p = 0.6) { hit('bump', 0.5 + p * 0.5, vary(0.12)); }, smash() { hit('smash', 1, vary(0.15)); },
  crash() { hit('crash'); duck(0.12, 1.4); }, splash() { hit('splash'); duck(0.25, 0.9); }, buy() { hit('buy', 1, key()); }, no() { hit('no'); }, payout() { hit('payout', 1, key()); }, sad() { hit('sad', 1, key()); },
  boing() { hit('boing', 1, vary(0.04)); }, chili() { hit('chili', 1, key()); duck(0.5, 0.8); }, chute() { hit('chute', 1, key()); }, star() { hit('star', 1, key()); duck(0.35, 1.4); }, flag() { hit('flag', 1, key()); duck(0.5, 0.8); }, skip() { hit('splash', 0.45, vary(0.1) * 1.5); },
  boo() { hit('boo', 1, vary(0.06)); duck(0.5, 0.6); }, boost() { hit('boost', 1, key()); }, geyser() { hit('geyser', 1, vary(0.05)); duck(0.55, 0.5); }, quest() { hit('quest', 1, key()); duck(0.5, 0.7); },
  crank(i = 0) { hit('crank', 1, 0.94 + i * 0.09); }, drop() { hit('drop'); duck(0.5, 0.6); }, open() { hit('open', 1, key()); duck(0.15, 2.2); }, cheer() { hit('cheer'); }, quack() { hit('quack', 1, vary(0.06)); },
  nova() { film = hit('nova'); duck(0.0001, 13); }, novaGo() { if (film) { glide(film.g.gain, 0, 0.03); film.s.stop(A.currentTime + 0.3); film = null; } hit('novaGo'); duck(0.12, 2.6); },
  record() { hit('record', 1, key()); duck(0.45, 1); }, tier() { hit('tier', 1, key()); duck(0.15, 1.9); }, win() { hit('win', 1, key()); duck(0.06, 5.6); },
};
export const audioDebug = () => ({ A, master, playing, scene, fx, songs, tone, live });
