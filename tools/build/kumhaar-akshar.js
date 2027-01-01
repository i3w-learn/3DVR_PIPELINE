#!/usr/bin/env node
/**
 * The 33 consonants of "व्यंजन" (app/src/builders/kumhaar-akshar.js): how each is WRITTEN with a brush, and the outline it is cut out by.
 *
 *   node tools/build/kumhaar-akshar.js      writes app/assets/textures/kumhaar_akshar.webp and kumhaar_akshar.bin
 *
 * The outlines are those of Noto Sans Devanagari (lib/fonts/letters-3d.json), the letters the browser itself writes with; nothing here changes them. STROKES says in
 * which order and which way the brush goes: from the left to the right, from the top down, the upright bar after them, a slash inside after that, the head line last. Places are tenths of
 * an em, y down from 0.7 em over the foot line. The head line is not told: it is found in the outline (it is shorter over थ, ध, भ and श).
 *
 * The picture, one square a letter: red = how far inside or outside the outline, green = at which part of the writing the brush comes by, blue = where across
 * the brush (for the marks of its hairs). The tool stops when a piece of a letter lies farther from every stroke than a brush can reach.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { FONTS_DIR, TEXTURES_DIR } from '../lib/paths.js';
import { writeLists } from './kumhaar-file.js';

export const LETTERS = [...'कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह'];
const LOOP = (x) => `3.45,2.75 2.6,2.72 1.6,3.0 0.93,4.0 1.25,5.0 2.35,5.48 3.4,5.25 ${x},5.0`, BAR = (x) => `${x},1.4 ${x},7.05`, HOOK = '4.2,3.85 5.0,3.5 5.8,3.35 6.6,3.7 6.85,4.7 6.6,5.7 6.2,6.3', DA = '4.05,1.4 4.05,2.7 2.4,2.72 1.6,3.0 1.4,3.7 1.7,4.35 2.1,4.55 3.2,4.4 4.1,4.65 4.5,5.4 4.2,6.2 3.4,6.6 2.3,6.5 1.4,6.1 0.5,5.5';
const STROKES = {
  क: [LOOP(4.2), BAR(4.2), HOOK], ख: ['2.45,1.4 2.6,2.2 2.45,3.2 2.0,3.8 1.3,3.95 0.9,3.65 1.35,4.6 1.9,5.4 2.8,6.1 3.8,6.5 4.8,6.6 5.9,6.4 6.9,6.2', '6.15,2.65 5.2,2.65 4.4,3.0 4.0,3.85 4.3,4.6 5.2,5.0 6.2,4.9 6.9,4.65', BAR(6.9)],
  ग: ['1.65,1.4 1.65,4.4 1.5,4.8 1.05,4.3 0.8,3.9', BAR(4.35)], घ: ['1.5,1.5 1.05,1.9 1.0,2.5 1.5,3.2 2.1,3.25 3.1,3.15', '1.6,3.3 1.2,4.0 1.15,4.8 1.7,5.4 2.7,5.55 3.7,5.35 4.6,5.1', BAR(4.6)], ङ: [DA, '5.55,3.85 5.85,3.85'],
  च: ['0.4,2.9 3.9,2.9', '2.3,2.95 1.95,3.7 1.9,4.6 2.3,5.25 3.2,5.5 4.1,5.35 5.05,5.05', BAR(5.05)], छ: ['2.9,2.55 2.0,2.55 1.2,2.85 0.95,3.5 1.3,4.2 1.75,4.55 3.05,4.45', '1.7,4.6 1.45,5.4 1.6,6.1 2.4,6.6 3.4,6.65 4.6,6.35 5.6,5.6 6.1,4.5 5.95,3.3 5.4,2.6 4.95,2.45 4.3,2.7 3.9,3.3 4.1,4.1 4.6,4.55 5.1,4.65', '4.95,1.4 4.95,2.4'],
  ज: ['3.0,3.0 6.1,3.0', '2.95,3.0 3.6,3.2 4.1,3.9 4.2,4.8 3.9,5.5 3.1,5.8 2.2,5.6 1.5,4.9 1.0,3.9 0.7,3.0', BAR(6.1)], झ: ['3.65,1.4 3.65,2.7 2.2,2.72 1.3,2.95 1.0,3.6 1.2,4.3 1.7,4.55 2.9,4.4 3.7,4.6 4.1,5.2 4.0,6.0 3.4,6.5 2.4,6.7 1.6,6.6 0.9,6.05', '2.0,6.7 2.35,7.4 3.15,8.4', '3.6,4.55 4.6,4.7 6.2,4.55', BAR(6.25)],
  ञ: ['2.1,3.15 2.8,2.95 3.7,3.1 4.3,3.7 4.5,4.4 4.1,5.1 3.2,5.45 2.2,5.3 1.3,4.6 0.7,3.5', '4.5,4.2 6.1,4.1', BAR(6.1)], ट: ['3.6,1.4 3.6,3.05 2.6,3.1 1.6,3.5 1.0,4.3 0.9,5.2 1.3,6.1 2.3,6.6 3.3,6.6 4.65,5.95'], ठ: ['3.4,1.4 3.4,3.0', '3.4,3.15 2.2,3.25 1.2,4.0 0.9,5.0 1.4,6.1 2.4,6.6 3.6,6.6 4.6,6.0 5.0,5.0 4.6,3.9 3.5,3.15'],
  ड: [DA], ढ: ['4.0,1.4 4.0,2.85 2.7,2.9 1.6,3.4 1.0,4.2 0.9,5.0 1.3,6.0 2.2,6.55 3.2,6.65 4.3,6.3 4.85,5.4 4.5,4.7 3.8,4.45 3.0,4.7 2.75,5.4 2.9,6.3'], ण: ['1.2,1.4 1.2,4.0 1.6,4.95 2.5,5.2 3.4,4.9 3.8,4.0 3.85,1.4', BAR(5.95)],
  त: ['4.4,3.35 2.3,3.4 1.3,3.8 0.9,4.6 1.1,5.5 1.7,6.3 2.2,6.9', BAR(4.4)], थ: ['1.85,2.8 1.2,2.5 1.05,1.9 1.4,1.3 2.0,1.1 2.8,1.4 3.1,2.1 2.9,3.0 2.2,3.7 1.3,3.95 1.35,4.6 1.9,5.2 3.0,5.5 4.1,5.25 5.1,4.95', BAR(5.1)],
  द: ['3.95,1.4 3.95,2.8 2.6,2.9 1.5,3.3 1.0,4.1 1.2,5.1 2.0,5.75 3.0,5.9 3.8,5.65 4.2,5.2 3.6,4.85', '3.8,5.8 4.1,6.6 4.5,7.4'], ध: ['2.6,2.5 2.9,2.1 2.7,1.3 2.0,1.1 1.2,1.4 0.95,2.2 1.3,3.0 1.9,3.45 3.3,3.4', '1.8,3.5 1.45,4.2 1.5,4.9 2.1,5.45 3.0,5.65 4.0,5.4 4.85,5.15', BAR(4.85)],
  न: ['1.6,4.75 1.1,4.4 0.85,3.8 1.6,3.65 4.3,3.65', BAR(4.3)], प: ['1.2,1.4 1.2,3.6 1.5,4.6 2.3,5.0 3.2,4.95 4.4,4.55', BAR(4.4)], फ: ['1.2,1.4 1.2,3.6 1.5,4.6 2.3,5.0 3.2,4.9 4.2,4.6', BAR(4.2), HOOK], ब: [LOOP(4.4), BAR(4.4), '2.0,2.9 3.4,4.9 3.6,5.2'],
  भ: ['2.05,2.85 1.4,2.7 0.95,2.1 1.1,1.4 1.9,1.1 2.6,1.4 2.95,2.2 2.95,4.2 2.8,4.85 2.3,4.5 2.1,4.15', '2.95,4.15 5.75,4.15', BAR(5.75)], म: ['1.7,1.4 1.7,4.3 1.6,4.95 1.1,4.7 0.75,4.25', '1.7,4.15 4.7,4.15', BAR(4.7)], य: ['1.75,1.4 2.1,1.9 2.2,2.7 1.8,3.35 0.9,3.65 1.0,4.3 1.7,5.1 2.6,5.3 3.5,5.2 4.5,4.85', BAR(4.5)],
  र: ['2.8,1.4 2.95,2.3 2.8,3.2 2.2,3.85 1.3,3.95 0.85,3.6 1.2,4.3 1.8,5.1 3.45,6.85'], ल: ['3.25,4.9 3.55,3.7 2.9,3.25 2.1,3.1 1.2,3.5 0.9,4.4 1.2,5.4 1.9,6.2 2.6,6.8', '3.55,3.6 4.3,3.2 5.5,3.05', BAR(5.5)], व: [LOOP(4.3), BAR(4.3)],
  श: ['2.5,2.95 1.9,2.85 1.3,2.4 1.25,1.7 1.8,1.15 2.6,1.1 3.3,1.6 3.5,2.6 3.2,3.6 2.6,4.4 1.9,4.8 0.8,4.5', '1.9,4.8 2.3,5.5 3.35,6.8', BAR(5.5)], ष: ['1.25,1.4 1.25,3.6 1.6,4.7 2.5,5.1 3.4,5.0 4.5,4.55', BAR(4.5), '1.9,1.6 3.2,3.2 4.3,4.6'],
  स: ['2.55,1.4 2.65,2.4 2.4,3.6 1.9,3.9 1.3,3.95 0.85,3.55 1.2,4.3 1.6,4.95 3.15,6.8', '2.4,3.8 3.2,4.1 4.3,4.2 5.45,4.1', BAR(5.45)], ह: ['4.05,1.4 4.05,2.7 2.4,2.75 1.4,3.0 1.2,3.6 1.5,4.4 1.7,4.6 2.8,4.4 3.9,4.6 4.45,5.4 4.2,6.2 3.65,6.6', '1.7,4.6 1.15,5.5 1.3,6.6 2.0,7.3 3.6,8.1'],
};
/** The square of a letter in em: its left, its top (y up from the foot line), its side; how many squares a row; how far the red goes; how far a brush reaches. */
export const X0 = -0.13, Y1 = 0.72, SIDE = 1.04, CELL = 192, COLS = 6, BROAD = 0.046, FAR = 0.09, REACH = 0.078;
const LIFT = 0.16, font = JSON.parse(await fs.readFile(path.join(FONTS_DIR, 'letters-3d.json'), 'utf8')), EM = font.unitsPerEm;

/** Every closed line of a letter as points, in em, y up. */
function outline(ch) {
  const out = []; let l = null, pen = null; for (const [k, ...n] of font.glyphs[ch].commands) { const q = n.map((v, i) => (i % 2 ? -v : v) / EM); if (k === 'M') { l = [q]; out.push(l); pen = q; } else if (k === 'L') { if (Math.hypot(q[0] - pen[0], q[1] - pen[1]) > 1e-4) l.push(q); pen = q; } else if (k === 'Q') { const a = pen, long = Math.hypot(q[2] - a[0], q[3] - a[1]), m = long > 0.09 ? 5 : long > 0.03 ? 4 : 2; for (let i = 1; i <= m; i += 1) { const t = i / m, u = 1 - t; l.push([u * u * a[0] + 2 * u * t * q[0] + t * t * q[2], u * u * a[1] + 2 * u * t * q[1] + t * t * q[3]]); } pen = [q[2], q[3]]; } }
  return out.map((p) => (Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 1e-4 ? p.slice(0, -1) : p));
}
const inside = (all, x, y) => { let w = 0; for (const p of all) for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) { const [ax, ay] = p[j], [bx, by] = p[i]; if ((ay <= y) !== (by <= y) && ax + ((y - ay) / (by - ay)) * (bx - ax) > x) w += by > ay ? 1 : -1; } return w !== 0; };
const nearEdge = (all, x, y) => { let d = 9; for (const p of all) for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) { const [ax, ay] = p[j], [bx, by] = p[i], ux = bx - ax, uy = by - ay, k = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(x - ax - ux * k, y - ay - uy * k)); } return d; };
/** A soft line through all points (centripetal), a point every half hundredth of an em. */
function flow(text) {
  const P = text.split(' ').map((s) => { const [x, y] = s.split(',').map(Number); return [x / 10, 0.7 - y / 10]; }), fine = [], tj = (t, a, b) => t + Math.max(1e-4, Math.hypot(b[0] - a[0], b[1] - a[1])) ** 0.5, ref = (a, b) => [2 * a[0] - b[0], 2 * a[1] - b[1]];
  for (let i = 0; i < P.length - 1; i += 1) { const p = [P[i - 1] ?? ref(P[i], P[i + 1]), P[i], P[i + 1], P[i + 2] ?? ref(P[i + 1], P[i])], t = [0]; for (let k = 0; k < 3; k += 1) t.push(tj(t[k], p[k], p[k + 1])); for (let s = 0; s < 24; s += 1) { const u = t[1] + (s / 24) * (t[2] - t[1]), L = (a, b, ta, tb) => a.map((v, c) => ((tb - u) * v + (u - ta) * b[c]) / (tb - ta)), a1 = L(p[0], p[1], t[0], t[1]), a2 = L(p[1], p[2], t[1], t[2]), a3 = L(p[2], p[3], t[2], t[3]); fine.push(L(L(a1, a2, t[0], t[2]), L(a2, a3, t[1], t[3]), t[1], t[2])); } } fine.push(P.at(-1));
  const out = [fine[0]]; let rest = 0; for (let i = 1; i < fine.length; i += 1) { let a = fine[i - 1]; const b = fine[i]; let d = Math.hypot(b[0] - a[0], b[1] - a[1]); while (rest + d >= 0.005) { const k = (0.005 - rest) / d; a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; out.push(a); d = Math.hypot(b[0] - a[0], b[1] - a[1]); rest = 0; } rest += d; } out.push(P.at(-1)); return out;
}

const rows = Math.ceil(LETTERS.length / COLS), W = CELL * COLS, H = CELL * rows, px = Buffer.alloc(W * H * 3), lists = {}, info = []; let bad = 0;
for (const [n, ch] of LETTERS.entries()) {
  const all = outline(ch), strokes = STROKES[ch].map(flow); { /* the head line: from its left end to its right end, looked up in the outline a little above the bodies */ const y = 0.585, xs = []; for (let x = X0; x < X0 + SIDE; x += 0.002) if (inside(all, x, y)) xs.push(x); let from = xs.at(-1); while (inside(all, from - 0.002, y)) from -= 0.002; const till = xs.at(-1), k = ['थ', 'ध', 'भ', 'श'].includes(ch) ? 0 : 1; if (k && Math.abs(from) > 0.03) throw new Error(`${ch}: the head line begins at ${from}`); strokes.push(flow(`${(from + 0.02) * 10},1.15 ${(till - 0.02) * 10},1.15`)); }
  { /* where a stroke runs into the middle of another it ends a hair before, so that no thread of its colour lies in the other */ const last = strokes.length - 1; for (const [i, l] of strokes.entries()) for (const tip of [0, 1]) { const p = tip ? l.at(-1) : l[0]; if (i < last && strokes.some((o, k) => k !== i && o.slice(8, -8).some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.012))) { if (tip) l.splice(-4); else l.splice(0, 4); } } }
  const total = strokes.reduce((s, l) => s + l.length * 0.005, 0) + LIFT * (strokes.length - 1), pts = []; let at = 0; strokes.forEach((l, s) => { l.forEach((p, i) => { const a = l[Math.max(0, i - 2)], b = l[Math.min(l.length - 1, i + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; pts.push([p[0], p[1], (at + i * 0.005) / total, (b[0] - a[0]) / d, (b[1] - a[1]) / d, s]); }); at += l.length * 0.005 + LIFT; });
  let worst = 0, where = null; for (let j = 0; j < CELL; j += 1) for (let i = 0; i < CELL; i += 1) { const x = X0 + ((i + 0.5) / CELL) * SIDE, y = Y1 - ((j + 0.5) / CELL) * SIDE, into = inside(all, x, y), e = nearEdge(all, x, y); let best = 9, q = null; for (const p of pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < best) { best = d; q = p; } } /* where two strokes cross, the one that was there first keeps its whole width */ { let b2 = BROAD * BROAD, q2 = null, own = 99; for (const p of pts) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (p[5] < own ? d < BROAD * BROAD : p[5] === own && d < b2) { b2 = d; q2 = p; own = p[5]; } } if (q2 && own < q[5]) q = q2; } best = Math.sqrt(best); if (into && best > worst) { worst = best; where = [x, y]; } const o = (((Math.floor(n / COLS) * CELL + j) * W) + (n % COLS) * CELL + i) * 3, side = (x - q[0]) * -q[4] + (y - q[1]) * q[3]; px[o] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + ((into ? e : -e) / FAR) * 0.5))); px[o + 1] = Math.round(255 * q[2]); px[o + 2] = Math.round(255 * Math.min(1, Math.max(0, 0.5 + side / 0.2))); }
  if (worst > REACH) { bad += 1; console.log(`${ch}: ${worst.toFixed(3)} em from every stroke at ${where.map((v, k) => (k ? (0.7 - v) * 10 : v * 10).toFixed(1))}`); }
  const xs = all.flat().map((p) => p[0]), ys = all.flat().map((p) => p[1]); info.push({ box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => +v.toFixed(4)), lines: all.map((l) => l.length), long: +total.toFixed(3), strokes: strokes.length, path: pts.filter((p, i) => i % 5 === 0 || p[5] !== pts[i + 1]?.[5] || p[5] !== pts[i - 1]?.[5]).length });
  lists[`${n}:line`] = Int16Array.from(all.flat(2), (v) => Math.round(v * 20000)); lists[`${n}:path`] = Int16Array.from(pts.filter((p, i) => i % 5 === 0 || p[5] !== pts[i + 1]?.[5] || p[5] !== pts[i - 1]?.[5]).flatMap((p) => [p[0] * 20000, p[1] * 20000, p[2] * 30000, p[5]]), Math.round);
}
if (bad && !process.argv.includes('--anyway')) { console.log(`${bad} letters have ink no brush would reach: nothing is written`); process.exit(1); }
await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(path.join(TEXTURES_DIR, 'kumhaar_akshar.webp'));
await writeLists('kumhaar_akshar.bin', { letters: info, x0: X0, y1: Y1, side: SIDE, cell: CELL, cols: COLS, rows, far: FAR }, Object.entries(lists));
console.log(`${LETTERS.length} letters, strokes ${info.map((l) => l.strokes).join(' ')}`);
