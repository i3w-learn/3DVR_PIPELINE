// The leaves of the neem tree in the courtyard of "चंदा मामा दूर के" (app/src/builders/angna-*.js):
//   app/assets/textures/angna_neem.webp   four pictures: three loose sprays from the end of a neem branch and one long
//                                         hanging one. A neem leaf is a long thin stalk with some twenty narrow,
//                                         saw-edged leaflets on it, bent like sickles; it goes out and then hangs.
//                                         Every leaflet is one photographed leaf of mangotree_leaves.webp (from the
//                                         model "realmangotree"), made narrow, bent, saw-edged and lit by itself.
//   node tools/build/angna-pictures.js
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const N = 1024, FINE = 2, W = N * FINE, OUT = 'app/assets/textures/angna_neem.webp', TAU = Math.PI * 2;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const { data: photo, info } = await sharp('app/assets/textures/mangotree_leaves.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
/** The photographed leaf: from its stem to its tip, and half as wide as it is, in the points of that picture. */
const LEAF = { a: [294, 430], b: [275, 501], half: 9 }, dx = LEAF.b[0] - LEAF.a[0], dy = LEAF.b[1] - LEAF.a[1], long = Math.hypot(dx, dy);
const read = (x, y) => { const i = Math.max(0, Math.min(info.width - 2, Math.floor(x))), j = Math.max(0, Math.min(info.height - 2, Math.floor(y))), a = x - i, b = y - j, k = (j * info.width + i) * 4, o = []; for (let c = 0; c < 3; c += 1) o.push(mix(mix(photo[k + c], photo[k + 4 + c], a), mix(photo[k + info.width * 4 + c], photo[k + info.width * 4 + 4 + c], a), b)); return o; };
const sheet = new Float32Array(W * W * 4), random = seeded(4711);
const lay = (i, j, [r, g, b], a) => { if (i < 1 || j < 1 || i >= W - 1 || j >= W - 1 || a <= 0) return; const k = (j * W + i) * 4; sheet[k] = mix(sheet[k], r, a); sheet[k + 1] = mix(sheet[k + 1], g, a); sheet[k + 2] = mix(sheet[k + 2], b, a); sheet[k + 3] = Math.max(sheet[k + 3], a); };

/** The greens: old leaves in the shade, grown ones, and young ones at the ends. */
const GREENS = [[0.5, 0.86, 0.95], [0.78, 1.0, 0.86], [1.12, 1.1, 0.72]];
/** One leaflet from (x, y), `l` long, pointing to `to`, bent like a sickle by `bend`. */
function leaflet(x, y, l, to, bend, tone, green) {
  const c = Math.cos(to), s = Math.sin(to), wide = l * 0.088, teeth = 8 + Math.round(3 * random()), hue = green.map((g) => g * tone * mix(0.94, 1.06, random()));
  for (let j = Math.floor(y - l * 1.25); j <= y + l * 1.25; j += 1) for (let i = Math.floor(x - l * 1.25); i <= x + l * 1.25; i += 1) {
    const u = ((i - x) * c + (j - y) * s) / l; if (u < 0 || u > 1) continue; const v = (-(i - x) * s + (j - y) * c - bend * l * u * u) / wide, saw = (u * teeth) % 1, edge = (Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05) ** 0.72) ** 0.8) * (1 - 0.14 * saw) * (1 - smooth((u - 0.8) / 0.2)), d = edge - Math.abs(v); if (d <= 0) continue;
    const q = (v / Math.max(0.1, edge)) * 0.8, p = read(LEAF.a[0] + dx * (0.06 + 0.86 * u) - (dy / long) * q * LEAF.half, LEAF.a[1] + dy * (0.06 + 0.86 * u) + (dx / long) * q * LEAF.half), rib = Math.exp(-((v / 0.12) ** 2)), side = v > 0 ? 1.08 : 0.84; lay(i, j, p.map((z, n) => Math.min(255, z * hue[n] * side * (1 + 0.25 * rib))), clamp01((d * wide) / 1.2));
  }
}
const stalk = (pts, r0, r1, color) => { for (let q = 0; q < pts.length - 1; q += 1) { const [a, b] = [pts[q], pts[q + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])); for (let k = 0; k <= n; k += 1) { const x = mix(a[0], b[0], k / n), y = mix(a[1], b[1], k / n), r = mix(r0, r1, (q + k / n) / (pts.length - 1)); for (let j = Math.floor(y - r - 1); j <= y + r + 1; j += 1) for (let i = Math.floor(x - r - 1); i <= x + r + 1; i += 1) lay(i, j, color.map((z) => z * (1 - 0.3 * ((i - x) / r))), clamp01(r + 0.5 - Math.hypot(i - x, j - y))); } } };
/** One neem leaf: a long thin stalk from (x, y), `l` long, that sets out towards `to` and then hangs (`heavy`), with pairs of leaflets and one at its end. */
function leaf(x, y, l, to, heavy, tone, green) {
  const n = 13, pts = []; let a = to, px = x, py = y; for (let i = 0; i <= n; i += 1) { pts.push([px, py, a]); a += Math.atan2(Math.cos(a), Math.sin(a)) * (heavy / n) * (0.4 + 1.2 * (i / n)); px += (Math.cos(a) * l) / n; py += (Math.sin(a) * l) / n; } stalk(pts, 2.4, 1.1, [104 * tone, 104 * tone, 58 * tone]);
  for (let i = n; i >= 3; i -= 1) for (const s of i === n ? [0] : [-1, 1]) { const [qx, qy, qa] = pts[i], k = (i - 3) / (n - 3), size = l * (0.17 + 0.11 * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.16))) * mix(0.86, 1.12, random()), stands = qa + s * mix(1.12, 0.6, k) + 0.2 * (random() - 0.5); leaflet(qx, qy, size, stands + 0.22 * Math.sin(Math.PI / 2 - stands) * heavy, -s * 0.2, tone * mix(0.84, 1.12, random()), green); }
}
const Q = W / 2, cell = (cx, cy, make) => make(cx * Q, cy * Q), UP = -Math.PI / 2;
/** A loose spray: a thin twig from the middle that sinks, leaves that go out from it to both sides and hang; those behind are darker. `lean`: to which side it sinks. */
const spray = (lean, rows) => (x0, y0) => {
  const twig = Array.from({ length: 9 }, (_, i) => { const k = i / 8; return [x0 + Q * (0.5 + lean * 0.16 * k), y0 + Q * (0.3 + 0.02 * k + 0.2 * k * k)]; }), on = (k) => { const f = clamp01(k) * 7.999, i = Math.floor(f); return [mix(twig[i][0], twig[i + 1][0], f - i), mix(twig[i][1], twig[i + 1][1], f - i)]; };
  stalk(twig, 4.4, 2, [92, 80, 56]); rows.forEach(([k, side, up, long, r]) => { const [x, y] = on(k); leaf(x, y, Q * long, UP + side * up, 1.35, [0.56, 0.82, 1.04][r], GREENS[r]); });
};
// [where on the twig, to which side, how far from straight up, how long, 0 behind to 2 in front]
cell(0, 0, spray(0.8, [[0, -1, 0.35, 0.36, 0], [0.1, 1, 0.5, 0.38, 0], [0.1, -1, 1.25, 0.44, 0], [0.55, 1, 1.0, 0.44, 0], [0.4, -1, 2.3, 0.4, 0], [0.2, -1, 0.85, 0.42, 1], [0.35, 1, 1.35, 0.42, 1], [0.7, -1, 2.6, 0.42, 1], [0.95, 1, 1.9, 0.4, 1], [0.5, -1, 1.9, 0.36, 2], [1, 1, 2.7, 0.4, 2]]));
cell(1, 0, spray(-0.7, [[0, 1, 0.25, 0.37, 0], [0.05, -1, 0.7, 0.4, 0], [0.2, 1, 1.15, 0.45, 0], [0.6, -1, 1.3, 0.44, 0], [0.5, 1, 2.2, 0.42, 0], [0.1, 1, 0.75, 0.4, 1], [0.5, -1, 0.95, 0.4, 1], [0.8, 1, 2.5, 0.44, 1], [1, -1, 2.0, 0.38, 1], [0.6, 1, 1.75, 0.38, 2], [1, -1, 2.85, 0.41, 2]]));
cell(0, 1, spray(0.1, [[0, -1, 0.5, 0.38, 0], [0, 1, 0.65, 0.38, 0], [0.3, -1, 1.5, 0.46, 0], [0.3, 1, 1.45, 0.45, 0], [0.1, 1, 0.1, 0.33, 1], [0.5, -1, 1.05, 0.41, 1], [0.6, 1, 1.0, 0.42, 1], [0.9, -1, 2.35, 0.42, 1], [0.8, 1, 2.2, 0.4, 2], [1, 1, 3.05, 0.42, 2]]));
// A long one that only hangs, with air between its leaves.
cell(1, 1, (x, y) => { const pts = Array.from({ length: 10 }, (_, i) => [x + Q * (0.5 + 0.045 * Math.sin(i * 0.62)), y + Q * (0.03 + (0.6 * i) / 9)]); stalk(pts, 4.4, 1.8, [92, 80, 56]); [[1, -1, 0], [2, 1, 0], [3, -1, 1], [4, 1, 0], [5, -1, 0], [6, 1, 1], [7, -1, 2], [8, 1, 1], [9, -1, 2], [9, 1, 2]].forEach(([i, s, r]) => { const [qx, qy] = pts[i]; leaf(qx, qy, Q * mix(0.27, 0.35, random()), Math.PI / 2 - s * (i === 9 ? 0.25 : mix(1.35, 0.8, i / 9)), 0.9, [0.6, 0.84, 1.04][r], GREENS[r]); }); });
const out = Buffer.alloc(W * W * 4); for (let i = 0; i < out.length; i += 4) { const a = sheet[i + 3]; for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(a > 0 ? Math.min(255, sheet[i + c]) : [44, 74, 38][c]); out[i + 3] = Math.round(a * 255); }
// The empty places take the colour of what is near, or every edge would get a dark rim from afar.
const small = await sharp(out, { raw: { width: W, height: W, channels: 4 } }).resize(N, N, { kernel: 'lanczos3' }).raw().toBuffer(), wide = await sharp(small, { raw: { width: N, height: N, channels: 4 } }).blur(5).raw().toBuffer(), all = Buffer.alloc(N * N * 4);
for (let i = 0; i < all.length; i += 4) { const a = small[i + 3] / 255; for (let c = 0; c < 3; c += 1) all[i + c] = Math.round(mix(wide[i + c], small[i + c], a)); all[i + 3] = small[i + 3]; }
console.log(OUT, (await sharp(all, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 74, alphaQuality: 80 }).toFile(OUT)).size);
