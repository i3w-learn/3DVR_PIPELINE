#!/usr/bin/env node
/**
 * Fewer triangles for a shape of "Sort by colour" that is already written: the points stay as they are, only the list of triangles becomes shorter (meshoptimizer keeps
 * the outline). Run once after the tool that writes the shape.
 *
 *   node tools/build/dhulai-lean.js battakh index at 1900      app/assets/textures/dhulai_battakh.bin: list, its places, how many triangles stay
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { MeshoptSimplifier } from 'meshoptimizer';

import { TEXTURES_DIR } from '../lib/paths.js';
import { writeLists } from './dhulai-file.js';

const [name, index, places, want] = process.argv.slice(2), file = `dhulai_${name}.bin`, b = await fs.readFile(path.join(TEXTURES_DIR, file)), long = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + long).toString('latin1')), KIND = { Uint16Array, Uint32Array, Int16Array, Int8Array, Uint8Array, Float32Array };
const all = head.arrays.map(([n, kind, from, count]) => { const K = KIND[kind], o = 4 + long + from; return [n, new K(b.buffer.slice(b.byteOffset + o, b.byteOffset + o + count * K.BYTES_PER_ELEMENT))]; }), of = Object.fromEntries(all), was = of[index]; await MeshoptSimplifier.ready;
const at = Float32Array.from(of[places], (v) => v / 32767), [lean, error] = MeshoptSimplifier.simplify(Uint32Array.from(was), at, 3, Math.min(was.length, Number(want) * 3), 0.05, []);
if (lean.length < was.length) { for (const l of all) if (l[0] === index) l[1] = was.constructor.from(lean); delete head.arrays; await writeLists(file, head, all); } console.log(`${file}: ${was.length / 3} -> ${lean.length / 3} triangles, off by ${(error * 100).toFixed(2)} %`);
