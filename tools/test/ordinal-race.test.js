// "First, second, third: the race": what is taught is true at every moment, in all four languages.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import { FINISH, GATE, LANES, ORDER, RUN_ENDS, SPEED, noseAtGate, noseInRun, orderInRun, restsAt, roll, seenAt, strides, through } from '../../app/src/builders/hod-daud.js';

const TIMES = JSON.parse(fs.readFileSync(new URL('../build/ordinal-times.json', import.meta.url), 'utf8')), LANGS = Object.keys(TIMES), NAMES = { ghoda: 'horse', oont: 'camel', gadha: 'donkey', bakri: 'goat', battakh: 'duck' };

test('the order of the finish is horse, camel, donkey, goat, duck', () => assert.deepEqual(ORDER.map((n) => NAMES[n]), ['horse', 'camel', 'donkey', 'goat', 'duck']));
test('each goes through the gate at its own word, in every language', () => {
  assert.equal(LANGS.length, 4);
  for (const lang of LANGS) ORDER.forEach((who, i) => {
    const word = TIMES[lang][`s${i + 3}`].cross; assert.ok(Math.abs(noseAtGate(who, word, word) - GATE.x) < 1e-6, `${lang} ${who}`);
    for (let t = 0; t < 12; t += 0.05) { const done = through(i + 3, t, word); assert.deepEqual(done, ORDER.slice(0, t >= word - 1e-9 ? i + 1 : i), `${lang} step ${i + 3} at ${t.toFixed(2)}`); if (t > 0) assert.ok(noseAtGate(who, t, word) >= noseAtGate(who, t - 0.05, word) - 1e-9, 'nobody runs backwards'); }
    assert.ok(restsAt(who, word) < 6 && restsAt(who, word) <= TIMES[lang][`s${i + 3}`].name + 0.02, `${lang} ${who} stands before it is named again`);
  });
});
test('in the run the last order is the order of the finish, and who is ahead is ahead for the eye and on the ground', () => {
  for (const lang of LANGS) {
    const { go } = TIMES[lang].s2; for (const who of ORDER) for (let t = 0; t <= go; t += 0.1) assert.equal(noseInRun(who, t, go), 0, 'all noses on the line before "go"');
    let changes = 0, was = null; for (let t = go + 2.2; t <= 20; t += 0.05) {
      const order = orderInRun(t, go), x = (n) => noseInRun(n, t, go); if (was && was.join() !== order.join()) changes += 1; was = order;
      for (let a = 0; a < 5; a += 1) for (let b = a + 1; b < 5; b += 1) if (seenAt(order[a], x(order[a])) - seenAt(order[b], x(order[b])) > 0.13) assert.ok(x(order[a]) > x(order[b]), `${lang} ${t.toFixed(2)} ${order[a]} ${order[b]}`);
      for (const n of ORDER) assert.ok(Math.abs(seenAt(n, x(n))) < 0.72, `${n} stays in the picture`);
      if (t > RUN_ENDS - 2.5) assert.deepEqual(order, ORDER, `${lang} at ${t.toFixed(2)}`);
    }
    assert.ok(changes >= 2 && changes <= 4, `${lang}: places change ${changes} times`);
  }
});
test('no foot slides: the strides are as long as the way over the ground', () => {
  for (const who of ORDER) { const way = (t) => roll(t - 2) + noseInRun(who, t, 2), a = strides(who, way, 6), b = strides(who, way, 7); assert.ok(b.turns > a.turns); for (let t = 2; t < 13; t += 0.05) assert.ok(way(t + 0.05) >= way(t) - 1e-6, `${who} never goes backwards over the ground (${t.toFixed(2)})`); }
  assert.ok(roll(5) < SPEED * 5);
});
test('at the gate each has a way of its own, clear of the posts', () => { for (const who of ORDER) assert.ok(FINISH[who].z < GATE.near - 0.5 && FINISH[who].z > GATE.far + 0.6, who); assert.ok(LANES.battakh.z > LANES.oont.z); });
