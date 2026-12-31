#!/usr/bin/env node
/**
 * What is taught in "Top, middle, bottom; before, after, between" (math-lkg-top-middle-bottom), asked of the play itself in the browser: every fifth of a
 * second of every step, in all four languages; after every thing was touched twice; going back from the last step to the first; and jumping to and fro.
 *
 *   node tools/check/topmiddle.js [http://localhost:8080/app/]       the app must be served there (node tools/serve.js)
 *
 *   - TOP, MIDDLE and BOTTOM stand under each other, each at the height of its own board, and only the board whose word is spoken is the brightest
 *   - once put there, the cat is on the top board, the chappals are on the middle one, the shoes on the bottom one
 *   - the boats lie from the left to the right 4, 5, 6
 *   - the boat that comes forward is the left one, the right one, the middle one
 *   - the card that wins is true, and while a question stands its answer is neither lit nor written
 *   - BEFORE stands over the boat left of five, AFTER over the one right of it, BETWEEN over the middle one; none of them before it is said
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { ROOT } from '../lib/paths.js';

const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright-core'), base = process.argv[2] ?? 'http://localhost:8080/app/', ID = 'math-lkg-top-middle-bottom';
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--mute-audio'] }); let result;
try {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 360 } })).newPage(); await page.goto(`${base}?role=teacher&lesson=${ID}&review=1`); await page.waitForFunction(() => { const c = document.querySelector('[baramda]')?.components?.baramda; return c?.cat.built && c.kids.loaded && c.words.ready && c.boats.ready && !c.dark; }, null, { timeout: 60000 });
  result = await page.evaluate(async () => {
    const c = document.querySelector('[baramda]').components.baramda, { Nazar } = await import('./src/builders/baramda-nazar.js'), { BOARDS, SHELF } = await import('./src/builders/baramda-taak.js'), { PLACES } = await import('./src/builders/baramda-shabd.js'), THREE = window.AFRAME.THREE, faults = new Map(), wrong = (k, at) => { if (!faults.has(k)) faults.set(k, { at, n: 0 }); faults.get(k).n += 1; }; let looked = 0; void Nazar;
    /* the play's own sum for a moment, with its touches, laid on the things as a picture would; then the things themselves are asked */
    const place = (o) => o.getWorldPosition(new THREE.Vector3()).sub(c.set.position), P = c.plan.steps;
    const look = (i, t, lang, how) => {
      looked += 1; const at = `${how} ${lang} step ${i + 1} at ${t.toFixed(1)} s`; c.test_ = { i, t, lang }; c.tick(0, 16); const tale = c.tale, T = P[i].times[lang], W = c.words.all, board = (y, z) => BOARDS.map((b) => { const dz = b.front[2] - z, up = b.front[1] + Math.tan(b.lean) * dz; return Math.abs(y - up); });
      [0, 1, 2].forEach((n) => { const g = W[n]; if (!g.visible || g.scale.x < 0.95 * PLACES[n].cap) return; /* (while it grows out of nothing it has no height yet) */ const y = place(g).y, b = BOARDS[n]; if (Math.abs(y + 0.03 - b.front[1] - 0.12) > 0.11) wrong(`word ${n} is not at the height of its board`, at); if (n && W[n - 1].visible && place(W[n - 1]).y <= y) wrong('the words do not stand from the top down', at); });
      for (const [kind, n, from] of [['chappals', 1, i > 2 || (i === 2 && t > T.word[0] + 1.4)], ['shoes', 2, i > 3 || (i === 3 && t > T.word[0] + 1.4)]]) if (from && !(c.touch.things.get(kind).list.some((q) => c.touch.now - q.at < 1.1)) /* (in the air of its own somersault) */) for (const m of c.pairs[kind].each) { const p = place(m), d = board(p.y, p.z); if (d.indexOf(Math.min(...d)) !== n || d[n] > 0.06) wrong(`${kind} are not on board ${n + 1}`, at); }
      if (i > 1 || (i === 1 && t > T.go + 1.3)) { const p = c.cat.now; if (!p || Math.abs(p.y - SHELF.top) > 0.02 || Math.abs(p.x) > 0.4) wrong('the cat is not on the top', at); }
      if (i < 5 && i > 0) { const said = i === 4 ? T.word : null; if (said) said.forEach((s, n) => { if (Math.abs(t - s - 0.3) < 0.11 && Math.max(...tale.lit) !== tale.lit[n]) wrong(`board ${n + 1} is not the brightest at its word`, at); }); else tale.lit.forEach((v, n) => { if (v > 0.02 && n !== i - 1 && t > 1 && how !== 'touched:') wrong(`board ${n + 1} is lit in the step of another`, at); }); }
      if (tale.seen) { const x = c.boats.all.map((b) => place(b.group).x); if (c.boats.all.map((b) => b.number).join() !== '4,5,6' || !(x[0] < x[1] - 1 && x[1] < x[2] - 1)) wrong('the boats do not lie 4, 5, 6', at); const over = { 3: 0, 4: 2, 5: 1 }; for (const n of [3, 4, 5]) if (W[n].visible && Math.abs(place(W[n]).x - x[over[n]]) > 0.1) wrong(`word ${n} stands over another boat`, at); if (i > 5 && i < 9) { const n = i - 3, g = c.game.story[0], asked = t > g.from + 0.5 && t < g.won, open_ = t < g.from || t > g.won + 0.5; if (asked && (W[n].visible || (how !== 'touched:' && tale.boats.some((b) => b.ahead > 0.02 || b.lit > 0.05)))) wrong('the answer is seen while it is asked', at); for (const q of [3, 4, 5]) if (W[q].visible && q !== n && t > 0.4) wrong('the word of another step is there', at); if (W[n].visible && t < T.ans[0] - 0.1) wrong('the answer is given before it is said', at); /* the boat that comes forward */ const far = tale.boats.map((b) => b.ahead), to = far.indexOf(Math.max(...far)); if (open_ && t > T.ans[0] + 0.4 && to !== over[n]) wrong(`in step ${i + 1} another boat comes forward`, at); if (t > T.ans[1] && (t < g.from || t > g.won + 3.8) && !W[n].visible) wrong('the word is not there', at); } }
    };
    /* the cards: the one that wins is what stands there */ const things = ['cat', 'chappals', 'shoes'], truth = { 4: [things[0], things[2]], 6: [5 - 1], 7: [5 + 1], 8: [5] }; for (const [i, list] of Object.entries(truth)) P[i].rounds.forEach((r, q) => { if (r.cards[r.right] !== list[q] || new Set(r.cards).size !== 3) wrong(`the right card of step ${Number(i) + 1} is not true`, 'cards'); });
    const own = c.moment; if (!own) return { faults: [['the play has no `moment`', { at: '', n: 1 }]], looked }; c.moment = () => c.test_; const say = c.spoken; c.spoken = () => c.test_.lang; const L = ['en', 'hi', 'mr', 'or'];
    for (const lang of L) for (let i = 0; i < P.length; i += 1) for (let t = 0.3; t < P[i].length; t += 0.2) look(i, t, lang, 'as it goes:');
    for (const lang of L) for (let i = 0; i < P.length; i += 1) for (const t of [2.4, 4.9, 7.5]) { for (const n of [1, 2]) { void n; for (const thing of c.touch.things.values()) c.touch.touched(thing); c.touch.now += 0.4; for (let q = 0; q < 6; q += 1) { c.touch.now += 0.3; look(i, t, lang, 'touched:'); } } }
    for (const thing of c.touch.things.values()) thing.list.length = 0;
    for (const lang of L) { for (let i = P.length - 1; i >= 0; i -= 1) for (const t of [0.3, 0.6, 5.0]) look(i, t, lang, 'back:'); for (const i of [8, 1, 6, 0, 9, 3, 7, 2, 5, 4]) for (const t of [0.3, 0.7, 5.5]) look(i, t, lang, 'jumping:'); }
    c.moment = own; c.spoken = say; return { faults: [...faults], looked };
  });
} finally { await browser.close(); }
for (const [k, { at, n }] of result.faults) console.log(`WRONG ${n} times: ${k} (first: ${at})`); console.log(`${result.looked} moments looked at, ${result.faults.length} kinds of fault`); process.exit(result.faults.length ? 1 : 0);
