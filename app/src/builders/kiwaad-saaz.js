/**
 * What only one step of "A or an" (kiwaad.js) needs: the bough of the old apple tree that reaches over the wall, with leaves and a few apples; the boards and the straw on which the egg rolls into its room. All out of
 * numbers. Registers nothing.
 */
import { BOARDS, eggWay } from './kiwaad-raah.js';
import { KIND, bar, block, heap } from './kiwaad-lakdi.js';
import { TAU, hex, mix, some } from './kiwaad-stuff.js';

const { sin, cos, PI } = Math;
/** One leaf of an apple tree in a list of numbers: from its stalk along +x, one unit about half a metre long. `put` brings each place where it belongs. */
export function leaf(o, put, cols = 6, rows = 10) { const f = o.at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const t = i / rows, u = j / cols * 2 - 1, w = 0.125 * sin(PI * t ** 0.8) ** 0.85 * (1 - 0.25 * t); o.at.push(...put([0.46 * t, 0.16 * t - 0.30 * t * t + 0.05 * u * u - 0.004 * cos(t * 40) * Math.abs(u), u * w + 0.06 * t])); o.uv.push(t, u); if (i < rows && j < cols) { const a = f + i * (cols + 1) + j, b = a + cols + 1; o.index.push(a, a + 1, b + 1, a, b + 1, b); } } return o; }
export function leaves(o) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.at.map(() => 1), 3)); g.setIndex(o.index); g.computeVertexNormals(); return g; }
/** The line of the bough: from the place where the apple hangs back over the wall and down behind it; `far` metres long. */
const LINE = [[0.02, 0.0, 0.02], [0.10, 0.045, -0.35], [0.20, 0.10, -1.0], [0.36, 0.20, -2.0], [0.58, 0.27, -3.1], [0.80, 0.22, -4.1], [0.96, -0.12, -4.75], [1.0, -0.7, -4.95]];
export const AT = 4.75;
export function bough() {
  const h = heap(), o = { at: [], uv: [], index: [] }, fruit = [], M = LINE.length - 1, at = (k) => { const q = k * M, i = Math.min(M - 1, Math.floor(q)), f = q - i; return LINE[i].map((v, e) => mix(v, LINE[i + 1][e], f)); }; bar(h, Array.from({ length: 26 }, (_, i) => at(i / 25)), (t) => 0.0075 + 0.034 * t ** 0.9, { col: '#6b4e36', sides: 8 });
  const tuft = (p, n, own, size) => { for (let i = 0; i < n; i += 1) { const a = (i / n) * TAU + some(own, i) * 1.3, up = mix(-0.55, 0.28, some(own + 3, i)), s = size * mix(0.75, 1.15, some(own + 5, i)), r = 0.9 * (some(own + 7, i) - 0.5); leaf(o, ([x, y, z]) => { const y1 = y * cos(r) - z * sin(r), z1 = y * sin(r) + z * cos(r), x2 = x * cos(up) - y1 * sin(up), y2 = x * sin(up) + y1 * cos(up); return [p[0] + s * (x2 * cos(a) - z1 * sin(a)), p[1] + s * y2, p[2] + s * (x2 * sin(a) + z1 * cos(a))]; }, 2, 5); } };
  tuft(LINE[0], 6, 11, 0.25); for (let i = 0; i < 17; i += 1) { const k = 0.05 + 0.86 * (i / 16), p = at(k), s = i % 2 ? 1 : -1, l = mix(0.10, 0.34, some(i, 5)) * mix(0.75, 1.5, k), e = [p[0] + s * l * 0.85, p[1] + l * mix(-0.25, 0.30, some(i, 6)), p[2] + l * mix(-0.2, 0.6, some(i, 7))]; bar(h, [p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + 0.02, (p[2] + e[2]) / 2], e], (t) => 0.006 * (1 - 0.5 * t), { col: '#6f5238', sides: 5 }); tuft(e, 5, 20 + i * 3, 0.24 + 0.10 * k); tuft([(p[0] + e[0]) / 2, (p[1] + e[1]) / 2, (p[2] + e[2]) / 2], 2, 90 + i, 0.24); if (i % 4 === 2) fruit.push([e[0] + 0.02, e[1] - 0.075, e[2] + 0.02]); }
  return { wood: h, green: leaves(o), fruit };
}
/** The boards for the egg, and the straw between them. */
export function track(lens, top) {
  const h = heap(), [a, b, c] = BOARDS[lens ? 'lens' : 'flat'], plank = (e0, e1, w, own) => { const P0 = eggWay(lens, e0, top), P1 = eggWay(lens, e1, top), d = Math.atan2(P1[0] - P0[0], P1[2] - P0[2]), X = [cos(d), -sin(d)], C = []; for (const s of [-1, 1]) for (const y of [-0.028, -0.002]) for (const P of [P0, P1]) C.push([P[0] + X[0] * s * w, P[1] + y, P[2] + X[1] * s * w]); block(h, C, { kind: KIND.wood, col: '#cf9f66', own, b: 0.006, long: 2 }); }; plank(0.02, a + 0.01, 0.125, 331); plank(b, c + 0.02, 0.125, 337);
  const tones = ['#d9b05a', '#c79a45', '#e0bf74', '#b58838', '#cfa552']; for (let i = 0; i < 620; i += 1) { const e = mix(a - 0.05, b + 0.05, some(i, 1)), P = eggWay(lens, e, top), out = (some(i, 2) + some(i, 3) - 1) * 0.30, turn = P[3] + (some(i, 4) - 0.5) * 2.6, l = mix(0.05, 0.12, some(i, 5)), y = 0.006 + 0.030 * some(i, 6) * (1 - Math.abs(out) / 0.32), w = 0.0028, x = P[0] + cos(P[3]) * out, z = P[2] - sin(P[3]) * out, f = h.at.length / 3, col = hex(tones[i % 5]).map((v) => v * mix(0.66, 1, some(i, 7))); for (let k = -1; k <= 1; k += 1) for (const s of [-1, 1]) { h.at.push(x + sin(turn) * l * k + cos(turn) * w * s, y + (k ? 0 : 0.010) + 0.012 * (some(i, 8) - 0.4) * k + w * 0.6 * s, z + cos(turn) * l * k - sin(turn) * w * s); h.n.push(0, 1, 0.25); h.uv.push(k * 0.1, 0.5); h.col.push(...col); h.layer.push(11); if (k > -1 && s > 0) { const q = f + (k + 1) * 2; h.index.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); } } }
  return h;
}
