#!/usr/bin/env node
/**
 * Tip the park see-saw: one end down on the grass, the other up in the air.
 *
 *   node tools/build/seesaw.js     writes raw/realseesawtipped.glb
 *   npm run content:std realseesawtipped && npm run content:library
 *
 * The light and heavy lessons (tools/build/lightheavy.js, weightcheck.js)
 * put a heavy thing on one end of a see-saw and a light thing on the other,
 * and the heavy end has to be DOWN: that is the whole lesson. The see-saw
 * that was downloaded (raw/realseesawwood, "Seesaws" by LostBoyz2078, CC-BY)
 * sits almost level, four degrees off, as a see-saw does with nobody on it.
 *
 * Its maker gave it a skeleton of two bones, one for the stand and one for
 * the plank, and every corner of the model belongs to exactly one of them.
 * So this tool turns the plank's corners about the top of the stand until
 * the low end's seat is just clear of the grass, leaves the stand alone,
 * and writes the result as a plain model with no skeleton (the lessons do
 * not move it; to put the other end down they turn the whole see-saw round).
 *
 * The record raw/realseesawtipped.meta.json credits the same maker: this is
 * their model, tipped.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = path.join(RAW_DIR, 'realseesawwood', 'scene.gltf');
const OUT = path.join(RAW_DIR, 'realseesawtipped.glb');
const RECORD = path.join(RAW_DIR, 'realseesawtipped.meta.json');

/** The plank's bone, by the name its maker gave it. The plank turns about this bone's own place: the top of the stand. */
const PLANK_BONE = 'Bone002_1';

/** How far the lowest corner of the plank stays above the ground, as a part of the see-saw's own height: a seat does not dig into the grass. */
const CLEAR = 0.03;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(SOURCE);
const root = doc.getRoot();

const skin = root.listSkins()[0];
const joints = skin.listJoints();
const plankJoint = joints.findIndex((joint) => joint.getName() === PLANK_BONE);
if (plankJoint < 0) throw new Error(`the see-saw has no bone called ${PLANK_BONE}`);
const pivot = joints[plankJoint].getWorldTranslation();

const node = root.listNodes().find((one) => one.getMesh());
const prim = node.getMesh().listPrimitives()[0];
const position = prim.getAttribute('POSITION');
const normal = prim.getAttribute('NORMAL');
const tangent = prim.getAttribute('TANGENT');
const bones = prim.getAttribute('JOINTS_0');
const weights = prim.getAttribute('WEIGHTS_0');

// Which corners are the plank's: those whose heaviest bone is the plank's.
const plank = [];
let top = -Infinity;
for (let i = 0; i < position.getCount(); i++) {
  const j = bones.getElement(i, [0, 0, 0, 0]);
  const w = weights.getElement(i, [0, 0, 0, 0]);
  let most = 0;
  for (let k = 1; k < 4; k++) if (w[k] > w[most]) most = k;
  if (j[most] === plankJoint) plank.push(i);
  top = Math.max(top, position.getElement(i, [0, 0, 0])[1]);
}

/** A corner of the plank turned `angle` radians about the pivot, the +x end going down. */
const turned = ([x, y, z], angle) => {
  const dx = x - pivot[0];
  const dy = y - pivot[1];
  return [pivot[0] + Math.cos(angle) * dx + Math.sin(angle) * dy, pivot[1] - Math.sin(angle) * dx + Math.cos(angle) * dy, z];
};
const lowest = (angle) => Math.min(...plank.map((i) => turned(position.getElement(i, [0, 0, 0]), angle)[1]));

// Turn until the lowest corner is CLEAR of the ground: halve the gap between too little and too much.
let little = 0;
let much = Math.PI / 4;
for (let n = 0; n < 40; n++) {
  const middle = (little + much) / 2;
  if (lowest(middle) > CLEAR * top) little = middle;
  else much = middle;
}
const angle = little;

const spin = ([x, y, z]) => [Math.cos(angle) * x + Math.sin(angle) * y, -Math.sin(angle) * x + Math.cos(angle) * y, z];
for (const i of plank) {
  position.setElement(i, turned(position.getElement(i, [0, 0, 0]), angle));
  if (normal) normal.setElement(i, spin(normal.getElement(i, [0, 0, 0])));
  if (tangent) {
    const t = tangent.getElement(i, [0, 0, 0, 0]);
    tangent.setElement(i, [...spin(t), t[3]]);
  }
}

// A plain model from here on: no bones, no skeleton.
prim.setAttribute('JOINTS_0', null);
prim.setAttribute('WEIGHTS_0', null);
node.setSkin(null);
skin.dispose();
bones.dispose();
weights.dispose();

await fs.writeFile(OUT, await io.writeBinary(doc));

// The tipped see-saw stands taller than the level one (its high end is up). Keep it the same size, plank for plank.
let tippedTop = -Infinity;
for (let i = 0; i < position.getCount(); i++) tippedTop = Math.max(tippedTop, position.getElement(i, [0, 0, 0])[1]);
const source = JSON.parse(await fs.readFile(path.join(RAW_DIR, 'realseesawwood.meta.json'), 'utf8'));
const record = {
  ...source,
  id: 'realseesawtipped',
  targetHeight: Math.round(source.targetHeight * (tippedTop / top) * 1000) / 1000,
  note:
    'The downloaded see-saw (raw/realseesawwood) with its plank tipped until one seat is down on the grass, by tools/build/seesaw.js. ' +
    'The light and heavy lessons put the heavy thing on the low end. Run that tool again, not a new download, to change it.',
};
await fs.writeFile(RECORD, `${JSON.stringify(record, null, 2)}\n`);

const degrees = (angle * 180) / Math.PI;
console.log(`${path.relative(ROOT, OUT)}: plank turned ${degrees.toFixed(1)}° more about the top of the stand, ${plank.length} of ${position.getCount()} corners`);
console.log(`${path.relative(ROOT, RECORD)}: height ${record.targetHeight} m`);
