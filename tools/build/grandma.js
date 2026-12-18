#!/usr/bin/env node
/**
 * Make the family's grandmother: bring the scanned old woman's arms down.
 *
 *   node tools/build/grandma.js     writes raw/realgrandma.glb and its record
 *   npm run content:std realgrandma && npm run content:library
 *
 * The family lesson (tools/build/myfamily.js) needs a grandmother, and the
 * one real old woman found free ("Elderly woman in casual wear" by
 * bettarello, CC-BY, raw/realgranny) is a scan standing with her arms
 * straight out to the sides, as people stand to be scanned. A grandmother
 * like that, in a family's sitting room, looks like a scarecrow.
 *
 * The scan has no bones, so the arms are bent where they are: every point of
 * the skin out past the shoulder and above the armpit is turned down about
 * its shoulder, all the way for the arm and less and less towards the side of
 * the chest, so the shoulder bends and does not tear. They stop a little out
 * from straight down, so the hands hang clear of her hips.
 *
 * The numbers are the scan's own, measured from it (it stands 1.9 units
 * tall, from -0.95 to 0.95, with its arms from 0.37 to 0.57 up).
 *
 * The record beside the file credits the same maker: this is their scan.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = 'realgranny';
const ID = 'realgrandma';

/** The shoulder joint, as distance out from the middle and height, in the scan's units. */
const SHOULDER = { out: 0.2, up: 0.5 };
/** Points lower than this belong to the body, whatever their distance out. */
const ARMPIT = 0.33;
/** From this far out a point is turned fully; nearer the middle, less. */
const BLEND = { from: 0.19, to: 0.3 };
/** How far the arms are turned down from straight out, in degrees. */
const DOWN = 74;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(path.join(RAW_DIR, SOURCE, 'scene.gltf'));
const root = doc.getRoot();

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const M = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute('POSITION');
    const nor = prim.getAttribute('NORMAL');
    const p = [0, 0, 0];
    const n = [0, 0, 0];
    for (let i = 0; i < pos.getCount(); i++) {
      pos.getElement(i, p);
      // Into the world's directions (the scan's root stands it up), so up is up.
      let x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12];
      let y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13];
      const z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
      let nx = 0; let ny = 0; let nz = 0;
      if (nor) {
        nor.getElement(i, n);
        nx = M[0] * n[0] + M[4] * n[1] + M[8] * n[2];
        ny = M[1] * n[0] + M[5] * n[1] + M[9] * n[2];
        nz = M[2] * n[0] + M[6] * n[1] + M[10] * n[2];
      }
      const side = Math.sign(x);
      const w = y > ARMPIT ? smooth(BLEND.from, BLEND.to, Math.abs(x)) : 0;
      if (w > 0) {
        // Turn down about the shoulder: clockwise on the right, the other way on the left.
        const a = -side * (DOWN * Math.PI / 180) * w;
        const c = Math.cos(a); const s = Math.sin(a);
        const dx = x - side * SHOULDER.out; const dy = y - SHOULDER.up;
        x = side * SHOULDER.out + dx * c - dy * s;
        y = SHOULDER.up + dx * s + dy * c;
        const tx = nx * c - ny * s; ny = nx * s + ny * c; nx = tx;
      }
      pos.setElement(i, [x, y, z]);
      if (nor) { const l = Math.hypot(nx, ny, nz) || 1; nor.setElement(i, [nx / l, ny / l, nz / l]); }
    }
  }
}
// The points are in the world's directions now: every node stands as it is.
for (const node of root.listNodes()) { node.setTranslation([0, 0, 0]); node.setRotation([0, 0, 0, 1]); node.setScale([1, 1, 1]); }

const out = path.join(RAW_DIR, `${ID}.glb`);
await io.write(out, doc);

/**
 * The download in raw/realgranny/ has no record of its own, on purpose: a record
 * would have the converter ship the untouched model too. Its credit is here.
 */
const meta = { source: 'Sketchfab — "Elderly woman in casual wear" by bettarello', licence: 'CC-BY', url: 'https://sketchfab.com/3d-models/elderly-woman-in-casual-wear-4feb40e2e72e47e6a73756afbf617967' };
const record = {
  id: ID,
  source: meta.source,
  licence: meta.licence,
  url: meta.url,
  targetHeight: 1.58,
  yaw: 0,
  smoothAngle: 60,
  simplify: 0.12,
  madeFrom: SOURCE,
  note: 'The same scan with its arms brought down to its sides, by tools/build/grandma.js.',
};
await fs.writeFile(path.join(RAW_DIR, `${ID}.meta.json`), `${JSON.stringify(record, null, 2)}\n`);
console.log(`${path.relative(ROOT, out)} written`);
