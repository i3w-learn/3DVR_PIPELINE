// The pictures of the wheat and of the far trees in "The Little Red Hen" (app/src/builders/fasal-gehu.js), drawn here line by line:
//   app/assets/textures/fasal_gehu.webp   above: four single plants of wheat, their ears nodding, each green and gold (the two
//                                         are the same plant, so that a green one can ripen); below: two clumps of young shoots,
//                                         stubble with a few loose straws, and one great ripe ear.
//   app/assets/textures/fasal_door.webp   the far edge of the great field: groves, single trees and hedges in the haze of the
//                                         plain, no two alike, painted leaf dab by leaf dab.
// Nothing is taken from anywhere: every stalk, leaf, grain and awn is a sum of this file.
//   node tools/build/fasal-pictures.js
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const W = 512, TALL = 1024, LOW = 512, mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k));
const hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), dye = (a, b, k, light = 1) => hex(rgb(a).map((v, i) => mix(v, rgb(b)[i], clamp01(k)) * light));
const f = (v) => v.toFixed(1);
let names = 0;

/** A blade or a stalk: a curved strip that narrows, its foot at (x, y); `lean` and `bend` in radians. One side is lit, the other in the shade. */
function strip(x, y, long, wide, lean, bend, [dark, light], { tip = 0, turn = 1.6, from = 0, belly = 0 } = {}) {
  const N = 16, mid = []; let px = x, py = y; for (let i = 0; i <= N; i += 1) { const s = i / N, a = lean + bend * s ** turn; mid.push([px, py, a, Math.max(tip * wide, wide * (belly ? Math.sin(Math.PI * mix(0.16, 1, s)) ** 0.8 : 1 - (1 - tip) * s ** 1.5)) / 2]); px += (Math.sin(a) * long) / N; py -= (Math.cos(a) * long) / N; }
  const side = (k) => mid.map(([mx, my, a, w]) => [mx + Math.cos(a) * w * k, my + Math.sin(a) * w * k]), path = (a, b) => `M${[...a, ...b.reverse()].map((p) => p.map(f).join(' ')).join('L')}Z`, id = `g${(names += 1)}`, end = mid.at(-1);
  return { svg: `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${f(y)}" x2="0" y2="${f(end[1])}"><stop offset="${from}" stop-color="${dye(dark, dark, 0, belly ? 0.86 : 0.62)}"/><stop offset="0.35" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/></linearGradient><path d="${path(side(-1), side(1))}" fill="url(#${id})"/><path d="${path(side(-0.95), side(-0.15))}" fill="${light}" opacity="0.42"/>`, end: [end[0], end[1], end[2]], mid };
}
/** An ear: grains in two rows to the sides and one before them, each in its husk, and long awns. (x, y) its foot, `a` where it points. */
function ear(x, y, a, long, wide, { grain, lit, dark, awn }, random, awns = 1) {
  const out = [], n = Math.round(long / (wide * 0.36)), at = (s, side) => { const b = a + 0.22 * s * s * Math.sign(a || 1), c = Math.cos(b), q = Math.sin(b), l = s * long; return [x + q * l + c * side, y - c * l + q * side, b]; }, husk = (s, side, size, turn, k) => { const [cx, cy, b] = at(s, side), id = `g${(names += 1)}`, h = size, w = size * 0.46, deg = ((b + turn) * 180) / Math.PI; return `<radialGradient id="${id}" cx="0.36" cy="0.34" r="0.8"><stop offset="0" stop-color="${dye(lit, '#ffffff', 0.12, k)}"/><stop offset="0.55" stop-color="${dye(grain, grain, 0, k)}"/><stop offset="1" stop-color="${dye(dark, dark, 0, k)}"/></radialGradient><path transform="translate(${f(cx)} ${f(cy)}) rotate(${f(deg)})" d="M0 ${f(h * 0.5)}C${f(w)} ${f(h * 0.4)} ${f(w * 0.95)} ${f(-h * 0.2)} ${f(w * 0.12)} ${f(-h * 0.62)}C${f(-w * 0.5)} ${f(-h * 0.45)} ${f(-w * 1.1)} ${f(h * 0.25)} 0 ${f(h * 0.5)}Z" fill="url(#${id})"/>`; };
  for (let i = 0; i < n * awns; i += 1) for (const o of [-1, 1, 0]) { const s = 0.1 + 0.88 * (i / Math.max(1, n * awns - 1)), [cx, cy, b] = at(s, o * wide * 0.3), l = long * mix(0.62, 0.46, s) * (0.8 + 0.4 * random()), t = b + o * mix(0.42, 0.2, s) + 0.1 * (random() - 0.5); out.push(`<path d="M${f(cx)} ${f(cy)}Q${f(cx + Math.sin(t) * l * 0.55)} ${f(cy - Math.cos(t) * l * 0.55)} ${f(cx + Math.sin(t + o * 0.1) * l)} ${f(cy - Math.cos(t + o * 0.1) * l)}" stroke="${dye(awn, lit, random() * 0.6)}" stroke-width="${f(wide * 0.055)}" fill="none" stroke-linecap="round"/>`); }
  for (let i = 0; i < n; i += 1) { const s = 0.03 + 0.92 * (i / (n - 1)), size = wide * 0.86 * mix(1, 0.62, Math.max(0, (s - 0.6) / 0.4)) * mix(0.78, 1, Math.min(1, s / 0.15)); for (const o of [-1, 1]) out.push(husk(s, o * wide * 0.28, size, o * 0.42, 0.86 + 0.14 * random() - (o > 0 ? 0.1 : 0))); out.push(husk(s + 0.45 / n, 0.02 * wide * (random() - 0.5), size * 0.95, 0.06 * (random() - 0.5), 0.98 + 0.1 * random())); }
  return out.join('');
}

const GREEN = { stalk: ['#4b7a22', '#9dba4a'], leaf: [['#3f7a1c', '#8fc23e'], ['#35691a', '#78ad34'], ['#55902a', '#a8cf52']], ear: { grain: '#93ae3f', lit: '#cbdb78', dark: '#587523', awn: '#b7c766' } }, GOLD = { stalk: ['#a87526', '#e2b352'], leaf: [['#a37427', '#d9ab4d'], ['#8e6420', '#c99a42'], ['#b98a34', '#ecc56a']], ear: { grain: '#dc9f2c', lit: '#ffdc84', dark: '#9b5f14', awn: '#eec25c' } };
const ONE = W / 2, ROOM = 372, K = ONE / ROOM;
/** One plant of wheat, in the colours given: a stalk whose ear nods to one side, long leaves that hang, and now and then a younger stalk beside it. The same seed gives the same plant. */
function plant(seed, C) {
  const random = seeded(seed), out = [], T = TALL / K - 6, side = seed % 2 ? 1 : -1, stalk = (x, long, wide, nod, size, leaves) => {
    const s = strip(x, T, long, wide, 0.02 * side + 0.05 * (random() - 0.5), nod, C.stalk, { tip: 0.62, turn: 5 }), hang = [];
    for (let q = 0; q < leaves; q += 1) { const [mx, my, a] = s.mid[Math.round(3 + q * 3.2 + random())], o = q % 2 ? side : -side, /* no leaf reaches the edge of the picture: it would end there as if cut */ long1 = Math.min(210 + 100 * random(), (o < 0 ? mx : ROOM - mx) * 1.22); hang.push(strip(mx, my, long1, 14 + 5 * random(), a + o * 0.18, o * (1.5 + 0.9 * random()), C.leaf[(q + seed) % 3], { belly: 1, turn: 1.15 }).svg); }
    return hang[0] + s.svg + hang.slice(1).join('') + ear(s.end[0], s.end[1] + 4, s.end[2] + 0.1 * side, size, size * 0.21, C.ear, random, 1.7);
  };
  if (random() < 0.6 || seed % 3 === 0) out.push(stalk(ROOM / 2 - side * 28, 800 + 90 * random(), 10, 0.27 * side, 150, 2)); out.push(stalk(ROOM / 2 - side * 118, 1070 + 70 * random(), 13, (0.36 + 0.18 * random()) * side, 184, 4)); return `<g transform="scale(${K})">${out.join('')}</g>`;
}
function shoots(seed, many) {
  const random = seeded(seed), out = [], T = LOW - 4, pairs = [['#4d9a1e', '#a9dc4c'], ['#3f8a1a', '#8fce3a'], ['#62ad2a', '#c4ea6a']]; for (let i = 0; i < many; i += 1) { const x = W / 2 + ((i + 0.5) / many - 0.5) * W * 0.42 + 10 * (random() - 0.5), n = 3 + Math.floor(random() * 2); for (let q = 0; q < n; q += 1) { const o = q / (n - 1) - 0.5; out.push(strip(x, T, (300 + 130 * random()) * (1 - 0.35 * Math.abs(o)), 27 + 7 * random(), o * 0.5 + 0.08 * (random() - 0.5), o * 1.5 + 0.3 * (random() - 0.5), pairs[(i + q) % 3], { belly: 1, turn: 1.4 }).svg); } } return out.join('');
}
function stubble(seed) {
  const random = seeded(seed), out = [], T = LOW - 4; for (let i = 0; i < 26; i += 1) { const x = W / 2 + (random() - 0.5) * W * 0.74, h = 150 + 90 * random(), a = 0.24 * (random() - 0.5), s = strip(x, T, h, 17, a, 0, i % 3 ? ['#a87a30', '#dcb45c'] : ['#8c6426', '#c79c48'], { tip: 0.86 }); out.push([s.end[1], `${s.svg}<ellipse cx="${f(s.end[0])}" cy="${f(s.end[1])}" rx="8" ry="4" fill="#f6dc98"/>`]); } for (let i = 0; i < 7; i += 1) out.push([900 + i, strip(W * (0.12 + 0.6 * random()), T - 14 - 26 * random(), 170 + 90 * random(), 9, 1.35 + 0.3 * (random() - 0.5), 0.12, ['#b98a3a', '#ecc974'], { tip: 0.8 }).svg]); return out.sort((a, b) => a[0] - b[0]).map((o) => o[1]).join('');
}
function great(seed) { const random = seeded(seed), s = strip(W / 2 - 46, LOW - 4, 120, 15, 0.12, 0.12, GOLD.stalk, { tip: 0.8 }); return s.svg + ear(s.end[0], s.end[1] + 8, 0.14, 240, 84, GOLD.ear, random, 1); }

/** One picture, drawn twice as fine and taken small. */
const drawn = async (w, h, inner) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * 2}" height="${h * 2}" viewBox="0 0 ${w} ${h}">${inner}</svg>`)).resize(w, h, { kernel: 'lanczos3' }).png().toBuffer();
const cells = [...[7, 12, 21, 34].flatMap((n, i) => [[i * W, 0, ONE, TALL, plant(n, GREEN)], [i * W + ONE, 0, ONE, TALL, plant(n, GOLD)]]), [0, TALL, W, LOW, shoots(3, 5)], [W, TALL, W, LOW, shoots(11, 4)], [2 * W, TALL, W, LOW, stubble(5)], [3 * W, TALL, W, LOW, great(9)]];
const sheet = await sharp({ create: { width: W * 4, height: TALL + LOW, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(await Promise.all(cells.map(async ([left, top, w, h, inner]) => ({ input: await drawn(w, h, inner), left, top })))).png().toBuffer();
// Empty places take the colour of what is near them, or every edge would get a dark rim from afar.
const top = await sharp(sheet).raw().toBuffer(), wide = await sharp(sheet).blur(9).raw().toBuffer(), all = Buffer.alloc(top.length); for (let i = 0; i < top.length; i += 4) { const a = top[i + 3] / 255, near = wide[i + 3] > 3; for (let c = 0; c < 3; c += 1) all[i + c] = Math.round(mix(near ? wide[i + c] : [170, 150, 70][c], top[i + c], a)); all[i + 3] = Math.max(1, top[i + 3]); }
await sharp(all, { raw: { width: W * 4, height: TALL + LOW, channels: 4 } }).webp({ quality: 86, alphaQuality: 92, effort: 6, exact: true }).toFile('app/assets/textures/fasal_gehu.webp');
console.log('fasal_gehu.webp', (await fs.stat('app/assets/textures/fasal_gehu.webp')).size, 'bytes');

/* ------------------------------------------------------- the far trees -- */

const FAR = [4096, 512], [FW, FH] = FAR, r0 = seeded(77), dab = (x, y, rx, ry, turn, color, k = 1) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" transform="rotate(${f(turn)} ${f(x)} ${f(y)})" fill="${color}" opacity="${k}"/>`;
/** A crown out of heaps of leaves: dark within and below, light where the sun comes from the left. `far` 0 to 1: how much air lies before it. */
function crown(heaps, [dark, mid, light], far, leaf, air) {
  const out = [], hue = (k) => dye(k < 0.5 ? dye(dark, mid, k * 2) : dye(mid, light, k * 2 - 1), air, far); heaps.forEach(([cx, cy, rx, ry]) => { const n = Math.round((rx * ry) / (leaf * leaf) * 1.15); for (let i = 0; i < n; i += 1) { const a = r0() * Math.PI * 2, q = Math.sqrt((i + 1) / n), x = Math.cos(a) * q, y = Math.sin(a) * q, sun = clamp01(0.42 - 0.34 * x - 0.46 * y + 0.34 * (r0() - 0.5)), edge = q > 0.86 ? 0.8 : 1; out.push([sun + 0.3 * r0(), dab(cx + x * rx * (1.03 + 0.1 * r0()), cy + y * ry * (1.03 + 0.1 * r0()), leaf * (0.7 + 0.9 * r0()) * edge, leaf * (0.4 + 0.4 * r0()) * edge, 360 * r0(), hue(sun))]); } }); return out.sort((a, b) => a[0] - b[0]).map((o) => o[1]).join('');
}
const trunk = (x, top, base, w, color, lean = 0) => `<path d="M${f(x - w)} ${base}Q${f(x - w * 0.5)} ${f((top + base) / 2)} ${f(x + lean - w * 0.45)} ${f(top)}L${f(x + lean + w * 0.45)} ${f(top)}Q${f(x + w * 0.6)} ${f((top + base) / 2)} ${f(x + w)} ${base}Z" fill="${color}"/>`;
const AIR = '#cfd9cf', NEAR = [['#4c6a35', '#7c9a52', '#b9cc84'], ['#55703f', '#8aa160', '#c6cf92'], ['#466438', '#6f9156', '#a8c283'], ['#5e6f38', '#959c55', '#cfcb8c']], svg = [], floor = FH - 40;
// Far behind: a low blue line of groves without an end.
{ const p = [`M0 ${FH}`]; for (let x = 0; x <= FW; x += 16) p.push(`L${x} ${f(floor - 58 - 26 * Math.sin(x * 0.0049 + 1) - 18 * Math.sin(x * 0.0137) - 9 * Math.sin(x * 0.041 + 2) - 5 * Math.sin(x * 0.11))}`); svg.push(`<path d="${p.join('')}L${FW} ${FH}Z" fill="#b4c8bf"/>`); for (let i = 0; i < 46; i += 1) { const x = r0() * FW, h = 30 + 46 * r0(); svg.push(crown([[x, floor - 44 - h * 0.5, h * (0.8 + 0.6 * r0()), h * 0.62]], NEAR[2], 0.76, 5.5, '#bccdc4')); } }
// Before it groves and single trees, each of its own kind: broad mangoes, tall poplars in a row, a flat acacia.
const kinds = {
  mango: (x, k, c, far) => { const h = 150 * k, w = 92 * k, y = floor - h; return trunk(x, y + h * 0.35, floor + 14, 7 * k, dye('#6a5a44', AIR, far)) + crown([[x - w * 0.5, y + h * 0.3, w * 0.62, h * 0.3], [x + w * 0.48, y + h * 0.34, w * 0.6, h * 0.29], [x, y + h * 0.16, w * 0.72, h * 0.3], [x + w * 0.05, y + h * 0.42, w * 0.85, h * 0.2]], c, far, 4.6 * k ** 0.5, AIR); },
  poplar: (x, k, c, far) => { const h = 235 * k, y = floor - h; return trunk(x, y + h * 0.3, floor + 14, 4 * k, dye('#8a7c62', AIR, far)) + crown([[x, y + h * 0.2, 17 * k, h * 0.2], [x + 2, y + h * 0.42, 24 * k, h * 0.24], [x - 1, y + h * 0.62, 21 * k, h * 0.16]], c, far, 4, AIR); },
  acacia: (x, k, c, far) => { const h = 128 * k, y = floor - h; return trunk(x, y + h * 0.4, floor + 14, 5 * k, dye('#64543e', AIR, far), 12 * k) + crown([[x + 10, y + h * 0.16, 78 * k, h * 0.13], [x - 34 * k, y + h * 0.33, 50 * k, h * 0.12], [x + 52 * k, y + h * 0.34, 46 * k, h * 0.11]], c, far, 4.2, AIR); },
};
const row = []; let x0 = -40, last = ''; while (x0 < FW + 60) { const n = r0(), kind = n < 0.5 ? 'mango' : n < 0.66 ? 'acacia' : 'poplar', of = kind === last && kind !== 'mango' ? 'mango' : kind; last = of; const far = 0.34 + 0.26 * r0(), c = NEAR[Math.floor(r0() * 4)]; if (of === 'poplar') { const m = 3 + Math.floor(r0() * 4); for (let i = 0; i < m; i += 1) row.push([far + 0.01 * i, kinds.poplar(x0 + i * 44 + 8 * r0(), 0.68 + 0.26 * r0(), c, far)]); x0 += m * 44 + 40 + 120 * r0(); } else { const k = of === 'mango' ? 0.72 + 0.6 * r0() ** 1.4 : 0.75 + 0.4 * r0(); row.push([far, kinds[of](x0, k, c, far)]); x0 += (of === 'mango' ? 96 * k : 80) + (r0() < 0.3 ? 170 : 20) * r0() + 14; } } svg.push(...row.sort((a, b) => b[0] - a[0]).map((o) => o[1]));
// At their feet hedges and high grass, so that nothing hangs in the air.
for (let i = 0; i < 150; i += 1) { const x = r0() * FW, w = 26 + 60 * r0(), h = 13 + 20 * r0(); svg.push(crown([[x, floor + 6 - h * 0.4, w, h]], NEAR[i % 4], 0.4 + 0.2 * r0(), 4, AIR)); } svg.push(`<rect x="0" y="${floor + 10}" width="${FW}" height="60" fill="${dye('#8fa468', AIR, 0.4)}"/>`);
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${FW}" height="${FH}">${svg.join('')}</svg>`)).blur(0.9).webp({ quality: 82, alphaQuality: 88, effort: 6 }).toFile('app/assets/textures/fasal_door.webp');
console.log('fasal_door.webp', (await fs.stat('app/assets/textures/fasal_door.webp')).size, 'bytes');
