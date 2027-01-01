/**
 * How the land lies in "How we send news and talk" (khabar.js), as plain sums: two terraces with a deep green valley between them, and the road that goes from the one
 * down through the valley and up to the other. (raasta: way.) Metres; the child looks along -z. Registers nothing.
 */
import { clamp, clamp01, mix, smooth } from './khabar-stuff.js';

/** The middle line of the valley: [how deep into the picture, how high]. */
const LINE = [[-60, 5], [-24, 1.4], [-8, 0.1], [-1, -0.3], [0.9, -0.3], [1.6, -0.85], [2.4, -2.3], [3.6, -3.4], [8, -4.0], [14, -4.8], [22, -5.7], [34, -6.6], [60, -7.0], [130, -6.5]];
const line = (d) => { if (d <= LINE[0][0]) return LINE[0][1]; for (let i = 0; i < LINE.length - 1; i += 1) if (d < LINE[i + 1][0]) { const g = (j) => { const a = LINE[Math.max(0, j - 1)], b = LINE[Math.min(LINE.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, [a, y0] = LINE[i], [b, y1] = LINE[i + 1], h = b - a, t = (d - a) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * g(i) + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * h * g(i + 1); } return LINE.at(-1)[1]; };
/** The land without the road: the town's shoulder on the left, grandmother's hill, in steps, on the right. */
export function land(x, z) {
  const d = -z, a = Math.abs(x), low = line(d), edge = 3.0 + 0.36 * Math.max(0, d), on = smooth((a - edge) / (3.2 + 0.24 * Math.max(0, d))), far = 1 - smooth((d - 46) / 40);
  const left = -0.35 - 0.115 * Math.max(0, d - 6) + 0.05 * Math.max(0, a - 12), up = -0.3 + 0.2 * Math.max(0, a - 6) - 0.07 * Math.max(0, d - 8), step = Math.floor(up / 0.9) * 0.9 + 0.9 * smooth(((up / 0.9) % 1 + 1) % 1 * 3 - 2), right = d > 3 || x > 9.8 ? mix(up, step, 0.75) : up, side = x < 0 ? left : right;
  return mix(low, Math.max(low, side), on * far) + 0.12 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.7 - x * 0.3) * smooth((d - 5) / 6);
}
/** Where the road turns: [x, z, how high]. It begins under the balcony of the town, turns three times in the valley and ends beside grandmother's terrace. */
const TURNS = [[-3.4, -4.6, -1.1], [-1.75, -5.7, -1.5], [0.2, -7.0, -2.05], [0.95, -8.7, -2.6], [-0.9, -10.6, -3.05], [-3.4, -12.8, -3.4], [-4.0, -15.6, -3.75], [-0.8, -18.4, -4.1], [3.4, -19.4, -4.2], [5.2, -16.6, -3.9], [4.2, -13.0, -3.2], [2.9, -9.6, -2.4], [1.85, -6.9, -1.6], [1.15, -5.0, -1.0], [0.75, -3.8, -0.55], [0.6, -2.85, -0.33]];
const N = 360, way = (() => { const P = (i) => TURNS[clamp(i, 0, TURNS.length - 1)], out = []; for (let k = 0; k <= N; k += 1) { const q = (k / N) * (TURNS.length - 1), i = Math.min(TURNS.length - 2, Math.floor(q)), t = q - i, [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)]; out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3))); } return out; })();
const highs = way.map((p) => p[2]);
export const ROAD = way.map(([x, z], i) => [x, highs[i], z]);
/** How far a place is from the road, and how high the road is there. */
export function nearRoad(x, z) { let best = 1e9, y = 0; for (let i = 0; i <= N; i += 2) { const d = (way[i][0] - x) ** 2 + (way[i][1] - z) ** 2; if (d < best) { best = d; y = highs[i]; } } return [Math.sqrt(best), y]; }
/** How high the ground is. */
export function high(x, z) { let own = land(x, z); { /* the lane is level */ const k = smooth((-3.6 - x) / 1.4) * smooth((6.4 - z) / 0.9) * smooth((z + 4.6) / 0.9); own = mix(own, -0.36, k); } if (z > -1.6 || z < -34) return own; const [d, y] = nearRoad(x, z); const far = Math.max(0, -z - 3); return mix(y - 0.02, own, smooth((d - 0.42 - 0.03 * far) / (0.95 + 0.16 * far))); }
/** The road told by how fast it is seen to go: `k` from 0 to 1 gives { at, yaw, lean, deep }; what is far away goes faster, so that on the picture it goes evenly. */
const seen = (() => { const l = [0]; for (let i = 1; i <= N; i += 1) { const a = ROAD[i - 1], b = ROAD[i]; l.push(l[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (3 - 0.5 * (a[2] + b[2])) ** 0.8); } return l.map((v) => v / l[N]); })();
export function onRoad(k) { const q = clamp01(k); let i = 0; while (i < N - 1 && seen[i + 1] < q) i += 1; const t = (q - seen[i]) / Math.max(1e-9, seen[i + 1] - seen[i]), at = ROAD[i].map((v, j) => mix(v, ROAD[i + 1][j], t)), a = ROAD[Math.max(0, i - 4)], b = ROAD[Math.min(N, i + 5)], flat = Math.hypot(b[0] - a[0], b[2] - a[2]); return { at, yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), lean: -Math.atan2(b[1] - a[1], flat) }; }
/** The river in the valley: the middle of it at a depth `d`, and how wide. */
export const river = (z) => [0.6 + 3.4 * Math.sin(z * 0.16 + 0.9) + 0.03 * (z + 40), 0.42 + 0.14 * Math.sin(z * 0.23)];
/** Far away a second road crosses the valley, on which a bus goes as small as an ant: how deep it lies at `x`. */
export const FARROAD = (x) => -29.5 + 1.6 * Math.sin(x * 0.27) + 0.05 * x;
