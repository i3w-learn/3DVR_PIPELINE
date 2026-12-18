#!/usr/bin/env node
/**
 * Make the kirana shop of the money lesson (app/stages/kiranalane.json).
 *
 *   node tools/build/kiranashop.js     writes raw/realkiranashop.glb and its record
 *   npm run content:std realkiranashop && npm run content:library
 *
 * The free shop models are a photograph of a real shop pasted on a box (its
 * owner's name, an advertising board, a soft drink's logo) or a shop of
 * another country. A child's lesson cannot advertise anybody, so the shop is
 * built here, the way a small Indian kirana looks: a room open at the front,
 * a painted counter across it with glass jars of sweets on top, shelves to
 * the ceiling behind full of packets and tins, sacks of rice, dal and wheat
 * standing open in front, strips of small packets hanging at both sides, the
 * rolled-up shutter over the opening and a painted board on top: किराना स्टोर.
 * Every packet says what is in it (चावल RICE, आटा ATTA …) and nothing else.
 *
 * Its front faces +z; it stands on y = 0; metres. The floor inside is a
 * step up from the lane (PLINTH): the shopkeeper stands on it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { Part, linear, picture, write } from '../lib/makemesh.js';
import { RAW_DIR, ROOT, ASSETS_DIR } from '../lib/paths.js';
import sharp from 'sharp';

const ID = 'realkiranashop';
const FONT = 'Helvetica Neue, Helvetica, Arial, sans-serif';
const HINDI = 'Kohinoor Devanagari, Devanagari MT, sans-serif';

/** The room: wide, deep, tall to the ceiling; the step up; the pillars either side of the opening. */
export const SHOP = { W: 4.6, D: 3.2, H: 3.2, PLINTH: 0.32, PILLAR: 0.38, COUNTER: { top: 1.22, deep: 0.62, at: 0.5 } };
const { W, D, H, PLINTH, PILLAR } = SHOP;
const FRONT = D / 2;

/** What the shop sells, one label each: Hindi, English, the packet's colour, the ink, and a small picture. */
const GOODS = [
  ['चावल', 'RICE', '#f4efe2', '#8a1c1c', 'grains'],
  ['आटा', 'ATTA', '#f3c443', '#7a3b00', 'wheat'],
  ['दाल', 'DAL', '#ff9f1c', '#5a2600', 'grains'],
  ['चाय', 'TEA', '#1f7a3a', '#fff4c2', 'leaf'],
  ['नमक', 'SALT', '#2a6fdb', '#ffffff', 'dots'],
  ['चीनी', 'SUGAR', '#ffffff', '#1d4fa0', 'dots'],
  ['बिस्कुट', 'BISCUITS', '#e2382b', '#fff2a8', 'circle'],
  ['साबुन', 'SOAP', '#7ad3f0', '#0b4a7a', 'circle'],
  ['तेल', 'OIL', '#ffd23f', '#a1490e', 'drop'],
  ['मसाला', 'MASALA', '#b3261e', '#ffe28a', 'leaf'],
  ['नमकीन', 'NAMKEEN', '#f28c28', '#3a1a00', 'circle'],
  ['माचिस', 'MATCHES', '#3b3b98', '#ffde59', 'stick'],
  ['सूजी', 'SUJI', '#e9d8a6', '#6b3e00', 'dots'],
  ['बेसन', 'BESAN', '#f6bd60', '#6b2c00', 'grains'],
  ['पोहा', 'POHA', '#c7e8a5', '#2e5a10', 'leaf'],
  ['हल्दी', 'HALDI', '#f9c80e', '#7a4a00', 'drop'],
];
const CELLS = 4;

function icon(kind, x, y, s, ink) {
  if (kind === 'grains') return Array.from({ length: 7 }, (_, i) => `<ellipse cx="${x + Math.cos(i) * s * 0.3}" cy="${y + Math.sin(i * 1.7) * s * 0.25}" rx="${s * 0.12}" ry="${s * 0.06}" transform="rotate(${i * 40} ${x + Math.cos(i) * s * 0.3} ${y + Math.sin(i * 1.7) * s * 0.25})" fill="${ink}"/>`).join('');
  if (kind === 'wheat') return `<path d="M${x} ${y + s * 0.5} V${y - s * 0.5}" stroke="${ink}" stroke-width="${s * 0.05}"/>` + Array.from({ length: 5 }, (_, i) => `<ellipse cx="${x - s * 0.1}" cy="${y - s * 0.4 + i * s * 0.17}" rx="${s * 0.07}" ry="${s * 0.12}" transform="rotate(-30 ${x - s * 0.1} ${y - s * 0.4 + i * s * 0.17})" fill="${ink}"/><ellipse cx="${x + s * 0.1}" cy="${y - s * 0.4 + i * s * 0.17}" rx="${s * 0.07}" ry="${s * 0.12}" transform="rotate(30 ${x + s * 0.1} ${y - s * 0.4 + i * s * 0.17})" fill="${ink}"/>`).join('');
  if (kind === 'leaf') return `<path d="M${x - s * 0.4} ${y + s * 0.3} Q${x - s * 0.3} ${y - s * 0.5} ${x + s * 0.4} ${y - s * 0.4} Q${x + s * 0.3} ${y + s * 0.4} ${x - s * 0.4} ${y + s * 0.3} Z" fill="${ink}"/>`;
  if (kind === 'dots') return Array.from({ length: 9 }, (_, i) => `<circle cx="${x + ((i % 3) - 1) * s * 0.28}" cy="${y + (Math.floor(i / 3) - 1) * s * 0.28}" r="${s * 0.09}" fill="${ink}"/>`).join('');
  if (kind === 'drop') return `<path d="M${x} ${y - s * 0.5} Q${x + s * 0.4} ${y + s * 0.1} ${x} ${y + s * 0.45} Q${x - s * 0.4} ${y + s * 0.1} ${x} ${y - s * 0.5} Z" fill="${ink}"/>`;
  if (kind === 'stick') return `<rect x="${x - s * 0.05}" y="${y - s * 0.4}" width="${s * 0.1}" height="${s * 0.8}" fill="${ink}"/><circle cx="${x}" cy="${y - s * 0.42}" r="${s * 0.12}" fill="#c0392b"/>`;
  return `<circle cx="${x}" cy="${y}" r="${s * 0.38}" fill="none" stroke="${ink}" stroke-width="${s * 0.1}"/><circle cx="${x}" cy="${y}" r="${s * 0.12}" fill="${ink}"/>`;
}

/** The labels of all the goods, four by four on one picture. */
async function labels() {
  const S = 1024, C = S / CELLS;
  const cells = GOODS.map(([hindi, english, paper, ink, kind], i) => {
    const x = (i % CELLS) * C, y = Math.floor(i / CELLS) * C;
    return `<g transform="translate(${x} ${y})">
      <rect width="${C}" height="${C}" fill="${paper}"/>
      <rect x="8" y="8" width="${C - 16}" height="${C - 16}" fill="none" stroke="${ink}" stroke-width="6" rx="10"/>
      <text x="${C / 2}" y="${C * 0.36}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${C * 0.24}" fill="${ink}">${hindi}</text>
      ${icon(kind, C / 2, C * 0.58, C * 0.3, ink)}
      <text x="${C / 2}" y="${C * 0.9}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${C * (english.length > 6 ? 0.12 : 0.15)}" fill="${ink}">${english}</text>
    </g>`;
  });
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${cells.join('')}</svg>`);
}
/** The picture rectangle of good `i`: all of its label, or just a corner of its colour (for a packet's sides). */
const cell = (i) => { const c = 1 / CELLS; const x = (i % CELLS) * c, y = Math.floor(i / CELLS) * c; return [x, y, x + c, y + c]; };
const plain = (i) => { const [x, y] = cell(i); return [x + 0.004, y + 0.03, x + 0.012, y + 0.05]; };

/** The board over the shop: yellow, red letters, a green border. */
async function board() {
  const w = 2048, h = 300;
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <rect width="${w}" height="${h}" fill="#ffd31a"/>
    <rect x="14" y="14" width="${w - 28}" height="${h - 28}" fill="none" stroke="#1f8a3b" stroke-width="18"/>
    <text x="${w * 0.36}" y="${h * 0.7}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="180" fill="#c8102e">किराना स्टोर</text>
    <text x="${w * 0.8}" y="${h * 0.48}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="96" fill="#c8102e">KIRANA</text>
    <text x="${w * 0.8}" y="${h * 0.82}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="96" fill="#c8102e">STORE</text>
  </svg>`);
}

/** Painted planks, for the counter's front. */
async function planks(colour, line) {
  const w = 512, h = 256;
  const rows = Array.from({ length: 6 }, (_, i) => `<line x1="0" y1="${(i + 1) * (h / 7)}" x2="${w}" y2="${(i + 1) * (h / 7)}" stroke="${line}" stroke-width="5"/>`).join('');
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${colour}"/>${rows}<rect x="6" y="6" width="${w - 12}" height="${h - 12}" fill="none" stroke="${line}" stroke-width="10"/></svg>`);
}

/** Sweets seen through a jar: round toffees of many colours. */
async function sweets() {
  const S = 256;
  const colours = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#8338ec', '#ff006e', '#3a86ff', '#fb5607'];
  const dots = [];
  for (let i = 0; i < 70; i += 1) dots.push(`<circle cx="${(i * 37) % S}" cy="${(i * 61) % S}" r="16" fill="${colours[i % colours.length]}"/>`);
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="#f1e3c8"/>${dots.join('')}</svg>`);
}

/** Woven sacking: a criss-cross of threads. */
async function sacking(colour, thread) {
  const S = 256, lines = [];
  for (let i = 0; i < S; i += 8) {
    lines.push(`<line x1="${i}" y1="0" x2="${i}" y2="${S}" stroke="${thread}" stroke-width="3" opacity="0.55"/>`);
    lines.push(`<line x1="0" y1="${i + 4}" x2="${S}" y2="${i + 4}" stroke="${thread}" stroke-width="3" opacity="0.45"/>`);
  }
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect width="${S}" height="${S}" fill="${colour}"/>${lines.join('')}</svg>`);
}

/** The lane's plaster, painted, as the walls' picture. */
async function plaster(tint) {
  const raw = await fs.readFile(path.join(ASSETS_DIR, 'textures', 'plaster_color.jpg'));
  return sharp(raw).resize(512, 512).tint(tint).png().toBuffer();
}

const goodsMap = await labels();
const parts = {
  wall: new Part({ name: 'wall', map: await plaster('#f2d9a0'), rough: 0.95 }),
  inner: new Part({ name: 'inner', map: await plaster('#cfe3d6'), rough: 0.95 }),
  stone: new Part({ name: 'stone', color: linear('#9c968a'), rough: 0.9 }),
  slab: new Part({ name: 'slab', color: linear('#cfcac0'), rough: 0.9 }),
  metal: new Part({ name: 'shutter', color: linear('#8f969c'), metal: 0.6, rough: 0.5 }),
  board: new Part({ name: 'board', map: await board(), rough: 0.6 }),
  counter: new Part({ name: 'counter', map: await planks('#1f8f8a', '#166b67'), rough: 0.7 }),
  wood: new Part({ name: 'wood', color: linear('#7a4a26'), rough: 0.75 }),
  goods: new Part({ name: 'goods', map: goodsMap, rough: 0.6 }),
  tin: new Part({ name: 'tin', map: goodsMap, metal: 0.35, rough: 0.4 }),
  sack: new Part({ name: 'sack', map: await sacking('#c8a468', '#9c7a43'), rough: 1 }),
  rim: new Part({ name: 'rim', map: await sacking('#b18d55', '#80602f'), rough: 1 }),
  grain: new Part({ name: 'grain', map: goodsMap, rough: 1 }),
  sweets: new Part({ name: 'sweets', map: await sweets(), rough: 0.5 }),
  glass: new Part({ name: 'glass', color: [0.85, 0.93, 0.97, 0.28], metal: 0, rough: 0.05, transparent: true }),
  lid: new Part({ name: 'lid', color: linear('#d63b2f'), rough: 0.5 }),
};

// The floor of the shop, a step up from the lane, and the step in front of it.
parts.stone.box([0, PLINTH / 2, 0], [W, PLINTH, D]);
parts.stone.box([0, PLINTH / 4, FRONT + 0.2], [W - 2 * PILLAR - 0.2, PLINTH / 2, 0.4]);
// Walls: back, both sides (the outside painted, the inside a cool green), and the pillars at the front corners.
parts.wall.box([0, H / 2, -D / 2 - 0.1], [W + 0.4, H, 0.2]);
parts.inner.box([0, H / 2, -D / 2 + 0.01], [W - 0.4, H, 0.02], {}, ['back']);
for (const side of [-1, 1]) {
  parts.wall.box([side * (W / 2 + 0.1), H / 2, 0], [0.2, H, D + 0.2]);
  parts.inner.box([side * (W / 2 - 0.011), H / 2, 0], [0.02, H, D], {}, [side < 0 ? 'left' : 'right']);
  parts.wall.box([side * (W / 2 - PILLAR / 2 + 0.1), H / 2, FRONT - 0.1], [PILLAR + 0.2, H, 0.4]);
}
// Over the opening: the beam, the shutter's box with the shutter rolled up in it, and the roof slab reaching out over the step.
parts.wall.box([0, H - 0.25, FRONT - 0.1], [W, 0.5, 0.4]);
parts.metal.box([0, H - 0.62, FRONT - 0.05], [W - 2 * PILLAR, 0.26, 0.3]);
parts.metal.tube('x', [0, H - 0.78, FRONT - 0.05], 0.11, W - 2 * PILLAR - 0.04, { segments: 18 });
parts.slab.box([0, H + 0.08, 0.25], [W + 0.8, 0.16, D + 0.9]);
// The board on the edge of the roof, facing the lane.
parts.board.box([0, H + 0.52, FRONT + 0.68], [W + 0.6, 0.74, 0.08], { front: [0, 0, 1, 1], back: [0, 0, 0.01, 0.01], left: [0, 0, 0.01, 0.01], right: [0, 0, 0.01, 0.01], top: [0, 0, 0.01, 0.01], bottom: [0, 0, 0.01, 0.01] });
parts.wood.box([0, H + 0.13, FRONT + 0.66], [W + 0.6, 0.04, 0.12]);

// The counter across the opening, its top a little wider than its front.
const C = SHOP.COUNTER;
const counterZ = FRONT - C.at;
const counterW = W - 2 * PILLAR - 0.9;
parts.counter.box([0, PLINTH + (C.top - PLINTH) / 2 - 0.02, counterZ], [counterW, C.top - PLINTH - 0.04, C.deep], { top: [0, 0, 0.05, 0.05] });
parts.wood.box([0, C.top - 0.02, counterZ], [counterW + 0.1, 0.05, C.deep + 0.08]);

// Sweet jars on the counter: glass round a heap of toffees, a red lid.
const jars = [-1.1, -0.55, 0.55, 1.1];
for (const x of jars) {
  const r = 0.13, h = 0.3, base = C.top + 0.005;
  parts.sweets.tube('y', [x, base + h * 0.38, counterZ + 0.08], r * 0.9, h * 0.74, { segments: 20 });
  parts.glass.tube('y', [x, base + h / 2, counterZ + 0.08], r, h, { segments: 24 });
  parts.lid.tube('y', [x, base + h + 0.025, counterZ + 0.08], r * 0.8, 0.05, { segments: 20 });
}

// The shelves behind: uprights and five boards, to the ceiling.
const shelfZ = -D / 2 + 0.28;
const shelfW = W - 0.6;
const boards = [0.75, 1.25, 1.75, 2.25, 2.75];
for (const x of [-shelfW / 2, 0, shelfW / 2]) parts.wood.box([x, (PLINTH + H) / 2, shelfZ], [0.06, H - PLINTH, 0.42]);
for (const y of boards) parts.wood.box([0, y, shelfZ], [shelfW, 0.04, 0.44]);

// On each board a row of goods: packets standing (label to the front) and tins, a different mix on each.
let n = 0;
boards.forEach((y, row) => {
  let x = -shelfW / 2 + 0.12;
  while (x < shelfW / 2 - 0.18) {
    const i = (n * 7 + row * 3) % GOODS.length;
    n += 1;
    if (Math.abs(x) < 0.08) { x += 0.1; continue; }
    if ((n + row) % 3 === 0) {
      const r = 0.085, h = 0.26;
      parts.tin.tube('y', [x + r, y + 0.02 + h / 2, shelfZ + 0.05], r, h, { segments: 16, side: cell(i), end: plain(i) });
      x += 2 * r + 0.03;
    } else {
      const w = 0.2 + ((n * 13) % 5) * 0.02, h = 0.3 + ((n * 7) % 4) * 0.025;
      parts.goods.box([x + w / 2, y + 0.02 + h / 2, shelfZ + 0.04], [w, h, 0.12], { front: cell(i), all: plain(i) });
      x += w + 0.025;
    }
  }
});

// Sacks of rice, dal and wheat standing open in front of the counter, on the
// lane by the step: woven sacking, fuller in the middle, the mouth rolled
// down into a thick rim, and the grain heaped up inside it.
const sacks = [[-1.55, 0], [-1.05, 2], [1.05, 13], [1.55, 1]];
for (const [x, i] of sacks) {
  const z = FRONT + 0.22;
  const rings = [[0.0, 0.19], [0.12, 0.225], [0.3, 0.235], [0.45, 0.22], [0.56, 0.2]];
  for (let k = 0; k + 1 < rings.length; k += 1) {
    const [y0, r0] = rings[k], [y1, r1] = rings[k + 1];
    parts.sack.tube('y', [x, (y0 + y1) / 2, z], (r0 + r1) / 2, y1 - y0, { segments: 20, ends: k === 0 });
  }
  parts.rim.tube('y', [x, 0.575, z], 0.235, 0.07, { segments: 20 });
  // The grain: a low heap of three steps of the good's own colour, the top one smallest.
  parts.grain.tube('y', [x, 0.6, z], 0.205, 0.04, { segments: 20, side: plain(i), end: plain(i) });
  parts.grain.tube('y', [x, 0.635, z], 0.15, 0.04, { segments: 20, side: plain(i), end: plain(i) });
  parts.grain.tube('y', [x, 0.665, z], 0.085, 0.03, { segments: 20, side: plain(i), end: plain(i) });
}

// Strips of little packets hanging down both pillars, as every kirana has.
for (const side of [-1, 1]) {
  for (let strip = 0; strip < 2; strip += 1) {
    const x = side * (W / 2 - PILLAR - 0.12 - strip * 0.2);
    for (let k = 0; k < 7; k += 1) {
      const i = (k * 5 + strip * 3 + (side > 0 ? 6 : 0)) % GOODS.length;
      parts.goods.box([x, H - 0.95 - k * 0.2, FRONT + 0.02], [0.15, 0.18, 0.02], { front: cell(i), all: plain(i) });
    }
  }
}

const file = path.join(RAW_DIR, `${ID}.glb`);
await write(file, Object.values(parts));
await fs.writeFile(path.join(RAW_DIR, `${ID}.meta.json`), `${JSON.stringify({
  id: ID,
  source: 'Made for this project — tools/build/kiranashop.js',
  licence: 'CC0',
  url: '',
  targetHeight: Number((H + 0.89).toFixed(2)),
  yaw: 0,
  smoothAngle: 30,
  note: 'A small Indian kirana shop with no brand on it: the free shop models are photographs of real shops with their owners\' names and advertisements, or shops of other countries. Built by tools/build/kiranashop.js.',
}, null, 2)}\n`);
console.log(path.relative(ROOT, file));

/**
 * The stand the notes are shown on, outside the shop: a low wooden stand with
 * a ledge and a back board leaning away from the child, like the stand a
 * shopkeeper props a price card on. A note's bottom edge rests on the ledge
 * and its face leans on the board, so it stands as a card would, not hanging
 * in the air. Sizes are as it stands in the lane (it is placed at scale 1):
 * the ledge is LEDGE high; the board leans back STAND.lean degrees.
 */
export const STAND = { width: 1.7, ledge: 0.52, lean: 15, board: 0.62 };
{
  const { width, ledge, lean, board } = STAND;
  const wood = new Part({ name: 'standwood', color: linear('#8a5a32'), rough: 0.7 });
  const dark = new Part({ name: 'standdark', color: linear('#5e3a1c'), rough: 0.75 });
  const a = (lean * Math.PI) / 180;
  // Two legs each side, splayed a little, and a rail between them at the bottom.
  for (const side of [-1, 1]) {
    dark.box([side * (width / 2 - 0.05), ledge / 2, 0.08], [0.05, ledge, 0.05]);
    dark.box([side * (width / 2 - 0.05), ledge / 2 - 0.02, -0.18], [0.05, ledge - 0.04, 0.05]);
  }
  dark.box([0, 0.12, -0.05], [width - 0.1, 0.04, 0.04]);
  // The ledge, with its lip at the front so nothing slides off.
  wood.box([0, ledge - 0.02, -0.03], [width, 0.04, 0.3]);
  wood.box([0, ledge + 0.02, 0.105], [width, 0.05, 0.03]);
  // The back board, leaning back from the ledge: built upright, then each corner turned about the ledge's back edge.
  const turn = ([x, y, z]) => [x, ledge + (y - ledge) * Math.cos(a), -0.1 + (z + 0.1) - (y - ledge) * Math.sin(a)];
  const back = new Part({ name: 'standboard', color: linear('#a06a3c'), rough: 0.7 });
  const t = 0.025, top = ledge + board;
  const P = (x, y, z) => turn([x, y, z]);
  const w2 = width / 2 - 0.04;
  const zf = -0.1 + t / 2, zb = -0.1 - t / 2;
  const n = [0, Math.sin(a), Math.cos(a)];
  back.quad(P(-w2, ledge, zf), P(w2, ledge, zf), P(w2, top, zf), P(-w2, top, zf), n);
  back.quad(P(w2, ledge, zb), P(-w2, ledge, zb), P(-w2, top, zb), P(w2, top, zb), n.map((c) => -c));
  back.quad(P(-w2, top, zf), P(w2, top, zf), P(w2, top, zb), P(-w2, top, zb), [0, Math.cos(a), -Math.sin(a)]);
  const standFile = path.join(RAW_DIR, 'realnotestand.glb');
  await write(standFile, [wood, dark, back]);
  await fs.writeFile(path.join(RAW_DIR, 'realnotestand.meta.json'), `${JSON.stringify({
    id: 'realnotestand',
    source: 'Made for this project — tools/build/kiranashop.js',
    licence: 'CC0',
    url: '',
    targetHeight: Number((ledge + board * Math.cos(a) + 0.0).toFixed(3)),
    yaw: 0,
    smoothAngle: 30,
    note: 'The low wooden stand the money lesson shows its notes on, outside the kirana shop. Built by tools/build/kiranashop.js.',
  }, null, 2)}\n`);
  console.log(path.relative(ROOT, standFile));
}
