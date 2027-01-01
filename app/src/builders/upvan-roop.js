/**
 * Shapes of "Picture talk: the park" as plain lists of numbers: stems, roots and boughs (`sweep`), and the fruit. Used by the tool that grows the trees
 * (tools/build/upvan-trees.js) and in the lesson itself, so that the mango in the hand is the mango on the tree. Registers nothing, needs nothing.
 */
export const TAU = Math.PI * 2, clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mix = (a, b, k) => a + (b - a) * k, smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** An empty heap: places, normals, picture places, colour (as seen on a screen), layer of the skin, corners of the triangles. */
export const heap = () => ({ at: [], n: [], uv: [], col: [], layer: [], index: [] });
/** Lays one heap into another; `put`: { at, turn: a function that turns a direction, size }. */
export function pour(to, from, { at = [0, 0, 0], turn = (v) => v, size = 1 } = {}) { const first = to.at.length / 3; for (let i = 0; i < from.at.length; i += 3) { const p = turn([from.at[i] * size, from.at[i + 1] * size, from.at[i + 2] * size]), n = turn([from.n[i], from.n[i + 1], from.n[i + 2]]); to.at.push(p[0] + at[0], p[1] + at[1], p[2] + at[2]); to.n.push(...n); } to.uv.push(...from.uv); to.col.push(...from.col); to.layer.push(...from.layer); for (const i of from.index) to.index.push(first + i); return to; }

/**
 * A round body along a line. `line`: places; `round(t, a)`: how far the skin is from the line at the part t (0 to 1) and the angle a; `sides`, `layer`;
 * `tile`: [how often the picture goes round, how many metres one picture is high]; `col(t, a)`: its tint; `cap`: closes the end.
 */
export function sweep(to, line, round, { sides = 8, layer = 0, tile = [1, 1], col = () => [1, 1, 1], cap = false, from = 0, up = null } = {}) {
  const n = line.length, first = to.at.length / 3, far = [0]; for (let i = 1; i < n; i += 1) far.push(far[i - 1] + Math.hypot(...sub(line[i], line[i - 1]))); const all = far.at(-1) || 1; let side = null; const rings = [];
  for (let i = 0; i < n; i += 1) { const d = unit(sub(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)])); if (!side) side = unit(cross(up ?? (Math.abs(d[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0]), d)); const k = dot(side, d); side = unit([side[0] - d[0] * k, side[1] - d[1] * k, side[2] - d[2] * k]); const other = cross(d, side), t = far[i] / all, ring = []; for (let j = 0; j <= sides; j += 1) { const a = (j / sides) * TAU, r = round(t, a), c = Math.cos(a) * r, s = Math.sin(a) * r; ring.push([line[i][0] + side[0] * c + other[0] * s, line[i][1] + side[1] * c + other[1] * s, line[i][2] + side[2] * c + other[2] * s]); } rings.push(ring); }
  for (let i = 0; i < n; i += 1) for (let j = 0; j <= sides; j += 1) { const p = rings[i][j], l = rings[i][(j - 1 + sides) % sides], r = rings[i][(j + 1) % sides], u = rings[Math.min(n - 1, i + 1)][j], b = rings[Math.max(0, i - 1)][j]; let m = cross(sub(r, l), sub(u, b)); if (Math.hypot(...m) < 1e-9) m = sub(p, line[Math.max(0, i - 1)]); m = unit(m); const t = far[i] / all; if (i === n - 1 && cap) m = unit(sub(line[n - 1], line[n - 2])); to.at.push(...p); to.n.push(...m); to.uv.push(from + (j / sides) * tile[0], far[i] / tile[1]); to.col.push(...col(t, (j / sides) * TAU)); to.layer.push(layer); }
  const w = sides + 1; for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < sides; j += 1) { const a = first + i * w + j; to.index.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); } return to;
}
/** A soft line through the places given. */
export function curve(P, n) { const o = []; for (let i = 0; i < n; i += 1) { const q = (i / (n - 1)) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(q)), t = q - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; o.push([0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))); } return o; }

const SKIN = 6;
/** An apple, hanging by its stalk from (0, 0, 0): 8 cm at size 1; red, a little yellow and streaked in the hollow at its stalk. */
export function seb(sides = 14, rows = 10) {
  const h = heap(), R = 0.041, line = [], wide = []; for (let i = 0; i <= rows; i += 1) { const a = (i / rows) * Math.PI, s = Math.sin(a), c = Math.cos(a), dent = (c > 0 ? 0.36 * Math.exp(-((s / 0.24) ** 2)) : 0.2 * Math.exp(-((s / 0.36) ** 2))); line.push([0, -R * 0.72 + R * 1.0 * c * (1 - dent) - 0.006, 0]); wide.push(R * Math.max(0, s) ** 0.94 * (1.0 + 0.15 * c) + 0.0004); }
  const D = hex('#8f0f14'), S = hex('#cf1f1c'), Y = hex('#e6a53a'); sweep(h, line, () => 1, { sides, layer: 6, tile: [1, 0.12], col: () => [1, 1, 1] }); const w = sides + 1;
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= sides; j += 1) { const q = (i * w + j) * 3, a = (j / sides) * TAU, r = wide[i] * (1 + 0.03 * Math.cos(5 * a) * (i / rows)); h.at[q] = Math.cos(a) * r; h.at[q + 1] = line[i][1]; h.at[q + 2] = Math.sin(a) * r; const t = i / rows, streak = 0.5 + 0.5 * Math.sin(a * 9 + 2 * Math.sin(a * 4)), c = blend(blend(S, D, 0.35 * streak + 0.3 * ramp(0.5, 0.9, 0.5 + 0.5 * Math.sin(a + 1))), Y, Math.min(0.92, ramp(0.44, 0.04, t) * (0.25 + 0.75 * streak ** 2) + 0.5 * ramp(0.14, 0.0, t) + 0.4 * ramp(0.9, 1, t))); h.col.splice(q, 3, ...c); }
  for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= sides; j += 1) { const g = (a, b) => { const q = (Math.min(rows, Math.max(0, a)) * w + ((b + sides) % sides)) * 3; return h.at.slice(q, q + 3); }, m = cross(sub(g(i, j + 1), g(i, j - 1)), sub(g(i - 1, j), g(i + 1, j))), o = Math.hypot(...m) < 1e-10 ? [0, i ? -1 : 1, 0] : unit(m), p = g(i, j), s = o[0] * p[0] + o[2] * p[2] + 1e-9 < 0 && i > 1 && i < rows - 1 ? -1 : 1; h.n.splice((i * w + j) * 3, 3, ...o.map((v) => v * s)); }
  h.index.length = 0; for (let i = 0; i < rows; i += 1) for (let j = 0; j < sides; j += 1) { const a = i * w + j; h.index.push(a, a + 1, a + w + 1, a, a + w + 1, a + w); }
  sweep(h, [[0, -0.024, 0], [0.002, -0.004, 0], [0.006, 0.014, 0.003]], (t) => 0.0024 + 0.001 * t, { sides: 5, layer: 0, col: () => [0.42, 0.3, 0.2] }); return h;
}
