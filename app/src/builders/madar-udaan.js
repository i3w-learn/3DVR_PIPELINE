/**
 * How living things fly in "How a butterfly grows" (madar.js), as sums of one number, the beat: a wing goes down quickly and strongly, wide open, and comes up
 * more slowly; the body rises while the wing goes down. For the butterfly (madar-titli.js). Registers nothing.
 */
import { clamp, clamp01, mix, smooth } from './madar-stuff.js';
import { PAST } from './madar-titli.js';

/** Beats in a second: so slow that the eye can follow each of them. */
export const BEATS = 3.1;
/** The butterfly's wings at `beat`, `strong` 1 in the air, 0 sitting: then they open and shut slowly by `rest` (seconds). A stroke down takes a third of the beat, the way up the rest; the hind wings follow a little later; the tips are the last, so they bend. */
export function flutter(beat, strong = 1, rest = 0) {
  const DOWN = 0.36, at = (b) => { const f = ((b % 1) + 1) % 1, k = f < DOWN ? 1 - smooth(f / DOWN) : smooth((f - DOWN) / (1 - DOWN)) ** 0.9; return mix(-0.50, 1.30, k); };
  const still = (t) => mix(0.42, 1.34, smooth(0.5 - 0.5 * Math.cos(t * 2.1))), list = (off) => Array.from({ length: PAST }, (_, i) => mix(still(rest - 0.03 * i), at(beat - off - 0.034 * i), strong)), fore = list(0), hind = list(0.075);
  const now = at(beat), then = at(beat - 0.02), falls = clamp01((then - now) * 5) * strong; return { fore, hind, puff: 0.35 + 1.3 * falls - 0.8 * clamp01((now - then) * 8) * strong, bob: strong * 0.13 * (0.5 - (at(beat - 0.10) + 0.50) / 1.80), nod: strong * 0.22 * (0.5 - (at(beat - 0.18) + 0.50) / 1.80), sweep: 0.14 * strong * falls };
}

/** A smooth way through places: `keys` are [second, [x, y, z], a number, { still }]; at every key it goes on without a corner, and rests at one that is `still`. Gives for a second where it is, how fast it goes, which way it looks, climbs and leans, and the number (`k`). */
export function way(keys) {
  const n = keys.length, slope = keys.map((k, i) => { const a = keys[Math.max(0, i - 1)], b = keys[Math.min(n - 1, i + 1)], w = b[0] - a[0] || 1; return k[3]?.still ? [0, 0, 0] : b[1].map((v, c) => (v - a[1][c]) / w); });
  const place = (t) => { if (t <= keys[0][0]) return keys[0][1].map((v, c) => v + slope[0][c] * (t - keys[0][0]) * (keys[0][3]?.still ? 0 : 1)); if (t >= keys[n - 1][0]) return keys[n - 1][1].slice(); let i = 0; while (i < n - 2 && t >= keys[i + 1][0]) i += 1; const h = keys[i + 1][0] - keys[i][0], k = (t - keys[i][0]) / h, a = (1 + 2 * k) * (1 - k) ** 2, b = k * (1 - k) ** 2, c = k * k * (3 - 2 * k), d = k * k * (k - 1); return [0, 1, 2].map((q) => a * keys[i][1][q] + b * h * slope[i][q] + c * keys[i + 1][1][q] + d * h * slope[i + 1][q]); };
  const amount = (t) => { if (t <= keys[0][0]) return keys[0][2] ?? 0; for (let i = 0; i < n - 1; i += 1) if (t < keys[i + 1][0]) return mix(keys[i][2] ?? 0, keys[i + 1][2] ?? 0, smooth((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))); return keys[n - 1][2] ?? 0; };
  return (t) => { const p = place(t), e = 0.06, a = place(t - e), b = place(t + e), v = b.map((q, c) => (q - a[c]) / (2 * e)), flat = Math.hypot(v[0], v[2]), c = place(t - 0.25), d = place(t + 0.25), y0 = Math.atan2(p[0] - c[0], p[2] - c[2]), y1 = Math.atan2(d[0] - p[0], d[2] - p[2]), turn = Math.atan2(Math.sin(y1 - y0), Math.cos(y1 - y0)); return { p, v, yaw: Math.atan2(v[0], v[2]), climb: Math.atan2(v[1], Math.max(0.05, flat)), speed: Math.hypot(...v), bank: clamp(turn * 1.1, -0.75, 0.75) * clamp01(flat * 2), k: amount(t) }; };
}
/** Between two directions by the short way. */
export const turned = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
