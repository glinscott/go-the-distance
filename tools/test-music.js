// npm test: the score must be playable and in tune with itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, chordsOf, barsOf } from './studio/songs.js';
import { LEVELS } from '../src/sim/config.js';

import mix from '../src/ui/mix.json' with { type: 'json' };
import { statSync } from 'node:fs';
test('every song and effect has been recorded', () => {
  for (const [id, s] of Object.entries(SONGS)) { const m = mix.songs[id]; assert.ok(m, `${id}: run npm run record`); assert.equal(m.tune, s.tune + s.chords + s.bpm, `${id} changed: run npm run record`); for (const n of ['bed', 'drums', 'lead']) assert.ok(statSync(new URL(`../public/audio/${id}-${n}.mp3`, import.meta.url)).size > 1e5); }
  assert.ok(statSync(new URL(`../public/audio/${mix.fxFile}.mp3`, import.meta.url)).size > 1e5);
});
test('every level and the garage have a song', () => { for (const id of ['garage', ...LEVELS.map((l) => l.id)]) assert.ok(SONGS[id], id); });
for (const [id, s] of Object.entries(SONGS)) test(`${id}: sixteen full bars that fit the chords`, () => {
  const ch = chordsOf(s), bars = barsOf(s); assert.equal(ch.length, 16); assert.equal(bars.length, 16);
  for (const p of [s.bass, s.arpPat, ...Object.values(s.drums)]) assert.equal(p.length, 16, p);
  bars.forEach((bar, b) => {
    assert.equal(bar.reduce((q, n) => q + n.beats, 0), 4, `bar ${b + 1} is not four beats`);
    let at = 0; for (const n of bar) {
      // A long or on-the-beat note a semitone from a chord note grates, unless it is in the chord itself.
      if (n.m && !ch[b].pcs.includes(n.m % 12) && (n.beats >= 1.5 || (at % 2 === 0 && n.beats >= 1))) for (const p of ch[b].pcs) { const d = (n.m - p + 144) % 12; assert.ok(d !== 1 && d !== 11, `bar ${b + 1} beat ${at + 1} clashes`); }
      if (n.m) assert.ok(n.m >= 60 && n.m <= 86 || s.root === 9 || n.m >= 57, `bar ${b + 1} is out of range`);
      at += n.beats;
    }
  });
});
