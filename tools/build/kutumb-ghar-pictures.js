#!/usr/bin/env node
/**
 * The pictures of the home of "My family", painted from numbers: the sunny court behind the pillars (soft, as a camera sees what is far), limewash,
 * the red floor with its border, old teak, the woven rug and the cover of the sofa, and what the room looks like all round (for the light from it).
 *
 *   node tools/build/kutumb-ghar-pictures.js     writes app/assets/textures/kutumb_yard|wall|floor|wood|rug|cover.webp and app/assets/hdri/kutumb.jpg
 */
import path from 'node:path';
import sharp from 'sharp';

import { ROOT, TEXTURES_DIR } from '../lib/paths.js';
import { TAU, clamp01, dice, len, mix, noise, ramp } from './kutumb-form.js';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255), lay = (a, b, k) => { const q = clamp01(k); return [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q)]; }, lit = (c, k) => c.map((v) => v * k);
const paint = (W, H, fn) => { const out = Buffer.alloc(W * H * 3); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 3) { const c = fn((i + 0.5) / W, 1 - (j + 0.5) / H); for (let q = 0; q < 3; q += 1) out[o + q] = Math.round(255 * clamp01(c[q])); } return sharp(out, { raw: { width: W, height: H, channels: 3 } }); };
const webp = async (img, name, quality = 84) => { const info = await img.webp({ quality, smartSubsample: true, effort: 5 }).toFile(path.join(TEXTURES_DIR, `kutumb_${name}.webp`)); console.log(`kutumb_${name}.webp ${info.width}x${info.height} ${Math.round(info.size / 1024)} KB`); };
/** Clouds that repeat: `n` waves across the tile. */
const tiled = (u, v, n, own = 0) => { const a = u * n, b = v * n, x = a % n, y = b % n, k = ramp(n - 1, n, x), l = ramp(n - 1, n, y), f = (p, q) => noise(p + own * 17, q + own * 5); return mix(mix(f(x, y), f(x - n, y), k), mix(f(x, y - n), f(x - n, y - n), k), l); };
const soft = (d, e) => ramp(e, -e, d);

/* the court in the last sun: 4.6 m wide, 3.6 m high */
{
  const W = 1024, H = 800, SKY = hex('#bcd3e2'), GLOW = hex('#ffe3b0'), WALL = hex('#e7b878'), SHADE = hex('#a8744c'), DOOR = hex('#2f7f8c'), LEAF = hex('#5d7a34'), DARK = hex('#34481f'), PINK = hex('#d8527f'), TILE = hex('#b2603d'), GROUND = hex('#d49a68');
  const img = paint(W, H, (u, v) => {
    const x = u * 4.6, y = v * 3.6; let c = lay(GLOW, SKY, ramp(2.5, 3.6, y)); const far = noise(x * 2.2, 1) * 0.35 + 2.55; c = lay(c, lay(LEAF, GLOW, 0.4), soft(y - far - 0.12 * noise(x * 9, y * 9), 0.05));
    // The house across the court: a tiled edge, three arches in the shade, a blue door.
    if (y < 2.36) { c = lay(WALL, lit(WALL, 0.9), noise(x * 3, y * 3)); c = lay(c, hex('#ffd99a'), 0.45 * ramp(1.2, 2.4, y + 0.3 * x - 0.6)); for (let i = 0; i < 4; i += 1) { const cx = 0.35 + i * 1.22, w = 0.4, d = y < 1.45 ? Math.abs(x - cx) - w : len(x - cx, (y - 1.45) * 1.1) - w; c = lay(c, lay(SHADE, hex('#7c4f36'), ramp(0.4, 1.9, y)), soft(d, 0.02)); if (i === 2) c = lay(c, lit(DOOR, 0.75 + 0.25 * ramp(0.02, 0.05, Math.abs(x - cx))), soft(Math.max(Math.abs(x - cx) - 0.27, y - 1.5), 0.015)); c = lay(c, hex('#f6d6a0'), 0.7 * soft(Math.abs(d - 0.045) - 0.025, 0.012)); } }
    if (y > 2.3 && y < 2.5) c = lay(lit(TILE, 0.8 + 0.35 * Math.abs(Math.sin(x * 26))), hex('#ffcf96'), 0.35 * ramp(2.3, 2.5, y));
    if (y < 0.42) c = lay(GROUND, hex('#f3c78c'), 0.8 * ramp(0.05, 0.4, y) * (0.6 + 0.4 * noise(x * 4, y * 9)));
    // A creeper with pink flowers comes over the wall.
    { const d = len((x - 3.75) / 1.0, (y - 2.45) / 0.62) + 0.35 * (noise(x * 6, y * 6) - 0.5) + 0.16 * (noise(x * 19, y * 19) - 0.5); c = lay(c, lay(DARK, LEAF, noise(x * 11, y * 11) * 1.2), soft(d - 0.9, 0.06)); if (d < 0.95) c = lay(c, lay(PINK, hex('#f59ab4'), noise(x * 30, y * 30)), ramp(0.56, 0.66, noise(x * 15 + 4, y * 15)) * soft(d - 0.9, 0.08)); }
    { const d = len((x - 0.1) / 0.7, (y - 1.0) / 1.0) + 0.4 * (noise(x * 5 + 9, y * 5) - 0.5); c = lay(c, lay(DARK, lay(LEAF, hex('#c9c05a'), 0.4), noise(x * 10, y * 10 + 3) * 1.1), soft(d - 0.75, 0.06)); }
    return lay(c, GLOW, 0.14);
  }); await webp(img.blur(5), 'yard', 80);
}
/* limewash: broad soft brush marks, hardly seen */
await webp(paint(512, 512, (u, v) => { const a = tiled(u, v, 3, 1) - 0.5, b = tiled(u + 0.02 * Math.sin(v * TAU * 3), v, 9, 2) - 0.5, d = tiled(u, v, 48, 3) - 0.5, k = 1 + 0.05 * a + 0.035 * b + 0.02 * d; return [0.965 * k, 0.955 * k, 0.94 * k * (1 + 0.02 * a)]; }), 'wall', 80);
/* the floor: red oxide, rubbed smooth for many years; 1.2 m tiles with a thin cream line */
await webp(paint(1024, 1024, (u, v) => { const R = hex('#9c4a31'), D = hex('#7e3a28'), L = hex('#b86146'), CREAM = hex('#d9b48a'); let c = lay(R, D, 0.75 * tiled(u, v, 4, 5)); c = lay(c, L, 0.5 * ramp(0.45, 0.8, tiled(u, v, 7, 6))); const e = Math.min(u, 1 - u, v, 1 - v); c = lay(c, CREAM, 0.6 * soft(Math.abs(e - 0.045) - 0.006, 0.0025)); { const x = Math.abs(u - 0.5), y = Math.abs(v - 0.5); void x; void y; } c = lay(c, lit(D, 0.7), 0.7 * soft(e - 0.0018, 0.0014)); { const q = len(0.5 - Math.abs(u - 0.5), 0.5 - Math.abs(v - 0.5)); c = lay(c, CREAM, 0.55 * soft(q - 0.03, 0.003)); } return lit(c, 0.97 + 0.06 * tiled(u, v, 60, 7)); }), 'floor', 82);
/* old teak: the grain runs along v */
await webp(paint(512, 512, (u, v) => { const A = hex('#7a4a2a'), B = hex('#4e2c18'), C = hex('#a16a3d'), w = u * 6 + 0.5 * (tiled(u, v, 2, 8) - 0.5) * 3, ring = 0.5 + 0.5 * Math.sin((w + 0.6 * tiled(u, v, 3, 9)) * TAU), fine = tiled(u * 1, v * 0.125, 64, 10); let c = lay(A, B, 0.7 * ring ** 2); c = lay(c, C, 0.35 * ramp(0.5, 0.9, tiled(u, v, 4, 11))); return lit(c, 0.84 + 0.3 * fine); }), 'wood', 82);
/* the rug: a dhurrie of indigo, madder and cream */
await webp(paint(1024, 640, (u, v) => {
  const IND = hex('#2c4a6e'), MAD = hex('#a93d2e'), CREAM = hex('#ead8b4'), OCH = hex('#d59a3c'), x = Math.min(u, 1 - u) * 1.6, y = Math.min(v, 1 - v), e = Math.min(x, y), step = (a, n) => Math.floor(a * n) / n; let c = MAD; { const a = (u * 1.6 * 5) % 1, b = (v * 5) % 1, d = Math.abs(step(a, 10) + 0.05 - 0.5) + Math.abs(step(b, 10) + 0.05 - 0.5); c = d < 0.12 ? CREAM : d < 0.22 ? IND : d < 0.31 ? OCH : d > 0.86 ? CREAM : MAD; }
  if (e < 0.135) { c = IND; const along = e === x ? v * 12 : u * 1.6 * 12, a = Math.abs((along % 1) - 0.5) * 2, q = (e - 0.03) / 0.1; c = step(a, 6) * 0.8 + 0.1 > Math.abs(q - 0.5) * 2 ? CREAM : IND; } if (e < 0.036 || (e > 0.127 && e < 0.142)) c = OCH; if (e < 0.018) c = CREAM;
  const warp = 0.5 + 0.5 * Math.sin(u * TAU * 256), weft = 0.5 + 0.5 * Math.sin(v * TAU * 160 + (Math.floor(u * 512) % 2) * Math.PI); return lit(lay(c, hex('#ffffff'), 0.05 * noise(u * 40, v * 30)), 0.84 + 0.1 * weft + 0.05 * warp + 0.08 * (noise(u * 9, v * 140) - 0.5)); }), 'rug', 84);
/* the cover of the sofa: block print, small flowers in rows on warm cream */
{
  const R = dice(3); void R; await webp(paint(512, 512, (u, v) => { let c = hex('#ead5a8'); const RED = hex('#a8402c'), GREEN = hex('#5f7a3c'), BLUE = hex('#355a80'), n = 4; for (let r = 0; r < n; r += 1) for (let k = 0; k < n; k += 1) { const cx = (k + (r % 2 ? 0.75 : 0.25)) / n, cy = (r + 0.5) / n, x = u - cx - Math.round(u - cx), y = v - cy - Math.round(v - cy), d = len(x, y - 0.018), w = Math.atan2(y - 0.018, x), p = 0.042 * (0.62 + 0.38 * Math.abs(Math.cos(w * 2.5)) ** 0.7); c = lay(c, GREEN, soft(Math.abs(x + 0.01 * Math.sin(y * 60)) - 0.004, 0.0025) * soft(Math.abs(y + 0.045) - 0.035, 0.004)); for (const m of [1, -1]) { const lx = x * m - 0.02, ly = y + 0.045; c = lay(c, GREEN, soft(len((lx * 0.8 + ly * 0.6) / 0.022, (-lx * 0.6 + ly * 0.8) / 0.009) - 1, 0.2)); } c = lay(c, (r + k) % 2 ? RED : BLUE, soft(d - p, 0.003)); c = lay(c, hex('#e2a83c'), soft(d - 0.011, 0.003)); } const s = (v * 4) % 1; c = lay(c, RED, 0.55 * soft(Math.abs(s - 0.02) - 0.008, 0.006)); return lit(c, 0.9 + 0.07 * Math.sin(u * TAU * 128) * Math.sin(v * TAU * 128) + 0.05 * tiled(u, v, 30, 12)); }), 'cover', 84);
}
/* the room as it is seen all round, for the light that comes from it: u goes round (the middle is before the children), v from the floor up */
{
  const img = paint(512, 256, (u, v) => { const a = (u - 0.5) * TAU, h = (v - 0.5) * Math.PI, near = (t, w) => Math.exp(-((((a - t + Math.PI * 3) % TAU) - Math.PI) / w * (((a - t + Math.PI * 3) % TAU) - Math.PI) / w)); let c = lay(hex('#8a4b32'), hex('#d6b088'), ramp(-0.5, 0.05, h)); c = lay(c, hex('#e4cda6'), ramp(0.0, 0.5, h)); c = lay(c, hex('#8a6a4a'), ramp(0.75, 1.1, h)); c = lay(c, hex('#fff0cf'), 0.95 * near(-1.75, 0.55) * ramp(-0.25, -0.1, h) * ramp(0.85, 0.65, h)); c = lay(c, hex('#ffe9c4'), 0.8 * near(0.9, 0.4) * ramp(-0.2, -0.05, h) * ramp(0.7, 0.5, h)); return lay(c, hex('#ffe2b4'), 0.55 * near(Math.PI, 0.9) * ramp(-0.2, 0.1, h) * ramp(1, 0.7, h)); });
  const info = await img.blur(2.5).jpeg({ quality: 88 }).toFile(path.join(ROOT, 'app', 'assets', 'hdri', 'kutumb.jpg')); console.log(`hdri/kutumb.jpg ${Math.round(info.size / 1024)} KB`);
}
