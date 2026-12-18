#!/usr/bin/env node
/**
 * Make the Indian coins and notes of the money lesson (tools/build/coins.js).
 *
 *   node tools/build/rupees.js     writes raw/realcoin1.glb … raw/realnote100.glb and their records
 *   npm run content:std realcoin1 realcoin2 realcoin5 realcoin10 realnote10 realnote20 realnote50 realnote100
 *   npm run content:library
 *
 * No free model shows today's Indian money, so it is drawn here, at its real
 * size and in its real colours:
 *
 * - ₹1 (20 mm) and ₹2 (23 mm): plain steel, silver.
 * - ₹5 (25 mm): golden brass.
 * - ₹10 (27 mm): two metals, a golden ring round a silver middle.
 *
 * Each coin shows its number side on both faces: the rupee sign over a big
 * number, two ears of grain under it, भारत and INDIA round the edge and a
 * ring of beads at the rim, all standing up off the metal (a normal map from
 * a height picture), so the sun catches the edges of the letters.
 *
 * - The notes are the size and colour of today's notes: ₹10 chocolate brown,
 *   ₹20 green-yellow, ₹50 bright blue, ₹100 lavender. The front has the big
 *   number in the corners and the middle; where the real note has a face
 *   there is the Ashoka wheel; the back has the place each note shows
 *   (Konark's wheel, Ellora's caves, Hampi's stone chariot, Rani ki Vav's
 *   steps), drawn simply. No bank's name and no signature: it is a picture
 *   of money for a child, not money.
 *
 * Every model stands upright facing +z, its base on y = 0, in metres.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { Part, bumps, linear, picture, write } from '../lib/makemesh.js';
import { RAW_DIR, ROOT } from '../lib/paths.js';

const FONT = 'Helvetica Neue, Helvetica, Arial, sans-serif';
const HINDI = 'Kohinoor Devanagari, Devanagari MT, sans-serif';

/** The metals: colour, and how shiny. */
const METAL = {
  steel: { base: '#b9bfc5', light: '#f2f4f6', dark: '#6f777f' },
  brass: { base: '#d4ad52', light: '#f3dc92', dark: '#9a7426' },
};

const COINS = [
  { id: 'realcoin1', value: '1', mm: 20, centre: 'steel', ring: 'steel' },
  { id: 'realcoin2', value: '2', mm: 23, centre: 'steel', ring: 'steel' },
  { id: 'realcoin5', value: '5', mm: 25, centre: 'brass', ring: 'brass' },
  { id: 'realcoin10', value: '10', mm: 27, centre: 'steel', ring: 'brass' },
];

const NOTES = [
  { id: 'realnote10', value: '10', hindi: '१०', words: 'दस रुपये', w: 123, h: 63, paper: '#b57a4e', ink: '#5a2f17', place: 'wheel' },
  { id: 'realnote20', value: '20', hindi: '२०', words: 'बीस रुपये', w: 129, h: 63, paper: '#c9cf6a', ink: '#4c5a12', place: 'caves' },
  { id: 'realnote50', value: '50', hindi: '५०', words: 'पचास रुपये', w: 135, h: 66, paper: '#53c2d6', ink: '#0d4f66', place: 'chariot' },
  { id: 'realnote100', value: '100', hindi: '१००', words: 'सौ रुपये', w: 142, h: 66, paper: '#b9a3d6', ink: '#4a2f72', place: 'steps' },
];

/** The rupee sign drawn as a path (the system fonts draw it, but a path keeps it the same everywhere). Box 0–60 wide, 0–90 tall. */
const RUPEE = 'M4 6 H56 M4 24 H56 M14 6 C44 6 44 42 14 42 L50 86';

/** Two ears of grain, under the number: a stalk and a row of grains each side, curving up. */
function grain(cx, cy, size, fill) {
  const ear = (side) => {
    const grains = [];
    for (let i = 0; i < 7; i += 1) {
      const t = i / 7;
      const x = cx + side * (size * 0.12 + t * size * 0.75);
      const y = cy - t * t * size * 0.55;
      const turn = side * (-30 - t * 40);
      grains.push(`<ellipse cx="${x}" cy="${y - size * 0.07}" rx="${size * 0.035}" ry="${size * 0.075}" transform="rotate(${turn} ${x} ${y - size * 0.07})" fill="${fill}"/>`);
      grains.push(`<ellipse cx="${x}" cy="${y + size * 0.07}" rx="${size * 0.035}" ry="${size * 0.075}" transform="rotate(${turn + side * 70} ${x} ${y + size * 0.07})" fill="${fill}"/>`);
    }
    const end = [cx + side * size * 0.9, cy - size * 0.55];
    return `<path d="M${cx} ${cy + size * 0.1} Q${cx + side * size * 0.5} ${cy + size * 0.05} ${end[0]} ${end[1]}" stroke="${fill}" stroke-width="${size * 0.03}" fill="none"/>${grains.join('')}`;
  };
  return ear(-1) + ear(1);
}

/** What stands up on a coin's face, in one colour: rim of beads, words round the edge, ₹, number, grain. */
function coinDesign(coin, fill, S = 1024) {
  const c = S / 2;
  const beads = [];
  for (let i = 0; i < 96; i += 1) {
    const a = (i / 96) * Math.PI * 2;
    beads.push(`<circle cx="${c + Math.cos(a) * S * 0.455}" cy="${c + Math.sin(a) * S * 0.455}" r="${S * 0.011}" fill="${fill}"/>`);
  }
  const big = coin.value.length > 1 ? S * 0.36 : S * 0.42;
  const rupee = S * 0.0021;
  return `
    <circle cx="${c}" cy="${c}" r="${S * 0.492}" fill="none" stroke="${fill}" stroke-width="${S * 0.022}"/>
    ${beads.join('')}
    <defs><path id="edge" d="M ${c - S * 0.37} ${c} A ${S * 0.37} ${S * 0.37} 0 0 1 ${c + S * 0.37} ${c}"/></defs>
    <text font-family="${HINDI}" font-weight="700" font-size="${S * 0.075}" fill="${fill}"><textPath href="#edge" startOffset="18%" text-anchor="middle">भारत</textPath></text>
    <text font-family="${FONT}" font-weight="700" font-size="${S * 0.07}" letter-spacing="${S * 0.006}" fill="${fill}"><textPath href="#edge" startOffset="82%" text-anchor="middle">INDIA</textPath></text>
    <g transform="translate(${c - 30 * rupee * 1.0} ${S * 0.17}) scale(${rupee})"><path d="${RUPEE}" stroke="${fill}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
    <text x="${c}" y="${c + big * 0.3}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${big}" fill="${fill}">${coin.value}</text>
    ${grain(c, S * 0.79, S * 0.2, fill)}
    <text x="${c}" y="${S * 0.915}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${S * 0.045}" fill="${fill}">2019</text>`;
}

async function coinPictures(coin) {
  const S = 1024, c = S / 2;
  const ringR = coin.ring !== coin.centre ? S * 0.33 : 0;
  const metal = (name, r, id) => {
    const m = METAL[name];
    return `<radialGradient id="${id}" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="${m.light}"/><stop offset="0.55" stop-color="${m.base}"/><stop offset="1" stop-color="${m.dark}"/></radialGradient>`;
  };
  const raised = METAL[coin.centre].light;
  const colour = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
    <defs>${metal(coin.ring, S / 2, 'ring')}${metal(coin.centre, ringR, 'mid')}</defs>
    <rect width="${S}" height="${S}" fill="${METAL[coin.ring].base}"/>
    <circle cx="${c}" cy="${c}" r="${S / 2}" fill="url(#ring)"/>
    ${ringR ? `<circle cx="${c}" cy="${c}" r="${ringR}" fill="url(#mid)"/><circle cx="${c}" cy="${c}" r="${ringR}" fill="none" stroke="${METAL.steel.dark}" stroke-width="5"/>` : ''}
    <g transform="translate(5 7)" opacity="0.7">${coinDesign(coin, METAL[coin.centre].dark)}</g>
    <g>${coinDesign(coin, raised)}</g>
  </svg>`;
  const height = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
    <rect width="${S}" height="${S}" fill="#5a5a5a"/>
    ${ringR ? `<circle cx="${c}" cy="${c}" r="${ringR}" fill="none" stroke="#2a2a2a" stroke-width="6"/>` : ''}
    ${coinDesign(coin, '#ffffff')}
  </svg>`;
  return { map: await picture(colour), normal: await bumps(height, 5) };
}

/** The place a note shows, drawn simply in its ink, in a box `w` by `h` at (x, y). */
function place(kind, x, y, w, h, ink) {
  const cx = x + w / 2, cy = y + h / 2;
  if (kind === 'wheel') {
    // Konark: the great stone wheel, its spokes and rim.
    const r = Math.min(w, h) * 0.42;
    const spokes = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="${ink}" stroke-width="${i % 2 ? 4 : 9}"/>`;
    }).join('');
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ink}" stroke-width="16"/><circle cx="${cx}" cy="${cy}" r="${r * 0.82}" fill="none" stroke="${ink}" stroke-width="5"/>${spokes}<circle cx="${cx}" cy="${cy}" r="${r * 0.14}" fill="${ink}"/>`;
  }
  if (kind === 'caves') {
    // Ellora: a hill of rock with arched cave doors and pillars.
    const arches = Array.from({ length: 5 }, (_, i) => {
      const ax = x + w * (0.12 + i * 0.19), aw = w * 0.12;
      return `<path d="M${ax} ${y + h * 0.92} V${y + h * 0.6} A${aw / 2} ${aw / 2} 0 0 1 ${ax + aw} ${y + h * 0.6} V${y + h * 0.92} Z" fill="${ink}" opacity="0.85"/>`;
    }).join('');
    return `<path d="M${x} ${y + h * 0.92} Q${x + w * 0.15} ${y + h * 0.2} ${cx} ${y + h * 0.15} Q${x + w * 0.85} ${y + h * 0.2} ${x + w} ${y + h * 0.92} Z" fill="none" stroke="${ink}" stroke-width="8"/>${arches}<line x1="${x}" y1="${y + h * 0.92}" x2="${x + w}" y2="${y + h * 0.92}" stroke="${ink}" stroke-width="8"/>`;
  }
  if (kind === 'chariot') {
    // Hampi: the stone chariot, a tall temple on two wheels.
    const r = h * 0.17;
    return `<rect x="${x + w * 0.2}" y="${y + h * 0.45}" width="${w * 0.6}" height="${h * 0.3}" fill="none" stroke="${ink}" stroke-width="8"/>
      <path d="M${x + w * 0.28} ${y + h * 0.45} L${cx} ${y + h * 0.08} L${x + w * 0.72} ${y + h * 0.45}" fill="none" stroke="${ink}" stroke-width="8"/>
      <path d="M${x + w * 0.35} ${y + h * 0.45} L${cx} ${y + h * 0.2} L${x + w * 0.65} ${y + h * 0.45}" fill="none" stroke="${ink}" stroke-width="5"/>
      <circle cx="${x + w * 0.32}" cy="${y + h * 0.8}" r="${r}" fill="none" stroke="${ink}" stroke-width="8"/><circle cx="${x + w * 0.68}" cy="${y + h * 0.8}" r="${r}" fill="none" stroke="${ink}" stroke-width="8"/>
      <circle cx="${x + w * 0.32}" cy="${y + h * 0.8}" r="${r * 0.25}" fill="${ink}"/><circle cx="${x + w * 0.68}" cy="${y + h * 0.8}" r="${r * 0.25}" fill="${ink}"/>`;
  }
  // Rani ki Vav: the stepwell, rows of steps going down between pillars.
  const rows = Array.from({ length: 6 }, (_, i) => {
    const t = i / 6, inset = w * 0.08 * i;
    return `<rect x="${x + inset}" y="${y + h * (0.12 + t * 0.78)}" width="${w - inset * 2}" height="${h * 0.1}" fill="none" stroke="${ink}" stroke-width="5"/>`;
  }).join('');
  const pillars = Array.from({ length: 7 }, (_, i) => `<line x1="${x + w * (0.08 + i * 0.14)}" y1="${y + h * 0.12}" x2="${x + w * (0.08 + i * 0.14)}" y2="${y + h * 0.4}" stroke="${ink}" stroke-width="6"/>`).join('');
  return rows + pillars;
}

/** An Ashoka wheel: 24 spokes. */
function chakra(cx, cy, r, ink) {
  const spokes = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r}" y2="${cy + Math.sin(a) * r}" stroke="${ink}" stroke-width="4"/>`;
  }).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ink}" stroke-width="8"/>${spokes}<circle cx="${cx}" cy="${cy}" r="${r * 0.15}" fill="${ink}"/>`;
}

/** Fine wavy lines over the paper, as a note's background print has. */
function waves(W, H, ink) {
  const lines = [];
  for (let i = 0; i < 26; i += 1) {
    const y = (i / 26) * H;
    lines.push(`<path d="M0 ${y} Q${W * 0.25} ${y - 14} ${W * 0.5} ${y} T${W} ${y}" stroke="${ink}" stroke-width="1.6" fill="none" opacity="0.22"/>`);
  }
  return lines.join('');
}

async function notePicture(note) {
  // Two faces side by side: the front on the left half, the back on the right.
  const H = 512, W = Math.round((H * note.w) / note.h);
  const rupee = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="${RUPEE}" stroke="${note.ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>`;
  const face = (ox, front) => `
    <g transform="translate(${ox} 0)">
      <rect width="${W}" height="${H}" fill="${note.paper}"/>
      ${waves(W, H, note.ink)}
      <rect x="10" y="10" width="${W - 20}" height="${H - 20}" fill="none" stroke="${note.ink}" stroke-width="4" opacity="0.6"/>
      ${front ? `
        <text x="34" y="96" font-family="${FONT}" font-weight="800" font-size="74" fill="${note.ink}">${note.value}</text>
        <text x="${W - 34}" y="${H - 34}" text-anchor="end" font-family="${FONT}" font-weight="800" font-size="74" fill="${note.ink}">${note.value}</text>
        <circle cx="${W * 0.66}" cy="${H * 0.5}" r="${H * 0.3}" fill="#ffffff" opacity="0.35"/>
        ${chakra(W * 0.66, H * 0.5, H * 0.22, note.ink)}
        ${rupee(W * 0.12, H * 0.33, 1.6)}
        <text x="${W * 0.3}" y="${H * 0.56}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="150" fill="${note.ink}">${note.value}</text>
        <text x="${W * 0.3}" y="${H * 0.76}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="54" fill="${note.ink}">${note.words}</text>
        <text x="${W * 0.9}" y="${H * 0.2}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="58" fill="${note.ink}">${note.hindi}</text>`
      : `
        ${place(note.place, W * 0.3, H * 0.14, W * 0.62, H * 0.62, note.ink)}
        <text x="${W * 0.14}" y="${H * 0.5}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="120" fill="${note.ink}">${note.value}</text>
        ${rupee(W * 0.08, H * 0.62, 1.2)}
        <text x="${W * 0.61}" y="${H * 0.9}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="44" fill="${note.ink}">${note.words}</text>`}
    </g>`;
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H}">${face(0, true)}${face(W, false)}</svg>`);
}

async function record(id, height, note) {
  const meta = {
    id,
    source: 'Made for this project — tools/build/rupees.js',
    licence: 'CC0',
    url: '',
    targetHeight: height,
    yaw: 0,
    smoothAngle: 30,
    note,
  };
  await fs.writeFile(path.join(RAW_DIR, `${id}.meta.json`), `${JSON.stringify(meta, null, 2)}\n`);
}

for (const coin of COINS) {
  const R = coin.mm / 2000;
  // A coin is about a fourteenth as thick as it is wide; a touch thicker here, so its edge shows when it rolls.
  const T = (coin.mm / 1000) * 0.085;
  const { map, normal } = await coinPictures(coin);
  const faces = new Part({ name: `${coin.id}-face`, metal: 0.85, rough: 0.32, map, normal });
  faces.tube('z', [0, R, 0], R, T, { segments: 64, side: [0, 0, 0, 0], end: [0, 0, 1, 1] });
  // The milled edge: its own plain metal, so the face picture is not smeared round it.
  const edge = new Part({ name: `${coin.id}-edge`, metal: 0.85, rough: 0.45, color: linear(METAL[coin.ring].base) });
  edge.tube('z', [0, R, 0], R * 1.001, T * 0.98, { segments: 64, ends: false });
  // Keep only the faces' ends from the first tube: its side is covered by the edge.
  const file = path.join(RAW_DIR, `${coin.id}.glb`);
  await write(file, [faces, edge]);
  await record(coin.id, coin.mm / 1000, `A ₹${coin.value} coin as it is today (${coin.mm} mm), drawn by tools/build/rupees.js: no free model shows Indian money.`);
  console.log(path.relative(ROOT, file));
}

for (const note of NOTES) {
  const w = note.w / 1000, h = note.h / 1000, t = 0.0006;
  const map = await notePicture(note);
  const paper = new Part({ name: `${note.id}-paper`, rough: 0.9, map });
  paper.box([0, h / 2, 0], [w, h, t], {
    front: [0, 0, 0.5, 1], back: [0.5, 0, 1, 1],
    left: [0.001, 0.5, 0.002, 0.51], right: [0.001, 0.5, 0.002, 0.51], top: [0.001, 0.02, 0.4, 0.03], bottom: [0.001, 0.02, 0.4, 0.03],
  });
  const file = path.join(RAW_DIR, `${note.id}.glb`);
  await write(file, [paper]);
  await record(note.id, h, `A ₹${note.value} note in its real size (${note.w} × ${note.h} mm) and colour, drawn by tools/build/rupees.js: no free model shows Indian money. No bank's name or signature: a picture of money for a child.`);
  console.log(path.relative(ROOT, file));
}
