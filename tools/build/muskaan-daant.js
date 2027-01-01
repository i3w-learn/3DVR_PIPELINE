/**
 * The milk teeth of a child of six, as solids worked out from numbers, for "Our teeth" (app/src/builders/muskaan*.js). (daant: teeth.)
 *
 * All in millimetres. A child's jaw has ten milk teeth: on each side, from the middle, two flat incisors, one pointed canine and two broad back teeth; the sizes are the
 * usual ones from textbooks of dentistry (upper: 6.5 5.1 7.0 7.3 8.2 wide; lower: 4.2 4.1 5.0 7.7 9.9). `tooth(k)` gives the solid of one tooth in its own space: x along
 * the row (away from the middle), y from the gum (0) to the edge that bites, z out to the lips. `row(up)` says where each stands on its arch. `gum(up)` is the soft gum
 * round them, higher over the middle of each tooth and lower between two. Used by muskaan-jabda.js (the great model) and muskaan-heads.js (the mouth of a person).
 */
import { clamp01, cut, mix, ramp } from './muskaan-form.js';

/** What each tooth is: width, height of what is seen, depth. */
const UPPER = [['cut', 6.6, 6.1, 5.0], ['cut', 5.3, 5.7, 4.5], ['tip', 6.5, 6.7, 6.4], ['mill', 7.3, 5.3, 8.4], ['mill', 8.5, 5.6, 9.6]], LOWER = [['cut', 4.7, 5.4, 4.2], ['cut', 4.9, 5.5, 4.3], ['tip', 5.6, 6.4, 5.4], ['mill', 7.7, 5.5, 7.4], ['mill', 9.4, 5.4, 8.7]];
/** The first of the great new teeth: broader, longer, its edge still softly waved as it is when it comes. */
export const NEW = ['new', 8.4, 9.2, 6.4];
export const sizes = (up) => (up ? UPPER : LOWER);

/** Smaller of two with a round edge between them; larger likewise. */
const max = (a, b, k) => cut(a, -b, k);
export function tooth([kind, W, H, D], lower = false) {
  const a = W / 2, b = D / 2;
  if (kind === 'mill') {
    /* a broad crown with four round hills and a valley in the shape of a cross; a little waist at the gum */
    const hill = (x, z) => { let h = 0; for (const [cx, cz, k] of [[-0.23, 0.24, 1], [0.25, 0.24, 0.92], [-0.22, -0.25, 0.9], [0.24, -0.24, 0.86]]) h = Math.max(h, k * Math.exp(-(((x / W - cx) / 0.25) ** 2) - (((z / D - cz) / 0.24) ** 2))); return h; };
    return (x, y, z) => { const v = clamp01(y / H), wide = mix(0.80, 1, Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.78)) ** 0.7), rx = a * wide, rz = b * wide, q = (Math.abs(x / rx) ** 3 + Math.abs(z / rz) ** 3) ** (1 / 3), side = (q - 1) * Math.min(rx, rz) * 0.95, top = (y - H * (0.80 + 0.25 * hill(x, z))) * 0.8; return max(side, top, 1.7); };
  }
  if (kind === 'tip' || kind === 'blunt') { const K = kind === 'tip' ? 0.3 : 0.15; return (x, y, z) => { const v = clamp01(y / H), wide = mix(0.78, 1, Math.sin(Math.PI * Math.min(0.8, 0.1 + v * 0.75)) ** 0.8), rx = a * wide, rz = b * mix(1, 0.42, v ** 1.3), Z = z - (b - rz) * 0.55 * v, q = Math.hypot(Math.abs(x / rx) ** 1.2, Math.abs(Z / rz) ** 1.1), side = (q - 1) * Math.min(rx, rz) * 0.9, top = (y - H * (1 - K * (Math.sqrt((x / a + (lower ? 0 : 0.08)) ** 2 + 0.03) - 0.17))) * 0.86; return max(side, top, 1.5); }; }
  /* a little shovel: thick at the gum, a flat thin edge with round corners, the front softly bowed */
  return (x, y, z) => { const v = clamp01(y / H), wide = mix(0.80, 1, ramp(0, 0.75, v)), rx = a * wide, rz = b * mix(1, 0.27, v ** 0.9), Z = z - (b - rz) * 0.62 * v - 0.35 * Math.sin(Math.PI * v), q = (Math.abs(x / rx) ** 2.9 + Math.abs(Z / rz) ** 2.3) ** (1 / 2.6), side = (q - 1) * Math.min(rx, rz) * 0.9, u = x / a, wave = kind === 'new' ? 0.022 * H * Math.cos(u * Math.PI * 2.6) : 0, top = (y - H * (1 - 0.075 * Math.abs(u) ** 3.2) - wave + 0.02 * H) * 0.95; return max(side, top, kind === 'new' ? 0.9 : 1.05); };
}

/** The arch, seen from above: half as wide as `A` in the middle of the back teeth, `B` deep; x to the side, z back from the front. */
const ARCH = { up: { A: 20.4, B: 25.5, n: 2.25 }, low: { A: 18.6, B: 23.6, n: 2.25 } };
const curveAt = ({ A, B, n }, t) => [A * Math.sin(t) ** (2 / n), -B * (1 - Math.cos(t) ** (2 / n))];
export const LONG = 32;
/** Where each of the five teeth of one side stands: { at: [x, z], turn (how far its face looks to the side), size }. The row is laid tooth beside tooth along the arch. */
export function row(up, gap = 0.12) {
  const C = ARCH[up ? 'up' : 'low'], fine = Array.from({ length: 600 }, (_, i) => curveAt(C, (i / 599) * (Math.PI / 2))), far = [0]; for (let i = 1; i < fine.length; i += 1) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  /* behind the round of the arch the two sides run on, almost straight */
  const point = (s) => { const end = far.at(-1); if (s >= end) return { p: [C.A + 0.02 * (s - end), fine.at(-1)[1] - (s - end)], d: [0.02, -1] }; let i = 1; while (far[i] < s) i += 1; const k = (s - far[i - 1]) / (far[i] - far[i - 1]), a = fine[i - 1], b = fine[i], j = Math.min(fine.length - 1, i + 12), h = Math.max(0, i - 12), dx = fine[j][0] - fine[h][0], dz = fine[j][1] - fine[h][1], l = Math.hypot(dx, dz); return { p: [mix(a[0], b[0], k), mix(a[1], b[1], k)], d: [dx / l, dz / l] }; };
  let s = gap / 2; const out = []; for (const size of sizes(up)) { const mid = s + size[1] / 2, { p, d } = point(mid), deep = size[3] / 2 - (size[0] === 'mill' ? 1.7 : size[0] === 'tip' ? 0.5 : 0), nx = -d[1], nz = d[0]; /* the front faces lie on one line, so broader teeth reach further in */ out.push({ at: [p[0] - nx * deep * 0.6, p[1] - nz * deep * 0.6], turn: Math.atan2(nx, nz), size, s: mid, from: s, to: s + size[1] }); s += size[1] + gap; }
  return { teeth: out, point };
}
/** Asks a tooth of the row (`m` 1 their left, -1 their right) in the space of its jaw: y is up for a lower tooth, down for an upper one, from the gum line. */
export const placed = (t, m, solid) => { const c = Math.cos(t.turn), n = Math.sin(t.turn); return (X, y, z) => { const x = X * m - t.at[0], w = z - t.at[1]; return solid(x * c - w * n, y, x * n + w * c); }; };
/** From a tooth's own space to its jaw's. */
export const toJaw = (t, m, [x, y, z]) => { const c = Math.cos(t.turn), n = Math.sin(t.turn); return [m * (x * c + z * n + t.at[0]), y, -x * n + z * c + t.at[1]]; };

/** The gum of one jaw: y grows from the gum line to the edge of the teeth, so the gum lies below 0 and climbs a little between two teeth. `gone`: a tooth of the right side that is out ([side, which]). */
export function gum(up, { high = 11, gone = null } = {}) {
  const { teeth } = row(up), many = [1, -1].flatMap((m) => teeth.map((t, i) => ({ t, m, i, c: Math.cos(t.turn), n: Math.sin(t.turn), a: t.size[1] / 2, b: t.size[3] / 2, out: gone && gone[0] === m && gone[1] === i })));
  /* the ridge follows a soft line through the middles of the teeth; it swells a little over each root */
  const L = [...teeth].reverse().map((t) => [t.at[0], t.at[1], t.size[3] / 2]), way = [...L, ...teeth.map((t) => [-t.at[0], t.at[1], t.size[3] / 2])], at = (i) => way[Math.max(0, Math.min(way.length - 1, i))], fine = []; for (let i = 0; i < way.length - 1; i += 1) for (let q = 0; q < 14; q += 1) { const t = q / 14, [p, u, v, w] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; fine.push([0, 1, 2].map((j) => 0.5 * (2 * u[j] + (v[j] - p[j]) * t + (2 * p[j] - 5 * u[j] + 4 * v[j] - w[j]) * t * t + (3 * u[j] - p[j] - 3 * v[j] + w[j]) * t ** 3)).concat(Math.cos(t * Math.PI * 2))); } fine.push([...way.at(-1), 1]);
  return (X, y, Z) => {
    let edge = 0, sum = 1e-9; for (const q of many) { const x0 = X * q.m - q.t.at[0], w = Z - q.t.at[1], x = x0 * q.c - w * q.n, z = x0 * q.n + w * q.c, near = Math.hypot(x / (q.a + 0.4), z / (q.b + 1.4)), k = Math.exp(-6 * (near - 0.6)), u = Math.abs(x) / q.a; sum += k; edge += k * (q.out ? -1.0 - 0.9 * (1 - Math.min(1, near)) : mix(-0.5, 1.35, Math.min(1.1, u) ** 2.6)); }
    const low = ramp(1, -5, y); let d = 99; for (const [x, z, r, c] of fine) d = Math.min(d, Math.hypot(X - x, Z - z) - r * 0.86 - 1.15 - 0.55 * low - 0.22 * c * ramp(-9, -3, y));
    return max(max(d, (y - edge / sum) * 0.86, 1.9), -high - y, 3);
  };
}
/** The roof of the mouth inside the upper row: a soft vault. */
export function vault(high = 11) { const { teeth } = row(true), back = teeth[4].at[1] - 4; return (x, y, z) => { const k = clamp01(-z / 26), w = 17.6 * Math.sqrt(clamp01(1 - (1 - clamp01((-z - 1) / 20)) ** 2)), top = -7.5 * ramp(0, 0.6, k) * (1 - 0.75 * (x / 17) ** 2) - 1.8; return Math.max(Math.abs(x) - w, z + 2, back - z, y - top, -high - y); }; }
