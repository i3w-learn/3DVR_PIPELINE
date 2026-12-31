// The marigold of "Patterns" (app/src/builders/rangoli-cheez.js): the skin of a full round head, painted petal by petal out of numbers.
//   app/assets/textures/rangoli_genda.webp   once round (left to right), from the face to the stalk (top to bottom). red: how light the petal is,
//                                            green: how far it stands out, blue: its pale hem
//   node tools/build/rangoli-genda.js
import path from 'node:path';
import sharp from 'sharp';

const W = 768, H = 384, OUT = process.env.OUT ?? 'app/assets/textures', TAU = Math.PI * 2, clamp01 = (k) => Math.max(0, Math.min(1, k)), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 747796405) + 2891336453) >>> 0; let w = Math.imul(((seed >>> ((seed >>> 28) + 4)) ^ seed) >>> 0, 277803737) >>> 0; w = ((w >>> 22) ^ w) >>> 0; return w / 4294967296; };
const px = new Float32Array(W * H * 3).fill(0.04), rings = 14, dirs = Array.from({ length: H }, (_, j) => { const th = ((j + 0.5) / H) * Math.PI; return [Math.sin(th), Math.cos(th)]; });
/** One petal: `th`, `ph` where its middle is, `long` and `wide` half of it, as angles; its tip looks away from the face. */
function petal(th, ph, long, wide, tone, lift) {
  const turn = (rnd() - 0.5) * 0.7, f1 = rnd() * TAU, f2 = rnd() * TAU, D = [Math.sin(th) * Math.sin(ph), Math.cos(th), Math.sin(th) * Math.cos(ph)], T0 = [Math.cos(th) * Math.sin(ph), -Math.sin(th), Math.cos(th) * Math.cos(ph)], B0 = [Math.cos(ph), 0, -Math.sin(ph)], C = Math.cos(turn), S = Math.sin(turn), T = T0.map((v, q) => v * C + B0[q] * S), B = B0.map((v, q) => v * C - T0[q] * S), far = long * 1.25 + 0.02;
  for (let j = Math.max(0, Math.floor(((th - far) / Math.PI) * H)); j < Math.min(H, Math.ceil(((th + far) / Math.PI) * H)); j += 1) {
    const [s, c] = dirs[j], half = th < far || Math.PI - th < far ? Math.PI : Math.asin(Math.min(1, Math.sin(Math.min(1.57, far)) / Math.max(0.05, Math.sin(th)))) + 0.05, a = Math.floor(((ph - half) / TAU) * W), b = Math.ceil(((ph + half) / TAU) * W);
    for (let i = a; i <= b && i < a + W; i += 1) {
      const p = ((i + 0.5) / W) * TAU, d = [s * Math.sin(p), c, s * Math.cos(p)], y = d[0] * T[0] + d[1] * T[1] + d[2] * T[2], x = d[0] * B[0] + d[1] * B[1] + d[2] * B[2]; if (d[0] * D[0] + d[1] * D[1] + d[2] * D[2] < 0.3) continue; const u = (y / long + 1) / 2, v = x / wide; if (u < 0 || Math.abs(v) > 1.15) continue;
      /* the edge goes in and out: a deep notch, small teeth */ const edge = 1 + 0.050 * Math.cos(v * 7.5 + 0.7 * Math.sin(f1)) + 0.022 * Math.sin(v * 17 + f2) - 0.34 * Math.abs(v) ** 2.6, w = 0.62 + 0.38 * smooth(u * 1.6); if (Math.abs(v) > w) continue; const k = u / edge; if (k > 1) continue; const q = (j * W + (((i % W) + W) % W)) * 3, wave = Math.cos(v * 7.5 + 0.7 * Math.sin(f1)), cover = smooth((1 - k) / 0.05) * smooth((w - Math.abs(v)) / 0.08), vein = 0.93 + 0.07 * Math.cos(v * 13 + f1), hem = smooth((k - 0.80) / 0.14);
      const light = tone * (mix(0.10, 0.92, smooth((k - 0.34) * 1.7)) * vein * (1 - 0.30 * v * v) + 0.10 * wave * smooth((k - 0.5) / 0.4)) + 0.10 * hem, high = lift * (0.25 + 0.75 * k ** 1.4) - 0.16 * v * v + 0.10 * wave * smooth((k - 0.45) / 0.5); [light, high, hem * (0.6 + 0.4 * wave)].forEach((n, z) => { px[q + z] = mix(px[q + z], clamp01(n), cover); });
    }
  }
}
/* from the stalk to the face: what is nearer to the face lies over the others */
for (let r = rings - 1; r >= 0; r -= 1) { const k = r / (rings - 1), th = 0.05 + 2.72 * k ** 1.04, many = r ? Math.max(5, Math.round(15 * Math.sin(Math.min(th, Math.PI - th * 0.8)) + 3.5)) : 4; for (let i = 0; i < many; i += 1) petal(th + 0.05 * (rnd() - 0.5), ((i + 0.5 * (r % 2) + 0.35 * (rnd() - 0.5)) / many) * TAU, mix(0.15, 0.30, smooth(k * 1.8)) * (0.92 + 0.2 * rnd()), mix(0.14, 0.235, smooth(k * 1.5)) * (0.9 + 0.3 * rnd()), 0.82 + 0.3 * rnd(), 0.86 + 0.14 * rnd()); }
const out = Buffer.alloc(W * H * 3); for (let i = 0; i < px.length; i += 1) out[i] = Math.round(255 * clamp01(px[i]));
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 92, smartSubsample: true }).toFile(path.join(OUT, 'rangoli_genda.webp')); console.log('rangoli_genda.webp');
