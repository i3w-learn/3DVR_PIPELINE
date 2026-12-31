/**
 * The shape of the heads in "Our clothes" (app/src/builders/poshak*.js), as numbers.
 *
 * One unit is about half the width of her head. The middle of the head (0, 0, 0) lies between her eyes, a little behind them; +x is
 * to HER left, y up, z out of her face. `solid(S)` gives the distance to her skin while her face does `S`; `eyeRing` and `mouthRing`
 * say where the skin round an eye and round the mouth lies in rings. poshak-face.js makes the net of it, poshak-skin.js paints it, poshak-hair.js
 * lays the hair on it: all three ask here, so that they fit.
 */
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const len = Math.hypot, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a) => { const l = len(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hash = (x, y, z) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Soft clouds, 0 to 1. */
export const noise = (x, y, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = smooth(x - i), b = smooth(y - j), c = smooth(z - k), v = (p, q, r) => hash(i + p, j + q, k + r), f = (r) => mix(mix(v(0, 0, r), v(1, 0, r), a), mix(v(0, 1, r), v(1, 1, r), a), b); return mix(f(0), f(1), c); };

/** Two solids melt into one over `k`; `cut` takes the second out of the first. */
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cut = (a, b, k) => -melt(-a, b, k);
export const egg = (x, y, z, c, r) => { const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2], k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; };
export const limb = (x, y, z, a, b, ra, rb) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp01((px * vx + py * vy + pz * vz) / (vx * vx + vy * vy + vz * vz)); return Math.sqrt((px - vx * t) ** 2 + (py - vy * t) ** 2 + (pz - vz * t) ** 2) - (ra + (rb - ra) * t); };
/** An egg with flatter sides: `n` 2 is an egg, more is nearer to a pillow. */
const pillow = (x, y, z, c, r, n) => { const a = Math.abs(x - c[0]) / r[0] + 1e-6, b = Math.abs(y - c[1]) / r[1] + 1e-6, d = Math.abs(z - c[2]) / r[2] + 1e-6, s = a ** n + b ** n + d ** n, f = s ** (1 / n), g = s ** (1 / n - 1), q = Math.sqrt((g * a ** (n - 1) / r[0]) ** 2 + (g * b ** (n - 1) / r[1]) ** 2 + (g * d ** (n - 1) / r[2]) ** 2); return (f - 1) / Math.max(q, 1e-6); };

/** The eyes: where each ball lies (for her left one), how large it is, and how thick a lid. */
export const EYE = { at: [0.332, 0.0, 0.52], ball: 0.262, lid: 0.02, out: 0.2, in: 0.196, tilt: 0.026, up: 0.143, down: 0.092 };
export const MOUTH = { y: -0.545, wide: 0.18 };
/** Everything a face can do; what is not said is at rest. */
export const REST = { lid: 'open', half: false, wide: 0, jaw: 0, cheek: 0, sniff: 0, flare: 0, puff: 0, brow: 0, browIn: 0, mouth: { w: 0.18, cy: 0.018, up: -0.006, lo: -0.006, pu: 1, pl: 1, hu: 1, hl: 1, pout: 0, back: 0 } };

export function solid(S = REST) {
  const J = S.jaw, C = S.cheek, N = S.sniff, F = S.flare, B = S.puff;
  return (X, y, z) => {
    const x = Math.abs(X), nar = 1 - 0.17 * smooth((-0.2 - y) / 0.8);
    // The skull, high and round behind; a round forehead.
    let d = egg(x, y, z, [0, 0.27, -0.19], [0.865, 0.85, 0.95]);
    d = melt(d, egg(x, y, z, [0, 0.33, 0.14], [0.74, 0.54, 0.6]), 0.2);
    // The face: broad and soft, narrower to the chin.
    d = melt(d, pillow(x / nar, y, z, [0, -0.2 - 0.4 * J, 0.05], [0.755, 0.7 + 0.45 * J, 0.7], 2.3) * 0.92, 0.16);
    // Cheeks, full and round; in a smile they go up and forward.
    d = melt(d, egg(x, y, z, [0.385 + 0.012 * C, -0.36 + 0.06 * C, 0.415 + 0.02 * C + 0.03 * B], [0.285 + 0.012 * C + 0.04 * B, 0.29 + 0.03 * B, 0.315 + 0.02 * C + 0.03 * B]), 0.17);
    // The round of the jaw from cheek to cheek, and the small soft chin.
    d = melt(d, egg(x, y, z, [0, -0.46 - 0.6 * J, 0.2 - 0.05 * J], [0.61, 0.455, 0.56]), 0.16);
    d = melt(d, egg(x, y, z, [0, -0.745 - J, 0.5 - 0.22 * J], [0.21, 0.135, 0.19]), 0.2);
    d = melt(d, egg(x, y, z, [0, -0.55 - 0.45 * J, 0.545], [0.27, 0.2, 0.25]), 0.14);
    // The eyes lie in shallow hollows.
    d = cut(d, egg(x, y, z, [0.31, 0.0, 0.98], [0.2, 0.17, 0.2]), 0.2);
    // The nose: hardly any bridge, a round tip that points up a little, small wings.
    const up = 0.016 * N; d = melt(d, limb(x, y, z, [0, 0.0, 0.632], [0, -0.22 + up, 0.775], 0.066, 0.066), 0.13);
    d = melt(d, egg(x, y, z, [0, -0.256 + up, 0.815], [0.095, 0.085, 0.092]), 0.07);
    d = melt(d, egg(x, y, z, [0.098 + 0.012 * F + 0.006 * N, -0.282 + 0.022 * N, 0.75], [0.052 + 0.006 * F, 0.048, 0.066]), 0.055);
    d = cut(d, egg(x, y, z, [0.047 + 0.006 * F, -0.36 + 0.014 * N, 0.815], [0.022 + 0.006 * F, 0.014, 0.028]), 0.06);
    return d;
  };
}
/** The same with the round of the lids on it. */
export function lidded(S = REST) { const d = solid(S), [ex, ey, ez] = EYE.at, R = EYE.ball + EYE.lid; return (x, y, z) => melt(d(x, y, z), len(Math.abs(x) - ex, y - ey, z - ez) - R, 0.09); }
export const slope = (f, [x, y, z], e = 0.0025) => unit([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]);
/** The skin at a place seen from before (`from`: where to begin to look). */
export const front = (f, x, y, from = 1.25) => { let z = from; for (let i = 0; i < 160; i += 1) { const d = f(x, y, z); if (d < 0.0004) break; z -= Math.max(0.0004, d * 0.7); if (z < -0.6) break; } return z; };
export const O = [0, -0.05, -0.05];
/** The skin along a line out of the middle of the head. */
export const outward = (f, d, o = O, far = 2.2) => { let a = far; for (let i = 0; i < 220; i += 1) { const q = f(o[0] + d[0] * a, o[1] + d[1] * a, o[2] + d[2] * a); if (q < 0.0004) break; a -= Math.max(0.0004, q * 0.7); } return add(o, d, a); };
/** Put a place that is near the skin onto it. */
export const settle = (f, p, many = 7) => { let q = p; for (let i = 0; i < many; i += 1) { const d = f(...q); if (Math.abs(d) < 0.0002) break; q = add(q, slope(f, q), -d * 0.95); } return q; };

/** The flat sheet the face is painted on: rings round the line straight out of her face, wider in the middle. Gives u and v, 0 to 1. */
const WIDE = 134, bend = (a) => a / (1 + a / 210), FULL = bend(WIDE);
export const angles = (p, o = O) => { const d = unit(sub(p, o)), a = (Math.acos(clamp(d[2], -1, 1)) * 180) / Math.PI, l = len(d[0], d[1]) || 1; return [(a * d[0]) / l, (a * d[1]) / l]; };
export const onSheet = (p) => { const [X, Y] = angles(p), a = len(X, Y) || 1e-9, k = bend(a) / FULL / a; return [0.5 + 0.5 * X * k, 0.5 + 0.5 * Y * k]; };
export const offSheet = (u, v) => { const x = u * 2 - 1, y = v * 2 - 1, r = len(x, y) || 1e-9, b = r * FULL, a = b / (1 - b / 210), t = (a * Math.PI) / 180, s = Math.sin(t) / r; return { angle: a, dir: [x * s, y * s, Math.cos(t)] }; };

/* ------------------------------------------------------------ the eyelids -- */

export const LIDS = 11;
const OPEN_UP = [0, 0, 0.09, 0.19, 0.265, 0.3, 0.345, 0.48, 0.66, 0.83, 1], SHUT_UP = [0, 0, 0.055, 0.26, 0.47, 0.54, 0.6, 0.71, 0.82, 0.92, 1], LOW = [0, 0, 0.09, 0.2, 0.32, 0.45, 0.58, 0.7, 0.81, 0.91, 1];
/** The line of a lid's edge at `s` (1 the outer corner, -1 the inner one), measured from the middle of the eye. */
export function edge(s, upper, S = REST) {
  const w = s > 0 ? EYE.out : EYE.in, e = w * s, base = EYE.tilt * s * (s > 0 ? 1 : 0.9), round = (p, q) => (1 - Math.abs(s) ** p) ** q;
  const openU = base + (EYE.up + 0.024 * S.wide) * round(2.35, 0.8), openL = base * 0.75 - (EYE.down + 0.008 * S.wide) * round(2.1, 0.86);
  const calm = base - 0.066 * round(2, 0.95), glad = base * 0.7 - 0.012 + 0.066 * round(2, 1.05), shutAt = S.lid === 'glad' ? glad : calm;
  let f = upper ? openU : openL; if (S.lid !== 'open') f = S.half ? (f + shutAt) / 2 : shutAt; return [e, f];
}
/** Ring `r` (0 the edge that lies on the ball ... 10 the outermost) at turn `t`: where it is, seen from before. */
export function eyeRing(r, t, S = REST) {
  const c = Math.cos(t), s0 = Math.sin(t), upper = s0 >= -1e-9, s = Math.sign(c) * Math.abs(c) ** 0.94, [e, f] = edge(s, upper, S), shut = S.lid === 'open' ? 0 : S.half ? 0.5 : 1;
  const k = upper ? mix(OPEN_UP[r], SHUT_UP[r], shut) : LOW[r], outX = c > 0 ? 0.335 : 0.262, E = [outX * c, 0.02 + (upper ? 0.32 : 0.225) * s0];
  // At the two corners the crease runs into the skin.
  return { x: EYE.at[0] + mix(e, E[0], k), y: EYE.at[1] + mix(f, E[1], k), s, upper, shut, open: Math.abs(s0) };
}

/* -------------------------------------------------------------- the mouth -- */

export const LIPS = 13;
const bow = (s) => 0.063 * (1 - Math.abs(s) ** 1.8) ** 0.85 * (1 - 0.2 * Math.exp(-((s / 0.15) ** 2))) , below = (s) => 0.076 * (1 - Math.min(1, Math.abs(s) * 1.02) ** 2.3) ** 0.9;
/** The inner edge of a lip and its outer border at `s` (from -1 to 1), seen from before. */
export function lip(s, upper, M) {
  const a = Math.abs(s), y0 = MOUTH.y + M.cy * a ** 1.7, x = M.w * s, open = upper ? M.up * (1 - a ** 2.2) ** (0.75 * M.pu) : M.lo * (1 - a ** 2) ** (0.62 * M.pl), y = y0 + open;
  return { x, y, border: y + (upper ? bow(s) * M.hu : -below(s) * M.hl) };
}
/** Ring `r` of the mouth: 0 to 2 lie inside, 3 is where the lips meet, 6 the border of the red, 12 the outermost. */
export function mouthRing(r, t, S = REST) {
  const c = Math.cos(t), s0 = Math.sin(t), upper = s0 >= -1e-9, s = Math.sign(c) * Math.abs(c) ** 0.92, M = S.mouth, l = lip(s, upper, M), far = [0.375 * c, MOUTH.y + (upper ? 0.158 : 0.262) * s0 + (upper ? 0 : 0.03 * c * c)];
  if (r <= 3) { const k = [0.5, 1.0, 1.08, 1][r]; return { x: l.x * k, y: r === 3 ? l.y : MOUTH.y + (l.y - MOUTH.y) * k + (upper ? 1 : -1) * [0.0, 0.055, 0.03][r] * Math.sqrt(1 - s * s), s, upper, inside: 3 - r }; }
  const k = [0.32, 0.72, 1][r - 4]; if (r <= 6) return { x: l.x, y: mix(l.y, l.border, k), s, upper, red: k };
  const b = Math.min(1, (r - 6) / 6), q = r === 7 ? 0.06 : mix(0.06, 1, ((r - 7) / 5) ** 1.1); void b; return { x: mix(l.x * (1 + 0.02 * (1 - q)), far[0], q), y: mix(l.border, far[1], q), s, upper, skin: q };
}
/** The mouth as it lies on the painted sheet: a little open, so that both lips have a place of their own. */
export const SHEET = { ...REST, mouth: { ...REST.mouth, up: 0.05, lo: -0.055 } };

/** What the rest of the face does: how far a place of the resting skin is moved, before it is laid on the new solid. */
export function moved([X, y, z], S) {
  const x = Math.abs(X), g = (cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - (((y - cy) / ry) ** 2)), on = ramp(-0.1, 0.35, z); let dx = 0, dy = 0, dz = 0;
  const jaw = ramp(-0.47, -0.76, y) * (1 - ramp(0.3, 0.72, x)) * on; dy -= S.jaw * jaw; dz -= 0.22 * S.jaw * jaw;
  const up = g(0.42, -0.34, 0.24, 0.2) * on; dy += 0.052 * S.cheek * up; dx += 0.012 * S.cheek * up; dz += 0.01 * S.cheek * up;
  const M = S.mouth, side = g(0.27, MOUTH.y + 0.02, 0.14, 0.15) * on; dx += 0.62 * (M.w - REST.mouth.w) * side; dy += 0.5 * (M.cy - REST.mouth.cy) * side;
  dy += 0.075 * S.brow * g(0.34, 0.34, 0.3, 0.13) * on; dy += 0.07 * S.browIn * g(0.15, 0.31, 0.13, 0.12) * on; dx -= 0.012 * S.browIn * g(0.17, 0.31, 0.12, 0.1) * on;
  dy += 0.024 * S.sniff * g(0.09, -0.29, 0.1, 0.1) * on; dx += 0.012 * S.flare * g(0.1, -0.3, 0.06, 0.07) * on;
  dx += 0.02 * S.puff * up; dz += 0.03 * S.puff * up; return [Math.sign(X) * dx, dy, dz];
}
/** The middle line of an eyebrow at `k` (0 the inner end, 1 the outer one), and half its height there. */
export const brow = (k) => ({ x: mix(0.155, 0.545, k), y: 0.292 + 0.078 * Math.sin(Math.PI * clamp01(k * 0.86 + 0.06)) ** 1.0 - 0.012 * k, half: 0.031 * (1 - 0.72 * ramp(0.45, 1, k)) * (0.75 + 0.25 * ramp(0, 0.2, k)) });
/** How far a place of the head lies behind the line where her hair begins (degrees; below 0 it is bare skin). The hair is parted in the middle, so the line dips there a little; before the ear it comes down to a soft point. */
const FROM = unit([0, -0.3, 1]);
/** The hair begins low on her forehead (a finger lower than on a grown-up's), less so at the temples. */
export const LOWER = (t) => 5.6 * smooth((t + 0.02) / 0.5);
export const hairEdge = (t) => 65.5 - LOWER(t) + 9  * smooth((0.95 - t) / 0.75) - 1.6 * Math.exp(-(((t - 1) / 0.06) ** 2)) + 7 * smooth((0.08 - t) / 0.2) + 40 * smooth((-0.1 - t) / 0.3) + 0.8 * Math.sin(t * 17);
export function hairline(p) {
  const d = unit(sub(p, O)), a = (Math.acos(clamp(dot(d, FROM), -1, 1)) * 180) / Math.PI, turn = Math.atan2(d[1] + 0.29 * d[2], Math.abs(d[0])), t = clamp(turn / (Math.PI / 2), -1, 1);
  return a - hairEdge(t);
}
/** A grown-up's face from a child's: longer, narrower at the cheeks and the jaw, eyes and forehead smaller, a real chin. */
export const grown = ([x, y, z]) => { const low = ramp(-0.15, -0.95, y), top = ramp(0.25, 1.1, y), eye = Math.exp(-(((Math.abs(x) - 0.33) / 0.3) ** 2) - ((y / 0.24) ** 2)) * ramp(0.2, 0.5, z), fore = ramp(0.0, 0.5, z), cheek = Math.exp(-(((Math.abs(x) - 0.45) / 0.3) ** 2) - (((y + 0.38) / 0.3) ** 2)); return [x * (0.955 - 0.075 * low - 0.045 * cheek), y * (1 + 0.12 * ramp(-0.05, -0.8, y)) - 0.035 * low - 0.045 * top - y * 0.1 * eye, z * (1 - 0.012 * top) + 0.028 * fore * Math.exp(-((x / 0.12) ** 2)) * ramp(-0.42, -0.2, y) * ramp(0.12, -0.1, y) + 0.03 * fore * Math.exp(-((x / 0.2) ** 2) - (((y + 0.82) / 0.14) ** 2)) - 0.03 * cheek * fore]; };
