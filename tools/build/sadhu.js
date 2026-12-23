#!/usr/bin/env node
/**
 * Give the sage his colours.
 *
 *   node tools/build/sadhu.js     writes app/assets/models/realsadhu.glb
 *                                 and raw/realsadhu.meta.json
 *   npm run content:library
 *
 * ऋ से ऋषि: the Hindi vowels lesson (tools/build/swar.js) needs a sage, and
 * the one that was downloaded (realrishi, "Sadhu" by bikramthapa, CC-BY) is
 * the right figure: an old man with a long white beard, a shawl printed with
 * ॐ and a string of beads, sitting on the ground. But he was painted pale
 * all over, skin, cloth and beard nearly the one cream, and in the light of
 * a lesson he came out chalk white from head to foot: a statue with dark
 * eyes, not a man.
 *
 * So this tool paints the same picture again in three colours a child knows
 * a sage by: his shawl and his dhoti saffron, his skin brown, his beard and
 * hair white. Nothing else about him is touched: the same shape, the same
 * bones, the same sitting.
 *
 * The parts of his picture do not overlap (it is 1024 across; the places
 * below are in its own dots), so each is found by where it is, and within
 * its place by how much colour a dot has: the white marks of ash on his
 * hands and feet have none and stay white, and so does his beard.
 *
 * realrishi is left as it was: it is what this tool reads.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { readDocument, writeDocument } from '../lib/gltf-io.js';
import { MODELS_DIR, RAW_DIR, ROOT } from '../lib/paths.js';

const FROM = 'realrishi';
const TO = 'realsadhu';

/** His shawl: the upright and the cross-piece of a T. */
const SHAWL = [[366, 188, 656, 524], [86, 518, 949, 702]];
/** His dhoti: the plain white sheet. */
const DHOTI = [[594, 762, 1012, 982]];
/** His head: face, hair and beard, with the white behind them. */
const HEAD = [[0, 702, 620, 1024], [28, 540, 90, 702]];
/** His face, within his head: an oval from ear to ear and from chin to the top of his brow. Its middle, and half its width and height. */
const FACE = { x: 280, y: 853, wide: 98, tall: 58 };

/** What each cloth is multiplied by: white becomes saffron, and its folds and its print stay folds and print. */
const SAFFRON = { shawl: [1.14, 0.64, 0.26], dhoti: [0.97, 0.6, 0.27] };
/** What skin is multiplied by: the cream becomes brown. */
const SKIN = [0.8, 0.66, 0.57];
/** What his beard and hair are drawn towards, and how far. */
const WHITE = { color: [250, 248, 243], by: 0.7 };

const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const inside = (boxes, x, y) => boxes.some(([x0, y0, x1, y1]) => x >= x0 && x < x1 && y >= y0 && y < y1);

const doc = await readDocument(path.join(MODELS_DIR, `${FROM}.glb`));
const textures = doc.getRoot().listTextures();
if (textures.length !== 1) throw new Error(`${FROM} has ${textures.length} pictures; this tool knows it with one`);
const [texture] = textures;

const { data, info } = await sharp(Buffer.from(texture.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (info.width !== 1024 || info.height !== 1024) throw new Error(`${FROM}'s picture is ${info.width} by ${info.height}; the places in this tool are for 1024`);

const count = { shawl: 0, dhoti: 0, skin: 0, beard: 0 };
for (let y = 0; y < info.height; y += 1) {
  for (let x = 0; x < info.width; x += 1) {
    const i = (y * info.width + x) * 4;
    const rgb = [data[i], data[i + 1], data[i + 2]];
    const most = Math.max(...rgb), least = Math.min(...rgb);
    if (most < 12) continue; // the black between the parts
    const colour = most ? (most - least) / most : 0;
    let to = rgb;
    if (inside(SHAWL, x, y)) {
      // The white at the neck is not shawl: only what has colour is dyed.
      const w = smooth(0.04, 0.12, colour);
      to = rgb.map((v, k) => v * (1 + (SAFFRON.shawl[k] - 1) * w));
      count.shawl += 1;
    } else if (inside(DHOTI, x, y)) {
      to = rgb.map((v, k) => v * SAFFRON.dhoti[k]);
      count.dhoti += 1;
    } else {
      // Skin has colour; ash, hair and beard have next to none. In his face
      // all is skin but the marks of ash on his brow, which have none at all:
      // the light on his cheeks and nose is paler than his beard is.
      const oval = Math.hypot((x - FACE.x) / FACE.wide, (y - FACE.y) / FACE.tall);
      const face = 1 - smooth(0.85, 1.1, oval);
      const w = Math.max(smooth(0.16, 0.24, colour), face * smooth(0.05, 0.1, colour));
      to = rgb.map((v, k) => v * (1 + (SKIN[k] - 1) * w));
      if (w > 0.5) count.skin += 1;
      if (inside(HEAD, x, y)) {
        const pale = (1 - w) * WHITE.by;
        to = to.map((v, k) => v + (WHITE.color[k] - v) * pale);
        if (w <= 0.5) count.beard += 1;
      }
    }
    for (let k = 0; k < 3; k += 1) data[i + k] = Math.max(0, Math.min(255, Math.round(to[k])));
  }
}

const painted = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).removeAlpha().webp({ quality: 88 }).toBuffer();
texture.setImage(painted).setMimeType('image/webp');

const out = path.join(MODELS_DIR, `${TO}.glb`);
await writeDocument(doc, out);

const source = JSON.parse(await fs.readFile(path.join(RAW_DIR, `${FROM}.meta.json`), 'utf8'));
const record = {
  ...source,
  id: TO,
  note:
    'The downloaded sage (realrishi), painted again by tools/build/sadhu.js: his shawl and dhoti saffron, his skin brown, his beard and hair white. ' +
    'As downloaded he was one pale cream all over and came out chalk white in a lesson. The same shape, bones and movement. ' +
    'He is the ऋषि of the Hindi vowels lesson. Run that tool again, not a new download, to change his colours.',
};
await fs.writeFile(path.join(RAW_DIR, `${TO}.meta.json`), `${JSON.stringify(record, null, 2)}\n`);

const dots = Object.entries(count).map(([name, n]) => `${name} ${n}`).join(', ');
console.log(`${path.relative(ROOT, out)}: painted again (${dots} dots)`);
