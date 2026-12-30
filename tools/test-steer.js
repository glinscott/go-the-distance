// npm test: the car keeps the direction you steer it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Run, DT } from '../src/sim/run.js';
const flat = { level: { g: 9.8, length: 1e5 }, coins: [], gems: [], obs: [], T: { height: () => 0, onRoad: () => true, waterAt: () => -99, roadX: () => 0 } };
const st = { launch: 40, rockets: 0, saves: 0, grip: 1, airSteer: 0.25, offRoad: 0, roll: 0, drag: 0, engine: 0, tough: 0, magnet: 0, rocketAcc: 0, glide: 1 };
const go = (r, input, sec) => { r.input = input; for (let t = 0; t < sec; t += DT) r.step(); };
test('letting go keeps the new direction', () => { const r = new Run(flat, st); r.launch(1, 0); go(r, 1, 0.3); go(r, 0, 0.3); const h = r.head; assert.ok(h > 0.1, `turned ${h}`); go(r, 0, 1); assert.ok(Math.abs(r.head - h) < 0.001); });
test('steering back the other way works at once', () => { const r = new Run(flat, st); r.launch(1, 0); go(r, 1, 0.8); go(r, 0, 0.3); go(r, -1, 1.2); assert.ok(r.head < -0.2, `ended ${r.head}`); });
