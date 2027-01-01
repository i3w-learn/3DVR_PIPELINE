#!/usr/bin/env node
/**
 * Small copies of library models for what lives far off and near by in "Land and water forms" (app/src/builders/nazara-jeev.js): seen a hand high or two at most, they need few triangles and small pictures.
 *
 *   node tools/build/nazara-jeev.js     writes app/assets/models/nazara<name>.glb and raw/nazara<name>.meta.json (with the makers and the licence of the model each comes from)
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, simplify, textureCompress, weld } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

import { MODELS_DIR, RAW_DIR } from '../lib/paths.js';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule(), 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), LIST = {
  camel: ['realcamel', 0.17, 512, ['WalkCycle']], bail: ['zebu', 0.5, 512, []], kisan: ['realturbanman', 0.3, 512], boat: ['realboat', 0.4, 256], ship: ['realship', 0.42, 512], whale: ['realwhale', 0.4, 512], kabutar: ['realpigeon2', 0.35, 256], tota: ['realparrot', 0.8, 256], baaz: ['realeagle', 0.45, 512], tokri: ['realbasketlight', 0.4, 256], minar: ['reallighthouse', 1, 512],
};
for (const [name, [from, ratio, size, clips]] of Object.entries(LIST)) {
  const doc = await io.read(path.join(MODELS_DIR, `${from}.glb`)), own = `nazara${name}`; if (clips) for (const a of doc.getRoot().listAnimations()) if (!clips.some((c) => a.getName().includes(c))) a.dispose();
  await doc.transform(weld(), ...(ratio < 1 ? [simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.02 })] : []), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [size, size], quality: 82 }), dedup(), prune()); const to = path.join(MODELS_DIR, `${own}.glb`); await io.write(to, doc);
  const { id, simplify: s0, _comment, ...note } = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${from}.meta.json`), 'utf8')); void id; void s0; void _comment; await fs.writeFile(path.join(RAW_DIR, `${own}.meta.json`), `${JSON.stringify({ id: own, ...note, notes: `A smaller copy of ${from} for "Land and water forms", made by tools/build/nazara-jeev.js: fewer triangles, smaller pictures.` }, null, 2)}\n`);
  let n = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) n += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3; console.log(own, Math.round(n), (await fs.stat(to)).size);
}
