/**
 * The hours of the pond ("Take away: frogs on the pond", talaiya.js): one number, the hour, and all light follows from it, as at the lake of "Day and night"
 * (jheel-hours.js, where every column is told): 0.9 a golden evening, 1 the sun goes down, 1.1 the blue hour with fireflies, 1.5 night with the moon. It only goes on softly.
 */
import { gliding, lightAt, sunAt, toward } from './talaiya-rasta.js';
import { clamp01, mix, smooth } from './talaiya-cheez.js';

const FIELDS = ['el', 'gain', 'sun', 'air', 'face', 'haze', 'mist', 'wind', 'heap', 'veil', 'stars', 'lamp', 'moon', 'cool'];
const KEYS = [
  /*          el    gain   sun   air   face  haze   mist  wind  heap  veil  stars lamp  moon  cool */
  [-0.24, [-16, 0.010, 0.0, 0.9, 1.3, 9000, 0.35, 0.10, 0.0, 0.5, 0.9, 0.9, 0.0, 1.0]],
  [-0.12, [-6.6, 0.052, 0.0, 1.0, 1.05, 9000, 0.65, 0.08, 0.0, 0.8, 0.35, 0.9, 0.0, 1.0]],
  [-0.05, [-3.6, 0.105, 0.0, 1.0, 0.85, 8500, 0.85, 0.07, 0.0, 1.0, 0.04, 0.55, 0.0, 0.9]],
  [0.0, [-0.8, 0.118, 0.5, 1.0, 0.86, 8000, 0.95, 0.07, 0.1, 1.0, 0.0, 0.3, 0.0, 0.85]],
  [0.03, [1.0, 0.122, 1.9, 1.0, 0.84, 8000, 0.95, 0.08, 0.2, 1.0, 0.0, 0.1, 0.0, 0.8]],
  [0.07, [3.4, 0.165, 2.8, 1.0, 0.92, 9000, 0.7, 0.1, 0.35, 0.75, 0.0, 0.0, 0.0, 0.75]],
  [0.13, [8.5, 0.3, 3.3, 1.0, 1.0, 11000, 0.28, 0.13, 0.6, 0.3, 0.0, 0.0, 0.0, 0.55]],
  [0.24, [22, 0.365, 3.6, 1.0, 1.0, 14000, 0.05, 0.2, 0.95, 0.1, 0.0, 0.0, 0.0, 0.25]],
  [0.5, [50, 0.37, 3.7, 1.0, 1.0, 16000, 0.0, 0.24, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0]],
  [0.8, [20, 0.33, 3.5, 1.0, 1.0, 14000, 0.0, 0.22, 0.0, 0.3, 0.0, 0.0, 0.0, 0.0]],
  [0.9, [8, 0.205, 3.2, 1.0, 0.95, 11000, 0.05, 0.12, 0.0, 0.8, 0.0, 0.1, 0.0, 0.6]],
  [0.96, [3, 0.135, 2.7, 1.0, 0.9, 9500, 0.12, 0.10, 0.0, 0.95, 0.0, 0.6, 0.0, 0.8]],
  [1.0, [0.3, 0.118, 1.3, 1.0, 0.82, 9000, 0.2, 0.09, 0.0, 1.0, 0.0, 0.9, 0.0, 0.9]],
  [1.05, [-3.4, 0.092, 0.0, 1.0, 0.95, 9000, 0.25, 0.14, 0.0, 1.0, 0.03, 1.0, 0.0, 1.0]],
  [1.12, [-6.8, 0.058, 0.0, 1.0, 1.3, 9000, 0.25, 0.12, 0.0, 0.8, 0.14, 1.0, 0.0, 0.9]],
  [1.22, [-13, 0.02, 0.0, 0.85, 1.65, 9000, 0.2, 0.10, 0.0, 0.4, 0.2, 1.0, 0.1, 1.0]],
  [1.36, [-18, 0.003, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.0, 0.25, 0.24, 1.0, 1.0, 1.0]],
  [1.45, [-18, 0.002, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.0, 0.2, 0.26, 1.0, 1.0, 1.0]],
  [1.56, [-18, 0.002, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.0, 0.12, 1.0, 1.0, 1.0, 1.0]],
  [1.68, [-18, 0.002, 0.0, 0.55, 1.6, 9500, 0.25, 0.09, 0.0, 0.3, 1.0, 0.9, 0.9, 1.0]],
];
/** The night runs out into the next dawn: here the hour begins to count anew, and nothing is seen of it. */
KEYS.push([1.76, [...KEYS[0][1]]]);
const COL = Object.fromEntries(FIELDS.map((f, i) => [f, i]));

/** The path of the moon: it comes up over the field between the boy and the sum, whole and in free sky, with its road on the water. */
const MOON = [gliding([[1.2, -9], [1.8, -4]]), gliding([[1.2, -4], [1.3, 6], [1.4, 10.5], [1.6, 13.5], [1.8, 15]])];
export function moonAt(hour) { return { az: MOON[0](hour), el: MOON[1](hour) }; }

/** All that an hour is. */
export function hourOf(hour) {
  const h = hour >= 1.76 ? hour - 2 : hour, at = h < KEYS[0][0] ? KEYS[0][0] : h; let i = 0; while (i < KEYS.length - 2 && at >= KEYS[i + 1][0]) i += 1; const [a, p] = KEYS[i], [b, q] = KEYS[i + 1], k = clamp01((at - a) / (b - a));
  // A curve through the keys without a corner, and never past them.
  const slope = (n, c) => { if (n <= 0 || n >= KEYS.length - 1) return 0; const u = (KEYS[n][1][c] - KEYS[n - 1][1][c]) / (KEYS[n][0] - KEYS[n - 1][0]), v = (KEYS[n + 1][1][c] - KEYS[n][1][c]) / (KEYS[n + 1][0] - KEYS[n][0]); return u * v <= 0 ? 0 : (2 * u * v) / (u + v); }, w = b - a, k2 = k * k, k3 = k2 * k, out = { hour, s: h };
  for (const f of FIELDS) { const c = COL[f]; out[f] = (2 * k3 - 3 * k2 + 1) * p[c] + (k3 - 2 * k2 + k) * w * slope(i, c) + (3 * k2 - 2 * k3) * q[c] + (k3 - k2) * w * slope(i + 1, c); }
  out.at = sunAt(h > 1.25 ? 1.25 : h); out.from = lightAt(h > 1.25 ? 1.25 : h); out.sunTo = toward(out.at.az, out.at.el); out.lightTo = toward(out.from.az, Math.max(out.from.el, 1.5)); out.moonAt = moonAt(hour); out.moonTo = toward(out.moonAt.az, out.moonAt.el); out.moonLight = toward(out.moonAt.az * 2.0, Math.max(6, out.moonAt.el * 1.2)); out.moonUp = out.moon * smooth((out.moonAt.el + 1) / 5); return out;
}
export const between = mix;
