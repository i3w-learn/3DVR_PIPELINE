#!/usr/bin/env node
/**
 * Gathers the pictures and shapes of "Sight words" under its own names, so that this lesson can change without touching another.
 *
 *   node tools/build/savera-make.js      writes app/assets/textures/savera_*
 *
 * All of them are copies of files this project already made or took over; whose they are is in raw/textures/savera.meta.json. From the file of the hills only the
 * clouds are taken: the land here is flat.
 */
import { copyFile, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../../app/assets/textures');
const FROM = {
  dhalaan: ['walls.webp', 'heights.webp', 'body_gauri.bin', 'body_golu.bin', 'cloth_gauri.webp', ...['guddi', 'monu'].flatMap((w) => [`head_${w}.bin`, `hair_${w}.bin`, `skin_${w}.webp`, `relief_${w}.webp`])],
  dulaar: ['moti.bin', 'billi.bin'],
  chhaon: ['leaves.webp', 'leafshape.webp', 'bark.webp', 'barkshape.webp', 'mitti.webp', 'ghaas.webp', 'ped_mango.bin', 'ped_neem.bin', 'ped_door.bin'],
  vanbhoj: ['grass.webp', 'ped_seb.bin'],
};
let all = 0;
for (const [who, names] of Object.entries(FROM)) for (const n of names) { await copyFile(join(DIR, `${who}_${n}`), join(DIR, `savera_${n}`)); all += (await readFile(join(DIR, `savera_${n}`))).length; }

const file = await readFile(join(DIR, 'vanbhoj_pahad.bin')), long = file.readUInt32LE(0), head = JSON.parse(file.subarray(4, 4 + long).toString()), [name, kind, from, count] = head.arrays.find(([n]) => n === 'clouds');
let text = JSON.stringify({ C: head.C, arrays: [[name, kind, 0, count]] }); while ((4 + Buffer.byteLength(text)) % 4) text += ' ';
const start = Buffer.alloc(4); start.writeUInt32LE(Buffer.byteLength(text)); const badal = Buffer.concat([start, Buffer.from(text), file.subarray(4 + long + from, 4 + long + from + count)]);
await writeFile(join(DIR, 'savera_badal.bin'), badal); all += badal.length; console.log(`savera_*: ${(all / 1048576).toFixed(2)} MB`);
