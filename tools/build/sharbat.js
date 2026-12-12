#!/usr/bin/env node
/**
 * A glass of rose sharbat, made from the downloaded glass of orange juice.
 *
 *   node tools/build/sharbat.js     writes raw/realsharbat.glb
 *   npm run content:std realsharbat && npm run content:library
 *
 * The four-letter word lesson (tools/build/akshar.js) spells शरबत, and the
 * thing that arrives under the word has to be sharbat and nothing else. The
 * two-letter lesson already has a glass of orange juice for रस, so this one
 * must not be orange: it is the red-pink of rose sharbat, the one every child
 * has been handed in a steel glass on a hot day.
 *
 * It is the glass tools/build/juiceglass.js starts from (raw/realjuice,
 * "Orange Juice" by tvdn164, CC-BY) with the drink in it made a solid rose
 * red. The record beside it credits the same maker: this is their glass.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { RAW_DIR, ROOT } from '../lib/paths.js';

const SOURCE = 'realjuice';
const ID = 'realsharbat';
/** The drink's material, by the name its maker gave it. */
const DRINK_MATERIAL = 'material';
/** Rose sharbat, in the linear colour a model file keeps (sRGB #c8102e): deep, because the glass in front of it pales it. */
const ROSE = [0.578, 0.005, 0.027, 1];
/** A little of its own light, so that it is still red in the shade of the glass. */
const GLOW = [0.16, 0, 0.012];

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const record = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${SOURCE}.meta.json`), 'utf8'));

const doc = await io.read(path.join(RAW_DIR, SOURCE, 'scene.gltf'));
const drink = doc.getRoot().listMaterials().find((one) => one.getName() === DRINK_MATERIAL);
if (!drink) throw new Error(`the glass has no material called ${DRINK_MATERIAL}`);
drink.setBaseColorFactor(ROSE).setAlphaMode('OPAQUE').setEmissiveFactor(GLOW);

await io.write(path.join(RAW_DIR, `${ID}.glb`), doc);
await fs.writeFile(
  path.join(RAW_DIR, `${ID}.meta.json`),
  `${JSON.stringify({ ...record, id: ID, madeFrom: SOURCE, note: 'The same glass with its drink made the red of rose sharbat, by tools/build/sharbat.js.' }, null, 2)}\n`,
);
console.log(path.relative(ROOT, path.join(RAW_DIR, `${ID}.glb`)));
