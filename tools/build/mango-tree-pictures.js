// The photographs that the mango trees of the feelings lesson wear
// (app/src/builders/manghar-trees.js), made from the ones inside the model
// "Mang Tree-01" by ASMA3D (CC-BY, app/assets/models/realmangotree.glb):
//   app/assets/textures/mangotree_leaves.webp       four pictures: three thick ends of branches, each some
//                                                   sixty sprigs of real mango leaves, dark ones behind and
//                                                   bright ones in front; and four bunches of fruit
//   app/assets/textures/mangotree_bark.jpg, mangotree_bark_normal.jpg
// The model has one sprig of five leaves on a whole card, so on a big tree every leaf is as long as an arm.
//   node tools/build/mango-tree-pictures.js
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', TILE = 512;
const glb = await fs.readFile('app/assets/models/realmangotree.glb'), long = glb.readUInt32LE(12), json = JSON.parse(glb.subarray(20, 20 + long)), bin = glb.subarray(28 + long);
const photo = (i) => { const v = json.bufferViews[json.images[i].bufferView]; return bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength); };
const of = (name) => { const m = json.materials.find((one) => one.name === name), from = (t) => { const x = json.textures[t.index]; return photo(x.extensions?.EXT_texture_webp?.source ?? x.source); }; return { color: from(m.pbrMetallicRoughness.baseColorTexture), normal: m.normalTexture && from(m.normalTexture) }; };

const sprigs = [of('Mango_Leaf_01_Mat').color, of('Mango_Leaf_02_Mat').color];
/** The stalk of a sprig in its photo is at the lower right, its leaves point to the upper left. */
async function sprig(which, size, towards, light, warm) {
  const turned = sharp(await sharp(sprigs[which]).resize(size, size).png().toBuffer()).rotate((towards * 180) / Math.PI + 135, { background: { r: 60, g: 90, b: 30, alpha: 0 } });
  return sharp(await turned.png().toBuffer()).modulate({ saturation: 0.86 }).linear([light * (1 + 0.16 * warm), light, light * (1 - 0.2 * warm), 1], [0, 0, 0, 0]).png().toBuffer();
}

async function branchEnd(seed) {
  const random = seeded(seed), parts = [];
  for (const [many, near, far, light] of [[26, 0.1, 0.62, 0.36], [24, 0.05, 0.6, 0.6], [22, 0, 0.56, 0.92], [9, 0.6, 0.86, 0.7]]) for (let i = 0; i < many; i += 1) {
    if (random() < 0.12) continue;
    const a = i * 2.399963 + random() * 1.5, r = (near + (far - near) * Math.sqrt((i + 0.5) / many)) * (TILE / 2), x = Math.cos(a) * r, y = Math.sin(a) * r * 0.86;
    // The leaves point outwards and hang.
    const towards = Math.atan2(Math.sin(a) + 0.55, Math.cos(a)) + 1.9 * (random() - 0.5), size = Math.round(74 + 40 * random());
    const input = await sprig(random() < 0.5 ? 0 : 1, size, towards, light * (0.84 + 0.32 * random()), random() * 1.2 - 0.3), m = await sharp(input).metadata();
    const left = Math.round(TILE / 2 + x + Math.cos(towards) * size * 0.12 - m.width / 2), top = Math.round(TILE / 2 + y + Math.sin(towards) * size * 0.12 - m.height / 2);
    parts.push({ input, left: Math.max(2, Math.min(TILE - m.width - 2, left)), top: Math.max(2, Math.min(TILE - m.height - 2, top)) });
  }
  return sharp({ create: { width: TILE, height: TILE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png().toBuffer();
}

async function fruit() {
  const sheet = of('Mango_Fruit_01_Mat').color, parts = [], half = TILE / 2;
  for (const [i, [left, top, width, height]] of [[346, 530, 334, 490], [40, 560, 290, 460], [690, 0, 330, 450], [690, 560, 330, 460]].entries()) {
    const cut = await sharp(await sharp(sheet).extract({ left, top, width, height }).png().toBuffer())  .trim().resize(half - 12, half - 12, { fit: 'inside' }).flip().png().toBuffer(), m = await sharp(cut).metadata();
    parts.push({ input: cut, left: (i % 2) * half + Math.round((half - m.width) / 2), top: Math.floor(i / 2) * half + 6 });
  }
  return sharp({ create: { width: TILE, height: TILE, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(parts).png().toBuffer();
}

const tiles = await Promise.all([branchEnd(7), branchEnd(23), branchEnd(61), fruit()]);
const sheet = await sharp({ create: { width: TILE * 2, height: TILE * 2, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles.map((input, i) => ({ input, left: (i % 2) * TILE, top: Math.floor(i / 2) * TILE }))).png().toBuffer();
// Between the leaves the picture stays leaf-coloured, or every leaf would get a dark rim from afar.
const top = await sharp(sheet).raw().toBuffer(), wide = await sharp(sheet).blur(9).raw().toBuffer(), all = Buffer.alloc(top.length);
for (let i = 0; i < top.length; i += 4) {
  const a = top[i + 3] / 255, b = wide[i + 3] > 6 ? wide : [58, 84, 30], at = wide[i + 3] > 6 ? i : 0;
  for (let k = 0; k < 3; k += 1) all[i + k] = Math.round(top[i + k] * a + b[at + k] * (1 - a));
  all[i + 3] = Math.max(2, top[i + 3]);
}
await sharp(all, { raw: { width: TILE * 2, height: TILE * 2, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(`${OUT}mangotree_leaves.webp`);
const bark = of('Mango_Bark_BC02_Mat');
await sharp(bark.color).flatten().resize(512, 512).jpeg({ quality: 84 }).toFile(`${OUT}mangotree_bark.jpg`);
await sharp(bark.normal).flatten().resize(512, 512).jpeg({ quality: 88 }).toFile(`${OUT}mangotree_bark_normal.jpg`);
for (const f of ['mangotree_leaves.webp', 'mangotree_bark.jpg', 'mangotree_bark_normal.jpg']) console.log(f, Math.round((await fs.stat(OUT + f)).size / 1024), 'KB');
