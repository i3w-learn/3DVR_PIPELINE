#!/usr/bin/env node
/**
 * The printed paper of the shop of "Our money": what is on the boxes, tins and packets, the sack of rice, and the painted front of the counter. All on one sheet, so
 * that the shop stays one mesh of one material (app/src/builders/dukaan-dhatu.js, kind PRINT).
 *
 *   node tools/build/dukaan-labels.js     writes app/assets/textures/dukaan_chhapai.webp   (chhapai: printing)
 *
 * Own drawings from plain shapes. A picture tells what is inside, as on the shelves of every small shop; there is no word, no name and no mark of anybody.
 * Which part is what: CELL in app/src/builders/dukaan-ghar.js, in the same numbers.
 */
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const W = 2048, H = 1024, C = 256, TAU = Math.PI * 2, n1 = (v) => v.toFixed(1);
const dot = (x, y, r, c, more = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${c}" ${more}/>`, egg = (x, y, a, b, c, turn = 0, more = '') => `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(a)}" ry="${n1(b)}" fill="${c}" transform="rotate(${turn} ${n1(x)} ${n1(y)})" ${more}/>`, box = (x, y, w, h, c, r = 0, more = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}" fill="${c}" ${more}/>`, way = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`, line = (d, c, w, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** A leaf from (x, y), `l` long, `w` wide, turned by `a` degrees (0 is up). */
const leaf = (x, y, l, w, a, c, vein = null) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(a)})">${way(`M0 0 C ${-w} ${-l * 0.35} ${-w * 0.7} ${-l * 0.8} 0 ${-l} C ${w * 0.7} ${-l * 0.8} ${w} ${-l * 0.35} 0 0 Z`, c)}${vein ? line(`M0 ${-l * 0.08} L0 ${-l * 0.86}`, vein, Math.max(1.4, w * 0.09)) : ''}</g>`;
const flower = (x, y, r, many, c, mid, wide = 0.42) => Array.from({ length: many }, (_, i) => leaf(x, y, r, r * wide, (i / many) * 360, c)).join('') + dot(x, y, r * 0.24, mid);

/* ------------------------------------------------------------------ what is inside -- (each about 150 wide, round (0, 0)) */
const IN = {
  biscuit: () => { const one = (x, y, r) => Array.from({ length: 22 }, (_, i) => dot(x + Math.cos(i / 22 * TAU) * r, y + Math.sin(i / 22 * TAU) * r, r * 0.15, '#d99b4a')).join('') + dot(x, y, r, '#e0a656') + dot(x, y, r * 0.84, '#ecbd74') + Array.from({ length: 6 }, (_, i) => dot(x + Math.cos(i / 6 * TAU) * r * 0.48, y + Math.sin(i / 6 * TAU) * r * 0.48, r * 0.07, '#b97a35')).join('') + dot(x, y, r * 0.07, '#b97a35'); return one(-22, 14, 42) + one(28, -14, 42); },
  tea: () => leaf(0, 46, 88, 24, -46, '#4c8a3a', '#bcd58a') + leaf(0, 46, 88, 24, 46, '#5c9c42', '#cfe39a') + leaf(0, 42, 100, 13, 0, '#8cbf55', '#dcebb0') + line('M0 44 L0 64', '#5a7d34', 6),
  soap: () => flower(0, 0, 62, 8, '#f1a3b8', '#f4cf5a', 0.46) + flower(0, 0, 42, 8, '#e0708f', '#f4cf5a', 0.42) + [[52, -46, 11], [66, -20, 7], [-56, 46, 10], [-62, 22, 6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dff0f2" stroke="#8fc3cc" stroke-width="2.6"/>`).join(''),
  chilli: () => way('M-34 -42 C-8 -40 6 -6 -22 58 C-26 66 -34 62 -32 54 C-22 18 -40 -4 -50 -24 Z', '#cf2f24') + way('M20 -46 C52 -36 58 6 22 56 C16 64 8 58 12 50 C28 16 12 -8 4 -30 Z', '#dd4530') + line('M-42 -38 C-44 -54 -34 -60 -26 -62 M12 -42 C12 -56 22 -62 32 -62', '#4f8a3a', 8) + line('M-26 -26 C-12 -6 -14 16 -20 34 M30 -30 C40 -8 34 16 26 32', '#f0846a', 4),
  laddu: () => [[-30, 14], [30, 14], [0, -26]].map(([x, y]) => dot(x, y, 33, '#e08a24') + dot(x - 4, y - 5, 26, '#f0a63c') + [[-12, -8], [8, -14], [12, 6], [-6, 10], [0, -2]].map(([a, b]) => egg(x + a, y + b, 4.2, 2.8, '#fbd98a', a * 7)).join('')).join('') + way('M-74 44 L74 44 C66 64 40 68 0 68 C-40 68 -66 64 -74 44 Z', '#8fb7bd') + line('M-74 44 L74 44', '#5f8f98', 6),
  milk: () => way('M-34 -44 L34 -44 L26 60 L-26 60 Z', '#d6e7ea') + way('M-31 -22 L31 -22 L26 58 L-26 58 Z', '#ffffff') + line('M-34 -44 L34 -44 L26 60 L-26 60 Z', '#7fa9b5', 5) + egg(0, -22, 31, 6, '#f6f2e4') + way('M44 40 C60 18 70 6 62 -4 C54 -12 46 0 40 14 Z', '#f4cf5a'),
  diya: () => way('M-62 8 C-40 0 40 0 62 8 C56 44 30 58 0 58 C-30 58 -56 44 -62 8 Z', '#b9562f') + egg(0, 9, 56, 11, '#8a3a1e') + egg(0, 9, 46, 7, '#e7a53c') + way('M0 6 C-24 -14 -14 -38 0 -66 C14 -38 24 -14 0 6 Z', '#f2a02c') + way('M0 4 C-12 -10 -8 -24 0 -40 C8 -24 12 -10 0 4 Z', '#fde38a') + [[-34, 32], [0, 40], [34, 32]].map(([x, y]) => dot(x, y, 5, '#f3d9a0')).join(''),
  wheat: () => [-24, 0, 24].map((a) => `<g transform="rotate(${a} 0 66)">${line('M0 66 L0 -30', '#c08a2e', 4)}${Array.from({ length: 5 }, (_, i) => leaf(0, 16 - i * 15, 26, 7.5, -34, '#e0ac42') + leaf(0, 16 - i * 15, 26, 7.5, 34, '#d49a30')).join('')}${leaf(0, -54, 26, 7.5, 0, '#e8b84e')}</g>`).join(''),
  coconut: () => dot(-22, 4, 44, '#6b4428') + dot(-22, 4, 37, '#fbf7ea') + dot(-22, 4, 25, '#e6eef0') + dot(40, 14, 38, '#7b5233') + line('M22 -14 C30 -8 34 10 26 34 M44 -22 C54 -4 54 22 44 48', '#5c3a22', 3) + leaf(10, -20, 58, 13, 62, '#4c8a3a', '#a9cf80') + leaf(6, -22, 58, 13, -52, '#5c9c42', '#a9cf80'),
  mango: () => way('M-46 6 C-46 -38 0 -56 32 -34 C62 -14 54 36 18 52 C-16 64 -46 44 -46 6 Z', '#f0a52a') + way('M-34 0 C-32 -28 0 -42 22 -28 C2 -30 -20 -18 -24 14 Z', '#f9cf66') + way('M22 -36 C52 -22 56 18 30 42 C40 14 38 -14 22 -36 Z', '#e07a28') + line('M14 -42 L18 -58', '#6b4a24', 7) + leaf(18, -54, 50, 12, 72, '#4c8a3a', '#a9cf80'),
  sun: () => flower(0, 0, 64, 16, '#f2b431', '#6b3f1f', 0.24) + dot(0, 0, 25, '#7a4a22') + dot(0, 0, 18, '#5d3617') + Array.from({ length: 9 }, (_, i) => dot(Math.cos(i * 2.4) * 4.6 * Math.sqrt(i), Math.sin(i * 2.4) * 4.6 * Math.sqrt(i), 1.9, '#b98040')).join(''),
  peanut: () => [[-20, 8, -28], [26, -10, 36]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})">${way('M0 -52 C24 -52 26 -22 14 -4 C28 14 24 50 0 50 C-24 50 -28 14 -14 -4 C-26 -22 -24 -52 0 -52 Z', '#d6a463')}${line('M-9 -40 C-12 -24 -8 -14 -2 -4 C-12 14 -12 28 -8 40 M9 -40 C12 -24 8 -14 4 -4 C12 14 12 28 8 40', '#b27f42', 3)}</g>`).join(''),
};

/* ------------------------------------------------------------------ small patterns -- */
const PAT = {
  dots: (c) => { let s = ''; for (let y = 0; y < 13; y += 1) for (let x = 0; x < 13; x += 1) s += dot(x * 21 + (y % 2 ? 10.5 : 0), y * 21, 4.2, c); return s; },
  stripes: (c) => { let s = ''; for (let x = 0; x < 13; x += 1) s += box(x * 20 + 3, 0, 8, C, c); return s; },
  checks: (c) => { let s = ''; for (let i = 0; i < 11; i += 1) s += box(0, i * 24 + 4, C, 7, c, 0, 'opacity="0.55"') + box(i * 24 + 4, 0, 7, C, c, 0, 'opacity="0.55"'); return s; },
  buds: (c) => { let s = ''; for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) s += flower(x * 34 + (y % 2 ? 17 : 0) + 6, y * 34 + 8, 10, 5, c, '#fff1c9', 0.5); return s; },
  waves: (c) => { let s = ''; for (let y = 0; y < 14; y += 1) s += line(`M-10 ${y * 20} ${Array.from({ length: 15 }, (_, i) => `q 10 ${i % 2 ? 9 : -9} 20 0`).join(' ')}`, c, 4); return s; },
  leaves: (c) => { let s = ''; for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) s += leaf(x * 34 + (y % 2 ? 17 : 0) + 4, y * 34 + 12, 20, 6, (x + y) % 2 ? 38 : -38, c); return s; },
};
/** One box: its colour, its pattern, the plate with what is inside. Left of 0.16 and above 0.12 there is only pattern: the sides and the lid. */
const carton = (x, y, own, ink, pat, thing, plate, rim, round = true) => `<svg x="${x}" y="${y}" width="${C}" height="${C}" viewBox="0 0 ${C} ${C}">${box(0, 0, C, C, own)}${PAT[pat](ink)}${box(0, 226, C, 30, rim)}${box(0, 220, C, 5, '#f7ead0')}${round ? dot(128, 120, 88, rim) + dot(128, 120, 80, plate) : box(46, 34, 164, 172, rim, 26) + box(54, 42, 148, 156, plate, 20)}<g transform="translate(128 120) scale(0.92)">${IN[thing]()}</g>${box(1.5, 1.5, C - 3, C - 3, 'none', 3, 'stroke="#ffffff" stroke-opacity="0.35" stroke-width="3"')}</svg>`;
/** A strip that goes round a tin: the thing twice, between them pattern. */
const strip = (x, y, own, ink, pat, thing, plate, rim) => `<svg x="${x}" y="${y}" width="512" height="128" viewBox="0 0 512 128">${box(0, 0, 512, 128, own)}<svg x="0" y="0" width="256" height="256">${PAT[pat](ink)}</svg><svg x="256" y="0" width="256" height="256">${PAT[pat](ink)}</svg>${box(0, 0, 512, 11, rim)}${box(0, 117, 512, 11, rim)}${[128, 384].map((q) => egg(q, 64, 62, 49, rim) + egg(q, 64, 56, 44, plate) + `<g transform="translate(${q} 64) scale(0.5)">${IN[thing]()}</g>`).join('')}</svg>`;

/** The front of the counter: a lotus in a frame of leaves, as painters do it on lorries and shops; quiet colours. 512 x 512. */
function panel(x, y) {
  const S = 512, m = S / 2, own = '#c99d58', deep = '#8c3f28', cream = '#efdcae', green = '#4f7a5c', out = [box(0, 0, S, S, own)];
  out.push(box(16, 16, S - 32, S - 32, deep, 18), box(24, 24, S - 48, S - 48, '#d5ac68', 13)); for (let k = 0; k < 4; k += 1) { const g = []; for (let i = 0; i < 11; i += 1) { const u = 62 + i * 38.8; g.push(leaf(u, 56, 24, 7.5, i % 2 ? 62 : -62, green), leaf(u, 56, 17, 6, i % 2 ? -34 : 34, '#7f9c66'), i % 2 ? dot(u + 19, 50, 5, deep) : dot(u + 19, 60, 5, '#c8702f')); } out.push(`<g transform="rotate(${k * 90} ${m} ${m})">${line(`M52 56 ${Array.from({ length: 10 }, (_, i) => `q 19.4 ${i % 2 ? 12 : -12} 38.8 0`).join(' ')}`, green, 4)}${g.join('')}${flower(56, 56, 25, 8, cream, deep, 0.44)}</g>`); }
  out.push(box(88, 88, S - 176, S - 176, deep, 10), box(94, 94, S - 188, S - 188, '#d9b373', 8));
  const petals = (r, w, list, c, edge) => list.map((a) => leaf(m, m + 66, r, w, a, edge) + leaf(m, m + 62, r - 11, w - 5, a, c)).join(''); out.push(petals(138, 34, [-78, 78], '#e3b9a0', deep), petals(150, 36, [-52, 52], '#e9c7ad', deep), petals(160, 38, [-26, 26], '#efd3b8', deep), petals(170, 40, [0], '#f4e2c8', deep), way(`M${m - 118} ${m + 62} C${m - 70} ${m + 104} ${m + 70} ${m + 104} ${m + 118} ${m + 62} C${m + 60} ${m + 76} ${m - 60} ${m + 76} ${m - 118} ${m + 62} Z`, green)); for (const s of [-1, 1]) out.push(leaf(m + s * 88, m - 62, 42, 12, s * 34, green), leaf(m + s * 88, m - 62, 42, 12, s * -8, '#7f9c66'), dot(m + s * 88, m - 58, 7, deep), dot(m + s * 124, m - 118, 6, '#c8702f'));
  return `<svg x="${x}" y="${y}" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${out.join('')}</svg>`;
}
/** A packet that is closed by heat: two crimped ends. 256 x 256. */
const packet = (x, y, own, ink, pat, thing, plate) => `<svg x="${x}" y="${y}" width="${C}" height="${C}" viewBox="0 0 ${C} ${C}">${box(0, 0, C, C, own)}${PAT[pat](ink)}${way('M0 58 C70 26 186 26 256 58 L256 196 C186 228 70 228 0 196 Z', plate)}<g transform="translate(128 127) scale(1.0)">${IN[thing]()}</g>${[0, 236].map((q) => box(0, q, C, 20, '#e9e4d6') + Array.from({ length: 32 }, (_, i) => box(i * 8, q, 3, 20, '#b9b3a4')).join('')).join('')}</svg>`;
/** The print on the sack: ears of rice in a ring, one colour. */
const sack = (x, y) => `<svg x="${x}" y="${y}" width="${C}" height="${C}" viewBox="0 0 ${C} ${C}">${box(0, 0, C, C, '#d9c49a')}<circle cx="128" cy="128" r="92" fill="none" stroke="#3f7a52" stroke-width="7"/><circle cx="128" cy="128" r="80" fill="none" stroke="#b8482f" stroke-width="4"/><g transform="translate(128 124) scale(0.92)">${IN.wheat()}</g></svg>`;
/** The string of marigolds under the counter's edge: 1024 x 128, on dark wood. */
const border = (x, y) => { const s = [box(0, 0, 1024, 128, '#6d4327')]; for (let k = 0; k < 8; k += 1) for (let i = 0; i <= 8; i += 1) { const u = (i / 8) * 128 + k * 128, sag = 26 + 58 * Math.sin((i / 8) * Math.PI), c = i % 4 === 0 ? ['#a8431c', '#d2622a'] : ['#c07a18', '#e9a834']; s.push(dot(u, sag + 3, 12.5, '#4a2a16'), dot(u, sag, 12, c[0]), ...Array.from({ length: 8 }, (_, q) => dot(u + Math.cos(q / 8 * TAU) * 7, sag + Math.sin(q / 8 * TAU) * 7, 4.2, c[1])), dot(u, sag, 3.4, c[0])); } return `<svg x="${x}" y="${y}" width="1024" height="128" viewBox="0 0 1024 128">${s.join('')}</svg>`; };

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${box(0, 0, W, H, '#c9a56a')}
${carton(0, 0, '#b8452f', '#d56a4a', 'dots', 'biscuit', '#f6e6c2', '#7a2a1c')}${carton(256, 0, '#3f7a52', '#69a274', 'leaves', 'tea', '#f4ecd0', '#265239')}${carton(512, 0, '#e3b7bf', '#f3d8db', 'buds', 'soap', '#fdf3ea', '#a34d68', false)}${carton(768, 0, '#dca13a', '#eec36c', 'checks', 'chilli', '#fbf0d2', '#9a4a1f')}
${carton(0, 256, '#5a8fa3', '#8db8c6', 'waves', 'laddu', '#f8ecd2', '#2c5a6d', false)}${carton(256, 256, '#e9dcc0', '#cbb487', 'stripes', 'milk', '#dbeaec', '#3f7f8e')}${carton(512, 256, '#7b4364', '#a26a8b', 'buds', 'diya', '#f6e3c0', '#4c2440')}${carton(768, 256, '#c8763a', '#df9c62', 'stripes', 'wheat', '#fbf0d6', '#7c3f1c', false)}
${strip(0, 512, '#2f6f63', '#4f9484', 'leaves', 'coconut', '#f5ecd3', '#d9a83e')}${strip(512, 512, '#d8902c', '#ebb35c', 'dots', 'mango', '#fdf2d6', '#8d3b20')}${strip(0, 640, '#a93b2c', '#c86048', 'waves', 'tea', '#f6ead0', '#e2b04a')}${strip(512, 640, '#3d6b8c', '#6a94b1', 'checks', 'sun', '#f6eedb', '#e2b04a')}
${packet(0, 768, '#c13f35', '#d9675a', 'stripes', 'peanut', '#f9e7bd')}${packet(256, 768, '#4a8f6a', '#78b08f', 'dots', 'mango', '#fbf0cf')}${sack(512, 768)}${packet(768, 768, '#d79a35', '#e9bb68', 'waves', 'biscuit', '#fdf1d4')}
${panel(1024, 0)}${border(1024, 512)}</svg>`;
const out = path.join(TEXTURES_DIR, 'dukaan_chhapai.webp'), i = await sharp(Buffer.from(svg)).webp({ quality: 86, effort: 6 }).toFile(out); console.log(`dukaan_chhapai.webp ${W} x ${H}, ${(i.size / 1024).toFixed(0)} KB`);
