#!/usr/bin/env node
/**
 * The hills round the town square in "What time is it? O'clock" (app/src/builders/samay-gagan.js) and its clouds.
 *
 *   node tools/build/samay-land.js [picture.png]
 *     writes app/assets/textures/samay_land.webp, samay_land_n.webp, samay_clouds.webp
 *
 * The hills are real heights (fields in steps, deodar woods tree by tree, blue ridges, the snows far behind), looked at from
 * the square: column by column, from near to far. No light is painted: kept is the colour of each spot, which way it looks and
 * how far off it is, so the lesson can light one and the same place at every hour.
 *
 *   samay_land.webp    colour, how much sky the spot sees already in it; alpha: land
 *   samay_land_n.webp  red: looks to the right, green: looks up, blue: how far (0 near, 1 thirty kilometres, by its logarithm)
 *   samay_clouds.webp  grey: how light a cloud is; alpha: how thick. Cut out of cloudy.jpg, a photograph of a sky (CC0, see
 *                      raw/hdri/cloudy.meta.json)
 */
import sharp from 'sharp';

const OUT = 'app/assets/textures/', RAD = Math.PI / 180, mix = (a, b, k) => a + (b - a) * k, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** The picture: degrees to each side, from below to above; taken at twice its size. */
const VIEW = { side: 80, low: -5, high: 17 }, TWICE = 2, W = 3072, H = Math.round((W * (VIEW.high - VIEW.low)) / (VIEW.side * 2)), w = W * TWICE, h = H * TWICE, PX = (VIEW.high - VIEW.low) / h;
const hash = (x, y, s) => { let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(i, j, s), hash(i + 1, j, s), a), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), a), b); };
const cloud = (x, y, s, n = 4) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < n; i += 1) { v += a * noise(x * f, y * f, s + i * 13); a *= 0.5; f *= 2.03; } return v / (1 - 0.5 ** n); };
const ridge = (x, y, s, n = 5) => { let v = 0, a = 0.5, f = 1, q = 1; for (let i = 0; i < n; i += 1) { let k = 1 - Math.abs(2 * noise(x * f, y * f, s + i * 17) - 1); k *= k * q; q = clamp01(k * 1.7); v += a * k; a *= 0.5; f *= 2.07; } return v; };
/** A smooth line through points [degrees, value]. */
const curve = (pts) => (x) => { let i = 0; while (i < pts.length - 2 && x > pts[i + 1][0]) i += 1; const [a, p] = pts[i], [b, q] = pts[i + 1]; return mix(p, q, smooth((x - a) / (b - a))); };
/** How high each range stands, in degrees over the horizon. The low places are where the sun comes up (right) and goes down (left). */
const NEAR = curve([[-80, 5.5], [-55, 4.6], [-38, 2.4], [-26, 1.0], [0, 0.6], [24, 1.2], [36, 2.8], [52, 4.4], [80, 6]]), HILLS = curve([[-80, 6], [-50, 5.4], [-34, 3.8], [-22, 4.6], [-8, 3.2], [8, 3.6], [22, 4.4], [31, 2.8], [44, 5.2], [60, 6.4], [80, 6]]), BLUE = curve([[-80, 7], [-48, 6.0], [-30, 6.6], [-14, 5.6], [6, 6.6], [20, 5.6], [30, 4.4], [42, 6.4], [80, 7.6]]), SNOW = curve([[-80, 8], [-56, 9.5], [-44, 11.0], [-37, 8.4], [-29, 13.2], [-23, 9.6], [-12, 9.8], [-3, 12.2], [6, 9.4], [15, 9.0], [24, 11.6], [30, 7.6], [38, 8.4], [45, 11.8], [54, 9.2], [80, 9]]);
const hill = (r, at, wide) => { const k = (r - at) / wide; return k < -1 ? 0 : k < 0 ? smooth(1 + k) : 1; };
/** The bare land: height in metres, 0 at the square. */
function land(x, z, r, az) {
  let y = -1.2 - 26 * smooth((r - 34) / 160) - 30 * smooth((r - 150) / 420) + 1.4 * (cloud(x / 26, z / 26, 3, 3) - 0.5) * smooth((r - 30) / 40);
  if (r > 170) { const k = hill(r, 620, 440), e = Math.tan(NEAR(az) * RAD) * 620; y = mix(y, e + 26 * (ridge(x / 260, z / 260, 21, 4) - 0.35) + 9 * (cloud(x / 60, z / 60, 24, 3) - 0.5), k * 0.98); if (r > 640) y -= (r - 640) * 0.16; }
  if (r > 900) { const k = hill(r, 2500, 1500), e = Math.tan(HILLS(az) * RAD) * 2500; y = Math.max(y, mix(-60, e + 150 * (ridge(x / 900, z / 900, 41, 5) - 0.38), k) - Math.max(0, r - 2560) * 0.22); }
  if (r > 3600) { const k = hill(r, 7600, 3800), e = Math.tan(BLUE(az) * RAD) * 7600; y = Math.max(y, mix(-300, e + 520 * (ridge(x / 2700, z / 2700, 61, 5) - 0.4), k) - Math.max(0, r - 7800) * 0.25); }
  if (r > 12000) { const k = hill(r, 22000, 9500), e = Math.tan(SNOW(az) * RAD) * 22000; y = Math.max(y, mix(-900, e + 3300 * (ridge(x / 6200, z / 6200, 81, 7) - 0.42), k ** 1.15)); } return y;
}
/** Where woods stand, 0 to 1. */
const wood = (x, z, r) => (r < 95 ? 0 : smooth((cloud(x / 150, z / 150, 7, 4) - 0.44) * 9) * smooth((r - 95) / 60) * (1 - smooth((r - 3300) / 900)));
/** Trees as pointed cones, each at its own place in its own square of ground: [how high it adds, how near its middle, which]. */
function tree(x, z, dense, cell, tall, out) { const i = Math.floor(x / cell), j = Math.floor(z / cell); let best = 0, core = 0, who = 0; for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { const I = i + a, J = j + b, q = hash(I, J, 91); if (q > dense) continue; const cx = (I + 0.2 + 0.6 * hash(I, J, 92)) * cell, cz = (J + 0.2 + 0.6 * hash(I, J, 93)) * cell, t = tall * (0.6 + 0.6 * hash(I, J, 94)), wide = cell * (0.42 + 0.22 * hash(I, J, 95)), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz) / wide; if (d >= 1) continue; const spike = (1 - d) ** 0.9, y = t * spike * (0.86 + 0.28 * noise(Math.atan2(dz, dx) * 2.2 + I, d * 7 + J, 96)); if (y > best) { best = y; core = 1 - d; who = q / Math.max(dense, 0.01); } } out[0] = best; out[1] = core; out[2] = who; return out; }

const color = new Float32Array(w * h * 3), look = new Float32Array(w * h * 2), far = new Float32Array(w * h), full = new Uint8Array(w * h), T = [0, 0, 0], T2 = [0, 0, 0], t0 = Date.now();
const LOG = Math.log(30000 / 20), FIELD = [[0.30, 0.37, 0.13], [0.38, 0.40, 0.15], [0.46, 0.42, 0.18], [0.25, 0.35, 0.12], [0.52, 0.46, 0.22]];
for (let i = 0; i < w; i += 1) {
  const az = -VIEW.side + ((i + 0.5) / w) * VIEW.side * 2, sx = Math.sin(az * RAD), cz = -Math.cos(az * RAD); let row = h, r = 20, before = null;
  while (r < 30000 && row > 0) {
    const x = sx * r, z = cz * r, ground = land(x, z, r, az), dense = wood(x, z, r) * 0.96; let y = ground, wooded = 0; T[0] = T[1] = T[2] = 0;
    if (r < 3600 && r > 90) { const cell = r < 700 ? 6.4 : r < 1500 ? 9 : 15, tall = r < 700 ? 12.5 : r < 1500 ? 14 : 17; tree(x, z, Math.max(dense, r < 420 ? 0.018 : 0.01), cell, tall, T); y += T[0]; wooded = T[0] > 0.6 ? 1 : 0; }
    const el = Math.atan2(y - 1.4, r) / RAD, top = Math.floor((VIEW.high - el) / PX); if (top < row) {
      /* which way it looks: from the heights round it */ const e = Math.max(0.5, r * 0.0018), hx = (land(x + e, z, Math.hypot(x + e, z), Math.atan2(x + e, -z) / RAD) - land(x - e, z, Math.hypot(x - e, z), Math.atan2(x - e, -z) / RAD)) / (2 * e), hz = (land(x, z + e, Math.hypot(x, z + e), Math.atan2(x, -z - e) / RAD) - land(x, z - e, Math.hypot(x, z - e), Math.atan2(x, -z + e) / RAD)) / (2 * e); let nx = -hx, nz = -hz, ny = 1, c, sky = 1; const steep = Math.hypot(hx, hz);
      if (wooded) { const q = 0.35; tree(x + q, z, Math.max(dense, r < 420 ? 0.018 : 0.01), r < 700 ? 6.4 : r < 1500 ? 9 : 15, r < 700 ? 12.5 : r < 1500 ? 14 : 17, T2); const gx = (T2[0] - T[0]) / q; tree(x, z + q, Math.max(dense, r < 420 ? 0.018 : 0.01), r < 700 ? 6.4 : r < 1500 ? 9 : 15, r < 700 ? 12.5 : r < 1500 ? 14 : 17, T2); const gz = (T2[0] - T[0]) / q; nx -= clamp01(Math.abs(gx) / 6) * Math.sign(gx) * 1.4; nz -= clamp01(Math.abs(gz) / 6) * Math.sign(gz) * 1.4; const k = T[2], dark = 0.5 + 0.5 * smooth(T[0] / 9); c = [mix(0.085, 0.17, k * k) * dark, mix(0.165, 0.235, k) * dark, mix(0.085, 0.075, k) * dark]; sky = mix(0.55, 1, T[1] ** 0.5 * smooth(T[0] / 7)); if (dense < 0.3) c = [c[0] * 1.35, c[1] * 1.3, c[2] * 0.9]; }
      else if (ground > 2300 && r > 11000) { /* rock and snow */ const s = smooth((ground - 2500 + 900 * (cloud(x / 1400, z / 1400, 5, 4) - 0.5)) / 700) * (1 - 0.92 * smooth((steep - 0.95 - 0.5 * (cloud(x / 500, z / 500, 6, 4) - 0.5)) / 0.35)); c = [mix(0.25, 0.90, s), mix(0.245, 0.93, s), mix(0.265, 0.98, s)]; }
      else if (r > 3300) { const g = cloud(x / 420, z / 420, 9, 5), q = smooth((g - 0.46) * 9), f = 0.75 + 0.5 * cloud(x / 60, z / 60, 19, 3); c = [mix(0.26, 0.085, q) * f, mix(0.29, 0.155, q) * f, mix(0.13, 0.085, q) * f]; }
      else { /* fields in steps: a wall and a flat strip, over and over */ const q = ground / (r < 420 ? 2.6 : 5.5) + 0.25 * cloud(x / 40, z / 40, 15, 2), f = q - Math.floor(q), id = Math.floor(q) * 57 + Math.floor((x * 0.8 + z * 0.6) / 46 + 0.6 * cloud(x / 30, z / 30, 16, 2)), base = FIELD[Math.floor(hash(id, 3, 5) * FIELD.length)], g = 0.8 + 0.42 * cloud(x / 3.2, z / 3.2, 17, 4), wall = steep > 0.06 && r > 90 ? smooth((0.17 - f) / 0.05) : 0; c = base.map((v, a) => mix(v * g, [0.29, 0.27, 0.235][a] * (0.75 + 0.5 * noise(x * 1.3, z * 1.3, 18)), 0.8 * wall)); if (wall > 0.3) ny *= 0.35; const near = 1 - smooth((r - 40) / 70); c = c.map((v, a) => mix(v, [0.29, 0.355, 0.125][a] * g, near)); }
      const l = Math.hypot(nx, ny, nz), k = Math.log(r / 20) / LOG; for (let j = Math.max(0, top); j < row; j += 1) { const at = j * w + i; for (let a = 0; a < 3; a += 1) color[at * 3 + a] = c[a] * sky; look[at * 2] = nx / l; look[at * 2 + 1] = ny / l; far[at] = k; full[at] = 1; } row = Math.max(0, top); before = c; }
    r += Math.max(0.22, r * (r < 700 ? 0.0016 : r < 3600 ? 0.0011 : 0.0016));
  } void before;
}
console.log('land seen', ((Date.now() - t0) / 1000).toFixed(1), 's');
/* made half as large, soft at its edges */
const a = Buffer.alloc(W * H * 4), b = Buffer.alloc(W * H * 3), enc = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055); let low = 1;
for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { let n = 0; const s = [0, 0, 0, 0, 0, 0]; for (let q = 0; q < TWICE; q += 1) for (let p = 0; p < TWICE; p += 1) { const at = (j * TWICE + q) * w + i * TWICE + p; if (!full[at]) continue; n += 1; for (let c = 0; c < 3; c += 1) s[c] += color[at * 3 + c]; s[3] += look[at * 2]; s[4] += look[at * 2 + 1]; s[5] += far[at]; } const at = j * W + i; if (!n) { /* the colour of the land below goes on under the edge */ let q = j; while (q < H - 1 && !full[Math.min(h - 1, q * TWICE) * w + i * TWICE]) q += 1; if (q - j < 4) { const f = (q * TWICE) * w + i * TWICE; for (let c = 0; c < 3; c += 1) a[at * 4 + c] = clamp01(enc(color[f * 3 + c])) * 255; b[at * 3] = (look[f * 2] * 0.5 + 0.5) * 255; b[at * 3 + 1] = (look[f * 2 + 1] * 0.5 + 0.5) * 255; b[at * 3 + 2] = far[f] * 255; } continue; } for (let c = 0; c < 3; c += 1) a[at * 4 + c] = clamp01(enc(s[c] / n)) * 255; a[at * 4 + 3] = (n / (TWICE * TWICE)) * 255; b[at * 3] = (s[3] / n * 0.5 + 0.5) * 255; b[at * 3 + 1] = (s[4] / n * 0.5 + 0.5) * 255; b[at * 3 + 2] = (s[5] / n) * 255; low = Math.min(low, j / H); }
await sharp(a, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 86, alphaQuality: 92 }).toFile(`${OUT}samay_land.webp`); await sharp(b, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile(`${OUT}samay_land_n.webp`); console.log(`land ${W} x ${H}, highest at ${(VIEW.high - low * (VIEW.high - VIEW.low)).toFixed(1)} degrees`);
if (process.argv[2]) await sharp(a, { raw: { width: W, height: H, channels: 4 } }).flatten({ background: '#a9c4e4' }).png().toFile(process.argv[2]);

/* the clouds: what is white in the photograph; its blue is thrown away */
{ const { data, info } = await sharp('app/assets/hdri/cloudy.jpg').removeAlpha().raw().toBuffer({ resolveWithObject: true }), CW = info.width, CH = Math.round(info.height * (60 / 180)), top = Math.round(info.height / 2) - CH, out = Buffer.alloc(CW * CH * 4); for (let j = 0; j < CH; j += 1) for (let i = 0; i < CW; i += 1) { const q = ((j + top) * CW + i) * 3, r = data[q] / 255, g = data[q + 1] / 255, bl = data[q + 2] / 255, white = r / Math.max(0.01, bl), el = 1 - j / CH, need = mix(0.80, 0.70, smooth((el - 0.05) / 0.4)), k = smooth((white - need - 0.02) / 0.17) * smooth(el / 0.05), light = mix(0.92, clamp01((r * 0.5 + g * 0.5 - 0.42) / 0.5), smooth((k - 0.35) / 0.6)), at = (j * CW + i) * 4; out[at] = out[at + 1] = out[at + 2] = light * 255; out[at + 3] = k * 255; } await sharp(out, { raw: { width: CW, height: CH, channels: 4 } }).webp({ quality: 88, alphaQuality: 90 }).toFile(`${OUT}samay_clouds.webp`); console.log(`clouds ${CW} x ${CH}`); }
