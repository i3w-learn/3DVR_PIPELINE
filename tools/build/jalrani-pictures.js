// The photographs that what grows in the pond of "मछली जल की रानी है" wears (app/src/builders/jalrani*.js),
// put together from ones that lie in the project's own models:
//   app/assets/textures/jalrani_lotus.webp   above left: a lotus leaf from above, its veins and the hollow between them, in the green of a
//                                            real leaf ("realreeds"); above right: two petals ("reallotus"); below left: five blades of a
//                                            water plant ("realreeds"); below right: the heart of the lotus and a plume of reed
// Who made the models is in the project's credits (tools/build/credits.js), as for every model of the project.
//   node tools/build/jalrani-pictures.js
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { seeded } from '../../app/src/builders/random.js';

const OUT = 'app/assets/textures/', TAU = Math.PI * 2, N = 1024;
const mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => Math.max(0, Math.min(1, k)), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** Smooth unevenness that comes round to itself, `n` lumps across, from 0 to 1. */
function lumps(seed, n) {
  const random = seeded(seed), grid = Float32Array.from({ length: n * n }, () => random());
  return (u, v) => { const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => grid[(((q % n) + n) % n) * n + (((p % n) + n) % n)]; return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };
}
/** The nth picture inside a model. */
async function inside(model, n) {
  const b = await fs.readFile(`app/assets/models/${model}.glb`), long = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + long)), v = json.bufferViews[json.images[n].bufferView], at = 28 + long + (v.byteOffset ?? 0);
  return b.subarray(at, at + v.byteLength);
}
const raw = async (input) => { const { data, info } = await (Buffer.isBuffer(input) ? sharp(input) : input).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height }; };
const sheet = new Float32Array(N * N * 4), put = (x, y, c, a) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const k = (y * N + x) * 4; sheet[k] = c[0]; sheet[k + 1] = c[1]; sheet[k + 2] = c[2]; sheet[k + 3] = a; };

/* The leaf. */
{
  const size = 512, green = await raw(sharp(await inside('realreeds', 0)).extract({ left: 90, top: 380, width: 600, height: 600 }).resize(size, size)), uneven = lumps(5, 7), fine = lumps(9, 31), veins = 21;
  let mean = [0, 0, 0]; for (let i = 0; i < size * size; i += 1) for (let c = 0; c < 3; c += 1) mean[c] += green.d[i * 4 + c] / (size * size);
  for (let j = 0; j < size; j += 1) for (let i = 0; i < size; i += 1) {
    const x = (i + 0.5) / 256 - 1, y = (j + 0.5) / 256 - 1, a = Math.atan2(y, x), edge = 0.955 + 0.018 * Math.sin(a * 5 + 1) + 0.012 * Math.sin(a * 11 + 2) + 0.006 * Math.sin(a * 23), r = Math.hypot(x, y) / edge;
    // Main veins from the middle; each forks twice on its way out.
    const wob = 0.03 * Math.sin(r * 9 + a * 3), t = ((a + wob) / TAU + 1) * veins, d1 = Math.abs(t - Math.round(t)) / veins * TAU * r;
    const fork = (from, side) => { if (r < from) return 1; const f = (r - from) * side, u = t - Math.floor(t) - 0.5, off = Math.min(Math.abs(u - (0.5 - f)), Math.abs(u + (0.5 - f))); return off / veins * TAU * r; };
    const line = (d, w) => Math.exp(-((d / w) ** 2)), v = Math.max(line(d1, 0.0125 * (1.35 - r)), 0.75 * line(fork(0.42, 0.62), 0.008), 0.5 * line(fork(0.66, 0.9), 0.006)), hollow = smooth(Math.min(d1, fork(0.42, 0.62)) / 0.05);
    const k = (j * size + i) * 4, u = uneven(i / size, j / size), f = fine(i / size, j / size), photo = [0, 1, 2].map((c) => green.d[k + c] / mean[c]), base = [mix(74, 104, u), mix(126, 150, u), mix(78, 62, u)], tone = (0.78 + 0.34 * hollow) * (0.86 + 0.3 * f) * mix(1.12, 0.94, r);
    const c = base.map((b, n) => mix(b * photo[n] ** 0.8 * tone, [186, 206, 132][n], 0.62 * v)), heart = smooth((0.11 - r) / 0.05), rim = smooth((r - 0.955) / 0.04), dry = smooth((u - 0.7) / 0.15) * smooth((r - 0.75) / 0.2);
    for (let n = 0; n < 3; n += 1) c[n] = mix(mix(mix(c[n], [205, 214, 150][n], heart * 0.8), [150, 132, 62][n], rim * 0.55), [176, 150, 72][n], dry * 0.5);
    put(i, j, c, smooth((1 - r) * 60));
  }
}
/* What is taken from pictures, with their own edges. */
const lay = async (image, box, x0, y0, w, h, alpha, tone = (c) => c) => {
  const p = await raw(sharp(image).extract(box).resize(w, h, { fit: 'fill' })); for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const k = (j * w + i) * 4, c = [p.d[k], p.d[k + 1], p.d[k + 2]]; put(x0 + i, y0 + j, tone(c, i / w, j / h), alpha(c, p.d[k + 3], i / w, j / h)); }
};
const lotus = await inside('reallotus', 0), blades = await inside('realreeds', 2), bright = (c) => smooth((Math.max(...c) - 40) / 60) * (c[2] > c[0] + 4 ? 0 : 1);
await lay(lotus, { left: 300, top: 8, width: 212, height: 510 }, 516, 4, 248, 504, bright); await lay(lotus, { left: 534, top: 8, width: 212, height: 510 }, 772, 4, 248, 504, bright);
await lay(blades, { left: 0, top: 10, width: 560, height: 990 }, 0, 516, 512, 504, (c, a) => a / 255);
await lay(lotus, { left: 4, top: 512, width: 500, height: 500 }, 516, 516, 248, 248, (c, a, u, v) => smooth((0.47 - Math.hypot(u - 0.5, v - 0.5)) * 40), (c) => [c[0] * 1.02, mix(c[1], c[0] * 0.75, 0.5), c[2] * 0.35]);
await lay(blades, { left: 590, top: 20, width: 380, height: 490 }, 768, 516, 252, 252, (c, a) => a / 255);

/* The empty places get the colour of what is near, or every edge would have a dark rim from afar. */
const out = Buffer.alloc(N * N * 4); for (let i = 0; i < out.length; i += 4) { for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(Math.max(0, Math.min(255, sheet[i + c]))) * (sheet[i + 3] > 0.02 ? 1 : 0); out[i + 3] = Math.round(clamp01(sheet[i + 3]) * 255); }
const near = []; for (const s of [3, 9, 24]) near.push(await sharp(out, { raw: { width: N, height: N, channels: 4 } }).blur(s).raw().toBuffer());
for (let i = 0; i < out.length; i += 4) if (out[i + 3] < 250) { const a = out[i + 3] / 255, w = near.find((b) => b[i + 3] > 12); for (let c = 0; c < 3; c += 1) out[i + c] = Math.round(mix(w ? w[i + c] : [96, 120, 60][c], out[i + c], a * a)); if (!out[i + 3]) out[i + 3] = 1; }
await sharp(out, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(`${OUT}jalrani_lotus.webp`);
console.log(`${OUT}jalrani_lotus.webp ${(await fs.stat(`${OUT}jalrani_lotus.webp`)).size}`);
