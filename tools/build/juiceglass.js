#!/usr/bin/env node
/**
 * One glass, full and empty: make the two glasses of the "full and empty"
 * lesson from one downloaded glass of orange juice.
 *
 *   node tools/build/juiceglass.js     writes raw/realjuicefull.glb and raw/realjuiceempty.glb
 *   npm run content:std realjuicefull realjuiceempty && npm run content:library
 *
 * The lesson (tools/build/fullempty.js) shows a full glass and an empty
 * glass, and the only difference between the two has to be what is in them.
 * The downloaded glass (raw/realjuice, "Orange Juice" by tvdn164, CC-BY) is a
 * glass and, as a separate part, the juice in it. So:
 *
 * - `realjuicefull` is that glass with the juice made a strong, solid orange.
 *   As it came, the juice was pale and a little see-through, and behind the
 *   glass it read as a grey glass of nothing.
 * - `realjuiceempty` is the same glass with the juice taken out.
 *
 * The records beside them credit the same maker: this is their glass.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = 'realjuice';
/** The juice's part and its material, by the names their maker gave them. */
const JUICE_NODE = 'Sweep_Mat_1';
const JUICE_MATERIAL = 'material';
/** Orange juice, in the linear colour a model file keeps (sRGB #f28a00). */
const ORANGE = [1, 0.3, 0, 1];
/** A little of its own light, so that it is still orange in the shade of the glass. */
const GLOW = [0.45, 0.13, 0];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const record = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${SOURCE}.meta.json`), 'utf8'));

async function make(id, note, change) {
  const doc = await io.read(path.join(RAW_DIR, SOURCE, 'scene.gltf'));
  const juice = doc.getRoot().listNodes().find((node) => node.getName() === JUICE_NODE);
  if (!juice) throw new Error(`the glass has no part called ${JUICE_NODE}`);
  change(doc, juice);
  await io.write(path.join(RAW_DIR, `${id}.glb`), doc);
  await fs.writeFile(path.join(RAW_DIR, `${id}.meta.json`), `${JSON.stringify({ ...record, id, madeFrom: SOURCE, note }, null, 2)}\n`);
  console.log(path.relative(ROOT, path.join(RAW_DIR, `${id}.glb`)));
}

await make('realjuicefull', 'The same glass with its juice made a solid orange, by tools/build/juiceglass.js.', (doc) => {
  const material = doc.getRoot().listMaterials().find((one) => one.getName() === JUICE_MATERIAL);
  if (!material) throw new Error(`the glass has no material called ${JUICE_MATERIAL}`);
  material.setBaseColorFactor(ORANGE).setAlphaMode('OPAQUE').setEmissiveFactor(GLOW);
});

await make('realjuiceempty', 'The same glass with the juice taken out, by tools/build/juiceglass.js.', (doc, juice) => {
  juice.dispose();
});
