/** Small sums that all parts of Hathi Raja's lane share (gajraj.js): easings, and ways through places. */
import { TAU, clamp01, mix, smooth, some } from './sawan-stuff.js';
export { TAU, clamp01, mix, smooth, some };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A small bump that begins at `from`, is highest a third of the way, and dies away. */
export const nudge = (t, from, long = 0.5) => { const k = (t - from) / long; return k <= 0 || k >= 1 ? 0 : k < 0.33 ? smooth(k / 0.33) : 1 - smooth((k - 0.33) / 0.67); };
export const blend = (a, b, k) => { if (typeof b === 'number') return mix(a ?? b, b, k); if (Array.isArray(b)) return b.map((v, i) => blend(a?.[i] ?? v, v, k)); if (b && typeof b === 'object') return Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])); return b; };

/**
 * A way through places: `keys` are [beat, x, z, turn], one after the other. It starts and stops softly, goes evenly
 * between, and never swings past a place. Gives a function of the beat: { x, z, turn }.
 */
export function along(keys) {
  const n = keys.length, slope = keys.slice(1).map((k, i) => [1, 2, 3].map((c) => (k[c] - keys[i][c]) / Math.max(1e-6, k[0] - keys[i][0])));
  const lean = keys.map((_, i) => [0, 1, 2].map((c) => { if (i === 0 || i === n - 1) return 0; const a = slope[i - 1][c], b = slope[i][c]; if (a * b <= 0) return 0; const h0 = keys[i][0] - keys[i - 1][0], h1 = keys[i + 1][0] - keys[i][0], w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; return (w0 + w1) / (w0 / a + w1 / b); }));
  const way = (b) => { if (b <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], turn: keys[0][3] }; if (b >= keys[n - 1][0]) return { x: keys[n - 1][1], z: keys[n - 1][2], turn: keys[n - 1][3] }; let i = 0; while (b > keys[i + 1][0]) i += 1; const h = keys[i + 1][0] - keys[i][0], s = (b - keys[i][0]) / h, [x, z, turn] = [0, 1, 2].map((c) => { const p = keys[i][c + 1], q = keys[i + 1][c + 1]; return p * (1 + 2 * s) * (1 - s) ** 2 + lean[i][c] * h * s * (1 - s) ** 2 + q * s * s * (3 - 2 * s) + lean[i + 1][c] * h * s * s * (s - 1); }); return { x, z, turn }; };
  way.end = { x: keys[n - 1][1], z: keys[n - 1][2], turn: keys[n - 1][3] }; way.keys = keys; return way;
}
/** How fast one goes on a way at a beat: metres a beat. */
export const speed = (way, b, e = 0.25) => { const p = way(b - e), q = way(b + e); return (Math.hypot(q.x - p.x, q.z - p.z) + 0.45 * Math.abs(q.turn - p.turn)) / (2 * e); };
