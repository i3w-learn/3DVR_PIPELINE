#!/usr/bin/env node
/**
 * The print of the tablecloth of "Our five senses": small mango leaves and flowers in madder red and leaf green, as a wooden block leaves them on cotton.
 *
 *   node tools/build/indriya-cloth.js     writes app/assets/textures/indriya_cloth.webp
 *
 * The picture is the whole cloth laid flat (CLOTH in app/src/builders/indriya-place.js: 2.66 wide, 1.03 from the edge at her to the hem), white where no colour
 * lies: the lesson multiplies the cotton with it. The red and gold bands are the cloth's own net, not part of the picture. Own work, drawn from numbers.
 */
import path from 'node:path';

import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

/** Metres of cloth, points a metre, the fold at the table's edge and the red band above the hem (both measured from the edge at her). */
const WIDE = 2.66, LONG = 1.03, PER = 760, W = Math.round(WIDE * PER), H = Math.round(LONG * PER), FOLD = 0.6, HEM = 0.9, SIDE = 0.1;
const RED = '#a4452f', GREEN = '#6f8440', some = (i, own = 0) => { const s = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return s - Math.floor(s); }, n = (v) => v.toFixed(1), parts = []; let count = 0;
/** One stamp of a block at (x, y) metres, never quite straight and never quite as dark as the last. */
const stamp = (x, y, size, turn, draw) => { const k = count += 1, s = size * PER * (0.96 + 0.08 * some(k, 1)); parts.push(`<g transform="translate(${n(x * PER)} ${n(y * PER)}) rotate(${n(turn + 5 * (some(k, 2) - 0.5))}) scale(${(s / 100).toFixed(4)})" opacity="${(0.84 + 0.14 * some(k, 3)).toFixed(2)}">${draw}</g>`); };
/** A mango leaf 100 long, its stalk at nothing, its tip up; the middle rib stays bare. */
const leaf = (hue = GREEN) => `<path fill="${hue}" fill-rule="evenodd" d="M0 0C-17-18-19-52-3-98Q0-104 3-98C19-52 17-18 0 0ZM-1.7-12L-1.1-80L1.1-80L1.7-12Z"/><path stroke="${hue}" stroke-width="3.4" stroke-linecap="round" d="M0 0V14"/>`;
const flower = (hue = RED, heart = GREEN) => `${[0, 72, 144, 216, 288].map((a) => `<path transform="rotate(${a})" fill="${hue}" d="M0-12C-22-20-26-46-9-52Q0-46 9-52C26-46 22-20 0-12Z"/>`).join('')}<circle r="8.5" fill="${heart}"/>`;
/** A sprig: a flower on a short bent stalk between two leaves. */
const sprig = `<g transform="translate(0 -26)">${flower()}</g><path fill="none" stroke="${GREEN}" stroke-width="4.4" stroke-linecap="round" d="M0 26Q-4 48 3 72"/><g transform="translate(-1 52) rotate(-58) scale(.44)">${leaf()}</g><g transform="translate(1 58) rotate(56) scale(.44)">${leaf()}</g>`;
const bud = `<g transform="scale(.8)">${leaf(RED)}</g><g transform="rotate(-48) scale(.6)">${leaf()}</g><g transform="rotate(48) scale(.6)">${leaf()}</g>`;
const line = (d, hue, wide) => parts.push(`<path fill="none" stroke="${hue}" stroke-width="${wide}" opacity=".85" d="${d}"/>`), dots = (x0, y0, x1, y1, step, hue) => { const long = Math.hypot(x1 - x0, y1 - y0), m = Math.round(long / step); for (let i = 0; i <= m; i += 1) parts.push(`<circle cx="${n((x0 + ((x1 - x0) * i) / m) * PER)}" cy="${n((y0 + ((y1 - y0) * i) / m) * PER)}" r="2.7" fill="${hue}" opacity=".85"/>`); };
// The border: a row of leaves that hang from a fine line like a toran, a small flower between every two; along the hem and up both sides.
const L = SIDE + 0.062, R = WIDE - L, B = HEM - 0.076; line(`M${n(L * PER)} 0V${n(B * PER)}H${n(R * PER)}V0`, RED, 2.6); dots(L + 0.012, 0.012, L + 0.012, B - 0.012, 0.026, GREEN); dots(R - 0.012, 0.012, R - 0.012, B - 0.012, 0.026, GREEN); dots(L + 0.012, B - 0.012, R - 0.012, B - 0.012, 0.026, GREEN);
{ const m = Math.round((R - L) / 0.062); for (let i = 0; i <= m; i += 1) { const x = L + ((R - L) * i) / m; if (i % 2) stamp(x, B + 0.036, 0.04, 0, flower()); else stamp(x, B + 0.012, 0.05, 180, leaf()); } const q = Math.round(B / 0.062); for (let i = 1; i < q; i += 1) { const y = (B * i) / q; for (const [x, a] of [[L, -90], [R, 90]]) { const s = Math.sign(a); if (i % 2) stamp(x + s * 0.034, y, 0.038, 0, flower()); else stamp(x + s * 0.01, y, 0.047, a, leaf()); } } }
// The field: sprigs over the part that hangs, one row set between the other; smaller buds, far apart, over the part that lies on the table.
{ const a = L + 0.075, b = R - 0.075, m = 13; for (let j = 0; j < 2; j += 1) for (let i = 0; i < m + (j ? 0 : 1); i += 1) stamp(a + ((b - a) * (i + (j ? 0.5 : 0))) / m, FOLD + (j ? 0.152 : 0.056), 0.062, 0, sprig); const k = 10; for (let j = 0; j < 4; j += 1) for (let i = 0; i < k + (j % 2 ? 0 : 1); i += 1) stamp(a + ((b - a) * (i + (j % 2 ? 0.5 : 0))) / k, 0.1 + j * 0.125, 0.044, 0, bud); }
const { data } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${parts.join('')}</svg>`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
/** Cotton takes the colour unevenly: a little lighter here and there, and the threads show. */
const smooth = (k) => k * k * (3 - 2 * k), hash = (i, j) => some(i * 0.731 + j * 57.31, 4), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), q = (p, r, k) => p + (r - p) * k; return q(q(hash(i, j), hash(i + 1, j), a), q(hash(i, j + 1), hash(i + 1, j + 1), a), b); }, out = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const o = (j * W + i) * 4, a = (data[o + 3] / 255) * (0.72 + 0.2 * noise(i / 5, j / 5) + 0.12 * noise(i / 1.7, j / 1.7)), bare = 1 - 0.05 * noise(i / 90, j / 60) - 0.025 * noise(i / 3, j / 40) - 0.02 * noise(i / 40, j / 2.5); for (let c = 0; c < 3; c += 1) out[(j * W + i) * 3 + c] = Math.round(255 * bare * (1 - a) + data[o + c] * a); }
const o = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(TEXTURES_DIR, 'indriya_cloth.webp')); console.log(`indriya_cloth.webp ${W} x ${H}, ${(o.size / 1024).toFixed(0)} KB`);
