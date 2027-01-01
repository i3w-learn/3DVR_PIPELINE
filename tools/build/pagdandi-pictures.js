// The pictures of "The Hare and the Tortoise" (app/src/builders/pagdandi*.js), worked out as numbers:
//   app/assets/textures/pagdandi_shell.webp   the shell of an Indian star tortoise laid out flat, its top in the middle: on every
//                                             dark plate yellow rays run out from a yellow heart; the alpha says how high the horn stands (rings of growth, grooves)
//   node tools/build/pagdandi-pictures.js [shell]
// No picture of anybody else is in it. Where the plates lie comes from tools/build/pagdandi-shapes.js, so shape and picture fit.
import sharp from 'sharp';
import { hex, mix, clamp01, smooth, tone } from './pagdandi-clay.js';
import { plateAt } from './pagdandi-shapes.js';

const OUT = new URL('../../app/assets/textures/', import.meta.url).pathname, some = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const noise = (seed) => (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => some(p + q * 57.3, seed); return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b); };

async function shell(N = 1024) {
  const out = Buffer.alloc(N * N * 4), n1 = noise(3), n2 = noise(7), n3 = noise(11), dark = hex('#432816'), brown = hex('#643f20'), gold = hex('#cc9a4a'), pale = hex('#dfba78'), groove = hex('#2c1a0f');
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = ((i + 0.5) / N - 0.5) / 0.49, v = (0.5 - (j + 0.5) / N) / 0.49, rho = Math.min(1, Math.hypot(u, v)), th = Math.atan2(u, v), s = plateAt(rho, th), grain = n3(i * 0.35, j * 0.35), wob = 0.16 * (n1(i * 0.03, j * 0.03) - 0.5);
    // Rays: each plate has its own number of them, none quite like the next; they grow wider outwards.
    const rim = s.who >= 20, rays = rim ? 3 : 6 + Math.floor(some(s.who, 2) * 2), t = ((s.turn + wob * 1.4) / (Math.PI * 2)) * rays + some(s.who, 5), own = Math.floor(t), mid = Math.abs(t - own - 0.5) * 2, wide = 0.32 + 0.1 * some(own + s.who * 13, 3), edge = 0.15 + 0.05 / (0.2 + s.far), ray = 1 - smooth((mid - wide) / edge), heart = 1 - smooth((s.far - (rim ? 0.2 : 0.2) + wob * 0.5) / 0.16);
    let c = tone(dark, brown, 0.65 * n2(i * 0.02, j * 0.05) * smooth(s.far * 1.5) + 0.25 * grain); const yellow = tone(gold, pale, 0.55 * n1(i * 0.06, j * 0.06) + 0.3 * (1 - s.far)); c = tone(c, yellow, Math.max(heart, ray * (rim ? 0.9 : smooth((1.12 - s.far) / 0.2) * 0.96)) * (0.9 + 0.1 * grain));
    const ring = 0.5 + 0.5 * Math.sin((s.far + 0.12 * wob) * 58 + 2 * n1(i * 0.02, j * 0.02)), worn = n2(i * 0.012 + 9, j * 0.012); c = c.map((q) => q * mix(0.93, 1.03, ring) * mix(0.88, 1.08, worn)); c = tone(groove, c, 0.3 + 0.7 * s.up);
    const high = clamp01(s.up * (0.62 + 0.1 * ring * smooth(s.far * 4) + 0.08 * grain) + 0.03); const k = (j * N + i) * 4; for (let q = 0; q < 3; q += 1) out[k + q] = Math.round(clamp01(c[q]) * 255); out[k + 3] = Math.round(80 + 175 * high);
  }
  await sharp(out, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(`${OUT}pagdandi_shell.webp`); console.log('pagdandi_shell.webp');
}
const only = process.argv[2]; if (!only || only === 'shell') await shell();
