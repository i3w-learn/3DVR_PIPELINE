/** Writes lists of numbers into one file: how long the heading is, the heading (what lies where), the lists. app/src/builders/kumhaar-stuff.js (`lists`) reads it. */
import fs from 'node:fs/promises';
import path from 'node:path';

import { TEXTURES_DIR } from '../lib/paths.js';

export async function writeLists(name, head, arrays) {
  head.arrays = []; let from = 0; for (const [n, a] of arrays) { head.arrays.push([n, a.constructor.name, from, a.length]); from += Math.ceil(a.byteLength / 4) * 4; }
  let text = Buffer.from(JSON.stringify(head), 'utf8'); text = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]); const file = Buffer.alloc(4 + text.length + from); file.writeUInt32LE(text.length, 0); text.copy(file, 4);
  let o = 4 + text.length; for (const [, a] of arrays) { Buffer.from(a.buffer, a.byteOffset, a.byteLength).copy(file, o); o += Math.ceil(a.byteLength / 4) * 4; } await fs.writeFile(path.join(TEXTURES_DIR, name), file); return file;
}
