/**
 * "Counting back to zero": the lamp that is lit is the number just said, at every moment of every step, in all four languages, however one came there.
 * What was said when is worked out here a second time, straight from tools/build/countdown-times.json.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { figureAt, lampAt, litAt, shownAt, wayAt } from '../../app/src/builders/sagartat-ginti.js';

const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8')), TIMES = read('../build/countdown-times.json'), lesson = read('../../app/lessons/math-lkg-countdown-zero.json');
const { steps } = JSON.parse(lesson.objects[0].params.plan), LANGS = ['en', 'hi', 'mr', 'or'], NEAR = 0.06;
/** All that is said up to a step, in order: [step, second, number]. */
const told = (lang) => Object.entries(TIMES).filter(([k]) => /^s\d\d$/.test(k)).flatMap(([k, w]) => Object.entries(w).filter(([n]) => /^n\d+$/.test(n)).map(([n, s]) => [Number(k.slice(1)) - 1, s[lang], Number(n.slice(1))])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);

for (const lang of LANGS) test(`the lit number is the number just said (${lang})`, () => {
  const all = told(lang); let looked = 0;
  for (let i = 0; i < 11; i += 1) for (let t = 0; t <= steps[i].length; t += 0.02) {
    if (all.some(([q, s]) => q === i && Math.abs(s - t) < NEAR)) continue; // the word itself is just beginning
    const last = all.filter(([q, s]) => q < i || (q === i && s <= t)).at(-1); assert.equal(litAt(steps, i, t, lang), last ? last[2] : null, `step ${i + 1}, ${t.toFixed(2)} s`); looked += 1;
  }
  assert.ok(looked > 5000);
});
test('one to ten go up by one, ten to zero go down by one', () => { for (const lang of LANGS) { const n = told(lang), up = n.filter(([i]) => i === 1).map((x) => x[2]), down = n.filter(([i]) => i >= 3 && i <= 6).map((x) => x[2]); assert.deepEqual(up, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); assert.deepEqual(down, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]); } });
test('Back and a jump show the same as going there', () => { for (const lang of LANGS) { const first = steps.map((s, i) => litAt(steps, i, s.length / 2, lang)); for (const i of [6, 2, 9, 4, 0, 11, 5]) assert.equal(litAt(steps, i, steps[i].length / 2, lang), first[i]); } });
test('ten stays lit while the arrow turns, and the arrow points the way that is counted', () => { for (const lang of LANGS) { for (let t = 0; t < steps[2].length; t += 0.05) assert.equal(litAt(steps, 2, t, lang), 10); assert.equal(wayAt(steps, 1, 3, lang), 1); assert.equal(wayAt(steps, 2, steps[2].length, lang), -1); for (const i of [3, 4, 5, 6]) assert.equal(wayAt(steps, i, 0, lang), -1); } });
test('in the last step the light runs from ten to zero and is at zero with the word', () => { for (const lang of LANGS) { const zero = TIMES.s12.n0[lang], back = TIMES.s12.back[lang], seen = []; for (let t = back; t < steps[11].length; t += 0.01) { const n = litAt(steps, 11, t, lang); if (seen.at(-1) !== n) seen.push(n); } assert.deepEqual(seen, [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]); assert.equal(litAt(steps, 11, zero, lang), 0); assert.notEqual(litAt(steps, 11, zero - 0.2, lang), 0); } });
/** The whole look at one moment: which lamps are red, which are larger than the others, and the big figure in the sky. */
const look = (i, t, lang) => { const shown = shownAt(steps, i, t, lang), lamps = Array.from({ length: 11 }, (_, n) => lampAt(n, shown)); return { red: lamps.flatMap((l, n) => (l.on > 0 ? [n] : [])), large: lamps.flatMap((l, n) => (l.big > 1.001 ? [n] : [])), figure: figureAt(steps, i, t, lang) }; };
for (const lang of LANGS) test(`red, large and lit are one lamp, and the big figure is its number (${lang})`, () => {
  for (let i = 0; i < 12; i += 1) for (let t = 0; t <= steps[i].length; t += 0.01) { const lit = litAt(steps, i, t, lang), { red, large, figure } = look(i, t, lang), at = `step ${i + 1}, ${t.toFixed(2)} s`, one = lit === null ? [] : [lit]; assert.deepEqual(red, one, at); assert.deepEqual(large, one, at); if (figure !== null) assert.equal(figure, lit, at); if (i > 0 && i < 8 && lit !== null) assert.equal(figure, lit, at); if (i === 11) assert.equal(figure, lit, at); }
});
test('the first number of a step is not said while the place changes in the dark (0.45 s, and a frame or two)', () => { for (const lang of LANGS) for (const i of [8, 11]) { const first = Math.min(...steps[i].count.map(([, s]) => s[lang]), ...(i === 11 ? [steps[11].at.back[lang]] : [])); assert.ok(first > 0.6, `${lang} step ${i + 1}: ${first}`); } });
