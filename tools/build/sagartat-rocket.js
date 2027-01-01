#!/usr/bin/env node
/**
 * Paints the skin of the children's rocket in "Counting back to zero": colour, relief, and how rough, how metallic and how open each spot is.
 *
 *   node tools/build/sagartat-rocket.js        writes app/assets/textures/sagartat_rocket.webp, sagartat_rocket_n.webp, sagartat_rocket_m.webp
 *
 * All out of numbers: hammered copper with the colours of heat, staves with worn paint, polished metal sheets with rivets, dents and fine scratches,
 * a painted nose with stars. Measures: app/src/builders/sagartat-roop.js. Across is once round (the window in the middle), up is the height.
 */
import path from 'node:path';
import sharp from 'sharp';
import { TEXTURES_DIR } from '../lib/paths.js';
import { HIGH, LOW, PARTS, WINDOW, radiusAt } from '../../app/src/builders/sagartat-roop.js';

const W = 2048, H = 1280, TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, ramp = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const hash = (x, y, o = 1) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(o | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Noise that closes round the body: `n` cells once round. */
const noise = (u, y, n, o) => { const x = u * n, i = Math.floor(x), j = Math.floor(y), f = (k) => k * k * (3 - 2 * k), a = f(x - i), b = f(y - j), q = (p, r) => hash(((p % n) + n) % n, r, o); return mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); };
const fbm = (u, y, n, o, many = 4) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < many; k += 1) { s += a * noise(u, y, n, o + k); t += a; a *= 0.5; n *= 2; y *= 2; } return s / t; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const C = { copper: hex('#c4774c'), heat: hex('#7a5a86'), blue: hex('#54759a'), teal: hex('#11616a'), tealDeep: hex('#0b454e'), cream: hex('#f4e6c6'), red: hex('#c22c1c'), redDeep: hex('#8e1b12'), wood: hex('#a9764a'), woodDark: hex('#5b3a22'), metal: hex('#d6d5d0'), metalDark: hex('#8d8d8c'), gold: hex('#eaae2c'), grime: hex('#3a2f28'), under: hex('#ddc9a0') };

/** A row of round heads: distance to the nearest of `n` round the body at height `y0`. */
const heads = (u, y, r, n, y0, off = 0) => { const x = (u * n + off) % 1; return Math.hypot(((x - 0.5) / n) * TAU * r, y - y0); };
const star = (x, y, r) => { const a = Math.atan2(x, y), k = TAU / 5, q = Math.abs(((a % k) + k * 1.5) % k - k / 2), d = Math.hypot(x, y), p = [d * Math.cos(q), d * Math.sin(q)]; const A = [r, 0], B = [r * 0.46 * Math.cos(k / 2), r * 0.46 * Math.sin(k / 2)], e = [B[0] - A[0], B[1] - A[1]]; return ((p[0] - A[0]) * e[1] - (p[1] - A[1]) * e[0]) / Math.hypot(...e); };

const high = new Float32Array(W * H), color = Buffer.alloc(W * H * 3), how = Buffer.alloc(W * H * 3);
for (let j = 0; j < H; j += 1) {
  const y = mix(HIGH, LOW, (j + 0.5) / H), r = radiusAt(y), hoop = Math.min(...[PARTS.staves, PARTS.metal, PARTS.nose].map((p) => Math.abs(y - p)));
  for (let i = 0; i < W; i += 1) {
    const u = (i + 0.5) / W, x = (u - 0.5) * TAU * r; let c, h = 0, rough, metal, open = 1; const grime = fbm(u, y * 14, 18, 40), fine = noise(u, y * 420, 1100, 61);
    if (y < PARTS.staves) { // copper, beaten by hand: each blow a shallow dish
      let near = 9; const n = 44, gx = u * n, gy = (y / (TAU * 0.15)) * n, a = Math.floor(gx), b = Math.floor(gy); for (let p = -1; p <= 1; p += 1) for (let q = -1; q <= 1; q += 1) { const k = ((a + p) % n + n) % n, d = Math.hypot(a + p + 0.2 + 0.6 * hash(k, b + q, 3) - gx, b + q + 0.2 + 0.6 * hash(k, b + q, 4) - gy); near = Math.min(near, d); }
      h = 0.0012 * Math.min(1, near * near * 1.6); c = lay(C.copper, hex('#8c4a2c'), 0.35 * grime + 0.18 * near); const hot = ramp(0.265, 0.14, y + 0.03 * (grime - 0.5)); c = lay(c, C.heat, 0.75 * hot * (1 - hot) * 3); c = lay(c, C.blue, 0.7 * ramp(0.6, 1, hot)); rough = 0.26 + 0.18 * grime + 0.10 * hot; metal = 1;
      const seam = Math.abs(((u * 3 + 0.5) % 1) - 0.5) / 3 * TAU * r; h -= 0.002 * ramp(0.004, 0.0012, seam); open = Math.min(open, ramp(0.0, 0.005, seam) * 0.5 + 0.5); for (const y0 of [0.300]) { const d = heads(u, y, r, 24, y0); h += 0.0042 * Math.sqrt(Math.max(0, 1 - (d / 0.0075) ** 2)); open = Math.min(open, d < 0.0075 ? 1 : ramp(0.007, 0.012, d) * 0.4 + 0.6); }
    } else if (y < PARTS.metal || y > PARTS.nose) { // painted wood: staves side by side, the paint worn where hands and wind have been
      const nose = y > PARTS.nose, n = nose ? 14 : 20, s = u * n + (nose ? 0 : 0.5), k = Math.floor(s), f = s - k, edge = (Math.min(f, 1 - f) / n) * TAU * r, wave = fbm(u, y * 3 + hash(k, 2, 5) * 9, 160, 21, 3), grain = noise(u, y * 6 + hash(k, 2, 6) * 30, 700, 31), long = 0.5 + 0.5 * Math.sin((f * 7 + wave * 5 + hash(k, 1, 8) * 6) * 2.2);
      const tone = hash(k, 3, nose ? 12 : 11), base = nose ? lay(C.red, C.redDeep, 0.30 * tone + 0.25 * grime) : lay(C.teal, C.tealDeep, 0.40 * tone + 0.25 * grime); let paint = lay(base, nose ? hex('#e0553a') : hex('#2b8a90'), 0.16 * long + 0.12 * grain); let mark = 0;
      if (nose) { const yb = 1.108, band = Math.abs(y - yb) - 0.027; mark = ramp(0.0016, -0.0010, band); paint = lay(paint, lay(C.cream, hex('#d9c08c'), 0.35 * grime), mark); const m = 14, g = u * m, gk = g - Math.floor(g) - 0.5, st = star((gk / m) * TAU * r, y - yb + 0.001, 0.0195); paint = lay(paint, lay(C.gold, hex('#c98416'), 0.3 * grime), ramp(0.0010, -0.0010, st)); }
      else { /* a painted border of petals and dots, as on a village door */ const m = 20, g = u * m, gx = ((g - Math.floor(g)) - 0.5) / m * TAU * r, up = y - 0.545, petal = Math.max(Math.hypot(gx, up) - 0.0285, -up), heart = Math.max(Math.hypot(gx, up) - 0.0145, -up), dot = Math.hypot(((g + 0.5) % 1 - 0.5) / m * TAU * r, y - 0.592) - 0.0062, line = Math.abs(y - 0.537) - 0.0042, line2 = Math.abs(y - 0.612) - 0.0036; const cream = lay(C.cream, hex('#d9c08c'), 0.35 * grime); paint = lay(paint, cream, ramp(0.0009, -0.0009, Math.min(petal, line, line2))); paint = lay(paint, C.red, ramp(0.0009, -0.0009, heart)); paint = lay(paint, C.gold, ramp(0.0009, -0.0009, dot));
        const line3 = Math.abs(y - 0.372) - 0.0045; paint = lay(paint, cream, ramp(0.0009, -0.0009, line3)); }
      // Where the paint has gone: at the edges of the staves, near the hoops, in small flakes. First the ground coat shows, then the wood.
      const want = fbm(u, y * 40, 60, 71) + 0.24 * ramp(0.010, 0.0, edge) + 0.18 * ramp(0.035, 0.012, hoop) + 0.10 * (grain - 0.5), bare = ramp(0.815, 0.845, want), coat = ramp(0.785, 0.80, want); const wood = lay(C.wood, C.woodDark, 0.55 * long + 0.35 * grain);
      c = lay(lay(paint, C.under, coat), wood, bare); rough = mix(0.34 + 0.12 * grime, 0.78, bare); metal = 0; h = -0.0022 * ramp(0.0052, 0.0008, edge) - 0.00055 * bare - 0.0002 * coat + 0.00030 * long * (0.35 + bare) + 0.00016 * grain; open = 0.45 + 0.55 * ramp(0.0, 0.006, edge); c = lay(c, C.grime, 0.45 * ramp(0.0045, 0.0, edge) + 0.30 * ramp(0.03, 0.014, hoop) * grime);
      const nailY = nose ? [1.068] : [0.352, 0.622]; for (const y0 of nailY) { const d = heads(u, y, r, n, y0, nose ? 0 : 0.5); if (d < 0.0052) { c = lay(C.gold, hex('#8a6a2a'), 0.4); metal = 1; rough = 0.35; h = 0.0016 * Math.sqrt(1 - (d / 0.0052) ** 2); open = 1; } else open = Math.min(open, 0.6 + 0.4 * ramp(0.005, 0.009, d)); }
    } else { // polished sheets, riveted
      const n = 6, s = u * n + 0.5, k = Math.floor(s), f = s - k, side = (Math.min(f, 1 - f) / n) * TAU * r, sw = noise(u, y * 60, 90, 81), brushed = noise(u, y * 900, 40, 83), dent = fbm(u, y * 7, 9, 85, 3), top = PARTS.nose - y, low = y - PARTS.metal, rim = Math.min(top, low);
      c = lay(C.metal, C.metalDark, 0.14 * hash(k, 7, 9) + 0.22 * grime + 0.05 * brushed); rough = 0.17 + 0.16 * grime + 0.07 * brushed + 0.05 * sw; metal = 1; h = 0.0030 * (dent - 0.5) + 0.00005 * brushed;
      /* the marks of polishing by hand: long soft arcs */ rough += 0.06 * (0.5 + 0.5 * Math.sin(260 * Math.hypot(x - 0.05 * Math.sin(k * 2.1), y - 0.6 - 0.1 * hash(k, 5, 5))));
      h -= 0.0016 * ramp(0.0032, 0.0008, side); open = 0.5 + 0.5 * ramp(0.0004, 0.005, side); c = lay(c, C.grime, 0.55 * ramp(0.0030, 0.0, side));
      let d = 9; for (const sgn of [0.0135]) { const m = 21, g = ((y - PARTS.metal) / (PARTS.nose - PARTS.metal)) * m, gy = (g - Math.floor(g) - 0.5) / m * (PARTS.nose - PARTS.metal); d = Math.min(d, Math.hypot(side - sgn, gy)); } for (const y0 of [PARTS.metal + 0.030, PARTS.nose - 0.028]) d = Math.min(d, heads(u, y, r, 42, y0)); const wr = Math.hypot(x, y - WINDOW.y); if (wr < WINDOW.ring + 0.012) d = 9; if (d < 0.0062) { h = 0.0036 * Math.sqrt(1 - (d / 0.0062) ** 2); rough = 0.2; c = lay(C.metal, C.metalDark, 0.15); open = 1; } else { open = Math.min(open, 0.55 + 0.45 * ramp(0.006, 0.0115, d)); c = lay(c, C.grime, 0.30 * ramp(0.011, 0.006, d) * grime); }
      const scratch = noise(u + 0.0009 * (y * 300 % 7), y * 5, 1300, 91); if (scratch > 0.965) { rough += 0.16; h -= 0.00012; } c = lay(c, hex('#b8a68a'), 0.20 * ramp(0.06, 0.0, rim) * grime); open *= mix(1, 0.7, ramp(WINDOW.ring + 0.03, WINDOW.ring, wr));
    }
    open *= mix(0.55, 1, ramp(0.006, 0.026, hoop)); rough = clamp01(rough + 0.03 * (fine - 0.5)); const o = (j * W + i) * 3; high[j * W + i] = h; for (let q = 0; q < 3; q += 1) color[o + q] = Math.round(255 * clamp01(c[q])); how[o] = Math.round(255 * open); how[o + 1] = Math.round(255 * rough); how[o + 2] = Math.round(255 * metal);
  }
}
const lean = Buffer.alloc(W * H * 3), py = (HIGH - LOW) / H; for (let j = 0; j < H; j += 1) { const y = mix(HIGH, LOW, (j + 0.5) / H), px = Math.max(0.02, radiusAt(y)) * TAU / W; for (let i = 0; i < W; i += 1) { const g = (a, b) => high[Math.min(H - 1, Math.max(0, b)) * W + ((a + W) % W)], dx = (g(i + 1, j) - g(i - 1, j)) / (2 * px), dy = (g(i, j - 1) - g(i, j + 1)) / (2 * py), l = Math.hypot(dx, dy, 1), o = (j * W + i) * 3; lean[o] = Math.round(127.5 * (1 - dx / l)); lean[o + 1] = Math.round(127.5 * (1 - dy / l)); lean[o + 2] = Math.round(127.5 * (1 + 1 / l)); } }
const raw = { raw: { width: W, height: H, channels: 3 } }, put = async (b, name, quality) => { const { size } = await sharp(b, raw).webp({ quality, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, name)); console.log(`${name} ${Math.round(size / 1024)} KB`); };
await put(color, 'sagartat_rocket.webp', 88); await put(lean, 'sagartat_rocket_n.webp', 90); await put(how, 'sagartat_rocket_m.webp', 86);
