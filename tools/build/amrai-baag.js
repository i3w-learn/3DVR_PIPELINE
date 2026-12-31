// The mango orchard of "Bandar Mama" (app/src/builders/amrai*.js) as a photograph all round, taken from where the child
// stands: the last light of the day low between old trunks, and all of it out of focus, as a lens sees what is far.
//   app/assets/textures/amrai_baag.webp     across: the way one looks (the middle is straight ahead), up: from the ground to the sky
// Nothing in it is anybody's picture: sky, haze, trees, leaves and lamps are numbers. Every leaf is laid down as the
// soft round spot that a lens makes of it, from the farthest to the nearest; the nearer the thing, the smaller its spot.
//   node tools/build/amrai-baag.js                    (SMALL=1: a small rough one; OUT=a folder)
import path from 'node:path';
import sharp from 'sharp';

const SMALL = Boolean(process.env.SMALL), OUT = process.env.OUT ?? 'app/assets/textures', W = SMALL ? 1536 : 4096, H = W / 2, PX = W / 360;
const RAD = Math.PI / 180, TAU = Math.PI * 2, clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 747796405) + 2891336453) >>> 0; let w = Math.imul(((seed >>> ((seed >>> 28) + 4)) ^ seed) >>> 0, 277803737) >>> 0; w = ((w >>> 22) ^ w) >>> 0; return w / 4294967296; };
const hash = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const fbm = (x, y) => 0.5 * n2(x, y) + 0.28 * n2(x * 2.1 + 3.7, y * 2.1) + 0.14 * n2(x * 4.3 + 9.1, y * 4.3) + 0.08 * n2(x * 8.7, y * 8.7 + 1.3);

/** Where the eye is over the ground, in metres; where the sun goes down, in degrees; what the lens is sharp at, and how wide it is open. */
const EYE = 0.70, SUN = [7, 2.6], FOCUS = 2.3, OPEN = 0.078;
const light = new Float32Array(W * H * 3), STARS = [[-47.6, 18.6, 1.35], [-52.5, 22.5, 0.95], [-44.6, 22.0, 0.75], [46.8, 19.4, 1.35], [51.5, 18.0, 0.85], [49.4, 24.0, 0.95], [-71, 24, 1.1], [-88, 33, 0.9], [73, 26, 1.1], [92, 31, 0.9], [118, 27, 1], [150, 38, 1.1], [-126, 30, 1], [-160, 34, 1]];
const toSun = (lon, lat) => { const a = (lon - SUN[0]) * RAD, c = Math.sin(lat * RAD) * Math.sin(SUN[1] * RAD) + Math.cos(lat * RAD) * Math.cos(SUN[1] * RAD) * Math.cos(a); return Math.acos(Math.max(-1, Math.min(1, c))) / RAD; };

/** How far to the side of the sun one looks: 0 before it, 1 where the evening is clear and blue. */
const aside = (lon, lat = 0) => smooth((Math.hypot(Math.abs(((lon - SUN[0] + 540) % 360) - 180), 0.55 * Math.max(0, lat)) - 17) / 38);
/** The sky at dusk: gold low down round the sun, rose above it, a soft blue violet overhead; to both sides a clear deep blue violet that stands on a band of rose. */
function sky(lon, lat) {
  const near = toSun(lon, lat), k = Math.max(0, lat), side = 0.5 + 0.5 * Math.cos((lon - SUN[0]) * RAD), low = Math.exp(-k / 11), mid = Math.exp(-(((k - 17) / 16) ** 2)), glow = Math.exp(-near / 17), core = Math.exp(-((near / 3.4) ** 2));
  const wisp = smooth((fbm(lon * 0.045 + 4, k * 0.24) - 0.46) / 0.3) * Math.exp(-(((k - 17) / 13) ** 2)), c = [0, 0, 0], top = [0.070, 0.082, 0.205], rose = [0.60, 0.170, 0.115], gold = [1.25, 0.450, 0.070];
  for (let i = 0; i < 3; i += 1) c[i] = top[i] * (0.75 + 0.6 * Math.exp(-k / 45)) + rose[i] * mid * mix(0.5, 1, side) + gold[i] * low * mix(0.3, 0.95, side ** 1.5) + [1.50, 0.56, 0.075][i] * glow * 0.95 + [4.2, 2.3, 0.75][i] * core + [0.34, 0.15, 0.085][i] * wisp * mix(0.35, 1, side);
  const q = aside(lon, k), clear = [0, 1, 2].map((i) => [0.118, 0.132, 0.385][i] * (0.72 + 0.42 * Math.exp(-k / 26)) + [0.50, 0.185, 0.215][i] * Math.exp(-(((k - 1) / 10.5) ** 2))); for (let i = 0; i < 3; i += 1) c[i] = mix(c[i], clear[i], 0.94 * q);
  return c;
}
/** What the air between takes away and gives. */
const haze = (c, lon, lat, D) => { const k = 1 - Math.exp(-D / 60), near = toSun(lon, lat), g = Math.exp(-near / 22), q = aside(lon), a = [mix(0.104, 0.105, q) + 1.27 * g * (1 - 0.7 * q), mix(0.074, 0.120, q) + 0.50 * g * (1 - 0.7 * q), mix(0.092, 0.185, q) + 0.03 * g]; return c.map((v, i) => mix(v, a[i], k)); };

/** A soft round spot: `D` metres off, `r` metres its own half. `much` how much of the light behind it stops. */
function dab(lon, lat, D, r, color, much = 1) {
  const blur = (OPEN * Math.abs(1 / FOCUS - 1 / D)) / RAD, own = (r / D) / RAD, R = Math.hypot(own, blur), a0 = Math.min(1, much * (own / R) ** 2 * 1.0), cosLat = Math.max(0.12, Math.cos(lat * RAD)), rx = (R * PX) / cosLat, ry = R * PX, cx = (lon / 360 + 0.5) * W, cy = (0.5 - lat / 180) * H, soft = Math.min(0.5, 1.4 / ry + 0.05);
  const y0 = Math.max(0, Math.ceil(cy - ry)), y1 = Math.min(H - 1, Math.floor(cy + ry)); if (a0 < 0.002) return;
  for (let y = y0; y <= y1; y += 1) { const dy = (y - cy) / ry, half = Math.sqrt(Math.max(0, 1 - dy * dy)) * rx; for (let x = Math.ceil(cx - half); x <= cx + half; x += 1) { const dx = (x - cx) / rx, q = Math.sqrt(dx * dx + dy * dy), e = (1 - q) / soft, a = a0 * (e >= 1 ? 1 : e * e * (3 - 2 * e)) * (0.9 + 0.16 * q * q), k = (y * W + (((x % W) + W) % W)) * 3; light[k] += (color[0] - light[k]) * a; light[k + 1] += (color[1] - light[k + 1]) * a; light[k + 2] += (color[2] - light[k + 2]) * a; } }
}
/** The same, but it only adds light: a lamp, or the sky through a hole in the leaves. */
function lamp(lon, lat, D, bright, color, big = 1, air = false) { const R = ((OPEN * Math.abs(1 / FOCUS - 1 / D)) / RAD) * big, rx = (R * PX) / Math.cos(lat * RAD), ry = R * PX, cx = (lon / 360 + 0.5) * W, cy = (0.5 - lat / 180) * H, soft = 1.6 / ry + 0.04; for (let y = Math.ceil(cy - ry); y <= cy + ry; y += 1) for (let x = Math.ceil(cx - rx); x <= cx + rx; x += 1) { const q = Math.hypot((x - cx) / rx, (y - cy) / ry); if (q > 1) continue; const a = bright * (air ? (1 - q) ** 2.4 : smooth((1 - q) / soft) * (0.82 + 0.3 * q ** 4)), k = (y * W + (((x % W) + W) % W)) * 3; for (let c = 0; c < 3; c += 1) light[k + c] += color[c] * a; } }

/* ---- the ground and the sky ---- */
for (let y = 0; y < H; y += 1) { const lat = (0.5 - (y + 0.5) / H) * 180; for (let x = 0; x < W; x += 1) { const lon = ((x + 0.5) / W - 0.5) * 360, k = (y * W + x) * 3; let c;
  if (lat > 0) { c = sky(lon, lat); const k0 = 1 - smooth((lat - 0.8) / 1.6); c = c.map((v, i) => mix(v, haze([0.03, 0.026, 0.014], lon, 1, 75)[i], k0)); } else {
    // Trodden earth and thin grass under the trees; long bars of the last light lie across it.
    const D = Math.min(400, EYE / Math.tan(-lat * RAD)), X = Math.sin(lon * RAD) * D, Z = Math.cos(lon * RAD) * D, fine = 1 / (1 + D * 0.06), a = fbm(X * 0.5, Z * 0.5), b = fbm(X * 0.16 + 5, Z * 0.16 + 2), near = Math.exp(-toSun(lon, 0) / 26), ang = Math.atan2(X - 60 * Math.sin(SUN[0] * RAD), 60 - Z), bar = smooth((fbm(ang * 46 + 40, 3) - 0.44) / 0.14);
    c = [0.128, 0.078, 0.045].map((v, i) => mix(v, [0.070, 0.048, 0.030][i], smooth((b - 0.35) / 0.3)) * (0.75 + 0.6 * a * fine + 0.2)); c = c.map((v, i) => mix(v, [0.052, 0.074, 0.030][i] * (0.7 + 0.6 * a * fine + 0.2), 0.75 * aside(lon) * smooth((D - 3) / 5))); c = c.map((v, i) => v + [0.95, 0.42, 0.12][i] * near * (0.05 + 0.42 * bar * (0.6 + 0.5 * a)) * smooth((D - 2) / 12)); c = haze(c, lon, lat, D * 0.6);
  } light[k] = c[0]; light[k + 1] = c[1]; light[k + 2] = c[2]; } }

// What lies on the ground is out of focus as well.
{ const y0 = Math.floor(H * 0.46), y1 = Math.floor(H * 0.72), pass = (dx, dy) => { const o = light.slice(y0 * W * 3, y1 * W * 3); for (let y = y0; y < y1; y += 1) { const lat = (0.5 - (y + 0.5) / H) * 180, D = lat > -0.3 ? 200 : EYE / Math.tan(-lat * RAD), R = ((OPEN * Math.abs(1 / FOCUS - 1 / Math.max(D, 2))) / RAD) * PX * 0.6, n = Math.max(1, Math.ceil(R)); for (let x = 0; x < W; x += 1) { let a = 0, b = 0, c = 0; for (let j = -4; j <= 4; j += 1) { const q = Math.round((j / 4) * n), yy = Math.max(y0, Math.min(y1 - 1, y + q * dy)) - y0, k = (yy * W + (((x + q * dx) % W) + W) % W) * 3; a += o[k]; b += o[k + 1]; c += o[k + 2]; } const k = (y * W + x) * 3; light[k] = a / 9; light[k + 1] = b / 9; light[k + 2] = c / 9; } } }; for (let i = 0; i < 3; i += 1) { pass(1, 0); pass(0, 1); } }

/* ---- trees ---- */
const things = [], put = (D, fn) => things.push([D, fn]);
/** A leaf's light: the sky from above, the sun from behind through it, lamps low down. */
function leaf(lon, lat, D, up, open, warm, rim = 0) {
  const near = toSun(lon, lat), through = Math.exp(-near / 13) * open, t = 0.6 + 0.8 * rnd(), c = [0.014, 0.026, 0.022].map((v, i) => v * t + [0.024, 0.038, 0.062][i] * up * 0.8 + [1.1, 0.52, 0.09][i] * through * 0.7 + [0.42, 0.21, 0.050][i] * warm * t), q = aside(lon); /* To the sides: their own green, and on the edge that looks to the sun a line of evening light. */ const g = [0.036, 0.088, 0.026].map((v, i) => v * t + [0.040, 0.092, 0.060][i] * up * 0.9 + [0.30, 0.215, 0.060][i] * rim * (0.6 + 0.5 * t)); return haze(c.map((v, i) => mix(v, g[i], q)), lon, lat, D * mix(1, 0.75, q));
}
/** A mango tree: `lon` in degrees, `D` metres off, `tall` metres; a stout trunk that forks and a round heavy crown. */
function tree(lon, D, tall, { wide = 0.62, foot = 0.36, warm = 0, thick = 1, bare = 0.36 } = {}) {
  const deg = (m) => m / D / RAD, lat = (y) => Math.atan((y - EYE) / D) / RAD, bark = (u, y) => { const near = toSun(lon, lat(y)), edge = Math.exp(-((1 - Math.abs(u)) / 0.22)) * Math.exp(-near / 34); return haze([0.018 + 0.05 * warm, 0.012 + 0.024 * warm, 0.01 + 0.006 * warm].map((v, i) => v * (0.7 + 0.6 * rnd()) + [0.9, 0.4, 0.1][i] * edge * 0.5), lon, lat(y), D); };
  const limb = (x0, y0, x1, y1, r0, r1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.min(r0, 0.16) * 3.4); for (let i = 0; i <= n; i += 1) { const k = i / n, r = mix(r0, r1, k), x = mix(x0, x1, k) + 0.1 * Math.sin(k * 5 + lon), y = mix(y0, y1, k); for (let j = 0; j < 5; j += 1) { const u = (j / 4) * 2 - 1; dab(lon + deg(x + u * r * 0.86) / Math.cos(lat(y) * RAD), lat(y), D, r * 0.42, bark(u, y), 1); } } };
  const crown = tall * wide, low = tall * bare; put(D + 0.4, () => { for (let i = 0; i < 60; i += 1) { const a = rnd() * TAU, q = Math.sqrt(rnd()), d = D - Math.sin(a) * q * foot * 3.4, x = Math.cos(a) * q * foot * 3.4; dab(lon + x / d / RAD, Math.atan(-EYE / d) / RAD, d + 1.5, 0.16, haze([0.016, 0.012, 0.007], lon, 0, D), 0.75); } limb(0, -0.05, 0.12 * tall * 0.2, low * 1.05, foot * 1.25, foot * 0.8); for (const [a, b, r] of [[-0.42, 0.62, 0.5], [0.36, 0.66, 0.55], [0.05, 0.75, 0.6], [-0.7, 0.48, 0.36], [0.72, 0.5, 0.36]]) limb(0.02 * tall, low * 0.96, a * crown, b * tall, foot * r, foot * 0.16); });
  // Heaps of leaves; what is behind first.
  const heaps = Array.from({ length: Math.round(15 * thick) }, (_, i) => { const a = i * 2.4 + rnd(), s = Math.sqrt((i + 0.5) / (15 * thick)); return [Math.cos(a) * s * crown, mix(low * 1.05, tall * 0.93, 0.5 + 0.5 * Math.sin(a) * s) + 0.1 * tall * (1 - s), (rnd() - 0.5) * crown * 0.7, tall * (0.12 + 0.08 * rnd())]; }).sort((p, q) => q[2] - p[2]);
  for (const [hx, hy, hz, r] of heaps) { const d = D + hz; put(d, () => { const many = Math.round(420 * (r / 1.3) ** 2 * (SMALL ? 0.6 : 1)); for (let i = 0; i < many; i += 9) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * (0.86 + 0.3 * rnd()), sx = hx + Math.cos(a) * q * r * 1.2, sy = hy + Math.sin(a) * q * r * 0.85, own = 0.45 + 1.25 * rnd() ** 1.6, rim = smooth((q - 0.62) / 0.36) * smooth((0.25 + 0.75 * Math.cos(a) * Math.sign(SUN[0] - lon) + 0.45 * Math.sin(a)) / 0.9); for (let j = 0; j < 9; j += 1) { const b = rnd() * TAU, e = 0.36 * Math.sqrt(rnd()), x = sx + Math.cos(b) * e, y = sy + Math.sin(b) * e * 0.75 - 0.08, l = Math.atan((y - EYE) / d) / RAD, o = lon + (x / d / RAD) / Math.max(0.3, Math.cos(l * RAD)); dab(o, l, d, 0.13, leaf(o, l, d, clamp01(0.4 + 0.6 * Math.sin(a) * q) * own, (0.2 + 0.8 * q * q) * own, warm * clamp01(1.1 - (y - low) / 2.2) * own, rim * own), 1.5); } } }); }
}
// The far edge of the orchard, all round.
for (let lon = -180; lon < 180; lon += 3.1) tree(lon + 2.4 * rnd(), 62 + 34 * rnd(), 7.5 + 4.5 * rnd(), { wide: 0.75, foot: 0.3, thick: 0.6, bare: 0.2 });
for (let lon = -180; lon < 180; lon += 0.16) { const y = 0.2 + 3.4 * rnd() ** 1.3 * (0.6 + 0.8 * n2(lon * 0.2 + 300, 1)), D = 58 + 20 * rnd(); put(D, () => { const l = Math.atan((y - EYE) / D) / RAD; dab(lon, l, D, 0.6, leaf(lon, l, D, 0.5 * rnd() + 0.5 * aside(lon), 0.5 * rnd(), 0, 0.5 * rnd() * smooth((y - 1.6) / 1.6)), 1.2); }); }
// Rows of old trees. Before us a gap stays open, where the day goes down.
for (const [lon, D, tall] of [[-63, 30, 6.6], [-46, 33, 6.8], [-35, 30, 7.0], [-23.5, 34, 9], [-12, 41, 8.6], [19.5, 43, 8.4], [29, 35, 8.2], [41, 33, 7.0], [53, 32, 6.6], [67, 28, 6.8]]) tree(lon, D, tall, { wide: 0.6, foot: 0.34, warm: 0.05 });
for (const [lon, D, tall] of [[-76, 17, 6.0], [-55, 22, 6.0], [-32, 24, 6.8], [36, 24, 6.6], [57, 21, 6.0], [79, 17, 6.0]]) tree(lon, D, tall, { wide: 0.56, foot: 0.42, warm: 0.16, thick: 1.25 });
for (let i = 0; i < 17; i += 1) tree(96 + i * 10.4 + 4 * rnd(), 13 + 17 * rnd(), 8.4 + 1.5 * rnd(), { wide: 0.62, foot: 0.4, warm: 0.12, thick: 1.1 });
for (let i = 0; i < 2600; i += 1) { const lon = (rnd() < 0.5 ? -1 : 1) * mix(26, 178, rnd()), D = 15 + 9 * rnd(), top = 1.5 + 0.9 * n2(lon * 0.16 + 200, 4), y = top * rnd() ** 0.8; put(D, () => { const l = Math.atan((y - EYE) / D) / RAD; dab(lon, l, D, 0.24, leaf(lon, l, D, 0.35 + 0.65 * (y / top), 0.2 * rnd(), 0.10 * rnd(), 0.8 * rnd() * smooth((y / top - 0.70) / 0.3)), 1.5 * aside(lon)); }); }
things.sort((a, b) => b[0] - a[0]); const t0 = Date.now(); for (const [, fn] of things) fn(); console.log(`${things.length} heaps and trunks, ${Math.round((Date.now() - t0) / 1000)} s`);
// The sky through the leaves near the sun, and a few lamps that hang in the trees farther on.
for (let i = 0; i < 74; i += 1) { const a = rnd() * TAU, q = 5 + 24 * rnd() ** 0.8, lon = SUN[0] + Math.cos(a) * q * 1.7, lat = SUN[1] + Math.abs(Math.sin(a)) * q * 0.75 + 1; const k = ((Math.round((0.5 - lat / 180) * H) * W) + Math.round((lon / 360 + 0.5) * W)) * 3; if (light[k] > 0.62) continue; lamp(lon, lat, 30, 0.07 * Math.exp(-q / 20) * (0.5 + rnd()), [1, 0.56, 0.17], 0.34 + 0.16 * rnd()); }
// Five small lamps far off before us, round, soft and dim, none near the edge of what a screen shows; and a few behind.
for (const [lon, lat, b, r] of [[-49.0, 4.6, 0.62, 0.62], [-43.5, 6.4, 0.50, 0.5], [-28.0, 4.6, 0.36, 0.7], [44.5, 5.8, 0.52, 0.5], [50.5, 4.4, 0.62, 0.62], [112, 5, 0.6, 1.1], [139, 6.5, 0.5, 0.9], [171, 4.5, 0.6, 1.0], [-158, 6, 0.5, 0.9], [-126, 5, 0.6, 1.1]]) { const R = r / 1.62; lamp(lon, lat, 14, 1.05 * b, [1, 0.50, 0.14], R * 1.5, true); lamp(lon, lat, 14, 0.42 * b, [1, 0.60, 0.22], R * 0.62); lamp(lon, lat, 14, 0.10 * b, [1, 0.42, 0.1], R * 5.0, true); }

/* ---- from light to a picture: the film curve the lesson is shown through (ACES, as three.js has it) ---- */
function film([r, g, b]) {
  const k = 1 / 0.6, R = r * k, G = g * k, B = b * k, a = [0.59719 * R + 0.35458 * G + 0.04823 * B, 0.076 * R + 0.90834 * G + 0.01566 * B, 0.0284 * R + 0.13383 * G + 0.83777 * B].map((v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081));
  return [1.60475 * a[0] - 0.53108 * a[1] - 0.07367 * a[2], -0.10208 * a[0] + 1.10813 * a[1] - 0.00605 * a[2], -0.00327 * a[0] - 0.07276 * a[1] + 1.07602 * a[2]].map((v) => clamp01(v));
}
const seen = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), out = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i += 1) film([light[i * 3], light[i * 3 + 1], light[i * 3 + 2]]).map((v, _, a) => { const l = 0.35 * a[0] + 0.5 * a[1] + 0.15 * a[2]; return clamp01(l + (v - l) * 1.35); }).forEach((v, c) => { out[i * 3 + c] = Math.max(0, Math.min(255, Math.round(seen(v) * 255 + rnd() - 0.5))); });
// The first stars: only to the sides, where the sky is already deep.
for (const [lon, lat, big] of STARS) { const cx = (lon / 360 + 0.5) * W, cy = (0.5 - lat / 180) * H, R = 9 * (W / 4096), r = 1.15 * big * (W / 4096); for (let y = Math.floor(cy - R); y <= cy + R; y += 1) for (let x = Math.floor(cx - R); x <= cx + R; x += 1) { const d = Math.hypot(x - cx, y - cy), a = Math.min(1, Math.exp(-((d / r) ** 2)) + 0.16 * Math.exp(-d / (2.4 * r))), k = (y * W + (((x % W) + W) % W)) * 3; [255, 247, 226].forEach((v, c) => { out[k + c] = Math.round(mix(out[k + c], v, a)); }); } }
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 92, smartSubsample: true }).toFile(path.join(OUT, 'amrai_baag.webp'));
