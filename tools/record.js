// npm run record: plays the score in tools/studio and saves it as MP3s for the game.
// The instruments need a browser's audio engine, so this prints an address: open it and leave it until it says done.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
const root = new URL('..', import.meta.url), PORT = 5190;
const page = `<!doctype html><title>Recording</title><body style="font:20px sans-serif"><p id=p>Starting</p><script type=module>
const only = location.search === '?fx', fresh = location.search === '?new', old = only || fresh ? await (await fetch('/mix')).json() : null;
import { SONGS } from '/songs.js'; import { renderStem, renderFx, songLen, STEMS, FX_NAMES } from '/synth.js';
const PRE = 0.25, SR = 44100, say = (t) => (p.textContent = document.title = t), mix = { pre: PRE, fxFile: 'fx' + Date.now().toString(36), songs: old ? old.songs : {}, fx: {} };
const send = async (name, L, R) => { const o = new Float32Array(L.length * 2); for (let i = 0; i < L.length; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = R[i]; } const r = await fetch('/save/' + name, { method: 'POST', body: o }); if (!r.ok) throw new Error(await r.text()); };
try {
  if (!only) for (const id in SONGS) { const s = SONGS[id]; if (fresh && old.songs[id]?.tune === s.tune + s.chords + s.bpm) continue; const m = (mix.songs[id] = { len: 0, minor: s.minor, root: s.root, gain: {}, tune: s.tune + s.chords + s.bpm }); for (const n of STEMS) { say(id + ' ' + n);
    const r = await renderStem(id, n, SR), N = r.buf.length, a = Math.round(PRE * SR), k = 0.85 / r.peak; m.len = N / SR; m.gain[n] = +(r.gain / k).toFixed(4);
    // A little of the loop's end goes before it and a little of its start after it, so an MP3's soft edges are never heard.
    const roll = (d) => { const o = new Float32Array(N + a * 2); for (let i = 0; i < o.length; i++) o[i] = d[(i - a + N) % N] * k; return o; }; await send(id + '-' + n, roll(r.buf.getChannelData(0)), roll(r.buf.getChannelData(1))); } }
  say('effects'); const all = []; let at = 0.5; for (const n of FX_NAMES) { const r = await renderFx(n, SR); all.push([at, r]); mix.fx[n] = [+at.toFixed(4), +r.buf.duration.toFixed(4), 0.9]; at += r.buf.duration + 0.15; }
  const L = new Float32Array(Math.ceil(at * SR)), R = new Float32Array(L.length); for (let i = 0; i < 30; i++) L[i] = R[i] = 0.9 * (i % 12 < 6 ? 1 : -1);
  for (const [t, r] of all) { const o = Math.round(t * SR), k = 0.9 / r.peak; r.buf.getChannelData(0).forEach((v, i) => (L[o + i] = v * k)); r.buf.getChannelData(1).forEach((v, i) => (R[o + i] = v * k)); }
  await send(mix.fxFile, L, R); await fetch('/mix', { method: 'POST', body: JSON.stringify(mix, null, 1) }); say('done');
} catch (e) { say('failed: ' + e.message); throw e; }
</script>`;
const body = async (q) => { const a = []; for await (const c of q) a.push(c); return Buffer.concat(a); };
const srv = createServer(async (q, r) => {
  try {
    const u = q.url.split('?')[0];
    if (q.method === 'GET' && u === '/mix') { r.end(await readFile(new URL('src/ui/mix.json', root))); return; }
    if (q.method === 'POST' && u === '/mix') { await writeFile(new URL('src/ui/mix.json', root), await body(q)); r.end('ok'); console.log('done'); setTimeout(() => process.exit(0), 500); return; }
    const m = q.method === 'POST' && u.match(/^\/save\/([a-z0-9-]+)$/);
    if (m) {
      const pcm = await body(q), out = new URL(`public/audio/${m[1]}.mp3`, root).pathname;
      await new Promise((ok, no) => { const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', m[1].startsWith('fx') ? '128k' : '96k', out]); f.stderr.pipe(process.stderr); f.on('error', no); f.on('close', (c) => (c ? no(new Error('ffmpeg ' + c)) : ok())); f.stdin.end(pcm); });
      console.log(m[1]); r.end('ok'); return;
    }
    if (u === '/') { r.setHeader('content-type', 'text/html'); r.end(page); return; }
    if (u === '/songs.js' || u === '/synth.js') { r.setHeader('content-type', 'text/javascript'); r.end(await readFile(new URL('tools/studio' + u, root))); return; }
    r.statusCode = 404; r.end();
  } catch (e) { r.statusCode = 500; r.end(e.message); console.error(e); }
});
srv.listen(PORT, '127.0.0.1', () => console.log(`Open http://localhost:${PORT} to record. For the sound effects alone, add ?fx. For new or changed songs and the effects, add ?new`));
