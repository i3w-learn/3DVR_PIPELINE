#!/usr/bin/env node
/**
 * One for one stays true in "Count and match": in every language, whatever is touched and in whatever order, the pairs that stand are as many as the number just said.
 *
 *   node tools/check/jodi-pairs.js
 *
 * It asks app/src/builders/jodi-ginti.js, which the play itself goes by, every twentieth of a second of the four steps of pairs, with no touch, with each order of
 * touches at many moments, and forwards, backwards and in jumps.
 */
import fs from 'node:fs';
import { pairs, said, standing, words } from '../../app/src/builders/jodi-ginti.js';

const TIMES = JSON.parse(fs.readFileSync(new URL('../build/countmatch-times.json', import.meta.url), 'utf8')); let looks = 0; const bad = [];
const orders = [[], [0], [1], [2], [2, 1], [2, 1, 0], [1, 2, 0], [1, 0, 2], [0, 2, 1], [0, 1, 2], [2, 2, 1], [1, 1]];
for (const act of ['cups', 'chairs', 'nests', 'bones']) for (const lang of ['en', 'hi', 'mr', 'or']) {
  const w = words(TIMES[act], lang), end = TIMES.clips[lang][['cups', '', 'chairs', 'nests', 'bones'].indexOf(act) + 1], say = (t, what) => bad.push(`${act} ${lang} ${t.toFixed(2)} s: ${what}`);
  if (w.a.length !== 3 || w.b.length !== 3) say(0, 'not three words of each');
  w.b.forEach((b, k) => { if (b <= w.a[k]) say(b, 'the partner is said before the one'); if (k && w.a[k] - 0.14 < w.b[k - 1] + 0.16) say(b, 'the next sets out before the last two have met'); });
  for (const order of orders) for (const first of [0.05, 0.6, 1.5, 2.6, 4.2]) for (const gap of [0.1, 0.9]) {
    const touches = order.map((j, i) => ({ j, t: first + i * gap })), at = []; for (let t = 0; t <= end + 2; t += 0.05) at.push(t); /* forwards, then in jumps, then backwards: always the same */ const seen = new Map(), all = [...at, ...at.map((_, i) => at[(i * 37) % at.length]), ...at.slice().reverse()];
    for (const t of all) { looks += 1; const list = pairs(w, touches, t), n = standing(list, t); if (n !== said(w, t)) say(t, `${n} stand, ${said(w, t)} said (${JSON.stringify(touches)})`); if (new Set(list.map((p) => p.turn)).size !== 3) say(t, 'two have one number'); const key = t.toFixed(2), now = JSON.stringify(list.filter((p) => t >= p.out)); if (seen.has(key) && seen.get(key) !== now) say(t, 'not the same when seen again'); seen.set(key, now); }
    /* who has set out stays: a later touch never changes a number that was said */ let was = []; for (const t of at) { const list = pairs(w, touches, t); was.forEach(([j, turn]) => { if (list[j].turn !== turn) say(t, `pair ${j} changed its number`); }); was = list.flatMap((p, j) => (t >= p.out ? [[j, p.turn]] : [])); }
  }
}
if (bad.length) { console.error(bad.slice(0, 20).join('\n')); console.error(`${bad.length} faults`); process.exit(1); } console.log(`one for one is true: ${looks} looks, 4 steps, 4 languages, ${orders.length * 10} ways to touch`);
