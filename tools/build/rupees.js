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
 * - The notes are the size of today's notes, and each carries a photograph
 *   of the back of the real note, the side with the picture: ₹10 chocolate
 *   brown with Konark's wheel, ₹20 green-yellow with Ellora, ₹50 bright blue
 *   with Hampi's stone chariot, ₹100 lavender with the stepwell Rani ki Vav.
 *   The photographs are in tools/build/rupees/. Take one away and that note
 *   is drawn instead, after the same side, with no bank's name on it. The
 *   same side is on both faces.
 *
 * Every model stands upright facing +z, its base on y = 0, in metres.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { Part, bumps, linear, picture, write } from '../lib/makemesh.js';
import { RAW_DIR, ROOT } from '../lib/paths.js';

const FONT = 'Helvetica Neue, Helvetica, Arial, sans-serif';
const HINDI = 'Kohinoor Devanagari, Devanagari MT, sans-serif';

/** The metals: colour, and how shiny. */
const METAL = {
  steel: { base: '#8f98a1', light: '#e9edf1', dark: '#4f5861' },
  brass: { base: '#c99a35', light: '#f6dc86', dark: '#7d5a17' },
};

const COINS = [
  { id: 'realcoin1', value: '1', mm: 20, centre: 'steel', ring: 'steel' },
  { id: 'realcoin2', value: '2', mm: 23, centre: 'steel', ring: 'steel' },
  { id: 'realcoin5', value: '5', mm: 25, centre: 'brass', ring: 'brass' },
  { id: 'realcoin10', value: '10', mm: 27, centre: 'steel', ring: 'brass' },
];

/**
 * `body` is the note's colour, `pale` the light of it and `ink` the dark; `num`
 * is the near-black the big numbers are printed in, and `stone` the light of
 * the carving in the picture.
 */
const NOTES = [
  { id: 'realnote10', value: '10', hindi: '१०', words: 'दस रुपये', english: 'TEN RUPEES', year: '2018', w: 123, h: 63, body: '#a9825a', pale: '#e6d6c0', ink: '#573718', num: '#33241a', stone: '#d9c3a3', place: 'wheel', label: 'सूर्य मंदिर, कोणार्क · SUN TEMPLE, KONARK' },
  { id: 'realnote20', value: '20', hindi: '२०', words: 'बीस रुपये', english: 'TWENTY RUPEES', year: '2019', w: 129, h: 63, body: '#b5d048', pale: '#e6efb9', ink: '#45561a', num: '#2f3320', stone: '#d5d6a6', place: 'caves', label: 'एलोरा की गुफाएँ · ELLORA CAVES' },
  { id: 'realnote50', value: '50', hindi: '५०', words: 'पचास रुपये', english: 'FIFTY RUPEES', year: '2018', w: 135, h: 66, body: '#72c9d2', pale: '#cfeef0', ink: '#17656f', num: '#2c4046', stone: '#bfe3df', place: 'chariot', label: 'हम्पी · HAMPI' },
  { id: 'realnote100', value: '100', hindi: '१००', words: 'एक सौ रुपये', english: 'ONE HUNDRED RUPEES', year: '2018', w: 142, h: 66, body: '#a391de', pale: '#ddd5f5', ink: '#46358f', num: '#33295f', stone: '#e3d0bb', place: 'stepwell', label: 'रानी की वाव · RANI KI VAV' },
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
  // The sign is small and stands clear over the number: any nearer, its long tail and the number read as one strange shape.
  // On the ₹10 both stand inside the silver middle, so there it starts lower and the number stands a little lower too.
  const two = coin.value.length > 1;
  const rupee = S * 0.0014, sign = S * (two ? 0.185 : 0.127), foot = two ? S * 0.02 : 0;
  return `
    <circle cx="${c}" cy="${c}" r="${S * 0.492}" fill="none" stroke="${fill}" stroke-width="${S * 0.022}"/>
    ${beads.join('')}
    <defs><path id="edge" d="M ${c - S * 0.37} ${c} A ${S * 0.37} ${S * 0.37} 0 0 1 ${c + S * 0.37} ${c}"/></defs>
    <text font-family="${HINDI}" font-weight="700" font-size="${S * 0.075}" fill="${fill}"><textPath href="#edge" startOffset="18%" text-anchor="middle">भारत</textPath></text>
    <text font-family="${FONT}" font-weight="700" font-size="${S * 0.07}" letter-spacing="${S * 0.006}" fill="${fill}"><textPath href="#edge" startOffset="82%" text-anchor="middle">INDIA</textPath></text>
    <g transform="translate(${c - 30 * rupee} ${sign}) scale(${rupee})"><path d="${RUPEE}" stroke="${fill}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" fill="none"/></g>
    <text x="${c}" y="${c + big * 0.3 + foot}" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${big}" fill="${fill}">${coin.value}</text>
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
    <g transform="translate(7 9)" opacity="0.9">${coinDesign(coin, METAL[coin.centre].dark)}</g>
    <g>${coinDesign(coin, raised)}</g>
  </svg>`;
  const height = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">
    <rect width="${S}" height="${S}" fill="#5a5a5a"/>
    ${ringR ? `<circle cx="${c}" cy="${c}" r="${ringR}" fill="none" stroke="#2a2a2a" stroke-width="6"/>` : ''}
    ${coinDesign(coin, '#ffffff')}
  </svg>`;
  return { map: await picture(colour), normal: await bumps(height, 5) };
}

/** One colour part of the way to another. */
function mix(a, b, k) {
  const of = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const [p, q] = [of(a), of(b)];
  return `#${p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

/**
 * The place a note shows, drawn in the note's own colours in the box `w` by
 * `h` at (x, y): dark for the shadows, the note's colour for the stone, and
 * the light of the stone where the sun is on it.
 */
function place(kind, x, y, w, h, note) {
  const { ink, body, pale, stone } = note;
  const mid = mix(ink, body, 0.55);
  const X = (u) => x + u * w, Y = (v) => y + v * h;
  const box = (u, v, a, b, fill, more = '') => `<rect x="${X(u)}" y="${Y(v)}" width="${a * w}" height="${b * h}" fill="${fill}" ${more}/>`;
  const poly = (points, fill, more = '') => `<polygon points="${points.map(([u, v]) => `${X(u)},${Y(v)}`).join(' ')}" fill="${fill}" ${more}/>`;
  const line = (u0, v0, u1, v1, stroke, wide, more = '') => `<line x1="${X(u0)}" y1="${Y(v0)}" x2="${X(u1)}" y2="${Y(v1)}" stroke="${stroke}" stroke-width="${wide}" ${more}/>`;
  const edge = `stroke="${ink}" stroke-width="2"`;
  const out = [];

  if (kind === 'wheel') {
    // Konark: the great stone wheel on the carved wall of the sun temple.
    out.push(box(0, 0, 1, 1, mix(ink, body, 0.25)));
    for (let r = 0; r < 5; r += 1) for (let c = 0; c < 7; c += 1) out.push(box(c / 7 + 0.008, r / 5 + 0.012, 1 / 7 - 0.016, 1 / 5 - 0.024, 'none', `stroke="${mid}" stroke-width="2" opacity="0.8"`), box(c / 7 + 0.03, r / 5 + 0.05, 1 / 7 - 0.06, 1 / 5 - 0.1, mid, 'opacity="0.35"'));
    const cx = X(0.55), cy = Y(0.5), r = h * 0.46;
    out.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${mid}" stroke="${stone}" stroke-width="3"/>`);
    out.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.86}" fill="${mix(ink, body, 0.18)}" stroke="${stone}" stroke-width="2.5"/>`);
    for (let i = 0; i < 32; i += 1) { const a = (i / 32) * Math.PI * 2; out.push(`<circle cx="${cx + Math.cos(a) * r * 0.93}" cy="${cy + Math.sin(a) * r * 0.93}" r="${r * 0.028}" fill="${stone}"/>`); }
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const at = (far, side = 0) => `${cx + c * r * far - s * r * side},${cy + s * r * far + c * r * side}`;
      if (i % 2) out.push(`<line x1="${cx + c * r * 0.2}" y1="${cy + s * r * 0.2}" x2="${cx + c * r * 0.86}" y2="${cy + s * r * 0.86}" stroke="${stone}" stroke-width="3.5"/>`);
      else out.push(`<polygon points="${at(0.2)} ${at(0.5, 0.075)} ${at(0.86)} ${at(0.5, -0.075)}" fill="${body}" stroke="${stone}" stroke-width="2"/>`, `<circle cx="${cx + c * r * 0.5}" cy="${cy + s * r * 0.5}" r="${r * 0.055}" fill="${stone}" stroke="${ink}" stroke-width="1.5"/>`);
    }
    out.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.22}" fill="${body}" stroke="${stone}" stroke-width="3"/>`, `<circle cx="${cx}" cy="${cy}" r="${r * 0.13}" fill="${mix(ink, body, 0.2)}" stroke="${stone}" stroke-width="2"/>`, `<circle cx="${cx}" cy="${cy}" r="${r * 0.05}" fill="${stone}"/>`);
    return out.join('');
  }

  if (kind === 'caves') {
    // Ellora: the tall pillar in the court of the Kailash temple, the temple cut from the rock behind it.
    out.push(box(0, 0, 1, 1, pale));
    out.push(box(0, 0.84, 1, 0.16, mix(body, ink, 0.25)));
    // The rock and its caves, on the left.
    out.push(poly([[0, 0.58], [0.05, 0.5], [0.13, 0.54], [0.2, 0.45], [0.29, 0.5], [0.37, 0.56], [0.37, 0.86], [0, 0.86]], mid, edge));
    for (const [u, a] of [[0.04, 0.05], [0.13, 0.06], [0.24, 0.07]]) out.push(box(u, 0.64, a, 0.2, ink), box(u + a / 2 - 0.006, 0.64, 0.012, 0.2, stone));
    out.push(line(0, 0.61, 0.37, 0.61, ink, 2));
    // The temple, on the right: two floors, a flat roof.
    out.push(poly([[0.52, 0.32], [0.78, 0.2], [0.99, 0.3], [0.99, 0.86], [0.52, 0.86]], mid, edge));
    out.push(poly([[0.5, 0.33], [0.78, 0.2], [1, 0.31], [1, 0.36], [0.78, 0.26], [0.5, 0.38]], ink));
    out.push(box(0.55, 0.4, 0.42, 0.15, mix(ink, body, 0.35)));
    for (let i = 0; i < 5; i += 1) out.push(box(0.565 + i * 0.083, 0.42, 0.045, 0.12, ink), box(0.56 + i * 0.083, 0.4, 0.012, 0.15, stone));
    out.push(box(0.53, 0.56, 0.46, 0.03, ink));
    for (let i = 0; i < 6; i += 1) out.push(box(0.555 + i * 0.075, 0.6, 0.03, 0.26, stone, `stroke="${ink}" stroke-width="1.5"`));
    out.push(box(0.7, 0.62, 0.1, 0.24, ink));
    // The pillar.
    out.push(box(0.36, 0.79, 0.19, 0.07, ink), box(0.385, 0.73, 0.14, 0.06, mid, edge), box(0.41, 0.2, 0.09, 0.53, stone, edge));
    for (let i = 1; i < 9; i += 1) out.push(line(0.41, 0.2 + i * 0.058, 0.5, 0.2 + i * 0.058, ink, i % 3 ? 1.5 : 3));
    out.push(box(0.455, 0.2, 0.045, 0.53, ink, 'opacity="0.22"'));
    out.push(box(0.385, 0.13, 0.14, 0.07, mid, edge), box(0.4, 0.085, 0.11, 0.045, ink), box(0.42, 0.05, 0.07, 0.035, mid, edge));
    return out.join('');
  }

  if (kind === 'chariot') {
    // Hampi: the stone chariot, a small temple on wheels, a pillared hall behind it.
    out.push(box(0, 0, 1, 1, pale));
    out.push(`<path d="M${X(0.58)} ${Y(0.74)} L${X(0.58)} ${Y(0.56)} Q${X(0.72)} ${Y(0.36)} ${X(0.86)} ${Y(0.42)} T${X(1)} ${Y(0.4)} L${X(1)} ${Y(0.74)} Z" fill="${mix(body, ink, 0.2)}"/>`);
    out.push(box(0.72, 0.56, 0.28, 0.04, ink), box(0.73, 0.6, 0.27, 0.14, mid));
    for (let i = 0; i < 6; i += 1) out.push(box(0.745 + i * 0.045, 0.6, 0.02, 0.14, ink));
    out.push(box(0, 0.62, 0.19, 0.12, mix(body, ink, 0.3)), line(0, 0.62, 0.19, 0.62, ink, 2));
    out.push(box(0, 0.74, 1, 0.26, mix(body, ink, 0.4)), box(0, 0.9, 1, 0.1, ink, 'opacity="0.5"'));
    // The chariot: its floor on wheels, its walls and pillars, and its roof in steps.
    out.push(box(0.19, 0.66, 0.5, 0.045, ink), box(0.22, 0.705, 0.44, 0.075, mid, edge));
    for (const u of [0.31, 0.5]) {
      const cx = X(u), cy = Y(0.8), r = h * 0.125;
      out.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${stone}" stroke="${ink}" stroke-width="5"/>`, `<circle cx="${cx}" cy="${cy}" r="${r * 0.62}" fill="${mid}" stroke="${ink}" stroke-width="2.5"/>`);
      for (let i = 0; i < 8; i += 1) { const a = (i / 8) * Math.PI * 2; out.push(`<line x1="${cx}" y1="${cy}" x2="${cx + Math.cos(a) * r * 0.9}" y2="${cy + Math.sin(a) * r * 0.9}" stroke="${ink}" stroke-width="2.5"/>`); }
      out.push(`<circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="${ink}"/>`);
    }
    out.push(box(0.24, 0.43, 0.4, 0.23, mid, edge));
    for (let i = 0; i < 7; i += 1) out.push(box(0.25 + i * 0.062, 0.44, 0.022, 0.22, stone, `stroke="${ink}" stroke-width="1"`));
    out.push(box(0.395, 0.48, 0.09, 0.18, ink));
    out.push(box(0.2, 0.385, 0.48, 0.05, ink), box(0.24, 0.325, 0.4, 0.06, mid, edge));
    for (let i = 0; i < 9; i += 1) out.push(box(0.25 + i * 0.043, 0.335, 0.02, 0.04, stone));
    out.push(box(0.22, 0.295, 0.44, 0.032, ink), box(0.28, 0.245, 0.32, 0.05, mid, edge), box(0.26, 0.222, 0.36, 0.026, ink));
    out.push(`<rect x="${X(0.655)}" y="${Y(0.69)}" width="${w * 0.055}" height="${h * 0.1}" rx="${w * 0.015}" fill="${ink}" opacity="0.85"/>`);
    return out.join('');
  }

  // Rani ki Vav: looking down the stepwell, floor on floor of pillars between its carved walls.
  out.push(box(0, 0, 1, 1, mix(ink, body, 0.5)));
  out.push(poly([[0.2, 0], [0.8, 0], [0.71, 0.25], [0.29, 0.25]], pale));
  for (const side of [0, 1]) {
    const U = (u) => (side ? 1 - u : u);
    out.push(poly([[U(0), 0], [U(0.2), 0], [U(0.29), 0.25], [U(0.29), 0.86], [U(0), 1]], mix(ink, body, 0.62), edge));
    for (let k = 1; k < 7; k += 1) out.push(line(U(0), k / 7, U(0.29), 0.25 + (k / 7) * 0.61, ink, k % 2 ? 2.5 : 1.2));
    for (let k = 0; k < 7; k += 1) for (let j = 1; j < 6; j += 1) {
      const u = (j / 6) * 0.29, top = (k / 7) * (1 - u / 0.29) + (0.25 + (k / 7) * 0.61) * (u / 0.29);
      const low = ((k + 1) / 7) * (1 - u / 0.29) + (0.25 + ((k + 1) / 7) * 0.61) * (u / 0.29);
      out.push(line(U(u), top + 0.012, U(u), low - 0.012, k % 2 ? stone : ink, 2, 'opacity="0.75"'));
    }
  }
  out.push(box(0.29, 0.25, 0.42, 0.05, mix(ink, body, 0.35), edge));
  for (let t = 0; t < 3; t += 1) {
    const v = 0.3 + t * 0.185, a = 0.29 - t * 0.035, across = 1 - a * 2, n = 6 + t;
    out.push(box(a, v, across, 0.165, mix(ink, body, 0.15)), box(a - 0.01, v, across + 0.02, 0.03, stone, edge), box(a - 0.01, v + 0.15, across + 0.02, 0.025, mix(ink, body, 0.4), edge));
    for (let i = 0; i <= n; i += 1) out.push(box(a + (across - 0.022) * (i / n), v + 0.03, 0.022, 0.12, stone, `stroke="${ink}" stroke-width="1.2"`));
  }
  out.push(box(0.47, 0.345, 0.06, 0.105, pale, edge), box(0.487, 0.37, 0.026, 0.08, ink));
  for (let k = 0; k < 4; k += 1) out.push(line(0.1 - k * 0.03, 0.88 + k * 0.035, 0.9 + k * 0.03, 0.88 + k * 0.035, ink, 2.5), box(0.1 - k * 0.03, 0.88 + k * 0.035, 0.8 + k * 0.06, 0.035, stone, 'opacity="0.35"'));
  return out.join('');
}

/** The spectacles of the clean-India sign, the two words in its glasses, at (x, y), `s` high. */
function spectacles(x, y, s, ink) {
  const rx = s * 0.72, ry = s * 0.5, gap = s * 0.2;
  const left = x + rx, right = x + rx * 3 + gap;
  return `<g fill="none" stroke="${ink}" stroke-width="${s * 0.07}" stroke-linecap="round">
    <ellipse cx="${left}" cy="${y}" rx="${rx}" ry="${ry}"/><ellipse cx="${right}" cy="${y}" rx="${rx}" ry="${ry}"/>
    <path d="M${left + rx} ${y - ry * 0.2} Q${(left + right) / 2} ${y - ry * 0.9} ${right - rx} ${y - ry * 0.2}"/>
    <path d="M${right + rx} ${y - ry * 0.1} C${right + rx * 1.6} ${y - ry * 1.6} ${right + rx * 2.6} ${y - ry * 1.7} ${right + rx * 3.1} ${y - ry * 1.1}"/>
    <path d="M${x} ${y - ry * 0.1} C${x - rx * 0.1} ${y - ry * 1.3} ${x + rx * 1.4} ${y - ry * 1.9} ${left + rx * 1.3} ${y - ry * 1.5}"/></g>
    <text x="${left}" y="${y + s * 0.17}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${s * 0.5}" fill="${ink}">स्वच्छ</text>
    <text x="${right}" y="${y + s * 0.17}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${s * 0.5}" fill="${ink}">भारत</text>`;
}

/**
 * One face of a note, `W` by `H`: drawn after the back of the real note.
 * The left third is white paper with the number; the rest is the note's
 * colour, with the picture of its place in a frame.
 */
function noteFace(note, W, H) {
  const { body, pale, ink, num } = note;
  const PAPER = '#f4f1e6';
  const rupee = (x, top, tall, stroke, wide = 10, fill = 'none') => `<g transform="translate(${x} ${top}) scale(${tall / 90})"><path d="${RUPEE}" stroke="${stroke}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}"/></g>`;
  /** The number with its rupee sign, its top-left at (x, top), the figures `tall` high. */
  const amount = (x, top, tall, fill, figures = note.value, font = FONT) =>
    `${rupee(x, top + tall * 0.04, tall * 0.96, fill, 12)}<text x="${x + tall * 0.74}" y="${top + tall}" font-family="${font}" font-weight="800" font-size="${tall * 1.38}" fill="${fill}">${figures}</text>`;
  const out = [];
  out.push(`<rect width="${W}" height="${H}" fill="${PAPER}"/>`);

  // The corners: a patch of the note's colour in each, cut across.
  const corner = (flipX, flipY) => `<g transform="translate(${flipX ? W : 0} ${flipY ? H : 0}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1})"><polygon points="0,0 ${W * 0.095},0 ${W * 0.07},${H * 0.1} ${W * 0.04},${H * 0.17} 0,${H * 0.2}" fill="${body}"/>${Array.from({ length: 7 }, (_, i) => `<line x1="${W * 0.012 * i}" y1="0" x2="0" y2="${H * 0.028 * i}" stroke="${pale}" stroke-width="2.5"/>`).join('')}</g>`;
  out.push(corner(0, 0), corner(1, 0), corner(0, 1), corner(1, 1));

  // Up the left edge: the year, and the words in Hindi.
  out.push(`<rect x="${W * 0.045}" y="${H * 0.14}" width="${W * 0.068}" height="${H * 0.72}" fill="${mix(body, pale, 0.45)}"/>`);
  out.push(`<text x="${W * 0.079}" y="${H * 0.235}" text-anchor="middle" font-family="${FONT}" font-weight="700" font-size="${H * 0.042}" fill="${ink}">${note.year}</text>`);
  out.push(`<text transform="translate(${W * 0.097} ${H * 0.56}) rotate(-90)" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${H * 0.088}" fill="${ink}">${note.words}</text>`);

  // The coloured part.
  const L = W * 0.335, R = W * 0.985, T = H * 0.065, B = H * 0.95;
  out.push(`<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}" fill="${body}"/>`);
  out.push(`<rect x="${L}" y="${T}" width="${R - L}" height="${H * 0.14}" fill="${pale}" opacity="0.35"/>`);
  // Fine lines over it, as a note's print has.
  for (let i = 0; i < 30; i += 1) { const v = T + ((B - T) * i) / 30; out.push(`<path d="M${L} ${v} Q${L + (R - L) * 0.25} ${v - 9} ${L + (R - L) * 0.5} ${v} T${R} ${v}" stroke="${ink}" stroke-width="1.2" fill="none" opacity="0.16"/>`); }

  // The right edge: rings, a scatter of small circles, and the number on its side.
  const ring = { x: R, y: H * 0.52 };
  out.push(`<clipPath id="in"><rect x="${W * 0.895}" y="${T}" width="${R - W * 0.895}" height="${B - T}"/></clipPath><g clip-path="url(#in)">${Array.from({ length: 9 }, (_, i) => `<circle cx="${ring.x}" cy="${ring.y}" r="${H * (0.05 + i * 0.03)}" fill="none" stroke="${i % 2 ? pale : ink}" stroke-width="2.2" opacity="0.6"/>`).join('')}</g>`);
  for (const [u, v, r] of [[0.905, 0.25, 0.012], [0.925, 0.215, 0.015], [0.948, 0.24, 0.011], [0.915, 0.3, 0.01], [0.94, 0.29, 0.014], [0.962, 0.2, 0.01], [0.965, 0.285, 0.009]]) out.push(`<circle cx="${W * u}" cy="${H * v}" r="${H * r}" fill="none" stroke="${pale}" stroke-width="2.5"/>`);
  out.push(`<text transform="translate(${W * 0.955} ${H * 0.52}) rotate(-90)" text-anchor="middle" font-family="${FONT}" font-weight="800" font-size="${H * 0.062}" fill="${pale}">${note.value}</text>`);
  for (let i = 0; i < 4; i += 1) out.push(`<rect x="${W * 0.93}" y="${H * (0.74 + i * 0.022)}" width="${W * 0.032}" height="${H * 0.011}" fill="${PAPER}"/>`);

  // Along the top: the country, the words in English, and the number in Hindi figures. ("One hundred rupees" leaves room for the country in Hindi only.)
  out.push(`<text x="${W * 0.35}" y="${H * 0.158}" font-family="${FONT}" font-weight="800" font-size="${H * 0.062}" fill="${num}"><tspan font-family="${HINDI}">भारत</tspan>${note.english.length > 14 ? '' : ' · INDIA'}</text>`);
  out.push(`<text x="${W * 0.815}" y="${H * 0.158}" text-anchor="end" font-family="${FONT}" font-weight="800" font-size="${H * 0.062}" fill="${num}">${note.english}</text>`);
  out.push(rupee(W * 0.832, H * 0.085, H * 0.088, ink, 9));
  out.push(`<text x="${W * 0.832 + H * 0.068}" y="${H * 0.176}" font-family="${HINDI}" font-weight="700" font-size="${H * 0.125}" fill="${pale}" stroke="${ink}" stroke-width="2.4" paint-order="stroke">${note.hindi}</text>`);

  // The panel of the languages: lines of small writing.
  const P = { x: W * 0.347, y: H * 0.225, w: W * 0.088, h: H * 0.6 };
  out.push(`<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" fill="${mix(pale, PAPER, 0.4)}" stroke="${ink}" stroke-width="2.5"/>`);
  for (let i = 0; i < 15; i += 1) {
    const v = P.y + P.h * (0.06 + i * 0.062), long = P.w * (0.5 + ((i * 37) % 30) / 100), from = P.x + (P.w - long) / 2;
    const bumps = Array.from({ length: 6 }, (_, k) => `${from + (long * (k + 1)) / 6} ${v + (k % 2 ? -1 : 1) * H * 0.008}`).join(' L');
    out.push(`<path d="M${from} ${v} L${bumps}" stroke="${ink}" stroke-width="${H * 0.008}" fill="none" stroke-linejoin="round" opacity="0.85"/>`);
  }

  // The picture of the place, in its frame, and its name under it.
  const F = { x: W * 0.445, y: H * 0.215, w: W * 0.44, h: H * 0.575 };
  out.push(`<clipPath id="frame"><rect x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}"/></clipPath><g clip-path="url(#frame)">${place(note.place, F.x, F.y, F.w, F.h, note)}</g>`);
  out.push(`<rect x="${F.x}" y="${F.y}" width="${F.w}" height="${F.h}" fill="none" stroke="${ink}" stroke-width="3"/>`);
  out.push(`<text x="${F.x + F.w / 2}" y="${H * 0.832}" text-anchor="middle" font-family="${HINDI}, ${FONT}" font-weight="700" font-size="${H * 0.034}" fill="${num}">${note.label}</text>`);

  // Along the bottom: a carved band, and the number again.
  const band = { x: W * 0.347, y: H * 0.86, w: W * 0.478, h: H * 0.075 };
  out.push(`<rect x="${band.x}" y="${band.y}" width="${band.w}" height="${band.h}" fill="${ink}" opacity="0.9"/>`);
  for (let i = 0; i < 18; i += 1) {
    const cx = band.x + band.w * ((i + 0.5) / 18), cy = band.y + band.h / 2, r = band.h * 0.3;
    out.push(i % 2 ? `<circle cx="${cx}" cy="${cy}" r="${r * 0.75}" fill="none" stroke="${pale}" stroke-width="2.2"/>` : `<polygon points="${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}" fill="${pale}"/>`);
  }
  out.push(amount(W * 0.836, H * 0.845, H * 0.092, num));

  // On the white: the number, the spectacles, the words.
  out.push(amount(W * 0.125, H * 0.075, H * 0.1, num));
  out.push(spectacles(W * 0.135, H * 0.735, H * 0.085, num));
  out.push(`<text x="${W * 0.225}" y="${H * 0.85}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${H * 0.04}" fill="${num}">एक कदम स्वच्छता की ओर</text>`);
  out.push(`<text x="${W * 0.225}" y="${H * 0.93}" text-anchor="middle" font-family="${HINDI}" font-weight="700" font-size="${H * 0.066}" fill="${num}">${note.words}</text>`);

  // A thin line round the whole note.
  out.push(`<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" fill="none" stroke="${mix(ink, PAPER, 0.5)}" stroke-width="3"/>`);
  return out.join('\n');
}

/** Photographs of the backs of the real notes: note10.png, note20.png… A note with none is drawn. */
const PHOTOGRAPHS = path.join(ROOT, 'tools', 'build', 'rupees');

/**
 * The note's one picture, used on both faces: the photograph of the real
 * note where there is one, and the drawing above where there is not. One
 * face fills the whole picture: a picture is cut down to 1,024 across on its
 * way into the app, and two faces side by side would each be left with half
 * of that.
 */
async function notePicture(note) {
  const W = 1024, H = Math.round((W * note.h) / note.w);
  const photograph = path.join(PHOTOGRAPHS, `note${note.value}.png`);
  const there = await fs.access(photograph).then(() => true, () => false);
  if (there) {
    // The photographs are about half this size: made larger smoothly, then the print brought back up a little.
    const map = await sharp(photograph).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).sharpen({ sigma: 0.8 }).png().toBuffer();
    return { map, photographed: true };
  }
  return { map: await picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${noteFace(note, W, H)}</svg>`), photographed: false };
}

async function record(id, height, note, source = 'Made for this project — tools/build/rupees.js') {
  const meta = {
    id,
    source,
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
  // Not as shiny as a new coin: in the sun a mirror of a face is a white disc, and the number is lost.
  const faces = new Part({ name: `${coin.id}-face`, metal: 0.6, rough: 0.45, map, normal });
  faces.tube('z', [0, R, 0], R, T, { segments: 64, side: [0, 0, 0, 0], end: [0, 0, 1, 1] });
  // The milled edge: its own plain metal, so the face picture is not smeared round it.
  const edge = new Part({ name: `${coin.id}-edge`, metal: 0.6, rough: 0.5, color: linear(METAL[coin.ring].base) });
  edge.tube('z', [0, R, 0], R * 1.001, T * 0.98, { segments: 64, ends: false });
  // Keep only the faces' ends from the first tube: its side is covered by the edge.
  const file = path.join(RAW_DIR, `${coin.id}.glb`);
  await write(file, [faces, edge]);
  await record(coin.id, coin.mm / 1000, `A ₹${coin.value} coin as it is today (${coin.mm} mm), drawn by tools/build/rupees.js: no free model shows Indian money.`);
  console.log(path.relative(ROOT, file));
}

for (const note of NOTES) {
  const w = note.w / 1000, h = note.h / 1000, t = 0.0006;
  const { map, photographed } = await notePicture(note);
  const paper = new Part({ name: `${note.id}-paper`, rough: 0.9, map });
  paper.box([0, h / 2, 0], [w, h, t], {
    front: [0, 0, 1, 1], back: [0, 0, 1, 1],
    left: [0.2, 0.5, 0.21, 0.51], right: [0.2, 0.5, 0.21, 0.51], top: [0.15, 0.3, 0.3, 0.31], bottom: [0.15, 0.3, 0.3, 0.31],
  });
  const file = path.join(RAW_DIR, `${note.id}.glb`);
  await write(file, [paper]);
  if (photographed) {
    await record(
      note.id, h,
      `A ₹${note.value} note in its real size (${note.w} × ${note.h} mm). Both faces carry a photograph of the back of the real note, the side with the picture. The licence above is for the model made here: the photograph has no licence on record, and the design of a banknote is the Reserve Bank of India's. To be settled before this ships.`,
      'Model made for this project — tools/build/rupees.js. The picture on it is a photograph of the real note, given by the project owner on 2026-12-22 (tools/build/rupees/); where the photograph first came from is not known.',
    );
  } else {
    await record(note.id, h, `A ₹${note.value} note in its real size (${note.w} × ${note.h} mm) and colour, drawn by tools/build/rupees.js after the back of the real note: no free model shows Indian money. No bank's name or signature: a picture of money for a child.`);
  }
  console.log(path.relative(ROOT, file));
}
