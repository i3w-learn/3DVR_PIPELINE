#!/usr/bin/env node
/**
 * Is the clock of "What time is it? O'clock" (math-ukg-time-oclock) ever wrong?
 *
 *   node tools/check/samay-hands.js                          the sums alone, in a second
 *   node tools/check/samay-hands.js --look <port>            also the picture: opens the lesson of the app on that port in a
 *                                                            browser and reads the hands that are drawn, on dial, wheels and cards
 *
 * The hour that must be shown is read out of the sentence of the lesson itself ("It is seven o'clock"), not out of the play. In
 * every step and every language, sixty times a second:
 *   - the short hand is where the long one says: a twelfth of the way, always (also while they run)
 *   - from the moment the hour is told until the hands run on, the long hand is on twelve and the short one on the number said
 *   - no jump: between two pictures no hand goes further than its run allows, and each step begins where the last one ended
 *   - a child who touches a hand or its wheel, once or three times over, sees it run and come back to the hour that was said; and
 *     a touch just before a step ends does not make the next hour wrong (only with --look)
 *   - the right card of each question shows the hour asked for, and the other two do not
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile } from '../lib/paths.js';
import { hourAt, hourNow, longHand, shortHand } from '../../app/src/builders/samay-hours.js';

const NAMES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], LANGS = ['en', 'hi', 'mr', 'or'], faults = [];
const lesson = JSON.parse(await fs.readFile(lessonFile('math-ukg-time-oclock'), 'utf8')), plan = JSON.parse(lesson.objects[0].params.plan), said = lesson.steps.map((s) => { const m = /it is (\w+) o'clock/i.exec(s.script.en); return m ? NAMES.indexOf(m[1].toLowerCase()) + 1 : null; });
/** How far two places of a round are from each other, in degrees. */
const apart = (a, b) => { const d = (((a - b) % 1) + 1) % 1; return Math.min(d, 1 - d) * 360; };
const words = (i, l) => Object.fromEntries(Object.entries(plan.steps[i].words).map(([n, w]) => [n, w[l] ?? w.en]));
/** From when to when the full hour of step `i` must stand: a moment after it is told, until the hands run on for the next one. */
const stands = (i, l) => { const w = words(i, l); return [w.told + 0.6, i === 4 ? plan.steps[i].length - 2.35 : i === 8 || i === 9 ? plan.steps[i].length - 2.25 : plan.steps[i].length]; };
const wrong = (text) => { if (faults.length < 40) faults.push(text); };

let looked = 0, fastest = 0; const table = [];
for (const l of LANGS) for (let i = 0; i < plan.steps.length; i += 1) {
  const w = words(i, l), long = plan.steps[i].length, where = `step ${i + 1} ${l}`; let before = null; const [from, to] = said[i] ? stands(i, l) : [Infinity, 0];
  for (let f = 0; f <= Math.round(long * 60); f += 1) {
    const t = f / 60, H = hourAt(i, t, w, long); looked += 1; if (apart(longHand(H), (shortHand(H) * 12) % 1) > 1e-6) wrong(`${where} at ${t.toFixed(2)} s: the two hands do not belong together`); if (before !== null) { const d = H - before; if (d < -1e-9) wrong(`${where} at ${t.toFixed(2)} s: the clock goes back`); fastest = Math.max(fastest, d * 60); if (d * 60 > 13) wrong(`${where} at ${t.toFixed(2)} s: a jump of ${d.toFixed(2)} hours`); } before = H;
    if (t >= from && t <= to) { const a = apart(longHand(H), 0), b = apart(shortHand(H), said[i] / 12); if (a > 0.05 || b > 0.05) wrong(`${where} at ${t.toFixed(2)} s: ${said[i]} o'clock is said, the long hand is ${a.toFixed(2)}° and the short one ${b.toFixed(2)}° off`); }
  }
  if (i + 1 < plan.steps.length) { const a = hourAt(i, long, w, long), b = hourAt(i + 1, 0, words(i + 1, l), plan.steps[i + 1].length); if (Math.abs(a - b) > 1e-9) wrong(`${where}: ends at hour ${a}, and the next step begins at ${b}`); }
  /* after Back or Next from anywhere, the hands are right again within a second */ for (const h of [5.3, 9, 22.4, 45, 60]) if (Math.abs(hourNow(i, 0.9, w, long, h) - hourAt(i, 0.9, w, long)) > 1e-9) wrong(`${where}: after a jump from hour ${h} the hands are not right in time`);
  if (l === 'en' && said[i]) table.push(`${said[i]}`);
}
for (let i = 0; i < plan.steps.length; i += 1) { const q = plan.steps[i].ask; if (!q) continue; const hours = q.cards.filter((c) => typeof c === 'number'); if (!hours.length) continue; if (said[i] !== q.cards[q.right]) wrong(`step ${i + 1}: the right card shows ${q.cards[q.right]}, and ${said[i]} o'clock is asked for`); if (new Set(q.cards).size !== 3) wrong(`step ${i + 1}: two cards are alike`); }
console.log(`${looked} moments in ${plan.steps.length} steps and ${LANGS.length} languages; hours told: ${table.join(' ')}; the fastest run is ${fastest.toFixed(1)} hours a second`);

const port = process.argv[process.argv.indexOf('--look') + 1];
if (process.argv.includes('--look')) {
  const { createRequire } = await import('node:module'), { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright-core'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required'] }); let seen = 0, worst = 0, cards = 0, mesh = null, touches = 0;
  try {
    const p = await (await b.newContext({ viewport: { width: 640, height: 440 } })).newPage(); await p.addInitScript(() => { const real = performance.now.bind(performance); window.__ahead = 0; performance.now = () => real() + window.__ahead; }); await p.goto(`http://localhost:${port}/app/?role=teacher&lesson=math-ukg-time-oclock&review=1&lang=en`, { waitUntil: 'load', timeout: 60000 }); await p.waitForFunction(() => document.querySelector('[samay]')?.components?.samay?.now && document.querySelector('[samay]').components.samay.game.ready, null, { timeout: 60000 }); await p.click('[data-action="pause"]').catch(() => {}); await p.waitForTimeout(1200);
    for (let i = 0; i < plan.steps.length; i += 1) {
      if (i) { await p.click('[data-action="next"]'); await p.waitForTimeout(150); }
      const got = await p.evaluate(async ({ i, plan, LANGS }) => {
        const stage = document.querySelector('#stage'), c = document.querySelector('[samay]').components.samay, out = [], frame = () => new Promise((r) => requestAnimationFrame(r)), own = c.spoken; const turn = (o) => { const e = o.matrixWorld.elements, a = Math.atan2(e[4], e[5]) / (Math.PI * 2); return ((a % 1) + 1) % 1; };
        for (const l of LANGS) { c.spoken = () => l; const long = plan.steps[i].length, w = plan.steps[i].words, told = w.told?.[l] ?? 1, times = [0.3, told + 0.65, told + 1.5, long * 0.35, long * 0.55, long * 0.72, long - 2.5, long - 1.2, long - 0.15].filter((t) => t > 0 && t < long).sort((x, y) => x - y); for (const t of times) { stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: i } })); c.last = null; stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused: false } })); window.__ahead += t * 1000; stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused: true } })); await frame(); await frame(); c.root.updateMatrixWorld(true); const D = c.tower.dial, W = c.tower.wheels; out.push({ l, t: c.now.t, long: turn(D.long), short: turn(D.short), blue: turn(W.a), red: turn(W.d), cards: c.game.cards.filter((q) => q.group.visible).map((q) => ({ i: q.i, long: turn(q.clock.long), short: turn(q.clock.short) })) }); } } c.spoken = own; return out;
      }, { i, plan, LANGS });
      for (const g of got) { seen += 1; const where = `drawn, step ${i + 1} ${g.l} at ${g.t.toFixed(2)} s`, off = apart(g.long, (g.short * 12) % 1); worst = Math.max(worst, off); if (off > 0.5) wrong(`${where}: the hands do not belong together (${off.toFixed(2)}°)`); if (apart(g.blue, g.long) > 0.1) wrong(`${where}: the wheel with the blue eye is not with the long hand`); /* it has no pointer, only teeth that must fit: how far it stands from the short hand is free, but it must always be the same */ mesh ??= g.red - g.short; if (apart(g.red - g.short, mesh) > 0.1) wrong(`${where}: the wheel with the red eye is not with the short hand`); const [from, to] = said[i] ? stands(i, g.l) : [Infinity, 0]; if (g.t >= from && g.t <= to) { const a = apart(g.long, 0), s = apart(g.short, said[i] / 12); worst = Math.max(worst, a, s); if (a > 0.05 || s > 0.05) wrong(`${where}: ${said[i]} o'clock is said, but the hands stand ${a.toFixed(2)}° and ${s.toFixed(2)}° off`); } for (const k of g.cards) { cards += 1; const hour = plan.steps[i].ask.cards[k.i], a = apart(k.long, 0), s = apart(k.short, hour / 12); if (a > 0.05 || s > 0.05) wrong(`${where}: card ${k.i + 1} should show ${hour} o'clock and is ${a.toFixed(2)}° and ${s.toFixed(2)}° off`); } }
    }
    /* Touches: the lesson stands still a second after the hour is told, a hand is touched, and only the play's own clock goes on. */
    const touched = await p.evaluate(async ({ plan, told }) => {
      const stage = document.querySelector('#stage'), c = document.querySelector('[samay]').components.samay, out = [], turn = (o) => { const e = o.matrixWorld.elements, a = Math.atan2(e[4], e[5]) / (Math.PI * 2); return ((a % 1) + 1) % 1; }, read = () => { c.root.updateMatrixWorld(true); return { long: turn(c.tower.dial.long), short: turn(c.tower.dial.short) }; }, pause = (paused) => stage.dispatchEvent(new CustomEvent('lesson-pause', { detail: { paused } })), begin = (i) => stage.dispatchEvent(new CustomEvent('lesson-step', { detail: { at: 0, index: i } })), thing = (n) => c.touch.things.get?.(n) ?? [...c.touch.things.values()].find((q) => q.name === n);
      for (const i of told) for (const which of [['long'], ['short'], ['blue'], ['red'], ['long', 'red', 'blue'], ['short', 'long', 'long']]) {
        const w = plan.steps[i].words.told.en; begin(i); pause(false); window.__ahead += (w + 1) * 1000; pause(true); c.tick(0, 16); let apart = 0, back = 0, moved = 0, lied = 0, last = c.touch.turns;
        for (let f = 0; f < 60 * 9; f += 1) { if (f % 27 === 0 && which[f / 27]) c.touch.touched(thing(which[f / 27])); c.tick(0, 1000 / 60); const g = read(), d = (((g.long - g.short * 12) % 1) + 1) % 1; apart = Math.max(apart, Math.min(d, 1 - d) * 360); const swing = c.touch.sways.reduce((s, q) => s + c.touch.sway(q), 0), rounds = c.touch.turns - swing; /* a second touch only lets the hand swing a little */ if (rounds < last - 1e-9 || Math.abs(swing) > 0.15) back += 1; last = rounds; { /* the board may only tell the hour while the hands stand at it */ const b = c.words.all[i].mesh, off = Math.min(g.long, 1 - g.long) * 360; if (b.visible && b.material.opacity > 0.5 && off > 8) lied += 1; } moved = Math.max(moved, g.long); }
        out.push({ i, which: which.join('+'), apart, back, moved, lied, shown: c.words.all[i].mesh.visible, ...read() });
      }
      for (const i of told.slice(1)) for (const which of ['long', 'short']) { /* touched a moment before the step ends, then the next one begins */ const w = plan.steps[i].words.told.en; begin(i - 1); pause(false); window.__ahead += (plan.steps[i - 1].length - 0.3) * 1000; pause(true); c.tick(0, 16); c.touch.touched(thing(which)); for (let f = 0; f < 18; f += 1) c.tick(0, 1000 / 60); begin(i); pause(false); pause(true); for (let s = 0; s < w + 0.62; s += 1 / 60) { pause(false); window.__ahead += 1000 / 60; pause(true); c.tick(0, 1000 / 60); } out.push({ i, which: `${which}, just before the step`, apart: 0, back: 0, moved: 1, ...read() }); }
      return out;
    }, { plan, told: said.map((n, i) => (n ? i : -1)).filter((i) => i >= 0) });
    for (const g of touched) { const where = `step ${g.i + 1}, touched ${g.which}`, a = apart(g.long, 0), s = apart(g.short, said[g.i] / 12); if (g.moved < 0.5) wrong(`${where}: nothing ran`); if (g.apart > 0.5) wrong(`${where}: the hands do not belong together (${g.apart.toFixed(2)}°)`); if (g.back) wrong(`${where}: the clock went back`); if (g.lied) wrong(`${where}: the board tells an hour at which the hands do not stand (${g.lied} pictures)`); if (g.shown === false) wrong(`${where}: afterwards the board is still empty`); if (a > 0.05 || s > 0.05) wrong(`${where}: afterwards ${said[g.i]} o'clock should stand there, the hands are ${a.toFixed(2)}° and ${s.toFixed(2)}° off`); } touches = touched.length;
  } finally { await b.close(); }
  console.log(`${seen} pictures and ${cards} cards read in the browser, and ${touches} ways of touching the hands; they are at most ${worst.toFixed(3)}° off`);
}
if (faults.length) { console.error(`WRONG:\n${faults.join('\n')}`); process.exit(1); } console.log('The clock is right at every moment.');
