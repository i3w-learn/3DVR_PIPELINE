/**
 * How the kingfisher of "Action words" flies (subah.js), as sums of one number, the beat: a wing goes down slowly and strongly, wide open, and comes up quickly and half shut;
 * the body rises while the wing goes down. After "Things that fly". Registers nothing.
 */
import { clamp, clamp01, mix, smooth } from './subah-kilkila-stuff.js';

/** The part of a beat that the way down takes. */
const DOWN = 0.62;
/** Where in its beat a wing is: `up` 1 high, 0 low; `falls` how strongly it presses down, `lifts` how strongly it is drawn up. */
function stroke(beat) { const f = ((beat % 1) + 1) % 1; if (f < DOWN) { const k = f / DOWN; return { up: 0.5 + 0.5 * Math.cos(Math.PI * k), falls: Math.sin(Math.PI * k), lifts: 0 }; } const k = (f - DOWN) / (1 - DOWN); return { up: 0.5 - 0.5 * Math.cos(Math.PI * k), falls: 0, lifts: Math.sin(Math.PI * k) }; }

/**
 * The bird in the air. `beat`: which beat, as a number that grows; `strong`: 1 beats with all its strength, 0 glides on still wings; `brake`: 1 stands on its
 * tail before it lands, the wings thrown forward, feet first. Gives what `stand()` of subah-kilkila.js takes, and `bob`, how far the beat lifts it (metres).
 */
export function wingbeat(beat, strong = 1, brake = 0) {
  const s = stroke(beat), late = stroke(beat - 0.10), glide = 1 - strong;
  const flap = mix(0.10 + 0.02 * Math.sin(beat * 2), mix(-0.62, 1.02, s.up), strong) + brake * 0.12, bend = strong * (0.55 * (late.up - s.up) * 1.5 - 0.95 * s.lifts + 0.26 * s.falls) + glide * 0.07;
  const L = { open: 1 - 0.26 * s.lifts * strong, flap, bend, sweep: strong * (0.20 * s.falls - 0.30 * s.lifts) + 0.26 * brake, twist: strong * (-0.30 * s.falls + 0.42 * s.lifts) + 0.55 * brake, spread: 1 - 0.30 * s.lifts * strong };
  return { L, R: L, bob: strong * 0.10 * (0.5 - late.up), pitch: mix(0.72, -0.12, brake) - 0.05 * strong * s.falls, tuck: 1 - brake, tail: { fan: mix(0.25 + 0.35 * s.falls * strong + 0.2 * glide, 1, brake), up: 0.1 * s.falls * strong - 0.5 * brake, side: 0 }, ruffle: 0.15 * brake };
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
