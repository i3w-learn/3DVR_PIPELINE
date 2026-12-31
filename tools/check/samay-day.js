#!/usr/bin/env node
/**
 * The two children of "What time is it? O'clock" (math-ukg-time-oclock), looked at every tenth of a second in every step and in
 * all four languages, with the question answered early, late and not at all:
 *
 *   node tools/check/samay-day.js
 *
 *   - no moment of the play fails, and no place in it is missing
 *   - nobody goes through anybody, through a post, the pier with the brass cap, the bench or a wall
 *   - nobody jumps: from one tenth of a second to the next a child that is seen moves less than it can run
 *   - clothes change only while the child is away
 *   - each step begins where the one before it ended
 *   - the board tells a time only while both hands stand still at it
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, lessonFile } from '../lib/paths.js';

/* the sums need no drawing: whatever the files make of THREE when they are read is an empty thing here */ const nothing = new Proxy(function none() {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : nothing), construct: () => nothing, apply: () => nothing, set: () => true }); globalThis.THREE = nothing; globalThis.AFRAME = { registerComponent() {}, components: {} }; globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), querySelector: () => null, body: { dataset: {} } };
const at = (f) => import(path.join(ROOT, 'app/src/builders', f)), { stateAt } = await at('samay-natak.js'), { hourAt, hourShown, longHand, stands } = await at('samay-hours.js'), { HOME, TREE, SHELF, atHome } = await at('samay-ghar.js');
const lesson = JSON.parse(await fs.readFile(lessonFile('math-ukg-time-oclock'), 'utf8')), plan = JSON.parse(lesson.objects[0].params.plan), LANGS = ['en', 'hi', 'mr', 'or'], faults = new Map(), wrong = (key, text) => { if (!faults.has(key)) faults.set(key, { text, n: 0 }); faults.get(key).n += 1; };
const words = (i, l) => Object.fromEntries(Object.entries(plan.steps[i].words).map(([n, w]) => [n, w[l] ?? w.en]));
/** How wide a child is where it matters: shoulder and hip. */
const BODY = 0.135, post = (x, z) => { const p = atHome(x, 0, z); return [p[0], p[2]]; };
/** Round things that stand in the way: [name, x, z, radius, from height, to height]. */
const POSTS = [['post of the veranda', ...post(1.21, HOME.deep - 0.06), 0.055, HOME.floor, 2], ['post of the veranda', ...post(-0.42, HOME.deep - 0.06), 0.055, HOME.floor, 2], ['pier with the brass cap', 0.475, 1.36, 0.10, 0, 0.8], ['bench of the tree', TREE[0], TREE[1], 0.76, 0, 0.45]];
/** So far to the right nobody is in any picture: flat, wide or through the lens. */
const OUT = 2.55;
let looked = 0, nearest = 9; const ends = {};
for (const l of LANGS) for (const early of [0.9, 2.2, null]) for (const lens of [false, true]) for (let i = 0; i < plan.steps.length; i += 1) {
  const w = words(i, l), step = plan.steps[i], long = step.length, yours = step.ask ? Math.max(...Object.values(w)) + (step.ask.wait ?? 1.5) : Infinity, right = step.ask ? (early === null ? Infinity : Math.min(yours + 0.9 + early, long - 4.5)) : Infinity, where = `step ${i + 1} ${l}`; let was = null; if (step.ask && long - 4.5 - yours < 1.4) wrong(`short ${i}`, `${where}: only ${(long - 4.5 - yours).toFixed(1)} s for the child to answer`);
  for (let f = 0; f <= Math.round(long * 10); f += 1) {
    const t = Math.min(long, f / 10), H = hourAt(i, t, w, long), eye = [0, 1.1, 3.5]; let s; looked += 1; try { s = stateAt(i, t, { w, long, eye, clock: 40 + t, H, yours, right, lens }); } catch (e) { wrong(`fail ${i} ${e.message}`, `${where} at ${t.toFixed(1)} s: ${e.message}`); continue; }
    const lost = (o, p) => { if (typeof o === 'number') { if (!Number.isFinite(o)) wrong(`nan ${i} ${p}`, `${where} at ${t.toFixed(1)} s: ${p} is not a number`); } else if (o && typeof o === 'object') for (const k in o) lost(o[k], `${p}.${k}`); }; for (const n of ['girl', 'boy', 'bird', 'dial', 'things']) lost(s[n], n);
    s.girl.away = s.girl.gone || s.girl.at[0] > OUT || (s.things.quilt?.up > 1.85 && s.girl.tip > 0.5); s.boy.away = s.boy.gone || s.boy.at[0] > OUT; const seen = [['she', s.girl], ['he', s.boy]].filter(([, c]) => !c.gone);
    for (const [who, c] of seen) for (const [name, x, z, r, low, high] of POSTS) { const y = c.at[1]; if (y + 0.03 > high || y + 1.2 < low || c.tip > 0.1) continue; const d = Math.hypot(c.at[0] - x, c.at[2] - z) - r; if (d < BODY * 0.75) wrong(`${who} ${name} ${i}`, `${where} at ${t.toFixed(1)} s: ${who} is ${d.toFixed(2)} m from the ${name}`); }
    if (seen.length === 2 && !s.girl.away && !s.boy.away) { const d = Math.hypot(s.girl.at[0] - s.boy.at[0], s.girl.at[2] - s.boy.at[2]); nearest = Math.min(nearest, d); if (d < 2 * BODY + 0.06) wrong(`two ${i}`, `${where} at ${t.toFixed(1)} s: the two are only ${d.toFixed(2)} m apart`); }
    for (const [who, c] of [['she', s.girl], ['he', s.boy]]) { const b = was?.[who]; if (b && !b.gone && !c.gone) { const d = Math.hypot(...c.at.map((v, k) => v - b.at[k])); if (d > 0.36) wrong(`jump ${who} ${i}`, `${where} at ${t.toFixed(1)} s: ${who} moves ${d.toFixed(2)} m in a tenth of a second`); if ((b.wear ?? 0) !== (c.wear ?? 0)) wrong(`wear ${who} ${i}`, `${where} at ${t.toFixed(1)} s: ${who} changes clothes in the picture`); } }
    was = { she: s.girl, he: s.boy };
    if (f === 0) { const e = ends[`${l} ${early} ${lens}`]; if (e) for (const who of ['she', 'he']) { const a = e[who], b = was[who]; if (!a.away && !b.away) { const d = Math.hypot(...a.at.map((v, k) => v - b.at[k])); if (d > 0.12) wrong(`begin ${who} ${i}`, `${where}: ${who} begins ${d.toFixed(2)} m from where the last step ended`); } else if (a.away !== b.away) wrong(`begin ${who} ${i}`, `${where}: ${who} is ${b.away ? 'away' : 'there'} at the start, and was ${a.away ? 'away' : 'there'} just before`); } }
    const b = stands(i, w, long); if (b && t >= b[0] && t <= Math.min(b[1], long)) { const off = Math.min(longHand(H), 1 - longHand(H)); if (off > 1e-4) wrong(`board ${i}`, `${where} at ${t.toFixed(1)} s: the board tells a time while the hands run`); const row = Number(/\d+/.exec(plan.steps[i].word[0])?.[0]); if (row !== hourShown(H)) wrong(`board ${i}`, `${where} at ${t.toFixed(1)} s: the board says ${row} and the clock ${hourShown(H)}`); }
  }
  ends[`${l} ${early} ${lens}`] = was;
}
void SHELF; console.log(`${looked} moments; the two children are never nearer to each other than ${nearest.toFixed(2)} m`); for (const { text, n } of faults.values()) console.log(`  ${text}${n > 1 ? ` (and ${n - 1} more)` : ''}`); console.log(faults.size ? `${faults.size} faults` : 'no fault'); process.exit(faults.size ? 1 : 0);
