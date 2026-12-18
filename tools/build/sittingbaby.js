#!/usr/bin/env node
/**
 * Make the family's baby: sit the downloaded baby down.
 *
 *   node tools/build/sittingbaby.js     writes raw/realsittingbaby.glb and its record
 *   npm run content:std realsittingbaby && npm run content:library
 *
 * The family lesson (tools/build/myfamily.js) says "This is our baby. He is
 * sitting on his mat.", and shows him on a small quilt on the rug, near the
 * child, where a baby is. The only real baby found free ("Baby" by
 * darksoundlab, CC-BY, raw/realbaby) stands with its arms straight out to
 * the sides, and carries 68 face shapes (morph targets) that weigh 8 MB and
 * stop the converter from thinning it.
 *
 * This takes the face shapes and the two clips out (they would put the arms
 * back), then turns the bones as a baby sits: each thigh forward until the
 * legs lie straight out in front, a little apart, the toes up; each upper arm
 * down by the body, the hands forward over the legs. The converter then
 * stands the lowest point, the bottom, on the floor.
 *
 * It works in the world's own directions, not the bones': forward is square
 * to the line between the shoulders and to up.
 *
 * The record beside the file credits the same maker: this is their baby.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = 'realbaby';
const ID = 'realsittingbaby';

/** Where each limb points once turned: so much down, out to its own side and forward. */
const ARM = { down: 1, out: 0.28, forward: 0.45 };
const LEG = { down: 0.06, out: 0.3, forward: 1 };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a); return a.map((v) => v / n); };
const qmul = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const qinv = (q) => [-q[0], -q[1], -q[2], q[3]];
const qunit = (q) => { const n = Math.hypot(...q); return q.map((v) => v / n); };
function turnBetween(from, to) {
  const a = unit(from);
  const b = unit(to);
  const axis = cross(a, b);
  return qunit([axis[0], axis[1], axis[2], 1 + dot(a, b)]);
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(path.join(RAW_DIR, SOURCE, 'scene.gltf'));
const root = doc.getRoot();

// The clips would put the limbs back, and the face shapes are most of the file.
for (const clip of root.listAnimations()) clip.dispose();
for (const mesh of root.listMeshes()) {
  mesh.setWeights([]);
  for (const prim of mesh.listPrimitives()) for (const target of prim.listTargets()) { prim.removeTarget(target); target.dispose(); }
}
for (const accessor of root.listAccessors()) if (!accessor.listParents().some((p) => p.propertyType !== 'Root')) accessor.dispose();

const bone = (name) => {
  const found = root.listNodes().find((node) => new RegExp(`^CC_Base_${name}_\\d+$`).test(node.getName()));
  if (!found) throw new Error(`the baby has no bone called ${name}`);
  return found;
};
const where = (node) => node.getWorldTranslation();
function turnBone(node, turn) {
  const parent = node.getParentNode();
  const parentTurn = parent ? qunit(parent.getWorldRotation()) : [0, 0, 0, 1];
  node.setRotation(qunit(qmul(qinv(parentTurn), qmul(turn, qunit(node.getWorldRotation())))));
}
/** Point the bone `name` (from its joint to the joint of `next`) along `how`. */
function point(name, next, how, sign) {
  const joint = bone(name);
  const want = unit([0, 1, 2].map((k) => -UP[k] * how.down + LEFT[k] * sign * how.out + FORWARD[k] * how.forward));
  turnBone(joint, turnBetween(sub(where(bone(next)), where(joint)), want));
}

const UP = [0, 1, 0];
const LEFT = unit(sub(where(bone('L_Upperarm')), where(bone('R_Upperarm'))));
const FORWARD = cross(LEFT, UP);
for (const [side, sign] of [['L', 1], ['R', -1]]) {
  point(`${side}_Upperarm`, `${side}_Forearm`, ARM, sign);
  point(`${side}_Thigh`, `${side}_Calf`, LEG, sign);
}

const out = path.join(RAW_DIR, `${ID}.glb`);
await io.write(out, doc);

/**
 * The download in raw/realbaby/ has no record of its own, on purpose: a record
 * would have the converter ship the untouched model too. Its credit is here.
 */
const meta = { source: 'Sketchfab — "Baby" by darksoundlab', licence: 'CC-BY', url: 'https://sketchfab.com/3d-models/baby-452ee1d9783e49f2a480fca806014b91' };
const record = {
  id: ID,
  source: meta.source,
  licence: meta.licence,
  url: meta.url,
  targetHeight: 0.44,
  yaw: 0,
  smoothAngle: 60,
  simplify: 0.3,
  madeFrom: SOURCE,
  note: 'The same baby sitting on the floor, its legs out in front and its arms down, without its face shapes and clips, by tools/build/sittingbaby.js.',
};
await fs.writeFile(path.join(RAW_DIR, `${ID}.meta.json`), `${JSON.stringify(record, null, 2)}\n`);
console.log(`${path.relative(ROOT, out)} written`);
