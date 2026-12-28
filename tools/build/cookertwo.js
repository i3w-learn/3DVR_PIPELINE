#!/usr/bin/env node
/**
 * Make the Indian pressure cooker: the aluminium pot with an outer lid, one
 * long black handle (the lid's lying on the pot's), a small helper handle on
 * the other side, and the weight on top that whistles.
 *
 *   node tools/build/cookertwo.js     writes raw/realcookertwo.glb and its record
 *   npm run content:std realcookertwo
 *   npm run content:library
 *
 * The library's `realcooker` is the European kind, with two short side
 * handles. No free model shows the Indian one (Sketchfab searched,
 * 2026-12-28), so it is built here at the size of a 5 litre cooker: the pot
 * 21 cm across, about 20 cm to the top of the whistle, about 40 cm from the
 * helper handle to the end of the long one. No maker's name on it.
 *
 * Base on y = 0. The long handle points to +x, so that from the front (+z)
 * the child sees the whole outline: pot, handle, whistle.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { Part, linear, write } from '../lib/makemesh.js';
import { RAW_DIR, ROOT } from '../lib/paths.js';

const ID = 'realcookertwo';

const R = 0.105; // the pot: 21 cm across

/**
 * A shape turned on a lathe about the vertical through (cx, cz). `profile` is
 * [radius, y] points, from the bottom outward and up, then in to the top.
 * A corner sharper than 40 degrees stays a corner; the rest is smooth.
 */
function lathe(part, profile, { cx = 0, cz = 0, segments = 48 } = {}) {
  const segs = [];
  for (let i = 0; i < profile.length - 1; i += 1) {
    const [r0, y0] = profile[i], [r1, y1] = profile[i + 1];
    const len = Math.hypot(r1 - r0, y1 - y0);
    if (len < 1e-9) continue;
    segs.push({ a: profile[i], b: profile[i + 1], n: [(y1 - y0) / len, -(r1 - r0) / len] });
  }
  const blend = (m, n) => {
    if (!m || m[0] * n[0] + m[1] * n[1] < Math.cos((40 * Math.PI) / 180)) return n;
    const s = [m[0] + n[0], m[1] + n[1]], l = Math.hypot(...s);
    return [s[0] / l, s[1] / l];
  };
  segs.forEach((seg, i) => {
    const n0 = blend(segs[i - 1]?.n, seg.n), n1 = blend(segs[i + 1]?.n, seg.n);
    for (let k = 0; k < segments; k += 1) {
      const t0 = (k / segments) * Math.PI * 2, t1 = ((k + 1) / segments) * Math.PI * 2;
      const P = ([r, y], t) => [cx + r * Math.cos(t), y, cz + r * Math.sin(t)];
      const N = (n, t) => [n[0] * Math.cos(t), n[1], n[0] * Math.sin(t)];
      const base = part.vertex(P(seg.a, t0), N(n0, t0), [k / segments, 0]);
      part.vertex(P(seg.a, t1), N(n0, t1), [(k + 1) / segments, 0]);
      part.vertex(P(seg.b, t1), N(n1, t1), [(k + 1) / segments, 1]);
      part.vertex(P(seg.b, t0), N(n1, t0), [k / segments, 1]);
      // Wound so the outside faces out.
      part.idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  });
  return part;
}

const METAL = { metal: 0.6, rough: 0.38 };
const aluminium = new Part({ name: 'cooker-aluminium', ...METAL, color: linear('#c4c8cc') });
const lidMetal = new Part({ name: 'cooker-lid', ...METAL, rough: 0.32, color: linear('#d3d6d9') });
const steel = new Part({ name: 'cooker-steel', metal: 0.6, rough: 0.3, color: linear('#9aa1a8') });
const black = new Part({ name: 'cooker-bakelite', rough: 0.55, color: linear('#19191b') });

// The pot: a flat base, a rounded corner, a straight wall, and two fine lines pressed round it.
lathe(aluminium, [
  [0, 0], [0.086, 0], [0.097, 0.003], [0.103, 0.011], [R, 0.024],
  [R, 0.05], [R + 0.0012, 0.052], [R, 0.054],
  [R, 0.06], [R + 0.0012, 0.062], [R, 0.064],
  [R, 0.122],
]);

// The outer lid: a skirt over the pot's rim, a rolled edge, a low dome with a step in it.
const LID = 0.111;
lathe(lidMetal, [
  [R, 0.108], [LID + 0.002, 0.108], [LID + 0.004, 0.111], [LID + 0.002, 0.114],
  [LID, 0.116], [LID, 0.128], [LID - 0.003, 0.133], [0.1, 0.1365],
  [0.084, 0.141], [0.08, 0.1435], [0.074, 0.1445],
  [0.045, 0.148], [0.02, 0.1495], [0, 0.15],
]);
const TOP = 0.15;

// The whistle: a vent pipe, the steel weight that sits on it, and its black cap with a waist to lift it by.
// A quarter larger than life, so a small child can pick it out.
const big = (points) => points.map(([r, y]) => [r * 1.25, TOP + (y - TOP) * 1.25]);
lathe(steel, big([[0, TOP - 0.002], [0.011, TOP - 0.002], [0.011, TOP + 0.003], [0.0055, TOP + 0.004], [0.0055, TOP + 0.01]]), { segments: 24 });
lathe(steel, big([
  [0, TOP + 0.007], [0.0175, TOP + 0.007], [0.0185, TOP + 0.009], [0.0185, TOP + 0.014],
  [0.0135, TOP + 0.018], [0.0135, TOP + 0.03],
]), { segments: 28 });
lathe(black, big([
  [0.0135, TOP + 0.03], [0.0165, TOP + 0.031], [0.0165, TOP + 0.04], [0.0095, TOP + 0.043],
  [0.0095, TOP + 0.047], [0.014, TOP + 0.049], [0.014, TOP + 0.053], [0.011, TOP + 0.055], [0, TOP + 0.055],
]), { segments: 28 });

// The safety valve: a small plug in the lid, to the front and away from the handle.
const VALVE = { cx: -0.05, cz: 0.038 };
lathe(steel, [[0, 0.145], [0.0085, 0.145], [0.0085, 0.151], [0.007, 0.1525], [0, 0.1525]], { ...VALVE, segments: 20 });
lathe(black, [[0, 0.1525], [0.004, 0.1525], [0.004, 0.1545], [0, 0.1545]], { ...VALVE, segments: 14 });

/** A handle bar from x0 to x1 with a rounded far end. */
function bar(part, x0, x1, y, thick, wide) {
  const end = x1 - wide / 2;
  part.box([(x0 + end) / 2, y, 0], [end - x0, thick, wide]);
  part.tube('y', [end, y, 0], wide / 2, thick, { segments: 24 });
}

// The long handle: the pot's below, the lid's lying on it, each on a steel bracket.
const WIDE = 0.034, THICK = 0.019;
const LOW = 0.106, HIGH = LOW + THICK + 0.004;
bar(black, R + 0.022, R + 0.178, LOW, THICK, WIDE);
bar(black, R + 0.03, R + 0.182, HIGH, THICK, WIDE);
// A finger dip under the lower handle and a ridge along the upper one, so they read as two.
black.box([R + 0.1, HIGH + THICK / 2 + 0.001, 0], [0.11, 0.002, 0.012]);
// The pot's bracket: a steel plate on the wall and an arm into the handle.
steel.box([R + 0.002, LOW - 0.004, 0], [0.006, 0.034, 0.046]);
steel.box([R + 0.016, LOW, 0], [0.03, 0.012, 0.026]);
for (const z of [-0.015, 0.015]) steel.tube('x', [R + 0.0055, LOW - 0.012, z], 0.0035, 0.003, { segments: 12 });
// The lid's bracket: a strap from the dome down to the handle, with two rivets.
steel.box([0.105, 0.1395, 0], [0.066, 0.004, 0.026]);
steel.box([R + 0.036, HIGH + THICK / 2 - 0.002, 0], [0.016, 0.006, 0.026]);
for (const x of [0.082, 0.1]) steel.tube('y', [x, 0.142, 0], 0.0035, 0.002, { segments: 12 });

// The helper handle on the other side: a short black grip on its own bracket.
steel.box([-R - 0.002, LOW - 0.004, 0], [0.006, 0.03, 0.05]);
steel.box([-R - 0.012, LOW, 0], [0.02, 0.01, 0.03]);
black.box([-R - 0.03, LOW, 0], [0.022, THICK, 0.058]);
black.tube('y', [-R - 0.041, LOW, 0.018], 0.011, THICK, { segments: 16 });
black.tube('y', [-R - 0.041, LOW, -0.018], 0.011, THICK, { segments: 16 });
black.box([-R - 0.041, LOW, 0], [0.022, THICK, 0.036]);
for (const z of [-0.017, 0.017]) steel.tube('x', [-R - 0.0055, LOW - 0.012, z], 0.0035, 0.003, { segments: 12 });

const parts = [aluminium, lidMetal, steel, black];
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const part of parts) for (let i = 0; i < part.pos.length; i += 1) { min[i % 3] = Math.min(min[i % 3], part.pos[i]); max[i % 3] = Math.max(max[i % 3], part.pos[i]); }
const size = max.map((v, i) => v - min[i]);

const file = path.join(RAW_DIR, `${ID}.glb`);
await write(file, parts);
const meta = {
  id: ID,
  source: 'Made for this project — tools/build/cookertwo.js',
  licence: 'CC0',
  url: '',
  targetHeight: Math.round(size[1] * 1000) / 1000,
  yaw: 0,
  metallic: true,
  note: 'The Indian kind: aluminium, outer lid, one long handle, a helper handle, a whistle weight. No free model shows it (searched Sketchfab: indian pressure cooker, pressure cooker whistle, pressure cooker, cooker, hawkins prestige cooker; 2026-12-28); realcooker is the European kind with two side handles. Built by code at the size of a 5 litre cooker (pot 21 cm across, about 22 cm tall with the whistle, which is a quarter larger than life, about 40 cm over the handles), from sellers\' listed sizes. No photograph was looked at while building. Does not open.',
};
await fs.writeFile(path.join(RAW_DIR, `${ID}.meta.json`), `${JSON.stringify(meta, null, 2)}\n`);
const faces = parts.reduce((n, part) => n + part.idx.length / 3, 0);
console.log(`${path.relative(ROOT, file)}  ${size.map((v) => `${(v * 100).toFixed(1)} cm`).join(' × ')} (wide × tall × deep), ${faces} faces`);
