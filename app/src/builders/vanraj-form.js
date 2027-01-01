/**
 * The shapes of "The Lion and the Mouse" (vanraj.js) as plain sums: no three.js here, so that the tool
 * that paints the fur (tools/build/vanraj-pictures.js) works on the very same head as the play does.
 *
 * A SHAPE is a distance: how far a place is from the skin, negative inside. Round bodies are melted
 * into each other (`melt`) as clay is, and hollows are pressed out (`hollow`). `sculpt` then lays a net
 * over it: from the tip of the nose outward in rings, each corner sent along a ray until it meets the skin.
 *
 * THE FACE MOVES by seven soft pushes on each side (`PULLS`): the inner and the outer end of the brow, the cheek,
 * the corner of the mouth, the whisker pad, the cheek blown up with air, the wrinkled bridge of the nose. They are read by the skin's shader and by everything that grows on the skin.
 *
 * The head's own measure: half the width of the skull is 1; z looks forward, y up, x to the lion's left.
 */
export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** From 0 at `a` to 1 at `b`, softly. */
export const ramp = (a, b, x) => smooth((x - a) / (b - a));
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);

/* ------------------------------------------------------------ distances -- */

export function egg(p, c, r) {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], a = len(x / r[0], y / r[1], z / r[2]), b = len(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return b < 1e-9 ? -Math.min(...r) : (a * (a - 1)) / b;
}
/** A bone with two round ends of different size. */
export function bone(p, a, b, ra, rb) {
  const ax = p[0] - a[0], ay = p[1] - a[1], az = p[2] - a[2], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], k = clamp01((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz));
  return len(ax - bx * k, ay - by * k, az - bz * k) - mix(ra, rb, k);
}
export const melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const hollow = (a, b, k) => -melt(-a, b, k);

/* ------------------------------------------------------------- the net -- */

/**
 * A net over a shape, in rings round the line that looks forward: `from(t)` is where ring `t` (0 at the
 * tip, 1 at the last) sends its rays from, `wide(t)` how far they are turned away from the front, `turn(u)` where the
 * columns stand round it (closer together where there is more to show).
 */
export function sculpt({ shape, rows, cols, from, wide, far = 3, spread = (t) => t, turn = (u) => u }) {
  const n = (rows + 1) * (cols + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = [], p = [0, 0, 0];
  const lean = (x, y, z, at) => { const e = 0.012, gx = shape([x + e, y, z]) - shape([x - e, y, z]), gy = shape([x, y + e, z]) - shape([x, y - e, z]), gz = shape([x, y, z + e]) - shape([x, y, z - e]), l = len(gx, gy, gz) || 1; N[at] = gx / l; N[at + 1] = gy / l; N[at + 2] = gz / l; };
  for (let i = 0, k = 0; i <= rows; i += 1) {
    const t = i / rows, o = from(t), a = wide(t), s = Math.sin(a), c = Math.cos(a), q = spread(t) * 0.5;
    for (let j = 0; j <= cols; j += 1, k += 1) {
      const f = -Math.PI / 2 + turn(j / cols) * TAU, dx = s * Math.cos(f), dy = s * Math.sin(f), dz = c; let d = 0, inside = 0;
      for (let step = 0; step < 60; step += 1) { p[0] = o[0] + dx * d; p[1] = o[1] + dy * d; p[2] = o[2] + dz * d; const v = shape(p); if (v > -0.0015) break; inside = d; d += Math.max(0.004, -v * 0.85); if (d > far) break; }
      for (let step = 0; step < 7; step += 1) { const m = (inside + d) / 2; p[0] = o[0] + dx * m; p[1] = o[1] + dy * m; p[2] = o[2] + dz * m; if (shape(p) > 0) d = m; else inside = m; }
      P[k * 3] = o[0] + dx * d; P[k * 3 + 1] = o[1] + dy * d; P[k * 3 + 2] = o[2] + dz * d; lean(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], k * 3); uv[k * 2] = 0.5 + q * Math.cos(f); uv[k * 2 + 1] = 0.5 + q * Math.sin(f);
      if (i < rows && j < cols) { const b = k + cols + 1; index.push(k, b, b + 1, k, b + 1, k + 1); }
    }
  }
  return { P, N, uv, index, rows, cols };
}

/* ------------------------------------------------------- the lion's head -- */

/** Where the eyes sit (his left one; the other is its mirror), how large they are, how far they look outward. */
export const EYE = { at: [0.485, 0.2, 0.74], r: 0.262, out: 0.28 };
/** The hinge of the jaw, and where the nose is. */
export const HINGE = [0, -0.42, 0.12], NOSE = [0, -0.2, 1.5];

export function headShape(q) {
  const p = [Math.abs(q[0]), q[1], q[2]];
  let d = egg(p, [0, 0.1, -0.12], [1.0, 0.86, 0.95]);
  d = melt(d, egg(p, [0, 0.52, 0.36], [0.6, 0.36, 0.5]), 0.3);
  // The broad bridge of the nose, flat on top.
  let bridge = bone(p, [0.07, 0.46, 0.74], [0.15, -0.12, 1.32], 0.165, 0.185);
  bridge = melt(bridge, egg(p, [0, -0.13, 1.24], [0.32, 0.19, 0.25]), 0.12);
  d = melt(d, bridge, 0.2);
  // The bone over the eye, and the cheek.
  d = melt(d, bone(p, [0.3, 0.55, 0.78], [0.72, 0.5, 0.52], 0.13, 0.13), 0.18);
  d = melt(d, egg(p, [0.62, -0.24, 0.42], [0.44, 0.4, 0.46]), 0.26);
  // The skin swells over the eye: the lids come softly out of it.
  d = melt(d, len(p[0] - EYE.at[0], p[1] - EYE.at[1], p[2] - EYE.at[2]) - EYE.r * 0.9, 0.16);
  // The muzzle and its two pads, with the cleft between them under the nose.
  d = melt(d, egg(p, [0, -0.44, 0.86], [0.54, 0.34, 0.58]), 0.2);
  const pad = egg(p, [0.27, -0.5, 1.24], [0.32, 0.265, 0.32]);
  d = melt(d, pad, 0.1);
  // The mouth goes back under the pads.
  d = hollow(d, egg(p, [0, -0.86, 0.95], [0.34, 0.2, 0.62]), 0.08);
  return d;
}
/** The net over the head: closer rings on the muzzle and round the eyes; it ends far back under the mane. */
export const HEAD = { rows: 34, cols: 44, from: (t) => [0, mix(-0.3, 0.08, ramp(0, 0.5, t)), mix(0.98, 0.02, ramp(0.02, 0.62, t))], wide: (t) => 0.02 + 2.25 * (0.55 * t + 0.45 * t * t), spread: (t) => 0.98 * t ** 0.92 };

/** The lower jaw, in the head's measure with the mouth shut. */
export function jawShape(q) {
  const p = [Math.abs(q[0]), q[1], q[2]];
  let d = egg(p, [0, -0.83, 0.95], [0.38, 0.225, 0.33]);
  d = melt(d, egg(p, [0, -0.74, 0.5], [0.52, 0.36, 0.56]), 0.24);
  d = melt(d, egg(p, [0, -0.93, 1.02], [0.26, 0.14, 0.24]), 0.16);
  // Cut flat on top, with a trough for the tongue: shut, it lies hidden behind the lips.
  return hollow(d, -(p[1] + 0.67 + 0.12 * ramp(0.24, 0.02, p[0]) - 0.16 * ramp(0.92, 0.55, p[2]) * ramp(0.2, 0.36, p[0])), 0.07);
}
export const JAW = { rows: 12, cols: 20, from: (t) => [0, -0.84, mix(0.98, 0.42, ramp(0.1, 0.8, t))], wide: (t) => 0.02 + 2.2 * t, spread: (t) => 0.98 * t };

/** The soft pushes of the face, for his left side: where, how far they reach, which way. */
export const PULLS = [
  { name: 'browIn', at: [0.24, 0.6, 0.92], r: [0.26, 0.26, 0.4], to: [-0.03, 0.17, 0.03] },
  { name: 'browOut', at: [0.68, 0.56, 0.66], r: [0.3, 0.26, 0.4], to: [0.02, 0.16, 0.02] },
  { name: 'cheek', at: [0.62, -0.14, 0.86], r: [0.36, 0.25, 0.42], to: [0.01, 0.19, 0.1] },
  { name: 'corner', at: [0.5, -0.66, 0.94], r: [0.22, 0.2, 0.34], to: [0.17, 0.2, -0.07] },
  { name: 'pad', at: [0.27, -0.5, 1.36], r: [0.28, 0.24, 0.3], to: [0.03, 0.09, 0.05] },
  { name: 'puff', at: [0.62, -0.5, 0.86], r: [0.42, 0.34, 0.46], to: [0.34, 0.0, 0.14] },
  { name: 'snarl', at: [0.13, 0.12, 1.08], r: [0.26, 0.28, 0.36], to: [0.03, 0.075, 0.05] },
];
/** Where a place of the skin goes when the face moves: `k[name]` is [his right side, his left]. */
export function pushed(p, k, out = [0, 0, 0]) {
  const x = Math.abs(p[0]), left = ramp(-0.12, 0.12, p[0]), side = p[0] < 0 ? -1 : 1; let a = 0, b = 0, c = 0;
  for (const { name, at, r, to } of PULLS) { const [kr, kl] = k[name], s = mix(kr, kl, left); if (!s) continue; const u = (x - at[0]) / r[0], v = (p[1] - at[1]) / r[1], w = (p[2] - at[2]) / r[2], g = s * Math.exp(-(u * u + v * v + w * w)); a += to[0] * g; b += to[1] * g; c += to[2] * g; }
  out[0] = p[0] + side * a * ramp(0, 0.16, x); out[1] = p[1] + b; out[2] = p[2] + c; return out;
}

/* ------------------------------------------------------- his colours -- */

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const GOLD = hex('#d79a4c'), TAWNY = hex('#b87636'), CREAM = hex('#f6e2bd'), WHITE = hex('#fbf1dc'), DARK = hex('#4a2814'), INK = hex('#24120b'), FLESH = hex('#7c2a26'), RUST = hex('#9c5a26');
const over = (c, d, k) => { c[0] = mix(c[0], d[0], k); c[1] = mix(c[1], d[1], k); c[2] = mix(c[2], d[2], k); };
const near = (p, x, y, z, rx, ry, rz) => { const a = (Math.abs(p[0]) - x) / rx, b = (p[1] - y) / ry, c = (p[2] - z) / rz; return Math.exp(-(a * a + b * b + c * c)); };
/** The rows of dark points the whiskers grow from. */
export const SPOTS = [[0.2, -0.36, 5], [0.17, -0.46, 6], [0.18, -0.56, 5]].flatMap(([x, y, n], row) => Array.from({ length: n }, (_, i) => ({ x: x + i * 0.066 + (row === 1 ? 0.02 : 0), y: y - 0.004 * i * i + 0.012 * i, row, i })));
/** The colour of his face at a place of the skin; `n` is how the skin leans there. */
export function furColour(p, n) {
  const x = Math.abs(p[0]), [, y, z] = p, c = [...GOLD];
  over(c, TAWNY, 0.55 * near(p, 0, 0.78, 0.6, 0.3, 0.42, 0.6) + 0.35 * near(p, 0.16, 0.1, 1.05, 0.16, 0.34, 0.3));
  over(c, RUST, 0.5 * ramp(0.35, -0.35, z));
  // Pale round the eyes and over them, on the cheeks' lower half, white on the pads and the chin.
  over(c, CREAM, 0.85 * near(p, 0.46, 0.5, 0.86, 0.26, 0.13, 0.3) + 0.8 * near(p, 0.52, -0.1, 0.92, 0.3, 0.14, 0.32));
  over(c, CREAM, 0.75 * ramp(-0.1, -0.55, y) * ramp(0.1, 0.6, z));
  over(c, WHITE, 0.95 * near(p, 0.27, -0.5, 1.34, 0.32, 0.24, 0.36));
  // The dark line from the inner corner of the eye down beside the nose; the rim of the eye.
  const tear = Math.abs(x - mix(0.3, 0.2, ramp(0.1, -0.2, y))) / 0.034; over(c, DARK, 0.62 * Math.exp(-tear * tear) * ramp(-0.24, -0.02, y) * ramp(0.2, 0.06, y) * ramp(0.7, 0.9, z));
  const eye = len(x - EYE.at[0], (p[1] - EYE.at[1]) * 1.06, (p[2] - EYE.at[2]) * 0.6); over(c, DARK, 0.35 * ramp(0.36, 0.28, eye));
  // Whisker points.
  for (const s of SPOTS) { const u = (x - s.x) / 0.017, v = (y - s.y) / 0.017, k = u * u + v * v; if (k < 6 && z > 0.8) over(c, DARK, 0.8 * Math.exp(-k)); }
  // The cleft under the nose, the lips, and inside the mouth.
  over(c, INK, 0.8 * Math.exp(-((x / 0.02) ** 2)) * ramp(-0.3, -0.36, y) * ramp(1.2, 1.3, z));
  const lip = ramp(-0.62, -0.71, y) * ramp(0.62, 0.8, z) * ramp(0.1, -0.35, n[1]); over(c, INK, 0.92 * lip); over(c, FLESH, ramp(-0.55, -0.85, n[1]) * ramp(-0.6, -0.68, y) * ramp(0.4, 0.26, x) * ramp(0.5, 0.7, z) * ramp(1.24, 1.1, z));
  // The line of the mouth that goes on into the cheek.
  const line = Math.abs(y + 0.7 - 0.34 * ramp(0.42, 0.72, x) ** 1.3 * 0.5) / 0.022; over(c, DARK, 0.7 * Math.exp(-line * line) * ramp(0.34, 0.4, x) * ramp(0.68, 0.58, x) * ramp(0.4, 0.6, z));
  return c;
}
/** And of his chin and jaw. */
export function jawColour(p, n) {
  const c = [...CREAM]; over(c, WHITE, 0.45 * ramp(0.9, 1.15, p[2])); over(c, GOLD, ramp(0.75, 0.2, p[2])); over(c, INK, 0.92 * ramp(-0.8, -0.73, p[1]) * ramp(0.5, 0.7, p[2])); over(c, FLESH, ramp(0.6, 0.9, n[1]) * ramp(0.32, 0.24, Math.abs(p[0])) * ramp(1.22, 1.1, p[2])); return c;
}
/** How long the hairs are at a place of the face: short on the nose, longer on the cheeks. */
export const hairLong = (p) => mix(0.045, 0.16, ramp(1.25, 0.35, p[2]));
