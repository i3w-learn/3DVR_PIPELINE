/**
 * The hours of the lake ("Day and night", jheel.js): ONE number, the hour, and all light follows from it. It only ever
 * goes on softly, so nothing in the lesson can jump in brightness.
 *
 *   -0.12 before dawn · 0 the sun comes up · 0.12 morning · 0.5 noon · 1 it goes down · 1.12 the blue hour · 1.3 night,
 *   the moon comes up · 1.9 the night runs out · 2 the sun comes up again
 *
 * `el`: how high the sun really stands (this picks the sky out of jheel_sky.bin); `gain`: how long the camera looks, as a
 * photographer chooses it; `sun`, `air`: the strength of the sun's light and of the sky's on things; `face`: the soft
 * light on faces from our side; `haze`: how far one sees, in metres; `mist` over the lake; `wind` on the water; `heap`,
 * `veil`: how much of the two kinds of clouds; `stars`, `lamp`, `moon`: 0 to 1; `cool`: a photographer's touch of blue.
 */
import { gliding, lightAt, sunAt, toward } from './jheel-path.js';
import { clamp01, mix, smooth } from './jheel-stuff.js';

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
  [0.8, [20, 0.33, 3.5, 1.0, 1.0, 14000, 0.0, 0.22, 0.9, 0.2, 0.0, 0.0, 0.0, 0.0]],
  [0.9, [8, 0.205, 3.2, 1.0, 0.95, 11000, 0.05, 0.19, 0.6, 0.6, 0.0, 0.1, 0.0, 0.6]],
  [0.96, [3, 0.135, 2.7, 1.0, 0.9, 9500, 0.12, 0.17, 0.4, 0.95, 0.0, 0.6, 0.0, 0.8]],
  [1.0, [0.3, 0.118, 1.3, 1.0, 0.82, 9000, 0.2, 0.15, 0.2, 1.0, 0.0, 0.9, 0.0, 0.9]],
  [1.05, [-3.4, 0.092, 0.0, 1.0, 0.95, 9000, 0.25, 0.14, 0.1, 1.0, 0.03, 1.0, 0.0, 1.0]],
  [1.12, [-6.8, 0.058, 0.0, 1.0, 1.3, 9000, 0.25, 0.12, 0.05, 0.8, 0.14, 1.0, 0.0, 0.9]],
  [1.22, [-13, 0.02, 0.0, 0.85, 1.65, 9000, 0.2, 0.10, 0.1, 0.4, 0.2, 1.0, 0.1, 1.0]],
  [1.36, [-18, 0.003, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.2, 0.25, 0.24, 1.0, 1.0, 1.0]],
  [1.45, [-18, 0.002, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.12, 0.2, 0.26, 1.0, 1.0, 1.0]],
  [1.56, [-18, 0.002, 0.0, 0.55, 1.8, 9500, 0.2, 0.09, 0.0, 0.12, 1.0, 1.0, 1.0, 1.0]],
  [1.68, [-18, 0.002, 0.0, 0.55, 1.6, 9500, 0.25, 0.09, 0.2, 0.3, 1.0, 0.9, 0.9, 1.0]],
];
/** The night runs out into the next dawn: here the hour begins to count anew, and nothing is seen of it. */
KEYS.push([1.76, [...KEYS[0][1]]]);
const COL = Object.fromEntries(FIELDS.map((f, i) => [f, i]));

/** The path of the moon: it rises where the sun rose, out of the low place of the ridge beside the rooster, stays low under the word and the cards that ask for it, goes on over the snows, and while the two sleep it stands low again in the gap between the two peaks: whole, in free sky, its road on the water. */
const MOON = [gliding([[1.2, -31], [1.27, -30.5], [1.45, -28.8], [1.505, -21], [1.53, -17.2], [1.56, -14], [1.597, -10.6], [1.66, -9], [1.72, -7], [1.8, -5]]), gliding([[1.2, -9], [1.26, -1], [1.3, 5.5], [1.36, 9.8], [1.45, 10.2], [1.505, 16.4], [1.53, 17.4], [1.55, 16.6], [1.597, 11.0], [1.66, 10.4], [1.72, 5], [1.8, -3]])];
export function moonAt(hour) { return { az: MOON[0](hour), el: MOON[1](hour) }; }

/** How high the sun is seen in the evening: when the word is said it hangs golden over the ridge, free above her head; when she has gone to the steps and "the sun goes down" is said it sinks, and goes behind the ridge while they watch. (Its light on things keeps to the way in jheel-path.js.) */
const SINK = gliding([[0.8, 32.9], [0.85, 25.1], [0.88, 20.6], [0.905, 17.4], [0.932, 15.9], [0.9455, 15.3], [0.95, 13.6], [0.956, 10.6], [0.966, 6.4], [0.974, 3.0], [0.981, 0.7], [1.0, -1.2], [1.05, -5.7]]);
/** All that an hour is. */
export function hourOf(hour) {
  const h = hour >= 1.76 ? hour - 2 : hour, at = h < KEYS[0][0] ? KEYS[0][0] : h; let i = 0; while (i < KEYS.length - 2 && at >= KEYS[i + 1][0]) i += 1; const [a, p] = KEYS[i], [b, q] = KEYS[i + 1], k = clamp01((at - a) / (b - a));
  // A curve through the keys without a corner, and never past them.
  const slope = (n, c) => { if (n <= 0 || n >= KEYS.length - 1) return 0; const u = (KEYS[n][1][c] - KEYS[n - 1][1][c]) / (KEYS[n][0] - KEYS[n - 1][0]), v = (KEYS[n + 1][1][c] - KEYS[n][1][c]) / (KEYS[n + 1][0] - KEYS[n][0]); return u * v <= 0 ? 0 : (2 * u * v) / (u + v); }, w = b - a, k2 = k * k, k3 = k2 * k, out = { hour, s: h };
  for (const f of FIELDS) { const c = COL[f]; out[f] = (2 * k3 - 3 * k2 + 1) * p[c] + (k3 - 2 * k2 + k) * w * slope(i, c) + (3 * k2 - 2 * k3) * q[c] + (k3 - k2) * w * slope(i + 1, c); }
  out.at = sunAt(h > 1.25 ? 1.25 : h); if (h > 0.85 && h < 1) out.at.el = SINK(h); out.from = lightAt(h > 1.25 ? 1.25 : h); out.sunTo = toward(out.at.az, out.at.el); out.lightTo = toward(out.from.az, Math.max(out.from.el, 1.5)); out.moonAt = moonAt(hour); out.moonTo = toward(out.moonAt.az, out.moonAt.el); out.moonLight = toward(out.moonAt.az * 2.0, Math.max(6, out.moonAt.el * 1.2)); out.moonUp = out.moon * smooth((out.moonAt.el + 1) / 5); return out;
}
export const between = mix;
