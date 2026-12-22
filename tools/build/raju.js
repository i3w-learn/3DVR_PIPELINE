#!/usr/bin/env node
/**
 * Put the arms of Meena's brother down.
 *
 *   node tools/build/raju.js     writes raw/realboy.glb
 *   npm run content:std realboy && npm run content:library
 *
 * The boy that was downloaded (raw/realboykurta, "An_indian_young_boy…" by
 * natasyaismail, CC-BY) is the right boy for the family in the home yard: a
 * small Indian boy in a yellow kurta. But he stands like a scarecrow, arms
 * straight out, and he has no skeleton, so the converter's `armsDown` (which
 * turns two bones) has nothing to turn.
 *
 * So this tool turns the corners of the model themselves. Everything out
 * past the shoulder, at the height of the arms, is turned about the
 * shoulder until the arm hangs down and a little out, the way a child
 * stands; the turn comes on gradually over a few centimetres at the
 * shoulder, so the sleeve bends and does not tear. Head, kurta and legs are
 * not touched.
 *
 * It works in the model's own measure: up is up, the arms lie along
 * whichever of the two level directions the model is widest in, and every
 * distance is a part of the boy's height.
 *
 * The record raw/realboy.meta.json credits the same maker: this is their
 * model with its arms down.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { readDocument, writeDocument } from '../lib/gltf-io.js';
import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = path.join(RAW_DIR, 'realboykurta', 'scene.gltf');
const OUT = path.join(RAW_DIR, 'realboy.glb');
const RECORD = path.join(RAW_DIR, 'realboy.meta.json');

/** How far below level the arms hang, in degrees: 90 would be straight down, through the kurta. */
const DOWN = 58;

/**
 * Where the arm is, as parts of the boy's height: the shoulder is `shoulder`
 * out from his middle and `height` up; the turn has fully come on `blend`
 * further out; and nothing lower than `under` is part of an arm (the kurta
 * is wider than his shoulders lower down).
 */
const ARM = { shoulder: 0.1, height: 0.745, blend: 0.07, under: 0.665 };

const doc = await readDocument(SOURCE);

/** A matrix (column-major, as glTF keeps it) times a point, and the inverse for a rigid-plus-scale matrix. */
const apply = (m, [x, y, z], w = 1) => [
  m[0] * x + m[4] * y + m[8] * z + m[12] * w,
  m[1] * x + m[5] * y + m[9] * z + m[13] * w,
  m[2] * x + m[6] * y + m[10] * z + m[14] * w,
];
function inverse(m) {
  // The upper three-by-three, inverted by cofactors; then the shift.
  const [a, b, c, , d, e, f, , g, h, i] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  const r = [A / det, -(b * i - c * h) / det, (b * f - c * e) / det, 0,
    B / det, (a * i - c * g) / det, -(a * f - c * d) / det, 0,
    C / det, -(a * h - b * g) / det, (a * e - b * d) / det, 0];
  const t = apply([...r, 0, 0, 0, 1], [m[12], m[13], m[14]], 0);
  return [...r, -t[0], -t[1], -t[2], 1];
}

// Every mesh, with the matrix that stands it in the world.
const parts = [];
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const world = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) parts.push({ prim, world, back: inverse(world) });
}

// The boy's box in the world.
const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const { prim, world } of parts) {
  const position = prim.getAttribute('POSITION');
  for (let i = 0; i < position.getCount(); i++) {
    const p = apply(world, position.getElement(i, [0, 0, 0]));
    for (let k = 0; k < 3; k++) {
      box.min[k] = Math.min(box.min[k], p[k]);
      box.max[k] = Math.max(box.max[k], p[k]);
    }
  }
}
const tall = box.max[1] - box.min[1];
// The arms lie along the wider of the two level directions; the other is front to back.
const across = box.max[0] - box.min[0] > box.max[2] - box.min[2] ? 0 : 2;
const middle = (box.min[across] + box.max[across]) / 2;
const shoulderOut = ARM.shoulder * tall;
const shoulderUp = box.min[1] + ARM.height * tall;
const under = box.min[1] + ARM.under * tall;
const blend = ARM.blend * tall;

const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

let moved = 0;
for (const { prim, world, back } of parts) {
  const position = prim.getAttribute('POSITION');
  const normal = prim.getAttribute('NORMAL');
  for (let i = 0; i < position.getCount(); i++) {
    const p = apply(world, position.getElement(i, [0, 0, 0]));
    const out = p[across] - middle;
    const side = Math.sign(out);
    const past = Math.abs(out) - shoulderOut;
    if (past <= 0 || p[1] < under) continue;

    // Turned about the shoulder, in the plane of "out from the middle" and "up".
    const angle = (DOWN * Math.PI / 180) * smooth(past / blend);
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const dx = Math.abs(out) - shoulderOut;
    const dy = p[1] - shoulderUp;
    const turned = [...p];
    turned[across] = middle + side * (shoulderOut + cos * dx + sin * dy);
    turned[1] = shoulderUp - sin * dx + cos * dy;
    position.setElement(i, apply(back, turned));

    if (normal) {
      const n = apply(world, normal.getElement(i, [0, 0, 0]), 0);
      const nx = side * n[across];
      const turnedN = [...n];
      turnedN[across] = side * (cos * nx + sin * n[1]);
      turnedN[1] = -sin * nx + cos * n[1];
      const local = apply(back, turnedN, 0);
      const length = Math.hypot(...local) || 1;
      normal.setElement(i, local.map((v) => v / length));
    }
    moved++;
  }
}

await writeDocument(doc, OUT);

const source = JSON.parse(await fs.readFile(path.join(RAW_DIR, 'realboykurta.meta.json'), 'utf8'));
const record = {
  id: 'realboy',
  source: source.source,
  licence: source.licence,
  url: source.url,
  targetHeight: 1.18,
  yaw: 0,
  smoothAngle: 60,
  note:
    'The downloaded boy (raw/realboykurta), who stands with his arms straight out and has no skeleton, with his arms turned down about the shoulders by tools/build/raju.js. ' +
    'He is Raju, the brother in the home yard lessons. Run that tool again, not a new download, to change him.',
};
await fs.writeFile(RECORD, `${JSON.stringify(record, null, 2)}\n`);

console.log(`${path.relative(ROOT, OUT)}: ${moved} corners turned ${DOWN}° down about the shoulders`);
