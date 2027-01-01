/**
 * THE NESTS of "Birds and their nests" (tinka.js), every one made of single fibres (tinka-tinke.js) in the order in which its bird lays them:
 *
 *   cup      a nest in a fork: twigs outside, straw, fine grass and roots inside, a few soft feathers      gauraiya  a wall hole stuffed with straw, ends hanging out
 *   kauwa    crossed sticks, then a rim of bent ones, a lining of roots                                     baya      the weaver's flask: strips of green and dry grass, over and under
 *
 * Each gives a list of fibres in metres round its own middle, y up. Registers nothing.
 */
import { TAU, clamp01, mix, smooth, some } from './tinka-stuff.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), A = (v) => [v.x, v.y, v.z];
const pick = (list, i, own) => list[Math.floor(some(i, own) * list.length)];
const shade = (hex, k) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };
export const STRAW = ['#c9a45c', '#b98f45', '#d6b878', '#a57c3c', '#c4a468'], TWIG = ['#6b5138', '#7b5f42', '#594330', '#86694a', '#4c3a2b'], ROOT = ['#8a6a45', '#6f5234', '#9b7a50'], GREEN = ['#7d9440', '#93a552', '#6b8436', '#a9ae62', '#5f7a33'], DRY = ['#c2a65e', '#b0924a', '#d0b975', '#a98a4a'];

/** One fibre round a bowl: from angle `a` over `long` radians at height `h` (0 the bottom, 1 the rim). */
function round(i, { R, deep, h, a, long, r, hue, order, thick = 0.02, wild = 0.12, rise = 0, own = 1 }) {
  const at = (ang, hh, off) => { const q = Math.sin((clamp01(hh) * Math.PI) / 2) ** 0.75, rr = R * (0.10 + 0.90 * q) + off, y = deep * (hh - 1) + (hh > 1 ? 0 : 0); return V(Math.cos(ang) * rr, y, Math.sin(ang) * rr); }, o = (some(i, own) - 0.5) * thick * 2, p0 = at(a, h - rise, o + thick * 0.5 * some(i, own + 1)), p2 = at(a + long, h + rise, o + thick * 0.7 * some(i, own + 2)), m = at(a + long / 2, h, o), b = m.multiplyScalar(2).sub(p0.clone().add(p2).multiplyScalar(0.5)); /* the bow passes through the wall */
  const w = (k) => (some(i, own + k) - 0.5) * wild * R; p0.y += w(4); p2.y += w(5); b.y += w(6); const end = p2.clone().sub(b).normalize(); p2.addScaledVector(end, some(i, own + 7) ** 3 * 0.18 * R * (wild / 0.12)); return { a: A(p0), b: A(b), c: A(p2), r, hue: shade(hue, mix(0.72, 1.12, some(i, own + 9)) * mix(0.72, 1, clamp01(h))), order };
}
/** A cup in a fork, `R` metres wide to the rim. `many`: about how many fibres. */
export function cup({ R = 0.22, deep = 0.17, many = 620, own = 1, feathers = 7 } = {}) {
  const list = [], add = (n, from, to, make) => { for (let i = 0; i < n; i += 1) list.push(make(i, mix(from, to, i / n))); };
  add(Math.round(many * 0.22), 0, 0.42, (i, order) => { const h = clamp01(order / 0.42 * 0.95 + 0.12 * (some(i, own) - 0.5)); return round(i, { R: R * 1.02, deep, h, a: some(i, own + 20) * TAU, long: mix(0.9, 1.7, some(i, own + 21)) * mix(1.5, 1, h), r: mix(0.0030, 0.0052, some(i, own + 22)), hue: pick(TWIG, i, own), order, thick: 0.022, wild: 0.26, rise: 0.07, own: own + 30 }); });
  add(Math.round(many * 0.44), 0.30, 0.86, (i, order) => { const h = clamp01((order - 0.30) / 0.56 * 1.05 + 0.2 * (some(i, own + 2) - 0.5)); return round(i, { R: R * 0.97, deep: deep * 0.97, h, a: some(i, own + 40) * TAU, long: mix(1.0, 2.0, some(i, own + 41)) * mix(1.5, 1, h), r: mix(0.0018, 0.0032, some(i, own + 42)), hue: pick(STRAW, i, own + 3), order, thick: 0.018, wild: 0.16, rise: 0.06, own: own + 50 }); });
  add(Math.round(many * 0.34), 0.62, 0.97, (i, order) => { const h = 0.06 + 0.98 * some(i, own + 4); return round(i, { R: R * 0.86, deep: deep * 0.86, h, a: some(i, own + 60) * TAU, long: mix(1.3, 2.3, some(i, own + 61)), r: mix(0.0010, 0.0018, some(i, own + 62)), hue: pick([...ROOT, ...STRAW], i, own + 5), order, thick: 0.012, wild: 0.08, rise: 0.03, own: own + 70 }); });
  for (let i = 0; i < feathers; i += 1) { const a = some(i, own + 80) * TAU, q = 0.55 + 0.35 * some(i, own + 81), p = V(Math.cos(a) * R * q, -deep * (0.74 - 0.5 * q), Math.sin(a) * R * q), d = V(Math.cos(a + 1.2), 0.35, Math.sin(a + 1.2)); list.push({ a: A(p), b: A(p.clone().addScaledVector(d, 0.03).add(V(0, 0.008, 0))), c: A(p.clone().addScaledVector(d, 0.062)), n: [-Math.cos(a), 1.2, -Math.sin(a)], r: 0.010, flat: true, hue: pick(['#e6dcc8', '#cfc3ae', '#b9a68a'], i, own), order: 0.97 + 0.004 * i }); }
  return list;
}
/** The crow's: first sticks laid crosswise into the fork, then a rim, last a lining of roots. */
export function kauwa({ R = 0.42, deep = 0.22, own = 3 } = {}) {
  const list = [], n1 = 96, n2 = 128, n3 = 220;
  for (let i = 0; i < n1; i += 1) { const order = (i / n1) * 0.5, a = i * 2.4 + 0.5 * some(i, own), k = i / n1, L = R * mix(1.25, 1.6, some(i, own + 1)), off = (some(i, own + 2) - 0.5) * R * 1.1, y = -deep * mix(1.12, 0.62, k) + 0.02 * some(i, own + 3), d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x), up = 0.10 * R * mix(1, 2.2, k), p = s.clone().multiplyScalar(off); list.push({ a: A(p.clone().addScaledVector(d, -L).add(V(0, y + up * (0.7 + some(i, own + 4)), 0))), b: A(p.clone().add(V(0, y - up * 0.8, 0))), c: A(p.clone().addScaledVector(d, L * mix(0.8, 1.05, some(i, own + 5))).add(V(0, y + up * (0.7 + some(i, own + 6)), 0))), r: mix(0.0062, 0.0115, some(i, own + 7) ** 1.4), hue: shade(pick(TWIG, i, own), mix(0.75, 1.25, some(i, own + 8))), order }); }
  for (let i = 0; i < n2; i += 1) { const k = i / n2, h = clamp01(0.42 + 0.62 * k); list.push(round(i, { R, deep, h, a: i * 2.399 + some(i, own + 10), long: mix(0.95, 1.5, some(i, own + 11)), r: mix(0.0050, 0.0092, some(i, own + 12)), hue: pick(TWIG, i, own + 13), order: 0.45 + 0.42 * k, thick: 0.060, wild: 0.30, rise: 0.05, own: own + 20 })); }
  for (let i = 0; i < n3; i += 1) list.push(round(i, { R: R * 0.82, deep: deep * 0.80, h: 0.05 + 0.92 * some(i, own + 30), a: some(i, own + 31) * TAU, long: mix(1.2, 2.2, some(i, own + 32)), r: mix(0.0016, 0.0034, some(i, own + 33)), hue: pick([...ROOT, ...STRAW], i, own + 34), order: 0.80 + 0.19 * (i / n3), thick: 0.02, wild: 0.10, rise: 0.03, own: own + 40 }));
  return list;
}
/** The sparrow's: straw stuffed into a hole `w` wide and `h` high (its middle is 0, the wall's face at z = 0, the hole goes back). */
export function gauraiya({ w = 0.30, h = 0.26, own = 7, many = 330 } = {}) {
  const list = []; for (let i = 0; i < many; i += 1) { const k = i / many, order = k * 0.985, floor = -h / 2 + 0.005 + h * 0.34 * k * some(i, own), hang = some(i, own + 1) < 0.24, x = (some(i, own + 2) - 0.5) * w * 0.92, x2 = (some(i, own + 3) - 0.5) * w * 0.94, side = Math.abs(x) / (w / 2), z = -0.02 - 0.17 * some(i, own + 4), r = mix(0.0014, 0.0032, some(i, own + 5)), hue = shade(pick(some(i, own + 6) < 0.2 ? TWIG : STRAW, i, own + 7), mix(0.7, 1.15, some(i, own + 8)));
    if (hang) { const out = mix(0.03, 0.09, some(i, own + 9)); list.push({ a: [x * 0.8, floor + 0.01, -0.12], b: [mix(x * 0.8, x2, 0.5), floor + 0.03, 0.02 + out * 0.5], c: [x2 * 1.05, floor - mix(0.03, 0.13, some(i, own + 10)), out], r, hue, order }); } else list.push({ a: [x, floor + 0.05 * side * some(i, own + 11), z], b: [(x + x2) / 2, floor - 0.012 + 0.02 * some(i, own + 12), z + 0.05 * (some(i, own + 13) - 0.5)], c: [x2, floor + 0.075 * (Math.abs(x2) / (w / 2)) ** 2 + 0.015, mix(z, -0.01, some(i, own + 14))], r, hue, order }); }
  return list;
}

/* ------------------------------------------------------ the weaver's flask */
/** Its form: `t` from the knot on the branch (0) to the mouth of the tube (1): [how far to the side, how far down, how wide]. */
export const FLASK = { long: 1.06 };
const KEYS = [[0, 0, 0, 0.020], [0.05, 0, 0.055, 0.026], [0.12, 0, 0.13, 0.045], [0.22, -0.012, 0.225, 0.104], [0.33, -0.030, 0.33, 0.158], [0.44, -0.036, 0.44, 0.178], [0.54, -0.014, 0.545, 0.166], [0.62, 0.026, 0.625, 0.128], [0.70, 0.054, 0.71, 0.092], [0.80, 0.062, 0.82, 0.077], [0.92, 0.064, 0.95, 0.074], [1, 0.064, 1.05, 0.084]];
const form = (t) => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i += 1; const a = KEYS[Math.max(0, i - 1)], b = KEYS[i], c = KEYS[i + 1], d = KEYS[Math.min(KEYS.length - 1, i + 2)], k = clamp01((t - b[0]) / (c[0] - b[0])); return [1, 2, 3].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * k + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * k * k + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * k ** 3)); };
/** A plain closed form inside the weaver's nest: it is never seen, it only throws the nest's shadow (the thousands of blades need not be drawn a second time). */
export function flaskForm() { const A = 12, R = 18, p = [], index = []; for (let i = 0; i <= R; i += 1) { const [x, y, r] = form(i / R); for (let k = 0; k < A; k += 1) { const a = (k / A) * TAU; p.push(x + Math.cos(a) * r * 0.86, -y, Math.sin(a) * r * 0.86); } } for (let i = 0; i < R; i += 1) for (let k = 0; k < A; k += 1) { const a = i * A + k, b = i * A + ((k + 1) % A); index.push(a, a + A, b, b, a + A, b + A); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(index); g.computeVertexNormals(); g.userData = { row: A * 6, rows: R }; return g; }
/** A place on its skin, `off` metres out of it, and the way out. */
export function skin(t, a, off = 0) { const [x, y, r] = form(t), [x1, y1, r1] = form(Math.min(1, t + 0.01)), [x0, y0, r0] = form(Math.max(0, t - 0.01)), slope = (r1 - r0) / Math.max(1e-4, y1 - y0), n = V(Math.cos(a), slope, Math.sin(a) * 1).normalize(); void x1; void x0; return { p: V(x + Math.cos(a) * (r + off * n.x / (Math.cos(a) || 1) * Math.cos(a)), -y + off * n.y, Math.sin(a) * (r + off)), n }; }
export function baya({ own = 11, much = 1 } = {}) {
  const list = [], STEPS = 46; let i = 0;
  /* the hank round the branch */ for (let k = 0; k < 46; k += 1, i += 1) { const a = some(k, own) * TAU, x = (some(k, own + 1) - 0.5) * 0.12, R = 0.034 + 0.008 * some(k, own + 2), half = a + mix(1.6, 2.6, some(k, own + 3)); const at = (q) => [x + 0.02 * (q - a), 0.034 + Math.cos(q) * R, Math.sin(q) * R]; const p0 = at(a), p2 = at(half), m = at((a + half) / 2), b = m.map((v, e) => 2 * v - (p0[e] + p2[e]) / 2); list.push({ a: p0, b, c: p2, n: [0, m[1] - 0.034, m[2]], r: mix(0.0028, 0.005, some(k, own + 4)), flat: true, hue: pick([...DRY, ...GREEN], k, own + 5), order: 0.04 * (k / 46) }); }
  for (let row = 0; row < STEPS; row += 1) { const t = (row + 0.5) / STEPS, [, , r] = form(t), n = Math.round(Math.max(9, (r * TAU) / 0.027) * much); for (const way of [1, -1, 0, 1, -1]) { for (let k = 0; k < (way ? n : n * 0.7); k += 1, i += 1) {
    const a = ((k + 0.5 * (row % 2) + 0.6 * (some(i, own) - 0.5)) / (way ? n : n * 0.7)) * TAU, L = mix(0.052, 0.105, some(i, own + 1)), lean = way ? way * mix(0.55, 0.95, some(i, own + 2)) : Math.PI / 2 + 0.3 * (some(i, own + 3) - 0.5), dt = (Math.cos(lean) * L) / FLASK.long / 2, da = (Math.sin(lean) * L) / Math.max(0.03, r) / 2, t0 = t + 0.012 * (some(i, own + 4) - 0.5), over = 0.0035 + 0.006 * some(i, own + 5), P = skin(Math.max(0, t0 - dt), a - da, -0.004), Q = skin(Math.min(1, t0 + dt), a + da, some(i, own + 6) < 0.07 && t > 0.2 ? 0.020 : -0.004), M = skin(clamp01(t0), a, over), b = M.p.clone().multiplyScalar(2).sub(P.p.clone().add(Q.p).multiplyScalar(0.5));
    const fresh = clamp01(0.30 + 0.62 * smooth((t - 0.30) / 0.6)), green = some(i, own + 7) < fresh * 0.72, hue = shade(green ? pick(GREEN, i, own + 8) : pick(DRY, i, own + 9), mix(0.70, 1.16, some(i, own + 10))); list.push({ a: A(P.p), b: A(b), c: A(Q.p), n: A(M.n), r: mix(0.0026, 0.0054, some(i, own + 11)), flat: true, hue, order: clamp01(0.03 + 0.965 * (t + 0.05 * (some(i, own + 12) - 0.5))) * 0.995 }); } } }
  /* loose ends round the mouth of the tube */ for (let k = 0; k < 34; k += 1) { const a = some(k, own + 20) * TAU, P = skin(0.95, a, 0.002), Q = skin(1, a + 0.3 * (some(k, own + 21) - 0.5), 0.004); Q.p.y -= mix(0.02, 0.085, some(k, own + 22)); Q.p.x += 0.02 * (some(k, own + 23) - 0.5); list.push({ a: A(P.p), b: A(P.p.clone().lerp(Q.p, 0.5).addScaledVector(P.n, 0.008)), c: A(Q.p), n: A(P.n), r: 0.0030, flat: true, hue: pick([...GREEN, ...DRY], k, own + 24), order: 0.985 }); }
  return list;
}

/** The rock pigeon's: hardly a nest, a few thin twigs and stalks laid flat over each other on the stone. */
export function kabootar({ R = 0.20, own = 17, many = 96 } = {}) {
  return Array.from({ length: many }, (_, i) => { const k = i / many, a = i * 2.4 + 0.7 * some(i, own), L = R * mix(0.55, 1.15, some(i, own + 1)), off = (some(i, own + 2) - 0.5) * R * 1.3, y = 0.006 + 0.040 * k * (1 - 0.5 * Math.abs(off) / R) + 0.006 * some(i, own + 3), c = Math.cos(a), s = Math.sin(a), X = -s * off, Z = c * off * 0.8, lift = 0.016 * some(i, own + 4) + 0.020 * k; return { a: [X - c * L, y + lift, Z - s * L * 0.8], b: [X, y - 0.004, Z], c: [X + c * L, y + lift * (0.4 + some(i, own + 5)), Z + s * L * 0.8], r: mix(0.0022, 0.0046, some(i, own + 6)), hue: shade(pick(some(i, own + 7) < 0.45 ? STRAW : TWIG, i, own + 8), mix(0.85, 1.25, some(i, own + 9))), order: k * 0.985 }; });
}
/** The eagle's: thick boughs laid crosswise over many years, as broad as a bed, lined with green sprays. */
export function cheel({ R = 0.66, deep = 0.42, own = 23 } = {}) {
  const list = kauwa({ R, deep, own }).map((f) => ({ ...f, r: f.r * (f.r > 0.0045 ? 1.75 : 1.5), hue: f.hue.map((v) => v * 1.18), order: f.order * 0.95 })); for (let i = 0; i < 90; i += 1) list.push(round(i, { R: R * 0.80, deep: deep * 0.72, h: 0.25 + 0.75 * some(i, own + 60), a: some(i, own + 61) * TAU, long: mix(0.2, 0.42, some(i, own + 62)), r: mix(0.010, 0.019, some(i, own + 63)), hue: pick(GREEN, i, own + 64), order: 0.94 + 0.055 * (i / 90), thick: 0.03, wild: 0.10, rise: 0.02, own: own + 70 }));
  return list.map((f, i) => (i >= list.length - 90 ? { ...f, flat: true, n: [0, 1, 0] } : f));
}
/** Cotton and soft hair in the tailorbird's bag of leaves: a white bed that wells up to the mouth. The mouth is 0, the bag hangs down `deep`. */
export function rui({ R = 0.085, deep = 0.24, own = 29, many = 260 } = {}) {
  return Array.from({ length: many }, (_, i) => { const k = i / many, h = -deep * (1 - k) + 0.012 * some(i, own), rr = R * mix(0.45, 0.98, smooth((h + deep) / deep)) * mix(0.75, 1.0, some(i, own + 1)), a = some(i, own + 2) * TAU, d = mix(0.5, 1.5, some(i, own + 3)), at = (q, w, up) => [Math.cos(q) * rr * w, h + up, Math.sin(q) * rr * w], out = k > 0.86 ? 0.016 : 0; return { a: at(a, 1, 0.006), b: at(a + d / 2, 1.25, 0.020 * some(i, own + 4) + out), c: at(a + d, 0.92, 0.012 * some(i, own + 5) + out), r: mix(0.0030, 0.0068, some(i, own + 6)), hue: shade(pick(['#efe6d6', '#e4d8c2', '#f3ecdf', '#d9c9ac'], i, own + 7), mix(0.80, 1, some(i, own + 8))), order: k * 0.985 }; });
}
