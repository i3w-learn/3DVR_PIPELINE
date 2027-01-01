/**
 * THE WAYS over the yard of "A or an" (kiwaad.js): from the cart, before the child that stands at the gate, up the step and into the room; on a flat screen and in a headset. Used by the play and by the tool that
 * writes the lesson (tools/build/aan.js), so it needs nothing. Registers nothing.
 */
/** How long each thing is on its way from the cart into its room, in seconds. */
export const LONG = { apple: 3.0, ball: 1.9, egg: 2.3, cat: 2.2, umbrella: 1.7, dog: 2.2, owl: 1.7, kite: 1.8 };
/** What is played after the voice has said A or AN: it comes out (1.05), a breath (0.35), the child's own moment (3), the door (0.45), the way, a last look (0.7). */
export const lasts = (kind) => (kind === 'apple' ? 1.05 + 0.3 + LONG.apple + 0.7 : 1.05 + 0.35 + 3.0 + 0.45 + LONG[kind] + 0.7);
/** Places [x, z] for the gate at the right (AN); at the left they are mirrored. */
const WAYS = {
  flat: { go: [[0.02, 3.40], [0.24, 2.30], [0.72, 1.40], [1.46, 1.06], [1.95, 0.42], [1.95, -0.32]], carry: [[-0.27, 3.04], [0.06, 2.36], [0.74, 1.58], [1.42, 1.12], [1.80, 0.86]] },
  lens: { go: [[0.12, 1.42], [0.32, 1.18], [0.66, 1.08], [1.12, 0.94], [1.42, 0.42], [1.42, -0.32]], carry: [[-0.27, 1.00], [0.08, 1.00], [0.56, 1.10], [1.02, 1.00], [1.27, 0.86]] },
};
/** The egg's boards, in parts of its way: down from the cart to the first, over straw to the second, up to the third. */
export const BOARDS = { flat: [0.42, 0.78, 0.88], lens: [0.40, 0.74, 0.86] };
const made = {};
/** One way: { long: metres, at(s) → [x, z, which way it goes] }, `s` metres from its beginning. */
export function road(lens, what, n = 'AN') {
  const key = `${lens ? 1 : 0}${what}${n}`; if (made[key]) return made[key]; const P = WAYS[lens ? 'lens' : 'flat'][what].map(([x, z]) => [n === 'A' ? -x : x, z]), m = P.length - 1, L = [[0, ...P[0]]]; let far = 0, was = P[0];
  for (let i = 1; i <= m * 24; i += 1) { const u = Math.min(m - 1, Math.floor(i / 24)), f = i / 24 - u, [a, b, c, d] = [P[Math.max(0, u - 1)], P[u], P[u + 1], P[Math.min(m, u + 2)]], q = [0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * f + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3)); far += Math.hypot(q[0] - was[0], q[1] - was[1]); was = q; L.push([far, ...q]); }
  const place = (s) => { const v = Math.max(0, Math.min(far, s)); let i = 1; while (i < L.length - 1 && L[i][0] < v) i += 1; const [s0, x0, z0] = L[i - 1], [s1, x1, z1] = L[i], k = (v - s0) / (s1 - s0 || 1); return [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]; };
  made[key] = { long: far, at(s) { const a = place(s - 0.06), b = place(s + 0.06); return [...place(s), Math.atan2(b[0] - a[0], b[1] - a[1])]; } }; return made[key];
}
/** The egg at part `e` (0 to 1) of its way: [x, how high the ground is, z, which way it rolls]: a straight board from the cart (`top` high) down, straw, a short board up to the step. */
export function eggWay(lens, e, top) {
  const R = road(lens, 'go'), [a, b, c] = BOARDS[lens ? 'lens' : 'flat'], [x1, z1, w1] = R.at(R.long * a), [xa, za] = R.at(0), line = Math.atan2(x1 - xa, z1 - za), m = (p, q, k) => p + (q - p) * Math.min(1, Math.max(0, k));
  if (e < a) { const [x0, z0] = R.at(0), k = e / a; return [m(x0, x1, k), m(top, 0.02, k), m(z0, z1, k), m(line, w1, (k - 0.85) / 0.15)]; } const [x, z, w] = R.at(R.long * e); return [x, m(0.02, 0.10, (e - b) / (c - b)), z, w];
}
