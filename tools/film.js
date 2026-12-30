// npm run film: makes films/big-crunch.mp4, a video of the ultimate with its sound. Needs Chrome, ffmpeg and `npm run dev` running.
// The page gets a clock that only moves when told to, so every frame is exact however long it takes to draw.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), FPS = 30, W = 1280, H = 720, SR = 44100, LEAD = 2.2, TOTAL = +process.env.FILM_SECONDS || 25, out = path.join(root, 'films', 'big-crunch.mp4');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(path.dirname(out), { recursive: true });
const tmp = mkdtempSync(path.join(tmpdir(), 'film-')), port = 9300 + (process.pid % 500), chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}`, '--no-first-run', '--hide-scrollbars', '--use-angle=metal', 'about:blank'], { stdio: 'ignore' });
let tab; for (let i = 0; i < 60 && !tab; i++) { await wait(200); tab = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page'), () => null); }
const ws = new WebSocket(tab.webSocketDebuggerUrl), jobs = new Map(); let id = 0; await new Promise((r) => (ws.onopen = r));
ws.onmessage = (m) => { const d = JSON.parse(m.data); jobs.get(d.id)?.(d); jobs.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { jobs.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (e) => { const r = (await send('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1.5, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', { source: `{ let now = 0, n = 1, frames = new Map(), timers = new Map(), slept = new WeakMap();
  performance.now = () => now; window.requestAnimationFrame = (f) => (frames.set(++n, f), n); window.cancelAnimationFrame = (i) => frames.delete(i);
  window.setTimeout = (f, ms = 0) => (timers.set(++n, { f, at: now + ms }), n); window.clearTimeout = (i) => timers.delete(i);
  window.tick = (ms) => { now += ms; for (const [i, t] of [...timers]) if (t.at <= now) { timers.delete(i); t.f(); } const q = [...frames.values()]; frames.clear(); for (const f of q) f(now);
    for (const a of document.getAnimations()) { if (!slept.has(a)) { a.pause(); slept.set(a, 0); } const t = slept.get(a) + ms; slept.set(a, t); a.currentTime = t; } }; }` });
await send('Page.navigate', { url: 'http://localhost:5180/' });
for (let i = 0; i < 100; i++) { await wait(150); if (await js('tick(16); return !!window.game')) break; }
// A run just before the good bit: a strong car on Candy Land, with one Big Crunch to spend.
await js(`game.setSave((s) => { s.level = 5; s.runs = 40; s.lv.forEach((r, i) => { r.open = true; r.done = i < 5; }); Object.assign(s.lv[5], { sling: 24, car: 24, runs: 6, best: 900, marks: 2 }); s.money = 22; s.gems = 41; s.missions.list = []; s.items = { nova: 1, jump: 2, star: 1 }; });
  window.touch = (t, x, y) => document.getElementById('touch').dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1, bubbles: true }));
  tick(33); document.getElementById('go').click(); tick(33); touch('pointerdown', 640, 100); touch('pointermove', 640, 700); for (let i = 0; i < 20; i++) tick(33); touch('pointerup', 640, 700); for (let i = 0; i < 30; i++) tick(33); touch('pointerdown', 640, 500); game.heard.length = 0; window.zero = performance.now();
  // Someone who drives down the middle of the road.
  window.step = () => { const r = game.run; if (r && !r.done && game.mode === 'run') { const T = r.w.T, want = Math.atan2(T.roadX(r.z + 16) - r.x, 16); touch('pointermove', 640 - Math.max(-1, Math.min(1, (want - r.aim) * 3.2)) * 460, 500); } tick(${1000 / FPS}); };`);
const video = path.join(tmp, 'v.mp4'), enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '25', '-preset', 'medium', '-pix_fmt', 'yuv420p', video], { stdio: ['pipe', 'inherit', 'inherit'] });
const N = Math.round(TOTAL * FPS); let used = false;
for (let f = 0; f < N; f++) {
  if (!used && f / FPS >= LEAD) { used = true; await js(`document.querySelector('#tray [data-k=nova]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`); }
  await js('step()'); const d = (await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 })).result.data;
  if (!enc.stdin.write(Buffer.from(d, 'base64'))) await new Promise((r) => enc.stdin.once('drain', r));
  if (f % 90 === 0) console.log(`${(f / FPS).toFixed(0)} s of ${TOTAL}`);
}
enc.stdin.end(); await new Promise((r) => enc.on('close', r));
const heard = await js('return game.heard.map(([n, v, r, t]) => [n, v, r, (t - zero) / 1000])'); console.log(await js('return `${game.mode}, ${Math.round(game.run?.dist)} m`'));

// ---- the sound, mixed the way the game mixes it
const MIX = JSON.parse(readFileSync(path.join(root, 'src/ui/mix.json'))), VOL = Function(`return ${/const VOL = (\{.*?\})/s.exec(readFileSync(path.join(root, 'src/ui/audio.js'), 'utf8'))[1]}`)();
const pcm = (n) => { const b = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(root, 'public/audio', n + '.mp3'), '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-'], { maxBuffer: 1 << 29 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const mix = new Float32Array(Math.ceil(TOTAL * SR) * 2), duck = new Float32Array(mix.length / 2).fill(1), dips = { nova: [0.0001, 13], novaGo: [0.12, 2.6], gem: [0.6, 0.5], quest: [0.5, 0.7], record: [0.45, 1] };
for (const [n, , , t] of heard) if (dips[n]) { const [to, hold] = dips[n], a = Math.max(0, Math.round(t * SR)); let v = duck[a] ?? 1; for (let i = a; i < duck.length; i++) { v += ((i - a < hold * SR ? to : 1) - v) / ((i - a < hold * SR ? 0.03 : 0.5) * SR); duck[i] = v; } }
const S = MIX.songs.candy; for (const [stem, g] of [['bed', 1], ['drums', 1], ['lead', 0.95]]) { const d = pcm('candy-' + stem), k = S.gain[stem] * g * 0.8, len = Math.round(S.len * SR), a = Math.round(MIX.pre * SR); for (let i = 0; i < duck.length; i++) for (let c = 0; c < 2; c++) mix[i * 2 + c] += d[(a + (i % len)) * 2 + c] * k * duck[i]; }
const F = pcm(MIX.fxFile); let click = 0; while (Math.abs(F[click * 2]) < 0.35) click++;
for (const [n, vol, rate, t] of heard) { const [from, len, peak] = MIX.fx[n], a = click + Math.round(from * SR), k = (VOL[n] * vol * 0.9) / Math.max(0.25, peak), at = Math.round(t * SR); for (let i = 0; i < (len * SR) / rate; i++) { const o = at + i, p = a + Math.floor(i * rate); if (o < 0 || o >= duck.length) continue; for (let c = 0; c < 2; c++) mix[o * 2 + c] += (F[p * 2 + c] || 0) * k; } }
for (let i = 0; i < mix.length; i++) mix[i] = Math.tanh(mix[i] * 1.05) * Math.min(1, (mix.length - i) / SR);
const wav = path.join(tmp, 'a.wav'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '2', '-i', '-', wav], { input: Buffer.from(mix.buffer) });
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', video, '-i', wav, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', out]); console.log(out);
await Promise.race([send('Browser.close'), wait(1000)]); chrome.kill(); await wait(500); rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); process.exit(0);
