#!/usr/bin/env node
/**
 * Makes the near nets of the two children of "Air around us" lighter: fewer triangles on the same corners, so that skin, bones and paint stay as they are.
 *
 *   node tools/build/purvai-thin.js     writes app/assets/textures/purvai_hair_*.bin and purvai_body_*.bin
 *
 * It begins from the finished nets of the children they are copied from: the boy of "Things that fly" (tekri_*_veer.bin), the girl of "Trees around us"
 * (chhaon_*_chutki.bin). Two children, a meadow and a bay have to be drawn for two eyes.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

import { MeshoptSimplifier } from 'meshoptimizer';

import { TEXTURES_DIR } from '../lib/paths.js';

await MeshoptSimplifier.ready;
const KIND = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array }, FROM = { ladka: ['tekri', 'veer'], ladki: ['chhaon', 'chutki'] };
/** Which list of triangles, its corners and directions, and how much of it stays. */
const LESS = { hair: [['near:index', 'near:at', 'near:normal', 0.60]], body: [['near:index', 'near:at', 'near:normal', 0.76], ['near:cIndex', 'near:cAt', 'near:cNormal', 0.72]] };
for (const [who, [lesson, name]] of Object.entries(FROM)) for (const [part, jobs] of Object.entries(LESS)) {
  const b = await fs.readFile(path.join(TEXTURES_DIR, `${lesson}_${part}_${name}.bin`)), file = new Uint8Array(b).buffer, long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder('latin1').decode(new Uint8Array(file, 4, long))), arrays = head.arrays.map(([n, k, from, count]) => [n, new KIND[k](file, 4 + long + from, count)]), of = Object.fromEntries(arrays);
  const said = []; for (const [index, at, normal, keep] of jobs) { const list = Uint32Array.from(of[index]), far = head.far ?? 1, p = Float32Array.from(of[at], (v) => (v / 32767) * far), n = Float32Array.from(of[normal], (v) => v / 127), [less] = MeshoptSimplifier.simplifyWithAttributes(list, p, 3, n, 3, [0.35, 0.35, 0.35], null, Math.floor((list.length * keep) / 3) * 3, 0.02, []); arrays.find(([k]) => k === index)[1] = Uint16Array.from(less); said.push(`${index} ${list.length / 3} to ${less.length / 3}`); }
  head.arrays = []; let from = 0; for (const [n, a] of arrays) { head.arrays.push([n, a.constructor.name, from, a.length]); from += Math.ceil(a.byteLength / 4) * 4; } let text = JSON.stringify(head); while ((text.length + 4) % 4) text += ' '; const out = Buffer.alloc(4 + text.length + from); out.writeUInt32LE(text.length, 0); out.write(text, 4, 'latin1'); let o = 4 + text.length; for (const [, a] of arrays) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(out, o); o += Math.ceil(a.byteLength / 4) * 4; } await fs.writeFile(path.join(TEXTURES_DIR, `purvai_${part}_${who}.bin`), out); console.log(`purvai_${part}_${who}.bin: ${said.join(', ')}`);
}
