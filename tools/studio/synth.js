// Instruments and drums. Everything is played into memory ahead of time, so the game only has to press play.
import { SONGS, chordsOf, barsOf } from './songs.js';
export const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const TAU = Math.PI * 2;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), wh = () => rnd() * 2 - 1;

// ---- drums and struck sounds, worked out sample by sample
const make = (sr, len, f) => { const d = new Float32Array(Math.ceil(sr * len)); f(d, 1 / sr); const n = Math.min(d.length, Math.floor(sr * 0.004)); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; return d; };
const HITS = {
  kick: (sr) => make(sr, 0.42, (d, dt) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i * dt; p += TAU * (46 + 150 * Math.exp(-t * 32)) * dt; d[i] = Math.tanh((Math.sin(p) * Math.exp(-t * 7.5) + wh() * 0.25 * Math.exp(-t * 300)) * 1.9) * 0.9; } }),
  snare: (sr) => make(sr, 0.34, (d, dt) => { let l = 0, p = 0; for (let i = 0; i < d.length; i++) { const t = i * dt, n = wh(); l += (n - l) * 0.35; p += TAU * (178 + 70 * Math.exp(-t * 60)) * dt; d[i] = Math.tanh(((n - l) * 0.85 * Math.exp(-t * 15) + Math.sin(p) * 0.75 * Math.exp(-t * 21)) * 1.5) * 0.8; } }),
  clap: (sr) => make(sr, 0.3, (d, dt) => { let l = 0, h = 0; for (let i = 0; i < d.length; i++) { const t = i * dt, n = wh(); l += (n - l) * 0.3; h += (l - h) * 0.09; const e = t < 0.033 ? Math.exp(-(t % 0.011) * 260) : Math.exp(-(t - 0.033) * 20); d[i] = (l - h) * e * 1.7; } }),
  hat: (sr) => make(sr, 0.08, (d, dt) => { let l = 0; for (let i = 0; i < d.length; i++) { const n = wh(); l += (n - l) * 0.75; d[i] = (n - l) * Math.exp(-i * dt * 65) * 1.6; } }),
  shaker: (sr) => make(sr, 0.09, (d, dt) => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i * dt, n = wh(); l += (n - l) * 0.6; d[i] = (n - l) * Math.min(1, t * 70) * Math.exp(-t * 48) * 1.3; } }),
  tom: (sr) => make(sr, 0.5, (d, dt) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i * dt; p += TAU * (104 + 70 * Math.exp(-t * 20)) * dt; d[i] = Math.tanh((Math.sin(p) * Math.exp(-t * 7) + wh() * 0.18 * Math.exp(-t * 90)) * 1.6) * 0.8; } }),
  wood: (sr) => make(sr, 0.12, (d, dt) => { for (let i = 0; i < d.length; i++) { const t = i * dt; d[i] = (Math.sin(TAU * 890 * t) + 0.5 * Math.sin(TAU * 1460 * t)) * Math.exp(-t * 48) * 0.6; } }),
  sleigh: (sr) => make(sr, 0.22, (d, dt) => { const F = [4100, 5230, 6170, 7340]; for (let i = 0; i < d.length; i++) { const t = i * dt; let v = wh() * 0.25; for (const f of F) v += Math.sin(TAU * f * t); d[i] = v * 0.22 * Math.exp(-t * 21) * Math.min(1, t * 300); } }),
  cymbal: (sr) => make(sr, 2.4, (d, dt) => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i * dt, n = wh(); l += (n - l) * 0.62; d[i] = ((n - l) * 0.9 + 0.12 * Math.sin(TAU * 5310 * t) * Math.sin(TAU * 3170 * t)) * (0.75 * Math.exp(-t * 2.4) + 0.4 * Math.exp(-t * 18)); } }),
  timp: (sr) => make(sr, 1.6, (d, dt) => { let p = 0; for (let i = 0; i < d.length; i++) { const t = i * dt; p += TAU * (65.4 + 14 * Math.exp(-t * 30)) * dt; d[i] = Math.tanh((Math.sin(p) + 0.45 * Math.sin(p * 1.5) * Math.exp(-t * 4) + 0.25 * Math.sin(p * 2) * Math.exp(-t * 6) + wh() * 0.2 * Math.exp(-t * 70)) * Math.exp(-t * 2.8) * 1.5) * 0.85; } }),
};
const cache = new Map();
function buffer(c, key, data) { const k = key + c.sampleRate; let b = cache.get(k); if (!b) { const d = data(); b = new AudioBuffer({ length: d[0].length, numberOfChannels: d.length, sampleRate: c.sampleRate }); d.forEach((x, i) => b.copyToChannel(x, i)); cache.set(k, b); } return b; }
export const hitBuffer = (c, n) => buffer(c, n, () => [HITS[n](c.sampleRate)]);
export const noiseBuffer = (c) => buffer(c, 'noise', () => [make(c.sampleRate, 2, (d) => { for (let i = 0; i < d.length; i++) d[i] = wh(); })]);
const hall = (c) => buffer(c, 'hall', () => [0, 1].map(() => { let l = 0; return make(c.sampleRate, 2.3, (d, dt) => { for (let i = 0; i < d.length; i++) { const t = i * dt; l += (wh() - l) * (0.25 + 0.6 * Math.exp(-t * 3)); d[i] = l * Math.exp(-t * 2.7) * Math.min(1, t * 90); } }); }));
// A plucked string: a burst of noise going round a loop the length of the note.
const string = (c, m, bright) => buffer(c, `str${m}_${bright}`, () => [make(c.sampleRate, 1.7, (d) => {
  const per = c.sampleRate / hz(m) - 0.5, N = Math.floor(per), fr = per - N, b = new Float32Array(N + 2); let l = 0; for (let i = 0; i < b.length; i++) { l += (wh() - l) * bright; b[i] = l; }
  const at = (i) => (i < 0 ? 0 : i < b.length ? b[i] : d[i]); for (let i = 0; i < d.length; i++) { if (i < b.length) { d[i] = b[i]; continue; } const x = at(i - N) * (1 - fr) + at(i - N - 1) * fr, y = at(i - N - 1) * (1 - fr) + at(i - N - 2) * fr; d[i] = (x + y) * 0.4985; }
})]);

// ---- a studio: instruments that play into one audio context
export function studio(c, wet = 0.5) {
  const out = c.createGain(), room = c.createConvolver(), ret = c.createGain(); room.buffer = hall(c); ret.gain.value = wet; room.connect(ret).connect(out); out.connect(c.destination);
  const G = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
  const k = {
    c, out,
    // A channel on the desk. wide spreads it across the speakers, echo is a repeat time in seconds.
    bus({ vol = 1, send = 0.2, wide = 0, echo = 0, pan = 0 } = {}) {
      const i = G(vol); let o = i;
      if (pan) { const p = c.createStereoPanner(); p.pan.value = pan; i.connect(p); o = p; }
      if (wide) { o = G(1); const mid = G(0.55); i.connect(mid); mid.connect(o); for (const s of [-1, 1]) { const d = c.createDelay(0.1), p = c.createStereoPanner(), l = c.createOscillator(), a = G(0.0025); d.delayTime.value = 0.014 + s * 0.004; p.pan.value = s * wide; l.frequency.value = 0.31 + s * 0.07; l.connect(a).connect(d.delayTime); l.start(0); i.connect(d).connect(p).connect(o); } }
      o.connect(out); if (send) { const s = G(send); o.connect(s); s.connect(room); }
      if (echo) { const d = c.createDelay(2), f = G(0.38), lp = c.createBiquadFilter(), w = G(0.32); d.delayTime.value = echo; lp.frequency.value = 2600; o.connect(d); d.connect(lp).connect(f).connect(d); lp.connect(w).connect(out); w.connect(room); }
      return i;
    },
    hit(n, t, vol = 1, dest = out, rate = 1) { const s = c.createBufferSource(), g = G(vol); s.buffer = hitBuffer(c, n); s.playbackRate.value = rate; s.connect(g).connect(dest); s.start(Math.max(0, t)); },
    // Oscillators through a filter, both shaped over time.
    syn(dest, m, t, len, o = {}) {
      const { type = 'sawtooth', n = 2, det = 9, vol = 0.2, a = 0.01, d = 0.2, s = 0.7, r = 0.12, cut = 2400, cut2 = cut, ct = 0.2, q = 0.7, vib = 0, glide = 0, sub = 0 } = o;
      const g = c.createGain(), f = c.createBiquadFilter(), end = t + len; f.type = 'lowpass'; f.Q.value = q; t = Math.max(0, t);
      f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(60, cut2), t + ct);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(vol * s, t + a, d / 3 + 0.001); g.gain.setTargetAtTime(0, Math.max(end, t + a), r / 3 + 0.001); f.connect(g).connect(dest);
      let lfo; if (vib) { lfo = c.createOscillator(); const lg = c.createGain(); lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(vib, t + 0.35); lfo.connect(lg); lfo.lg = lg; lfo.start(t); lfo.stop(end + r * 2 + 0.05); }
      for (let i = 0; i < n + (sub ? 1 : 0); i++) { const x = c.createOscillator(), isSub = i === n; x.type = isSub ? 'sine' : type; const h = hz(isSub ? m - 12 : m); if (glide) { x.frequency.setValueAtTime(h * 2 ** (glide / 12), t); x.frequency.exponentialRampToValueAtTime(h, t + 0.07); } else x.frequency.setValueAtTime(h, t); x.detune.value = isSub || n < 2 ? 0 : (i / (n - 1) - 0.5) * 2 * det; if (lfo) lfo.lg.connect(x.detune); const v = G(isSub ? sub : 1 / Math.sqrt(n)); x.connect(v).connect(f); x.start(t); x.stop(end + r * 2 + 0.05); }
    },
    // Bells and struck bars: one sine wobbling another.
    bell(dest, m, t, { vol = 0.2, ratio = 3.5, idx = 2.2, len = 1.2, a = 0.002 } = {}) {
      const x = c.createOscillator(), y = c.createOscillator(), yg = c.createGain(), g = c.createGain(), f = hz(m); x.frequency.value = f; y.frequency.value = Math.min(f * ratio, c.sampleRate * 0.45); t = Math.max(0, t);
      yg.gain.setValueAtTime(f * idx, t); yg.gain.exponentialRampToValueAtTime(f * 0.01, t + len * 0.6); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + a, len / 5); y.connect(yg).connect(x.frequency); x.connect(g).connect(dest); x.start(t); y.start(t); x.stop(t + len * 1.5); y.stop(t + len * 1.5);
    },
    str(dest, m, t, vol = 0.5, bright = 0.6, len = 1.6) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = string(c, m, bright); t = Math.max(0, t); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len, 0.05); s.connect(g).connect(dest); s.start(t); },
    // Filtered noise that sweeps: wind, whooshes, water, fire.
    air(dest, t, len, { type = 'bandpass', f = [400, 2000], q = 1, vol = 0.4, a = 0.05, r = 0.3, off = 0 } = {}) {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuffer(c); s.loop = true; b.type = type; b.Q.value = q; t = Math.max(0, t); b.frequency.setValueAtTime(f[0], t); f.slice(1).forEach((v, i) => b.frequency.exponentialRampToValueAtTime(v, t + (len * (i + 1)) / (f.length - 1)));
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, Math.max(t + a, t + len - r)); g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + len - r) + r); s.connect(b).connect(g).connect(dest); s.start(t, off % 2); s.stop(t + Math.max(len, a + r) + 0.05);
    },
    sweep(dest, f0, f1, t, len, vol = 0.5, type = 'sine') { const x = c.createOscillator(), g = c.createGain(); x.type = type; x.frequency.setValueAtTime(f0, t); x.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0005, t + len); x.connect(g).connect(dest); x.start(t); x.stop(t + len + 0.02); },
    // Voices singing "ah".
    choir(dest, m, t, len, vol = 0.2) { const i = G(1); for (const [f, v] of [[700, 1], [1150, 0.6], [2700, 0.22]]) { const b = c.createBiquadFilter(), g = G(v * 2.2); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; i.connect(b).connect(g).connect(dest); } k.syn(i, m, t, len, { n: 3, det: 14, vol, a: 0.18, d: 0.4, s: 0.9, r: 0.5, cut: 5000, vib: 14 }); },
    brass(dest, m, t, len, vol = 0.2) { k.syn(dest, m, t, len, { n: 3, det: 8, vol, a: 0.025, d: 0.3, s: 0.75, r: 0.14, cut: 700, cut2: 3600, ct: 0.09, vib: len > 0.5 ? 9 : 0 }); },
  };
  return k;
}

// ---- playing the score
const LEAD = {
  brass: (k, b, m, t, l, v) => { k.brass(b, m, t, l * 0.92, v); k.brass(b, m - 12, t, l * 0.92, v * 0.55); },
  flute: (k, b, m, t, l, v) => { k.syn(b, m, t, l * 0.94, { type: 'triangle', n: 1, vol: v * 1.7, a: 0.045, s: 0.85, r: 0.12, cut: 3200, vib: 16 }); k.air(b, t, Math.max(0.09, l * 0.8), { f: [hz(m) * 2, hz(m) * 2], q: 6, vol: v * 0.22, a: 0.02, r: 0.06 }); },
  whistle: (k, b, m, t, l, v) => k.syn(b, m + 12, t, l * 0.9, { type: 'sine', n: 1, vol: v * 1.1, a: 0.04, s: 0.9, r: 0.1, cut: 6000, vib: 20, glide: -0.6 }),
  twang: (k, b, m, t, l, v) => { k.str(b, m, t, v * 3.2, 0.8, Math.max(0.35, l * 1.2)); k.str(b, m - 12, t, v * 1.5, 0.5, Math.max(0.3, l)); if (l >= 1.5) k.syn(b, m, t + 0.05, l * 0.8, { type: 'triangle', n: 1, vol: v * 0.5, a: 0.2, cut: 2400, vib: 24 }); },
  strings: (k, b, m, t, l, v) => { for (const o of [0, -12]) k.syn(b, m + o, t, l, { n: 4, det: 13, vol: v * (o ? 0.6 : 0.9), a: 0.09, d: 0.3, s: 0.9, r: 0.35, cut: 3800, vib: 11 }); k.bell(b, m + 12, t, { vol: v * 0.45, len: 1.4 }); },
  super: (k, b, m, t, l, v) => { k.syn(b, m, t, l * 0.94, { n: 5, det: 20, vol: v, a: 0.012, d: 0.3, s: 0.8, r: 0.16, cut: 6500, cut2: 3600, ct: 0.3, vib: 8, glide: -1 }); k.syn(b, m - 12, t, l * 0.9, { type: 'square', n: 1, vol: v * 0.4, cut: 1600 }); },
};
const ARP = {
  keys: (k, b, m, t, v) => { k.bell(b, m, t, { vol: v, ratio: 1, idx: 0.9, len: 0.9 }); k.bell(b, m + 12, t, { vol: v * 0.12, ratio: 7, idx: 0.8, len: 0.3 }); },
  pluck: (k, b, m, t, v) => k.syn(b, m, t, 0.1, { n: 2, det: 7, vol: v, a: 0.004, d: 0.18, s: 0.25, r: 0.22, cut: 4200, cut2: 700, ct: 0.16, q: 2 }),
  marimba: (k, b, m, t, v) => k.bell(b, m, t, { vol: v * 1.3, ratio: 4, idx: 0.9, len: 0.42 }),
  guitar: (k, b, m, t, v) => k.str(b, m - 12, t, v * 2, 0.45, 0.22),
  bell: (k, b, m, t, v) => k.bell(b, m + 12, t, { vol: v * 0.8, ratio: 3.5, idx: 1.4, len: 1.3 }),
  square: (k, b, m, t, v) => k.syn(b, m, t, 0.07, { type: 'square', n: 1, vol: v * 0.8, a: 0.003, d: 0.1, s: 0.3, r: 0.1, cut: 3400, cut2: 900, ct: 0.1, q: 4 }),
};
const near = (pc, lo) => lo + ((((pc - lo) % 12) + 12) % 12);
const DRUM = { k: ['kick', 1], s: ['snare', 0.75], c: ['clap', 0.5], h: ['hat', 0.36], sh: ['shaker', 0.26], t: ['tom', 0.7], u: ['tom', 0.55, 1.45], w: ['wood', 0.3], j: ['sleigh', 0.4] };
export const songLen = (s) => (16 * 4 * 60) / s.bpm;
export const STEMS = ['bed', 'drums', 'lead'];
// Plays bars from..to only. Short pieces render far faster than one long one, because every waiting note costs time.
function play(k, s, stem, from, to) {
  const beat = 60 / s.bpm, st = beat / 4, ch = chordsOf(s), at = (b, i) => (b - from) * 4 * beat + i * st + (s.swing && i % 2 ? s.swing * st : 0);
  if (stem === 'bed') {
    const pad = k.bus({ vol: 0.5, send: 0.45, wide: 0.8 }), low = k.bus({ vol: 0.8, send: 0.02 }), arp = k.bus({ vol: 0.75, send: 0.3, wide: 0.5, echo: beat * 0.75 });
    ch.forEach((c, b) => {
      if (b < from || b >= to) return;
      const t = at(b, 0), len = 4 * beat, big = b >= 8 ? 1.15 : 1;
      for (const p of c.pcs) { const m = near(p, 55); if (s.pad === 'choir') k.choir(pad, m, t, len, 0.13 * big); else k.syn(pad, m, t, len, { soft: { type: 'triangle', n: 2, det: 7, vol: 0.2 * big, a: 0.2, s: 0.8, r: 0.5, cut: 1500 }, saw: { n: 3, det: 13, vol: 0.12 * big, a: 0.05, s: 0.8, r: 0.35, cut: 900, cut2: 2300 * big, ct: len * 0.8 }, strings: { n: 4, det: 15, vol: 0.14 * big, a: 0.3, s: 0.95, r: 0.6, cut: 2300, vib: 6 } }[s.pad]); }
      const r = near(c.root, 33); [...s.bass].forEach((x, i) => { if (x === '.') return; let l = 1; while (s.bass[i + l] === '.' && l < 3) l++; k.syn(low, r + (x === 'o' ? 12 : x === '5' ? 7 : 0), at(b, i), l * st * 0.85, { n: 2, det: 5, vol: 0.34, a: 0.006, d: 0.16, s: 0.6, r: 0.06, cut: 1300, cut2: 380, ct: 0.14, q: 2, sub: 0.7 }); });
      const up = [...c.pcs.map((p) => near(p, 60))].sort((a, z) => a - z), notes = [...up, ...up.map((m) => m + 12)];
      [...s.arpPat].forEach((x, i) => { if (x !== '.') ARP[s.arp](k, arp, notes[+x], at(b, i), (i % 4 ? 0.13 : 0.18) * big); });
    });
  } else if (stem === 'drums') {
    const dry = k.bus({ send: 0.1 }), air = k.bus({ send: 0.35 });
    for (let b = from; b < to; b++) {
      const fill = b % 8 === 7, full = b >= 8;
      for (const [n, pat] of Object.entries(s.drums)) [...pat].forEach((x, i) => { if (x !== 'x' || (fill && i >= 8 && n !== 'h' && n !== 'sh')) return; const [name, v, rate = 1] = DRUM[n]; k.hit(name, at(b, i), v * (i % 4 ? 0.72 : 1) * (0.92 + rnd() * 0.12), n === 's' || n === 'c' || n === 't' ? air : dry, rate * (0.985 + rnd() * 0.03)); });
      if (full && s.drums.k) k.hit('tom', at(b, 0), 0.45, air, 0.62);
      if (fill) for (let i = 8; i < 16; i++) { k.hit(i % 2 ? 'snare' : 'tom', at(b, i), 0.35 + (i - 8) * 0.06, air, i % 2 ? 1 : 1.7 - (i - 8) * 0.12); if (i > 12) k.hit('snare', at(b, i) + st / 2, 0.4, air); }
      if (b % 8 === 0) { k.hit('cymbal', at(b, 0), 0.42, air); k.hit('timp', at(b, 0), 0.5, air, near(ch[b].root, 24) >= 24 ? hz(near(ch[b].root, 36)) / 65.4 : 1); }
    }
  } else {
    const lead = k.bus({ vol: 0.9, send: 0.38, wide: 0.25, echo: beat * 0.75 }), back = k.bus({ vol: 0.75, send: 0.5, wide: 0.9 });
    barsOf(s).forEach((bar, b) => { if (b < from || b >= to) return; let i = 0; for (const n of bar) { if (n.m) LEAD[s.lead](k, lead, n.m, at(b, i * 4), n.beats * beat, 0.2); i += n.beats; } });
    // The second half answers with choir and brass behind the tune.
    ch.forEach((c, b) => { if (b < from || b >= to) return; const t = at(b, 0); if (b >= 8) for (const p of c.pcs.slice(0, 3)) k.choir(back, near(p, 60), t, 4 * beat, 0.1); if (b >= 4 && s !== SONGS.garage) for (const q of b % 2 ? [0] : [0, 6]) for (const p of c.pcs.slice(0, 3)) k.brass(back, near(p, 52), at(b, q), beat * 0.45, 0.085); });
  }
}
const ctxOf = (sec, sr) => new OfflineAudioContext(2, Math.ceil(sec * sr), sr);
function loudness(b) { let sum = 0, peak = 0; for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); sum += v * v; if (v > peak) peak = v; } } return { rms: Math.sqrt(sum / (b.length * b.numberOfChannels)), peak }; }
const TAIL = 2.4;
export async function renderStem(id, stem, sr = 44100, bars = 2, lanes = 3) {
  const s = SONGS[id], n = Math.round(songLen(s) * sr), sum = [new Float32Array(n), new Float32Array(n)], jobs = []; for (let b = 0; b < 16; b += bars) jobs.push(b);
  const lane = async () => { for (let b; (b = jobs.shift()) !== undefined; ) {
    const c = ctxOf((bars * 240) / s.bpm + TAIL, sr); play(studio(c, stem === 'drums' ? 0.35 : 0.5), s, stem, b, b + bars);
    const part = await c.startRendering(), at = Math.round(((b * 240) / s.bpm) * sr);
    // Overlap the ringing tails. The last one wraps round to the start, so the loop has no seam.
    for (let q = 0; q < 2; q++) { const d = part.getChannelData(q), o = sum[q], f = Math.floor(sr * 0.1); for (let i = 0; i < d.length; i++) o[(at + i) % n] += d.length - i < f ? (d[i] * (d.length - i)) / f : d[i]; }
  } };
  await Promise.all(Array.from({ length: lanes }, lane));
  const buf = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: sr }); sum.forEach((d, q) => buf.copyToChannel(d, q));
  const m = loudness(buf); return { buf, gain: Math.min({ bed: 0.095, drums: 0.11, lead: 0.09 }[stem] / (m.rms || 1), 0.9 / (m.peak || 1)), ...m };
}
export async function renderSong(id, sr) { const stems = {}; for (const n of STEMS) stems[n] = await renderStem(id, n, sr); return { id, stems, len: songLen(SONGS[id]) }; }

// ---- sound effects, all in C so the mixer can shift them into the key of the song
const C = 60;
const FX = {
  tap: [0.15, (k, o) => { k.hit('wood', 0, 0.7, o, 1.3); }],
  coin: [0.9, (k, o) => { k.bell(o, C + 24, 0, { vol: 0.32, ratio: 2.76, idx: 0.8, len: 0.3 }); k.bell(o, C + 31, 0.055, { vol: 0.42, ratio: 2.76, idx: 0.9, len: 0.6 }); }],
  gem: [2.6, (k, o) => { [24, 31, 36, 38, 43, 48].forEach((n, i) => k.bell(o, C + n, i * 0.06, { vol: 0.24, ratio: 3.5, idx: 1.2, len: 1.5 })); for (const n of [0, 7, 12, 14]) k.choir(o, C + n, 0.05, 0.8, 0.09); k.air(o, 0, 1.3, { type: 'highpass', f: [5000, 11000], vol: 0.09, a: 0.2, r: 0.9 }); k.bell(o, C + 60, 0.5, { vol: 0.08, len: 1 }); }],
  sling: [2, (k, o) => { k.hit('kick', 0, 1.1, o, 0.62); k.hit('timp', 0, 0.8, o, 1); k.air(o, 0, 0.95, { f: [250, 3800, 500], q: 0.8, vol: 0.75, a: 0.04, r: 0.6 }); k.str(o, 33, 0, 1, 0.9, 0.9); k.str(o, 28, 0.01, 0.9, 0.9, 0.9); k.sweep(o, 150, 620, 0, 0.26, 0.35, 'sawtooth'); for (let i = 0; i < 7; i++) k.sweep(o, 190 - i * 9, 120, 0.12 + i * 0.055, 0.06, 0.3 * 0.76 ** i, 'triangle'); k.hit('cymbal', 0.02, 0.35, o, 0.8); }],
  rocket: [2.2, (k, o) => { k.sweep(o, 130, 26, 0, 1.1, 1); k.hit('kick', 0, 1.1, o, 0.5); k.hit('timp', 0.02, 0.7, o, 0.75); k.air(o, 0, 1.7, { type: 'lowpass', f: [250, 5200, 900], vol: 0.95, a: 0.015, r: 1.2 }); k.air(o, 0, 1.1, { f: [600, 6500], q: 2, vol: 0.4, a: 0.3, r: 0.7, off: 0.7 }); for (let i = 0; i < 26; i++) k.hit('hat', 0.05 + rnd() * 1.1, rnd() * 0.5, o, 0.35 + rnd() * 0.5); }],
  jump: [1.1, (k, o) => { k.air(o, 0, 0.8, { f: [350, 2600, 900], q: 1.4, vol: 0.6, a: 0.12, r: 0.45 }); k.sweep(o, 170, 520, 0, 0.4, 0.14, 'triangle'); }],
  land: [0.8, (k, o) => { k.hit('kick', 0, 1, o, 0.72); k.hit('tom', 0.005, 0.7, o, 0.6); k.air(o, 0.005, 0.32, { type: 'lowpass', f: [2600, 300], vol: 0.5, a: 0.004, r: 0.28 }); k.sweep(o, 420, 640, 0.07, 0.09, 0.07, 'square'); k.sweep(o, 600, 430, 0.17, 0.1, 0.05, 'square'); }],
  bump: [0.9, (k, o) => { k.hit('kick', 0, 1, o, 0.95); [211, 347, 523, 801, 1190].forEach((f, i) => k.sweep(o, f, f * 0.985, 0, 0.42 - i * 0.05, 0.2 - i * 0.025, i < 2 ? 'square' : 'triangle')); k.air(o, 0, 0.14, { f: [2400, 700], vol: 0.7, a: 0.002, r: 0.12 }); }],
  smash: [0.9, (k, o) => { k.hit('snare', 0, 0.9, o, 0.65); k.hit('kick', 0, 0.6, o, 1.2); for (let i = 0; i < 12; i++) { const t = i * 0.022 + rnd() * 0.03; k.air(o, t, 0.05, { f: [500 + rnd() * 1900, 420], q: 4, vol: 1.2 * 0.87 ** i, a: 0.001, r: 0.045, off: rnd() }); if (i % 3 === 0) k.hit('wood', t + 0.05, 0.6 * 0.85 ** i, o, 0.5 + rnd() * 0.6); } }],
  crash: [3.4, (k, o) => { k.sweep(o, 140, 24, 0, 1.6, 1.1); k.hit('kick', 0, 1.2, o, 0.45); k.hit('snare', 0, 1, o, 0.5); k.air(o, 0, 1.4, { type: 'lowpass', f: [7000, 1500, 220], vol: 1.05, a: 0.002, r: 1.1 }); [143, 237, 391, 587, 913, 1321].forEach((f, i) => { k.sweep(o, f, f * 0.97, 0.01, 1.3 - i * 0.14, 0.15, 'square'); k.sweep(o, f * 1.31, f * 1.27, 0.24, 0.6, 0.06, 'square'); }); for (let i = 0; i < 26; i++) { const f = 2600 + rnd() * 5200; k.sweep(o, f, f * 0.99, 0.06 + rnd() * rnd() * 1.6, 0.05 + rnd() * 0.16, 0.05 + rnd() * 0.07); } for (let i = 0; i < 7; i++) k.hit(i % 2 ? 'wood' : 'tom', 0.4 + i * 0.13 + rnd() * 0.05, 0.4 * 0.8 ** i, o, 0.7 + rnd()); }],
  splash: [2.6, (k, o) => { k.hit('kick', 0, 0.9, o, 0.6); k.air(o, 0, 1.5, { type: 'lowpass', f: [900, 7500, 500], vol: 0.95, a: 0.03, r: 1.2 }); k.air(o, 0.18, 1.5, { type: 'highpass', f: [2500, 5200], vol: 0.2, a: 0.1, r: 1.2, off: 0.9 }); for (let i = 0; i < 17; i++) { const f = 220 + rnd() * 460; k.sweep(o, f, f * (1.7 + rnd()), 0.35 + i * 0.075 + rnd() * 0.05, 0.05 + rnd() * 0.07, 0.24 * 0.93 ** i); } }],
  buy: [1.2, (k, o) => { k.hit('wood', 0, 0.5, o, 0.7); k.hit('shaker', 0.01, 1, o, 0.8); k.bell(o, C + 36, 0.07, { vol: 0.3, ratio: 2.76, idx: 1.1, len: 0.9 }); k.bell(o, C + 43, 0.08, { vol: 0.25, ratio: 2.76, idx: 1, len: 0.9 }); for (let i = 0; i < 6; i++) k.bell(o, C + 48 + ((i * 7) % 12), 0.14 + i * 0.035, { vol: 0.07, len: 0.25 }); }],
  boing: [1.1, (k, o) => { for (let i = 0; i < 9; i++) { const u = 0.8 ** i; k.sweep(o, 190 + i * 34, 420 + i * 46, i * 0.062, 0.075, 0.55 * u, 'triangle'); k.sweep(o, 95 + i * 17, 210 + i * 23, i * 0.062, 0.075, 0.3 * u, 'square'); } k.hit('kick', 0, 0.8, o, 1.1); k.air(o, 0.02, 0.6, { f: [500, 3200], q: 1.5, vol: 0.4, a: 0.1, r: 0.4 }); }],
  chili: [2.6, (k, o) => { k.hit('kick', 0, 1.1, o, 0.55); k.hit('snare', 0, 0.7, o, 0.6); k.air(o, 0, 0.5, { type: 'highpass', f: [7000, 3000], vol: 0.5, a: 0.01, r: 0.45 }); for (let i = 0; i < 40; i++) k.hit('hat', 0.02 + rnd() * 1.9, rnd() * 0.6, o, 0.4 + rnd() * 0.9); k.air(o, 0.05, 2, { type: 'lowpass', f: [400, 4200, 700], vol: 0.8, a: 0.08, r: 1.3 }); [0, 3, 7, 10, 12].forEach((n, i) => k.brass(o, C - 12 + n, 0.04 + i * 0.07, 0.16, 0.2)); for (const n of [-12, 0, 7, 12]) k.brass(o, C + n, 0.42, 0.6, 0.17); k.sweep(o, 90, 480, 0.05, 1.1, 0.22, 'sawtooth'); }],
  chute: [1.8, (k, o) => { k.air(o, 0, 0.12, { type: 'lowpass', f: [3000, 500], vol: 1, a: 0.002, r: 0.1 }); k.hit('kick', 0.05, 0.9, o, 0.8); for (let i = 0; i < 6; i++) k.air(o, 0.09 + i * 0.075, 0.07, { f: [900, 420], q: 1.6, vol: 0.55 * 0.75 ** i, a: 0.004, r: 0.06, off: rnd() }); k.air(o, 0.1, 1.4, { f: [500, 1600, 800], q: 0.9, vol: 0.32, a: 0.2, r: 1 }); for (const n of [0, 7, 14]) k.choir(o, C + n, 0.12, 0.9, 0.11); }],
  star: [2.8, (k, o) => { [0, 4, 7, 12, 16, 19, 24, 28, 31, 36].forEach((n, i) => k.bell(o, C + 12 + n, i * 0.055, { vol: 0.24, ratio: 3.5, idx: 1.1, len: 0.9 })); for (const [t, ms] of [[0.55, [-12, 0, 4, 7]], [0.73, [-7, 5, 9, 12]], [0.91, [-12, 0, 7, 12, 16]]]) { for (const n of ms) k.brass(o, C + n, t, t > 0.9 ? 1 : 0.13, 0.17); k.hit('timp', t, 0.8, o); } for (const n of [0, 4, 7, 12]) k.choir(o, C + n, 0.9, 1.1, 0.13); k.hit('cymbal', 0.91, 0.7, o); }],
  flag: [2, (k, o) => { [[0, 7, 0.09], [0.12, 7, 0.09], [0.24, 12, 0.5]].forEach(([t, n, l]) => { for (const x of [0, -5, -12]) k.brass(o, C + n + x, t, l, 0.19); k.hit('snare', t, 0.45, o, 1.1); }); for (let i = 0; i < 5; i++) k.air(o, 0.3 + i * 0.11, 0.08, { f: [700, 350], q: 2, vol: 0.3 * 0.8 ** i, a: 0.01, r: 0.06, off: rnd() }); for (let i = 0; i < 8; i++) k.bell(o, C + 24 + [0, 4, 7, 12][i % 4], 0.34 + i * 0.06, { vol: 0.13, ratio: 2.76, len: 0.5 }); }],
  boo: [1.8, (k, o) => { for (const [m, d] of [[79, 0], [83, 0.03]]) { k.syn(o, m, d, 0.32, { type: 'sine', n: 1, vol: 0.4, a: 0.06, s: 0.9, r: 0.08, cut: 5000, vib: 60, glide: -7 }); k.syn(o, m - 5, 0.38 + d, 0.8, { type: 'sine', n: 1, vol: 0.42, a: 0.05, s: 0.9, r: 0.4, cut: 5000, vib: 90, glide: 5 }); } for (const n of [0, 3, 6]) k.choir(o, C + n, 0.02, 1, 0.13); k.air(o, 0, 1.3, { f: [400, 1500, 500], q: 3, vol: 0.35, a: 0.2, r: 0.8 }); }],
  boost: [1.5, (k, o) => { [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => k.syn(o, C + 12 + n, i * 0.035, 0.09, { type: 'square', n: 2, det: 8, vol: 0.16, a: 0.003, r: 0.08, cut: 5200 })); k.sweep(o, 110, 1100, 0, 0.5, 0.35, 'sawtooth'); k.air(o, 0, 1.1, { f: [500, 6500, 1800], q: 1, vol: 0.7, a: 0.08, r: 0.7 }); k.hit('kick', 0, 1, o, 0.8); k.bell(o, C + 36, 0.26, { vol: 0.2, len: 0.9 }); }],
  geyser: [2.2, (k, o) => { k.hit('kick', 0, 1.1, o, 0.5); k.hit('timp', 0, 0.9, o, 0.6); k.sweep(o, 60, 240, 0, 0.7, 0.5); k.air(o, 0, 1.7, { type: 'lowpass', f: [600, 7000, 900], vol: 0.95, a: 0.03, r: 1.2 }); k.air(o, 0.05, 1.2, { type: 'highpass', f: [3000, 6500], vol: 0.25, a: 0.1, r: 0.9, off: 0.6 }); for (let i = 0; i < 14; i++) { const f = 160 + rnd() * 320; k.sweep(o, f, f * 2.2, 0.05 + i * 0.07, 0.07, 0.28 * 0.93 ** i); } }],
  quest: [2, (k, o) => { [[0, 12], [0.11, 16], [0.22, 19], [0.36, 24]].forEach(([t, n], i) => { k.bell(o, C + n + 12, t, { vol: 0.28, ratio: 2.76, idx: 1, len: i === 3 ? 1.3 : 0.4 }); for (const x of [0, -12]) k.brass(o, C + n + x, t, i === 3 ? 0.55 : 0.09, 0.15); }); k.hit('snare', 0.36, 0.4, o); k.hit('cymbal', 0.36, 0.4, o); for (const n of [0, 4, 7]) k.choir(o, C + 12 + n, 0.36, 0.7, 0.1); }],
  // The Big Crunch film, 13 seconds, cut to the times at the top of src/view/ultimate.js. A planet goes down on each beat from 4.0.
  nova: [13, (k, o) => {
    const P = 0.6, low = (t, v = 1) => { k.hit('timp', t, v, o); k.hit('kick', t, v, o, 0.55); };
    low(0, 1.1); for (const n of [-24, -12, -5, 0]) { k.brass(o, C + n, 0, 0.5, 0.16); k.choir(o, C + 12 + n, 0.1, 1.7, 0.13); } k.hit('cymbal', 0, 0.7, o); k.sweep(o, 55, 330, 0.2, 1.6, 0.3, 'sawtooth'); k.air(o, 0.2, 1.65, { f: [300, 6000], vol: 0.55, a: 1.3, r: 0.12 });
    for (let i = 0; i < 14; i++) k.hit('timp', 0.7 + i * 0.08, 0.15 + i * 0.05, o, 1 + i * 0.01);
    // Into space: a slow, huge chord sequence over racing strings.
    const go = [[1.8, [0, 3, 7]], [2.5, [-4, 0, 3]], [3.2, [5, 8, 12]]]; for (const [t, ch] of go) { low(t); k.hit('cymbal', t, 0.5, o); for (const n of ch) { k.choir(o, C + n, t, 0.75, 0.17); k.choir(o, C + 12 + n, t, 0.75, 0.12); k.brass(o, C - 12 + n, t, 0.6, 0.12); } }
    const S = [0, 1, 3, 5, 7, 8, 10, 12];
    for (let i = 0; i < 15; i++) k.syn(o, C - 12 + [0, 7, 12, 7][i % 4], 1.8 + i * 0.15, 0.1, { n: 3, det: 12, vol: 0.13, cut: 2600, a: 0.005, r: 0.06 });
    for (let i = 0; i < 32; i++) k.syn(o, C - 12 + S[i >> 2] + [0, 7, 12, 7][i % 4], 4 + i * 0.15, 0.1, { n: 3, det: 12, vol: 0.15 + i * 0.002, cut: 3200, a: 0.005, r: 0.06 });
    S.forEach((n, i) => { const t = 4 + i * P, big = i === 4 || i === 5 ? 1.25 : 1; k.sweep(o, 300 + i * 25, 1500, t - 0.24, 0.22, 0.28); k.sweep(o, 620 - i * 30, 90, t, 0.16, 0.5 * big); low(t, 0.95 * big); k.hit('snare', t + P / 2, 0.35, o); k.hit('cymbal', t, 0.35, o); for (const x of [-12, 0, 7, 12]) k.brass(o, C + n + x, t, 0.3, 0.13); for (const x of [0, 7, 12]) k.choir(o, C + n + x, t, 0.5, 0.11); });
    // The sun: one chord that keeps growing, a roll that keeps speeding up, then everything goes down the plughole.
    low(8.8, 1.2); k.hit('cymbal', 8.8, 0.9, o); for (const n of [-24, -12, 0, 4, 7, 12]) k.brass(o, C + n, 8.8, 2.15, 0.12); for (const n of [0, 4, 7, 12, 16, 19]) k.choir(o, C + n, 8.8, 2.1, 0.17);
    for (let i = 0, t = 9; t < 10.92; i++) { k.hit(i % 2 ? 'snare' : 'timp', t, 0.2 + (t - 9) * 0.4, o); t += 0.16 - (t - 9) * 0.06; }
    k.sweep(o, 65, 2100, 8.9, 2.05, 0.4, 'sawtooth'); k.air(o, 8.9, 2.1, { f: [250, 9000], vol: 0.85, a: 1.8, r: 0.06 }); k.sweep(o, 2400, 45, 10.98, 0.26, 0.8);
    // Nothing at all. A tiny heartbeat. A burp.
    for (const t of [11.65, 11.95]) { k.bell(o, C + 36, t, { vol: 0.13, ratio: 2, idx: 0.4, len: 0.3 }); }
    k.syn(o, 38, 12.3, 0.34, { type: 'sawtooth', n: 2, det: 45, vol: 0.75, a: 0.02, d: 0.1, s: 0.9, r: 0.08, cut: 320, cut2: 1000, ct: 0.16, q: 5, vib: 130, glide: 7 }); for (let i = 0; i < 9; i++) k.sweep(o, 92 - i * 3, 60, 12.3 + i * 0.036, 0.03, 0.4, 'square');
  }],
  novaGo: [4.6, (k, o) => {
    k.sweep(o, 190, 22, 0, 2.2, 1.2); k.hit('kick', 0, 1.3, o, 0.4); k.hit('snare', 0, 1, o, 0.45); for (const r of [1, 0.75]) { k.hit('timp', 0, 1.1, o, r); k.hit('cymbal', 0, 0.9, o, r); }
    k.air(o, 0, 3.4, { type: 'lowpass', f: [9000, 2600, 500], vol: 1, a: 0.002, r: 2.8 }); k.air(o, 0.05, 2.6, { f: [700, 7500, 1500], vol: 0.5, a: 0.3, r: 1.6, off: 0.5 });
    [[0, [0, 4, 7], 0.5], [0.6, [5, 9, 12], 0.28], [0.9, [7, 11, 14], 0.28], [1.2, [12, 16, 19], 2.4]].forEach(([t, ch, l]) => { for (const n of ch) { k.brass(o, C + n, t, l, 0.17); k.brass(o, C - 12 + n, t, l, 0.12); k.choir(o, C + 12 + n, t, l, 0.14); } k.hit('timp', t, 1, o); k.hit('cymbal', t, 0.6, o); });
    for (let i = 0; i < 20; i++) k.bell(o, C + 24 + [0, 4, 7, 12, 16][i % 5] + 12 * ((i / 5) & 1), 1.25 + i * 0.075, { vol: 0.12, len: 0.9 });
  }],
  no: [0.5, (k, o) => { for (const t of [0, 0.11]) k.syn(o, 41 - t * 18, t, 0.07, { type: 'square', n: 2, vol: 0.4, cut: 700, r: 0.05 }); }],
  payout: [1.9, (k, o) => { for (let i = 0; i < 17; i++) k.bell(o, C + 24 + [0, 2, 4, 7, 9][i % 5] + 12 * Math.floor(i / 9), i * 0.052, { vol: 0.09 + i * 0.006, ratio: 2.76, idx: 0.7, len: 0.2 }); for (const n of [24, 28, 31, 36]) k.bell(o, C + n + 12, 0.92, { vol: 0.2, ratio: 2.76, idx: 1, len: 1 }); k.hit('shaker', 0.92, 1, o, 0.7); }],
  record: [2.4, (k, o) => { k.air(o, 0, 0.34, { f: [500, 6000], vol: 0.35, a: 0.28, r: 0.05 }); k.hit('timp', 0.3, 1, o); k.hit('cymbal', 0.3, 0.6, o); for (const n of [-12, 0, 7, 12]) k.brass(o, C + n, 0.3, 0.13, 0.2); for (const n of [-12, 2, 7, 14]) k.brass(o, C + n, 0.48, 0.13, 0.2); for (const n of [-12, 0, 7, 12, 19]) k.brass(o, C + n, 0.66, 0.75, 0.2); k.hit('timp', 0.66, 1, o); }],
  sad: [1.7, (k, o) => { [[55, 0, 0.26], [54, 0.3, 0.26], [53, 0.6, 0.75]].forEach(([m, t, l]) => k.syn(o, m, t, l, { n: 2, det: 5, vol: 0.32, a: 0.03, cut: 350, cut2: 1500, ct: 0.13, q: 3, r: 0.15, vib: l > 0.5 ? 45 : 0 })); }],
  tier: [3.6, (k, o) => { [[0, 67, 0.1], [0.13, 67, 0.1], [0.26, 67, 0.1]].forEach(([t, m, l]) => { for (const x of [m, m - 5, m - 12]) k.brass(o, x, t, l, 0.19); k.hit('snare', t, 0.5, o); }); for (const m of [36, 48, 55, 60, 64, 67, 72]) k.brass(o, m, 0.4, 1.3, 0.17); for (const m of [60, 64, 67, 72]) k.choir(o, m, 0.4, 1.4, 0.16); k.hit('timp', 0.4, 1.1, o); k.hit('cymbal', 0.4, 0.8, o); [84, 88, 91, 96, 100, 103].forEach((m, i) => k.bell(o, m, 0.5 + i * 0.07, { vol: 0.12, len: 1.2 })); }],
  // A ratchet: quick metal clicks, then a clank.
  crank: [0.6, (k, o) => { for (let i = 0; i < 6; i++) k.bell(o, 86 + (i % 2), i * 0.017, { vol: 0.12 + i * 0.02, ratio: 1.41, idx: 3, len: 0.05 }); k.bell(o, 74, 0.11, { vol: 0.35, ratio: 2.41, idx: 2.6, len: 0.35 }); k.hit('wood', 0.11, 0.8, o, 1.5); k.air(o, 0.11, 0.12, { type: 'highpass', f: [5000, 2500], vol: 0.25, a: 0.002, r: 0.1 }); }],
  // A heavy chest hits the ground, and the coins in it jump.
  drop: [1.3, (k, o) => { k.hit('kick', 0, 1.2, o, 0.6); k.hit('timp', 0, 0.6, o, 0.7); k.hit('wood', 0.005, 1, o, 0.45); k.hit('wood', 0.33, 0.6, o, 0.6); k.hit('kick', 0.33, 0.5, o, 0.8); for (let i = 0; i < 9; i++) k.bell(o, 91 + rnd() * 12, 0.05 + i * 0.03 + rnd() * 0.03 + (i > 5 ? 0.22 : 0), { vol: 0.1, ratio: 2.76, idx: 1, len: 0.25 }); }],
  // The lid creaks, flies up, and out it all comes.
  open: [3.4, (k, o) => { k.sweep(o, 180, 420, 0, 0.16, 0.12, 'sawtooth'); k.hit('snare', 0.12, 0.9, o, 0.7); k.hit('kick', 0.12, 1, o, 0.6); k.air(o, 0.1, 0.9, { f: [500, 5200], q: 0.9, vol: 0.5, a: 0.03, r: 0.75 }); for (const [t, ms] of [[0.14, [48, 60, 64, 67]], [0.42, [53, 65, 69, 72]], [0.7, [48, 55, 60, 67, 72, 76]]]) for (const m of ms) { k.brass(o, m, t, t > 0.6 ? 1.5 : 0.22, 0.12); if (t > 0.6) k.choir(o, m, t, 1.6, 0.12); } k.hit('timp', 0.7, 0.9, o, 1); for (let i = 0; i < 24; i++) k.bell(o, 84 + [0, 4, 7, 12, 16, 19][i % 6] + (i > 11 ? 12 : 0), 0.2 + i * 0.07, { vol: 0.11, ratio: 2.76, idx: 0.9, len: 0.6 }); }],
  // A crowd: a wash of voices, a few whoops, and clapping.
  cheer: [4.2, (k, o) => { k.air(o, 0, 3.9, { f: [700, 1500, 900], q: 0.8, vol: 0.5, a: 0.25, r: 2.4 }); k.air(o, 0.05, 3.6, { f: [1700, 2600, 1800], q: 1.4, vol: 0.3, a: 0.3, r: 2.2 }); for (let i = 0; i < 9; i++) { const t = 0.05 + i * 0.26 + rnd() * 0.15, m = 62 + Math.floor(rnd() * 12); k.choir(o, m, t, 0.5 + rnd() * 0.5, 0.14); k.sweep(o, 380 + rnd() * 250, 900 + rnd() * 500, t, 0.24, 0.035, 'triangle'); } for (let i = 0; i < 90; i++) k.air(o, 0.15 + rnd() * 3.1, 0.03, { f: [1300 + rnd() * 1300, 900], q: 2, vol: 0.3 * (1 - i / 180), a: 0.001, r: 0.026 }); }],
  quack: [0.7, (k, o) => { for (const [t, v] of [[0, 1], [0.2, 0.8]]) { k.syn(o, 63, t, 0.1, { type: 'sawtooth', n: 2, det: 20, vol: 0.4 * v, a: 0.008, d: 0.06, s: 0.7, r: 0.05, cut: 1500, cut2: 950, ct: 0.1, q: 7, glide: 5 }); k.air(o, t, 0.08, { f: [1300, 900], q: 6, vol: 0.4 * v, a: 0.005, r: 0.05 }); } }],
  win: [8, (k, o) => {
    const q = 0.2, T = [[0, 67, 0.8], [1, 67, 0.8], [2, 67, 0.8], [3, 72, 2.6], [6, 67, 1.6], [8, 72, 0.9], [9, 76, 1.8], [11, 74, 0.9], [12, 72, 0.9], [13, 74, 0.9], [14, 79, 9]];
    for (const [i, m, l] of T) { const t = i * q; k.brass(o, m, t, l * q, 0.24); k.brass(o, m - 12, t, l * q, 0.15); k.syn(o, m + 12, t, l * q, { n: 4, det: 14, vol: 0.06, a: 0.03, cut: 5000, vib: 9 }); }
    [[3, [48, 55, 60, 64], 5], [8, [53, 57, 60, 65], 4], [12, [43, 55, 59, 62], 2], [14, [36, 48, 55, 60, 64, 67, 72, 76], 10]].forEach(([i, ms, l]) => { for (const m of ms) { k.brass(o, m, i * q, l * q, 0.085); if (m > 50) k.choir(o, m, i * q, l * q, 0.13); } k.hit('timp', i * q, 1, o, { 8: 1.335, 12: 0.75 }[i] || 1); k.hit('cymbal', i * q, 0.6, o); });
    for (let i = 0; i < 16; i++) k.hit('timp', (12 + i / 8) * q, 0.2 + i * 0.03, o, 0.75); for (let i = 0; i < 14; i++) k.bell(o, [84, 88, 91, 96][i % 4] + 12 * (i % 3 ? 0 : 1), 14.2 * q + i * 0.11, { vol: 0.12, len: 1.2 });
    for (let i = 0; i < 6; i++) { const t = 15 * q + i * 0.42 + rnd() * 0.15; k.air(o, t - 0.28, 0.3, { f: [900, 3400], q: 7, vol: 0.12, a: 0.1, r: 0.05 }); k.hit('kick', t, 0.55, o, 0.6); k.air(o, t, 0.7, { type: 'highpass', f: [2500, 6500], vol: 0.17, a: 0.004, r: 0.6 }); }
  }],
};
export const FX_NAMES = Object.keys(FX);
export async function renderFx(name, sr = 44100) { const [len, f] = FX[name], c = ctxOf(len, sr), k = studio(c, 0.34); f(k, k.bus({ send: 0.22, wide: 0.35 })); const buf = await c.startRendering();
  // Drive the big ones hard: it fattens the body and adds overtones a small speaker can play.
  for (let q = 0; q < 2; q++) { const d = buf.getChannelData(q), n = Math.floor(sr * 0.03); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.5); for (let i = 0; i < n; i++) d[d.length - 1 - i] *= i / n; }
  return { buf, ...loudness(buf) }; }
