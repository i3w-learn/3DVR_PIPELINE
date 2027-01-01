// The marigolds on the strings that frame the courtyard of "चंदा मामा दूर के" (app/src/builders/angna-near.js):
//   app/assets/textures/angna_genda.webp   four heads of a marigold, each tipped another way, and a pair of mango leaves
// Painted here, petal by petal: rings of ruffled petals, each with its own streaks and its own shadow on
// those under it, and a heart that lies deep and dark. How they are coloured says the builder.
//   node tools/build/angna-genda.js
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/angna_genda.webp', CELL = 192, FINE = 3, C = CELL * FINE, W = C * 5, TAU = Math.PI * 2, random = seeded(2026);
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const light = new Float32Array(W * C), there = new Float32Array(W * C), leafy = new Uint8Array(W * C);
const lay = (k, v, a) => { light[k] = mix(light[k], v, a); there[k] = Math.max(there[k], a); };

/** One head in cell `n`; `tip`: how far its heart is turned away from us, `to`: which way. */
function head(n, tip, to) {
  const R = C * 0.455, ct = Math.cos(tip), st = Math.sin(tip), ca = Math.cos(to), sa = Math.sin(to), rings = [[1, 15], [0.9, 14], [0.78, 13], [0.65, 11], [0.52, 9], [0.39, 8], [0.27, 6], [0.16, 4]];
  // What one sees between the petals of the heart.
  for (let j = 0; j < C; j += 1) for (let x = 0; x < C; x += 1) { const X = (x - C / 2) / R, Y = (C / 2 - j) / R; if (Math.hypot(X, Y) < 0.5) lay(j * W + n * C + x, 0.05, 1); }
  rings.forEach(([ring, many]) => { const high = 0.42 * (1 - ring * ring), own = random() * TAU; for (let i = 0; i < many; i += 1) {
    const at = own + ((i + 0.3 * (random() - 0.5)) / many) * TAU, half = (Math.PI / many) * mix(1.25, 1.5, random()), far = ring * mix(0.9, 1.05, random()), root = far * 0.3, ph = random() * TAU, deep = mix(0.3, 1, smooth((ring - 0.12) / 0.62)) * mix(0.82, 1.1, random()), fold = random() < 0.5 ? 1 : -1;
    for (let j = 0; j < C; j += 1) for (let x = 0; x < C; x += 1) {
      const X = (x - C / 2) / R, Y = (C / 2 - j) / R, u = X * ca + Y * sa, v = (-X * sa + Y * ca - (high - 0.2) * st) / ct, rho = Math.hypot(u, v); if (rho < root || rho > far * 1.12) continue;
      let d = Math.atan2(v, u) - at; d = Math.atan2(Math.sin(d), Math.cos(d)) / half; const e = Math.abs(d); if (e > 1) continue;
      // The free end: three or four soft teeth, and round at the corners.
      const end = far * (1 - 0.2 * e ** 3 - 0.075 * (0.5 + 0.5 * Math.cos(d * 5.2 + ph)) - 0.012 * Math.sin(d * 11 + ph * 3)), k = (rho - root) / (end - root), wide = Math.sqrt(clamp01(k * 1.7)), a = clamp01((end - rho) * R / 1.6) * clamp01((wide - e) * half * rho * R / 1.6), at0 = j * W + n * C + x;
      if (a < 1 && rho > end - 0.01 && there[at0] > 0) light[at0] *= mix(0.42, 1, smooth((rho - end) / (0.1 * ring + 0.03))) ** (1 - a);
      if (a <= 0) continue; const streak = 1 + 0.1 * Math.sin(d * 21 + ph) + 0.07 * Math.sin(d * 37 + ph * 2), curl = 1 + 0.22 * fold * d, lip = 1 + 0.35 * Math.exp(-(((end - rho) / (0.045 * ring + 0.012)) ** 2)), sun = 1 + 0.16 * (Y - 0.35 * X); lay(at0, deep * mix(0.08, 0.9, smooth(k * 1.02)) * streak * curl * lip * sun, a);
    }
  } });
}
[[0.35, 0.5], [0.62, 2.4], [0.2, 4.0], [0.75, 5.4]].forEach(([tip, to], n) => head(n, tip, to));
/** Two mango leaves that hang from the thread: long, a little wavy, a pale rib and side veins. */
for (const [side, lean, long] of [[-1, 0.42, 0.86], [1, 0.3, 0.94]]) for (let j = 0; j < C; j += 1) for (let x = 0; x < C; x += 1) {
  const X = x - C / 2 - side * 4, Y = j - C * 0.03, l = C * long * 0.98, u = (X * Math.sin(lean) * side + Y * Math.cos(lean)) / l, w = X * Math.cos(lean) - Y * Math.sin(lean) * side - side * C * 0.05 * Math.sin(u * Math.PI); if (u < 0 || u > 1) continue; const stem = u < 0.07 ? C * 0.008 : C * 0.105 * Math.sin(Math.PI * clamp01((u - 0.05) / 0.95) ** 0.8) ** 0.75 * (1 + 0.05 * Math.sin(u * 38)) + C * 0.002, a = clamp01((stem - Math.abs(w)) / 1.6); if (a <= 0) continue;
  const v = w / stem, rib = Math.exp(-((w / (C * 0.008)) ** 2)), vein = 0.5 + 0.5 * Math.cos((u * 19 - Math.abs(v) * 1.6) * TAU), at = j * W + 4 * C + x; lay(at, (v * side > 0 ? 0.4 : 0.24) * (1 - 0.14 * vein ** 6) + 0.28 * rib + 0.1 * (1 - Math.abs(v)), a); leafy[at] = 1;
}
const show = (v) => { const c = clamp01(v); return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)); }, all = Buffer.alloc(W * C * 4);
for (let i = 0; i < W * C; i += 1) { const v = there[i] > 0 ? light[i] : 0.3, tone = leafy[i] || i % W > 4 * C ? [0.36, 0.62, 0.12] : [0.95, 0.42, 0.04]; tone.forEach((z, c) => { all[i * 4 + c] = show(z * v); }); all[i * 4 + 3] = Math.round(255 * there[i]); }
console.log(OUT, (await sharp(all, { raw: { width: W, height: C, channels: 4 } }).resize(CELL * 5, CELL, { kernel: 'lanczos3' }).webp({ quality: 84 }).toFile(OUT)).size);
