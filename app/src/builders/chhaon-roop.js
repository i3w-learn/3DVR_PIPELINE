/**
 * Shapes of "Trees around us" as plain lists of numbers: stems, roots and boughs (`sweep`), and the fruit. Used by the tool that grows the trees
 * (tools/build/chhaon-trees.js) and in the lesson itself, so that the mango in the hand is the mango on the tree. Registers nothing, needs nothing.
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
/** A mango, hanging by its stalk from (0, 0, 0): 11 cm long at size 1; `ripe` 0 green to 1 golden with a red cheek. */
export function mango(ripe = 1, sides = 14, rows = 10) {
  const h = heap(), L = 0.115, line = [], N = rows; for (let i = 0; i <= N; i += 1) { const t = 0.5 - 0.5 * Math.cos((i / N) * Math.PI); line.push([0.012 * Math.sin(t * Math.PI) + 0.012 * t * t, -L * t, 0]); }
  const wide = (t) => 0.0415 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1.1 - 0.2 * t) + 0.0006, G = hex('#5f8f34'), Y = hex('#f2b01f'), O = hex('#e8791b'), R = hex('#c9402a');
  sweep(h, line, (t, a) => wide(t) * (1 + 0.1 * Math.cos(a) - 0.09 * Math.cos(2 * a) * 0.5), { sides, layer: SKIN, tile: [1, 0.12], col: (t, a) => { let c = blend(G, Y, ramp(0.1, 0.75, ripe + 0.25 * (t - 0.4))); c = blend(c, O, ripe * 0.55 * ramp(0.1, 0.8, 0.5 + 0.5 * Math.cos(a - 1))); return blend(c, R, ripe * 0.72 * ramp(0.35, 1, 0.5 + 0.5 * Math.cos(a - 1.1)) * ramp(0.85, 0.15, t)); } });
  return h;
}
/** A green coconut, 24 cm long, its stalk end up at (0, 0, 0): three soft edges, a small dry cap. */
export function coconut(sides = 14, rows = 9, warm = 0) {
  const h = heap(), L = 0.235, line = Array.from({ length: rows + 1 }, (_, i) => [0, -L * (0.5 - 0.5 * Math.cos((i / rows) * Math.PI)), 0]), G = hex('#7f9c36'), P = hex('#b9b24c'), B = hex('#a8842f');
  sweep(h, line, (t, a) => 0.094 * Math.max(0.006, 1 - Math.abs(2 * t - 1) ** 2.35) ** 0.5 * (1 + 0.05 * Math.cos(3 * a) * (0.5 + t * 0.6)) * (1.03 - 0.1 * t), { sides, layer: SKIN, tile: [2, 0.24], col: (t, a) => blend(blend(blend(G, P, 0.45 * ramp(0.4, 1, 0.5 + 0.5 * Math.sin(3 * a + 1)) + 0.3 * ramp(0.6, 1, t)), B, warm), hex('#8a6c3a'), 0.7 * ramp(0.1, 0.02, t)) });
  for (let i = 0; i < 5; i += 1) { const a = (i / 5) * TAU, c = Math.cos(a), s = Math.sin(a); sweep(h, [[c * 0.006, 0.006, s * 0.006], [c * 0.026, 0.0045, s * 0.026], [c * 0.043, -0.009, s * 0.043]], (t) => 0.0145 * (1 - t) + 0.001, { sides: 5, layer: SKIN, col: () => hex('#8d7747') }); } return h;
}
/** One banana, bent, from its stalk at (0, 0, 0) down and forward (+z): 17 cm. `ripe` 0 green to 1 yellow. */
export function banana(ripe = 1, sides = 7, rows = 9) {
  const h = heap(), n = rows, line = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = -0.35 + 1.25 * t; return [0, -0.15 * (Math.sin(a) + Math.sin(0.35)) - 0.0, 0.15 * (Math.cos(-0.35) - Math.cos(a)) * 0.9 + 0.045 * t]; }), G = hex('#7fa536'), Y = hex('#f4c62c'), E = hex('#5b4427');
  sweep(h, line, (t, a) => (0.0175 * Math.min(1, ramp(0.05, 0.3, t) * 0.62 + 0.38) * (1 - 0.62 * ramp(0.84, 1, t) - 0.3 * ramp(0.985, 1, t))) * (1 + 0.055 * Math.cos(5 * a)), { sides, layer: SKIN, tile: [1, 0.2], cap: true, col: (t, a) => { let c = blend(G, Y, ripe); c = c.map((v) => v * (0.95 + 0.05 * Math.cos(5 * a))); c = blend(c, G, 0.5 * ramp(0.16, 0.0, t)); return blend(c, E, ramp(0.95, 0.985, t)); } }); return h;
}
