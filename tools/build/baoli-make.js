/**
 * The pictures and shapes of "Simple sentences" (eng-ukg-simple-sentences, app/src/builders/baoli.js), made ready once: `node tools/build/baoli-make.js`.
 *
 * Shapes: the girl, the two boys, the cat and the parakeet were computed for gk-lkg-pets-care, the second boy for another lesson of this project, the camel for evs-ukg-types-of-houses,
 * all from numbers; here they get a file of their own so that this lesson stands alone. New here: the cloths, and the sandstone with its relief.
 * All from numbers, no photograph.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

import { TEXTURES_DIR } from '../lib/paths.js';

const TAU = Math.PI * 2, clamp01 = (k) => Math.min(1, Math.max(0, k)), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const file = (n) => path.join(TEXTURES_DIR, n);

const COPIES = { dulaar: { bhai: 'gopi', behen: 'rani' }, dhalaan: { golu: 'bittu' } };
for (const [from, all] of Object.entries(COPIES)) for (const [was, now] of Object.entries(all)) {
  for (const part of ['body', 'head', 'hair']) await fs.copyFile(file(`${from}_${part}_${was}.bin`), file(`baoli_${part}_${now}.bin`));
  for (const part of ['skin', 'relief']) await fs.copyFile(file(`${from}_${part}_${was}.webp`), file(`baoli_${part}_${now}.webp`));
}
for (const [was, now] of [['dulaar_billi', 'billi'], ['dulaar_tota', 'tota'], ['basera_oont', 'oont']]) await fs.copyFile(file(`${was}.bin`), file(`baoli_${now}.bin`));

/* the parakeet of the other lesson is a small yellow-faced one; here it gets the dress of the rose-ringed parakeet of every Indian garden: green all over, a red beak, a dark line under it and a rosy ring behind the neck */
{ const f = file('baoli_tota.bin'), b = await fs.readFile(f), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), of = (k) => 4 + n + h.arrays.find((a) => a[0] === k)[2], pos = of('pos'), col = of('col'), nor = of('nor'), bone = of('bone'), share = of('share'), head = h.bones.find((q) => q.name === 'head').at, k0 = h.marks.headSize;
  for (let i = 0; i < h.corners; i += 1) { const P = [0, 1, 2].map((c) => h.lo[c] + (b.readUInt16LE(pos + i * 6 + c * 2) / 65535) * h.size[c]), w = (re) => [0, 1, 2, 3].reduce((t, c) => t + (re.test(h.bones[b[bone + i * 4 + c]].name) ? b[share + i * 4 + c] / 255 : 0), 0), up = (P[1] - head[1]) / k0, on = (P[2] - head[2]) / k0, nz = b.readInt8(nor + i * 3 + 2) / 127, o = col + i * 3, was = [b[o], b[o + 1], b[o + 2]], light = (was[0] + was[1] + was[2]) / 765; if (w(/^(shinH|hoofH)/) > 0.45) continue;
    let c = lay(hex('#4f9f2e'), hex('#7dbf45'), smooth((P[1] - 0.05) / 0.09) * smooth(nz * 2)); if (w(/^wing/) > 0.4) c = hex('#3f8f2c'); if (up > -0.66) c = lay(c, hex('#74b83a'), 0.8); if (up > 0.1) c = lay(c, hex('#5fae4a'), 0.6); const near = (q, r) => Math.hypot(...hex(q).map((v, j) => v - was[j] / 255)) < r, beak = Math.abs(P[0]) > 0.0125 || up < -0.31 ? 0 : near('#d9b45a', 0.17) && on > 0.3 && up > -0.5 ? 1 : near('#b98c3a', 0.15) && on > 0.3 ? 1 : near('#3f77d8', 0.30) && Math.abs(P[0]) < 0.016 ? 1 : 0; if (beak) c = hex(up < -0.24 ? '#a32a1b' : '#cf3420'); const ring = Math.exp(-(((up + 0.60) / 0.075) ** 2)); if (beak < 0.45) { c = lay(c, hex('#e0718c'), 0.9 * ring * smooth(0.5 - on * 2.2) * smooth(w(/^(neck|head)/) * 2 - 0.5)); c = lay(c, hex('#2c4a1e'), 0.6 * Math.exp(-(((up + 0.58) / 0.06) ** 4)) * smooth(on * 4 - 0.2)); } for (let q = 0; q < 3; q += 1) b[o + q] = Math.round(255 * clamp01(c[q] * (0.94 + 0.12 * light))); }
  await fs.writeFile(f, b); }

/* the camel's hind feet were grown together where they stand side by side, and a skin was drawn between them at every step: each foot gets its own again */
{ const f = file('baoli_oont.bin'), b = await fs.readFile(f), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)), at = (k) => { const a = h.arrays.find((q) => q[0] === k); return [4 + n + a[2], a[3]]; }, [pos] = at('pos'), [bone] = at('bone'), [share] = at('share'), names = h.bones.map((q) => q.name), foot = names.map((q) => /^(hoof|shin|shank|fore)/.test(q)), side = new Int8Array(h.corners);
  for (let i = 0; i < h.corners; i += 1) { const s = h.lo[0] + (b.readUInt16LE(pos + i * 6) / 65535) * h.size[0] >= 0 ? 'L' : 'R'; let low = 0; for (let c = 0; c < 4; c += 1) { const o = bone + i * 4 + c, q = names[b[o]]; if (!foot[b[o]] || !b[share + i * 4 + c]) continue; low += b[share + i * 4 + c]; if (!q.endsWith(s)) b[o] = names.indexOf(q.slice(0, -1) + s); } if (low > 128) side[i] = s === 'L' ? 1 : -1; }
  for (const k of ['list', 'mid', 'low']) { const [o, count] = at(k); for (let t = 0; t < count; t += 3) { const v = [0, 1, 2].map((c) => b.readUInt16LE(o + (t + c) * 2)), s = v.map((i) => side[i]); if (s.includes(1) && s.includes(-1)) for (const c of [1, 2]) b.writeUInt16LE(v[0], o + (t + c) * 2); } }
  await fs.writeFile(f, b); }

/* ---- cloths: tiles that repeat without a seam ---- */
const N = 512, wrap = (d) => d - Math.round(d), soft = (d, e = 0.0035) => smooth(0.5 - d / (2 * e));
const strewn = (n, fn) => (u, v, c) => { let out = c; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const x = wrap(u - (k + (r % 2 ? 0.75 : 0.25)) / n), y = wrap(v - (r + 0.5) / n); if (Math.hypot(x, y) < 0.75 / n) out = fn(x, y, r * n + k, out); } return out; };
const CREAM = hex('#f8ebcf'), SAFFRON = hex('#f2b13c');
const CLOTH = {
  /* bandhani: knots tied before dyeing leave little rings, five in a flower */
  rani: { base: '#b32a5c', paint: (u, v, c) => strewn(4, (x, y, i, q) => { let o = q; for (let k = 0; k < 6; k += 1) { const a = (k / 6) * TAU + 0.3, px = x - 0.046 * Math.cos(a), py = y - 0.046 * Math.sin(a), d = Math.hypot(px, py); o = lay(o, CREAM, soft(d - 0.0155)); o = lay(o, hex('#b32a5c'), soft(d - 0.0055)); } const m = Math.hypot(x, y); return lay(o, SAFFRON, soft(m - 0.019)); })(u, v, c) },
  gopi: { base: '#28508f', paint: (u, v, c) => { const q = v * 4 - Math.floor(v * 4); return lay(lay(c, CREAM, soft(Math.abs(q - 0.5) - 0.15, 0.012)), hex('#e58a2c'), soft(Math.abs(q - 0.5) - 0.055, 0.012)); } },
  /* a mango leaf, turned about */
  bittu: { base: '#3b7d46', paint: (u, v, c) => strewn(4, (x, y, i, q) => { const a = i % 2 ? 0.6 : -0.6, X = x * Math.cos(a) + y * Math.sin(a), Y = -x * Math.sin(a) + y * Math.cos(a), t = Y / 0.062, w = 0.026 * Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.3 * t); let o = lay(q, CREAM, soft(Math.max(Math.abs(X) - w, Math.abs(Y) - 0.062))); return lay(o, SAFFRON, soft(Math.max(Math.abs(X) - w * 0.42, Math.abs(Y) - 0.036))); })(u, v, c) },
};
for (const [who, C] of Object.entries(CLOTH)) {
  const base = hex(C.base), out = Buffer.alloc(N * N * 3), warp = Array.from({ length: 128 }, (_, i) => some(i, 3)), weft = Array.from({ length: 128 }, (_, i) => some(i, 5));
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i + 0.5) / N, v = 1 - (j + 0.5) / N, yarn = 0.94 + 0.05 * warp[i >> 2] + 0.05 * weft[j >> 2] + 0.03 * (((i >> 1) + (j >> 1)) % 2), c = C.paint(u, v, base), o = (j * N + i) * 3; for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q] * yarn)); }
  await sharp(out, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file(`baoli_cloth_${who}.webp`));
}

/* ---- sandstone: beds laid down by water, a little cross-bedding, grains, and the strokes of the chisel ---- */
const S = 1024, noise = (nx, ny, own) => (x, y) => { const X = x * nx, Y = y * ny, i = Math.floor(X), j = Math.floor(Y), u = smooth(X - i), v = smooth(Y - j), q = (a, b) => some((((a % nx) + nx) % nx) * 157 + (((b % ny) + ny) % ny), own); return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v) * 2 - 1; };
const big = noise(3, 3, 1), mid = noise(8, 8, 2), beds = noise(2, 26, 3), beds2 = noise(4, 64, 4), rough = noise(40, 40, 5), grain = noise(256, 256, 6), grain2 = noise(128, 128, 7), bend = noise(4, 2, 8);
const H = new Float32Array(S * S), A = new Float32Array(S * S * 3), PALE = hex('#f0cf9f'), ROSE = hex('#dd9f74'), HONEY = hex('#e8b987');
/* chisel strokes: short slanted furrows, soft, strewn in loose rows */
const cut = new Float32Array(S * S); for (let k = 0; k < 620; k += 1) { const cx = some(k, 11) * S, cy = some(k, 12) * S, l = 16 + 22 * some(k, 13), a = 1.05 + 0.35 * (some(k, 14) - 0.5), d = 0.35 + 0.65 * some(k, 15), ca = Math.cos(a), sa = Math.sin(a), r = Math.ceil(l + 6); for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const p = x * ca + y * sa, q = -x * sa + y * ca, f = 0.45 * Math.exp(-(q * q) / 26) * smooth((l - Math.abs(p)) / 10); if (f < 0.01) continue; const o = ((((Math.round(cy) + y) % S) + S) % S) * S + ((((Math.round(cx) + x) % S) + S) % S); cut[o] = Math.max(cut[o], f * d); } }
for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) {
  const x = i / S, y = j / S, o = j * S + i, w = y + 0.014 * bend(x, y), b = beds(x, w), b2 = beds2(x, w), g = grain(x, y), g2 = grain2(x, y), B = big(x, y), M = mid(x, y);
  H[o] = 1.5 * B + 1.0 * M + 0.7 * b + 0.45 * b2 + 0.32 * rough(x, y) + 0.24 * g2 + 0.12 * g - 1.5 * cut[o];
  let c = lay(HONEY, PALE, 0.5 + 0.55 * b + 0.2 * B); c = lay(c, ROSE, clamp01(0.35 * b2 + 0.30 * M + 0.12)); const l = 1 + 0.05 * B + 0.035 * M + 0.045 * g + 0.035 * g2 - 0.075 * cut[o]; for (let q = 0; q < 3; q += 1) A[o * 3 + q] = c[q] * l;
}
const col = Buffer.alloc(S * S * 3), nor = Buffer.alloc(S * S * 3), h = (i, j) => H[((j + S) % S) * S + ((i + S) % S)];
for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) { const o = (j * S + i) * 3, dx = (h(i - 1, j) - h(i + 1, j)) * 0.85, dy = (h(i, j + 1) - h(i, j - 1)) * 0.85, l = Math.hypot(dx, dy, 1); nor[o] = 127.5 + (127.5 * dx) / l; nor[o + 1] = 127.5 + (127.5 * dy) / l; nor[o + 2] = 127.5 + 127.5 / l; for (let q = 0; q < 3; q += 1) col[o + q] = 255 * clamp01(A[o + q]); }
await sharp(col, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 82, effort: 5 }).toFile(file('baoli_stone.webp')); await sharp(nor, { raw: { width: S, height: S, channels: 3 } }).resize(512, 512).webp({ quality: 84, smartSubsample: true, effort: 5 }).toFile(file('baoli_stone_n.webp'));
let all = 0; for (const f of await fs.readdir(TEXTURES_DIR)) if (f.startsWith('baoli_')) all += (await fs.stat(file(f))).size; console.log('baoli files', Math.round(all / 1024), 'KB');
