#!/usr/bin/env node
/**
 * Join the hands of the woman in the saree: make the figure who says namaste.
 *
 *   node tools/build/namaste.js          writes raw/realnamaste.glb and its record
 *   npm run content:std realnamaste && npm run content:library
 *
 * The culture lesson (tools/build/culture.js) says "We join our hands and say
 * namaste", and no free figure was found standing that way. The woman in the
 * yellow saree (raw/realwoman, "Sareewoman" by dk8026854, CC-BY) has a
 * skeleton, so her own arms can be bent: this turns three bones on each side
 * (upper arm, forearm, hand) until her wrists meet in front of her chest with
 * the palms together and the fingers up, and takes out the one clip she came
 * with, which would put her arms back.
 *
 * It works in the world's own directions, not the bones': up is up, her left
 * is the line from her right shoulder to her left, and forward is square to
 * both. So it does not need to know which way a bone's own axes run.
 *
 * The record beside the file credits the same maker: this is their figure.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = 'realwoman';
const ID = 'realnamaste';

/**
 * Where the wrists go, measured from the point midway between the shoulders,
 * in parts of the width of the shoulders: down, forward, and out to each
 * side. And how the hands are held: how far the fingers lean away from her,
 * in degrees from straight up.
 */
const WRIST = { down: 0.58, forward: 0.64, out: 0.085 };
const LEAN = 12;
/** Which way the elbows point: mostly down, a little out to the side and a little back. */
const ELBOW = { down: 1, out: 0.42, back: 0.15 };

/* ------------------------------------------------------------- the sums -- */

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(...a);
const unit = (a) => mul(a, 1 / len(a));

/** Quaternions as glTF keeps them: [x, y, z, w]. */
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qunit = (q) => { const n = Math.hypot(...q); return q.map((v) => v / n); };

/** The shortest turn that carries the direction `from` on to the direction `to`. */
function turnBetween(from, to) {
  const a = unit(from);
  const b = unit(to);
  const d = dot(a, b);
  if (d > 0.999999) return [0, 0, 0, 1];
  if (d < -0.999999) {
    const other = Math.abs(a[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const axis = unit(cross(a, other));
    return [axis[0], axis[1], axis[2], 0];
  }
  const axis = cross(a, b);
  return qunit([axis[0], axis[1], axis[2], 1 + d]);
}

/** The turn that carries the frame (x1, y1) on to the frame (x2, y2): each pair is two directions square to one another. */
function turnFrames([x1, y1], [x2, y2]) {
  const z1 = cross(x1, y1);
  const z2 = cross(x2, y2);
  // R = B2 * B1^T, with the frames' directions as the columns of B1 and B2.
  const m = [0, 1, 2].map((row) => [0, 1, 2].map((col) => x2[row] * x1[col] + y2[row] * y1[col] + z2[row] * z1[col]));
  const trace = m[0][0] + m[1][1] + m[2][2];
  if (trace > 0) {
    const s = Math.sqrt(trace + 1) * 2;
    return qunit([(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]);
  }
  if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
    const s = Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]) * 2;
    return qunit([s / 4, (m[0][1] + m[1][0]) / s, (m[0][2] + m[2][0]) / s, (m[2][1] - m[1][2]) / s]);
  }
  if (m[1][1] > m[2][2]) {
    const s = Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]) * 2;
    return qunit([(m[0][1] + m[1][0]) / s, s / 4, (m[1][2] + m[2][1]) / s, (m[0][2] - m[2][0]) / s]);
  }
  const s = Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]) * 2;
  return qunit([(m[0][2] + m[2][0]) / s, (m[1][2] + m[2][1]) / s, s / 4, (m[1][0] - m[0][1]) / s]);
}

/** `a` with whatever of it lies along `along` taken out, at length one. */
const squareTo = (a, along) => unit(sub(a, mul(along, dot(a, along))));

/* ------------------------------------------------------------- the pose -- */

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(path.join(RAW_DIR, SOURCE, 'scene.gltf'));
const root = doc.getRoot();

const bone = (name) => {
  const found = root.listNodes().find((node) => new RegExp(`^mixamorig:${name}(_\\d+)?$`).test(node.getName()));
  if (!found) throw new Error(`the figure has no bone called ${name}`);
  return found;
};
const where = (node) => node.getWorldTranslation();

/** Turn a bone by `turn`, a turn in the world's directions, about its own joint. */
function turnBone(node, turn) {
  const parent = node.getParentNode();
  const parentTurn = parent ? qunit(parent.getWorldRotation()) : [0, 0, 0, 1];
  const world = qmul(turn, qunit(node.getWorldRotation()));
  node.setRotation(qunit(qmul(qinv(parentTurn), world)));
}

const UP = [0, 1, 0];
const shoulderLeft = where(bone('LeftArm'));
const shoulderRight = where(bone('RightArm'));
const LEFT = squareTo(sub(shoulderLeft, shoulderRight), UP);
const FORWARD = cross(LEFT, UP);
const wide = len(sub(shoulderLeft, shoulderRight));
const middle = mul(add(shoulderLeft, shoulderRight), 0.5);

for (const [side, sign] of [['Left', 1], ['Right', -1]]) {
  const arm = bone(`${side}Arm`);
  const fore = bone(`${side}ForeArm`);
  const hand = bone(`${side}Hand`);
  const finger = bone(`${side}HandMiddle1`);
  const index = bone(`${side}HandIndex1`);
  const ring = bone(`${side}HandRing1`);

  // The side of the hand the palm is on, found while the arms are still out
  // and the palms face the ground: later the same sum says where the palm is.
  const palmOf = () => unit(cross(sub(where(index), where(hand)), sub(where(ring), where(hand))));
  const palmSign = dot(palmOf(), UP) < 0 ? 1 : -1;

  const shoulder = where(arm);
  const upper = len(sub(where(fore), shoulder));
  const lower = len(sub(where(hand), where(fore)));
  const wrist = add(add(add(middle, mul(UP, -WRIST.down * wide)), mul(FORWARD, WRIST.forward * wide)), mul(LEFT, sign * WRIST.out * wide));

  // Where the elbow must be for the wrist to reach: on the ring of places an
  // upper arm's length from the shoulder and a forearm's length from the
  // wrist, at the point of it that is lowest and a little out.
  const reach = sub(wrist, shoulder);
  const far = Math.min(len(reach), (upper + lower) * 0.999);
  const axis = unit(reach);
  const along = (upper * upper - lower * lower + far * far) / (2 * far);
  const off = Math.sqrt(Math.max(upper * upper - along * along, 0));
  const pole = squareTo(add(add(mul(UP, -ELBOW.down), mul(LEFT, sign * ELBOW.out)), mul(FORWARD, -ELBOW.back)), axis);
  const elbow = add(add(shoulder, mul(axis, along)), mul(pole, off));

  turnBone(arm, turnBetween(sub(where(fore), shoulder), sub(elbow, shoulder)));
  turnBone(fore, turnBetween(sub(where(hand), where(fore)), sub(wrist, where(fore))));

  // The hand: fingers up, leaning a little away from her, and the palm
  // towards the other hand.
  const lean = (LEAN * Math.PI) / 180;
  const fingersWant = unit(add(mul(UP, Math.cos(lean)), mul(FORWARD, Math.sin(lean))));
  const palmWant = squareTo(mul(LEFT, -sign), fingersWant);
  const fingersNow = unit(sub(where(finger), where(hand)));
  const palmNow = squareTo(mul(palmOf(), palmSign), fingersNow);
  turnBone(hand, turnFrames([fingersNow, palmNow], [fingersWant, palmWant]));
}

// The clip she came with moves these same bones, and would undo all of it.
for (const clip of root.listAnimations()) {
  for (const channel of clip.listChannels()) channel.dispose();
  for (const sampler of clip.listSamplers()) sampler.dispose();
  clip.dispose();
}

const record = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${SOURCE}.meta.json`), 'utf8'));
delete record.armsDown;
await io.write(path.join(RAW_DIR, `${ID}.glb`), doc);
await fs.writeFile(
  path.join(RAW_DIR, `${ID}.meta.json`),
  `${JSON.stringify({ ...record, id: ID, madeFrom: SOURCE, note: 'The same figure with her hands joined in a namaste, by tools/build/namaste.js.' }, null, 2)}\n`,
);
console.log(path.relative(ROOT, path.join(RAW_DIR, `${ID}.glb`)));
