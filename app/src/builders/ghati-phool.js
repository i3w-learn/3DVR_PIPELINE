/**
 * The twenty flowers of "गिनती 1 से 20" (ghati.js): four kinds, five of each: hibiscus, marigold, blue poppy, daisy. Each has a root in the grass, a stem
 * that bends, leaves, and a head that can be shut (a small green bud) or open. How open each one is, where its head is and which way it looks
 * is told every picture (`flowers[n]`); the petals follow (ghati-pankhuri.js). Registers nothing.
 *
 * One kind is three drawings: petals with sepals, stems with leaves and hearts, dew. The kind that is being counted is drawn fine, the others with fewer
 * corners on the same formula, so nobody sees the change.
 */
import { FLOWERS, flowerShade, flowerStuff, ownOpen, petalAt } from './ghati-pankhuri.js';
import { TAU, V, clamp01, joined, mix, net, picture, quiet, rgb, shady, smooth, some, tone } from './ghati-stuff.js';

const CELL = { hibiscus: 0, marigold: 1, poppy: 2, daisy: 3, sepal: 4, broad: 5, narrow: 6, eye: 7 };
/** A petal's list: turn, layer, own number, set; length, width, how late, picture. */
const petal = (turn, layer, own, long, wide, late, cell, set = 0) => [turn, layer, own, set, long, wide, late, cell];
const sepals = (n, long, wide, own = 0) => Array.from({ length: n }, (_, i) => petal(((i + 0.5) / n) * TAU + own, 0, some(i, 3), long * (0.96 + 0.08 * some(i, 4)), wide, 0, CELL.sepal, 1));

/** `K`: see ghati-pankhuri.js; `net`: [rows, across] fine and light, for petals; `list()`: its petals. `leaf`: [picture, how many, length, width]. */
export const KINDS = {
  hibiscus: {
    K: [[0.62, -1.35, 7.0, 0.62], [0.50, 1.22, 0.75, 1], [0.16, 0.995, 2.3, 0.05], [0.10, 2.2, 0.035, 9], [0.26, 2.3, 0, 0.16], [0.66, 0, 0.85, 0], [0.70, -1.56, 5.6, 1], [1.30, 0.55, 1.6, 1], [0.7, 0.38, 1.7, 0.065], [0, 1, 0, 1], [0.05, 0, 0, 2.2], [1.75, 0, 0.3, 0]],
    rim: '0.70 + 0.285 * pow(max(0.0, 1.0 - pow(abs(u), 2.2)), 0.435) - 0.012 * (1.0 + sin(u * 7.0 + r7)) * (1.0 - abs(u))', fine: [15, 14], mid: [7, 6], light: [5, 4], stem: 0.040, leaf: ['broad', 4, 0.34, 0.15],
    list: () => [...[0, 2, 4, 1, 3].map((p, i) => petal((p / 5) * TAU + 0.3, 0, some(p, 11), 1.0 * (0.96 + 0.08 * some(p, 12)), 0.60, i / 4, CELL.hibiscus)), ...sepals(5, 0.45, 0.17)],
  },
  marigold: {
    K: [[0.60, -1.30, 6.0, 0.6], [1.40, 0.42, 1.5, 1], [0.30, 0.995, 2.6, 0.04], [0.030, 1.1, 0.050, 5.0], [0.04, 0.2, 0.97, 1.3], [0.60, 0.05, 0.45, 0.42], [0.72, -1.62, 5.6, 1], [1.62, 0.25, 3.0, 1], [0.85, 0.45, 2.0, 0.085], [0, 1, 0, 1], [0.03, 0, 0, 2.4], [1.55, 0, 0.25, 0]],
    rim: '0.985 - 0.34 * pow(abs(u), 3.4) - 0.022 * (1.0 + cos(u * 9.0 + r7)) - 0.05 * exp(-pow((u - 0.12 * sin(r7)) / 0.10, 2.0))', ball: [0, 0.42, 0.68, 0.86, 1], fine: [4, 4], mid: [2, 2], light: [2, 1], thin: (q) => q[1] < 0.4 || q[2] < 0.55, stem: 0.046, leaf: ['narrow', 6, 0.30, 0.060],
    list: () => [...[[17, 1.0, 0.205], [17, 1.0, 0.205], [16, 0.985, 0.20], [16, 0.965, 0.198], [15, 0.94, 0.195], [14, 0.91, 0.19], [13, 0.875, 0.185], [11, 0.835, 0.18], [9, 0.79, 0.17], [7, 0.745, 0.16], [5, 0.70, 0.15], [3, 0.66, 0.13]].flatMap(([n, long, wide], q, all) => Array.from({ length: n }, (_, p) => petal(((p + 0.5 * (q % 2) + 0.35 * (some(p + q * 20, 13) - 0.5)) / n) * TAU, clamp01(q / (all.length - 1) + 0.05 * (some(p + q * 20, 14) - 0.5)), some(p + q * 20, 15), long * (0.94 + 0.12 * some(p + q * 20, 16)), wide * (0.92 + 0.16 * some(p, 17 + q)), clamp01(q / (all.length - 1) * 0.8 + 0.2 * some(p, 18 + q)), CELL.marigold))), ...sepals(8, 0.48, 0.115)],
  },
  poppy: {
    K: [[0.85, -1.75, 5.3, 0.72], [1.02, 0.36, 0.95, 1], [0.24, 0.995, 2.4, 0.06], [0.11, 1.6, 0.050, 8], [0.14, 1.3, 0.18, 0.24], [0.66, 0.03, 1.0, 0], [0.98, -2.06, 4.2, 1], [1.80, 0.3, 1.8, 1], [0.7, 0.45, 2.2, 0.065], [0, 1, 0, 1], [0.03, 0, 0, 2.4], [1.6, 0, 0.3, 0]],
    rim: '0.66 + 0.325 * pow(max(0.0, 1.0 - pow(abs(u), 2.2)), 0.417) - 0.010 * (1.0 + sin(u * 8.0 + r7)) * (1.0 - abs(u))', fine: [14, 13], mid: [7, 6], light: [5, 4], stem: 0.034, leaf: ['narrow', 5, 0.40, 0.075],
    list: () => [...[0, 2, 4].map((p, i) => petal((p / 6) * TAU + 0.52, 0, some(p, 21), 0.98 * (0.97 + 0.06 * some(p, 22)), 0.62, 0.05 + i * 0.22, CELL.poppy)), ...[1, 3, 5].map((p, i) => petal((p / 6) * TAU + 0.52, 1, some(p, 21), 0.95 * (0.97 + 0.06 * some(p, 22)), 0.58, 0.45 + i * 0.25, CELL.poppy)), ...sepals(3, 0.50, 0.40, 0.3)],
  },
  daisy: {
    K: [[0.35, -1.50, 4.4, 0.92], [1.36, 0.10, 2.6, 1], [0.55, 0.995, 3.2, 0.20], [0.03, 1.2, 0.012, 6], [0.05, 0.12, 0.10, 1.2], [0.60, 0.05, 0.8, 0], [0.50, -1.60, 4.2, 1], [1.62, 0.25, 2.6, 1], [0.9, 0.45, 2.4, 0.195], [0, 1, 0, 1], [0.02, 0, 0, 2.6], [1.75, 0, 0.25, 0]],
    rim: '0.99 - 0.17 * pow(abs(u), 2.6) - 0.016 * smoothstep(0.30, 0.05, abs(abs(u) - 0.36))', fine: [7, 4], mid: [4, 2], light: [3, 2], tone: [0.68, 0.71, 0.77], stem: 0.032, leaf: ['narrow', 5, 0.30, 0.075],
    list: () => [...Array.from({ length: 34 }, (_, i) => { const inner = i % 2; return petal(((i + 0.24 * (some(i, 31) - 0.5)) / 34) * TAU, inner, some(i, 32), (inner ? 0.93 : 1.0) * (0.95 + 0.08 * some(i, 33)), 0.118 * (0.92 + 0.16 * some(i, 34)), clamp01(inner * 0.30 + 0.34 * ((i * 7) % 34) / 34), CELL.daisy); }), ...sepals(13, 0.38, 0.085)],
  },
};
export const ORDER = ['hibiscus', 'marigold', 'poppy', 'daisy'];

/* --------------------------------------------- stems, leaves and hearts -- */

const SIZES = { pin: 4, tex: 3, thin: 2 }, none = [0, 0, -1];
/** A small ball, smooth to the light however few corners it has. */
const ball = (r, fine = 0) => { const g = new THREE.IcosahedronGeometry(r, fine), P = g.getAttribute('position'), n = new Float32Array(P.array.length); for (let i = 0; i < n.length; i += 1) n[i] = P.array[i] / r; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g; }, at = (x, y, z, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(sx, sy, sz));
/** A thin thread through three places, three-sided. */
const thread = (a, b, c, r0, r1, rows = 3) => { const A = V(...a), B = V(...b), C = V(...c), p = V(), w = V(), n = V(), q = V(); return net(rows, 3, (i, j) => { p.copy(A).multiplyScalar((1 - i) ** 2).addScaledVector(B, 2 * i * (1 - i)).addScaledVector(C, i * i); w.copy(B).sub(A).multiplyScalar(1 - i).addScaledVector(C.clone().sub(B), i).normalize(); n.set(0.3, 1, 0.2).cross(w).normalize(); q.copy(w).cross(n); const t = -j * TAU, r = mix(r0, r1, i); return [p.x + (n.x * Math.cos(t) + q.x * Math.sin(t)) * r, p.y + (n.y * Math.cos(t) + q.y * Math.sin(t)) * r, p.z + (n.z * Math.cos(t) + q.z * Math.sin(t)) * r]; }); };
const HEARTS = {
  /** The long column, its many small stalks of pollen, and five velvet tips. */
  hibiscus(fine) {
    const RED = rgb('#c3214a'), PALE = rgb('#ffd9c8'), GOLD = rgb('#ffc928'), LIT = rgb('#ffe88a'), long = 0.98, curve = (k) => [0, 0.13 * k * k, 0.05 + long * k], out = [];
    out.push({ g: net(fine ? 10 : 4, fine ? 8 : 5, (i, j) => { const [x, y, z] = curve(i), r = 0.034 * (1.1 - 0.5 * i), t = -j * TAU; return [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; }, { color: [3, (i) => tone(RED, PALE, smooth((i - 0.1) / 0.5))] }), more: { thin: [0.5, 0] } });
    out.push({ g: ball(0.075, fine ? 1 : 0), m: at(0, 0, 0.0, 1, 1, 0.55), tint: rgb('#4a0114') });
    const n = fine ? 60 : 12; for (let i = 0; i < n; i += 1) { const k = 0.40 + 0.52 * ((i + 0.5) / n), t = i * 2.39996, [x, y, z] = curve(k), r = 0.085 + 0.045 * some(i, 41), X = x + Math.cos(t) * r, Y = y + Math.sin(t) * r, Z = z + 0.03; if (fine) out.push({ g: thread([x, y, z], [x + Math.cos(t) * r * 0.6, y + Math.sin(t) * r * 0.6, z + 0.005], [X, Y, Z], 0.0055, 0.004, 1), tint: PALE }); out.push({ g: ball(fine ? 0.021 : 0.034), m: at(X, Y, Z, 1.15, 1.0, 0.8), tint: tone(GOLD, LIT, some(i, 42)), more: { thin: [0.25, 0] } }); }
    const [ex, ey, ez] = curve(1); for (let i = 0; i < 5; i += 1) { const t = (i / 5) * TAU + 0.3, X = ex + Math.cos(t) * 0.07, Y = ey + Math.sin(t) * 0.07, Z = ez + 0.085; if (fine) out.push({ g: thread([ex, ey, ez - 0.02], [ex, ey, ez + 0.05], [X, Y, Z], 0.013, 0.009, 2), tint: tone(PALE, RED, 0.35) }); out.push({ g: ball(0.036, fine ? 1 : 0), m: at(X, Y, Z), tint: rgb('#b0122f') }); } return out;
  },
  marigold: () => [{ g: ball(0.12), m: at(0, 0, 0.18), tint: rgb('#a84a00') }],
  /** A green pod with a pale crown, and round it a thick ring of golden stamens. */
  poppy(fine) {
    const out = [{ g: new THREE.SphereGeometry(1, fine ? 14 : 7, fine ? 10 : 5), m: at(0, 0, 0.17, 0.095, 0.095, 0.15), tint: rgb('#8fb35a') }, { g: new THREE.SphereGeometry(1, fine ? 12 : 6, fine ? 7 : 4), m: at(0, 0, 0.325, 0.034, 0.034, 0.05), tint: rgb('#c5d27c') }, ...Array.from({ length: fine ? 6 : 0 }, (_, i) => ({ g: ball(0.026, 1), m: at(0.034 * Math.cos(i * 1.047), 0.034 * Math.sin(i * 1.047), 0.375), tint: rgb('#e4e79a') }))], n = fine ? 90 : 18, GOLD = rgb('#ffb31a'), DEEP = rgb('#e07c06'), PALE = rgb('#cfe0f0');
    for (let i = 0; i < n; i += 1) { const t = i * 2.39996, q = Math.sqrt((i + 0.5) / n), r = 0.13 + 0.21 * q + 0.03 * (some(i, 51) - 0.5), z = 0.32 - 0.14 * q + 0.07 * (some(i, 52) - 0.5), c = Math.cos(t), s = Math.sin(t); if (fine) out.push({ g: thread([c * 0.09, s * 0.09, 0.05], [c * (0.1 + 0.4 * r), s * (0.1 + 0.4 * r), z * 0.8], [c * r, s * r, z], 0.005, 0.004, 1), tint: PALE, more: { thin: [0.5, 0] } }); out.push({ g: ball(fine ? 0.022 : 0.036), m: at(c * r, s * r, z + 0.012, 1.0, 1.0, 1.25), tint: tone(DEEP, GOLD, 0.35 + 0.65 * some(i, 53)), more: { thin: [0.2, 0] } }); } return out;
  },
  /** A dome that carries the picture of its small florets, and at its rim a wreath of open ones. */
  daisy(fine) {
    const R = 0.30, dome = (r) => 0.085 + 0.115 * Math.sqrt(Math.max(0, 1 - (r / R) ** 2 * 0.92)) - 0.028 * Math.exp(-((r / 0.09) ** 2)), GOLD = rgb('#ffc21c'), DEEP = rgb('#d98a08'); const out = [{ g: net(fine ? 7 : 3, fine ? 24 : 10, (i, j) => { const r = R * Math.max(0.001, i), t = j * TAU; return [Math.cos(t) * r, Math.sin(t) * r, i > 0.99 ? 0.05 : dome(r)]; }, { tex: [3, (i, j) => [0.5 + 0.485 * i * Math.cos(j * TAU), 0.5 + 0.485 * i * Math.sin(j * TAU), CELL.eye]] }), more: { thin: [0.1, 0] } }];
    if (fine) for (let i = 0; i < 84; i += 1) { const q = Math.sqrt(0.5 + 0.5 * ((i + 0.5) / 84)), r = R * q * 0.97, t = i * 2.39996; out.push({ g: ball(0.0165), m: at(Math.cos(t) * r, Math.sin(t) * r, dome(r) + 0.012, 1, 1, 1.3), tint: tone(DEEP, GOLD, 0.3 + 0.7 * some(i, 61)), more: { thin: [0.15, 0] } }); } return out;
  },
};
/** One leaf lying out along +z from its stalk: it rises, bows over and hangs a little at its tip; folded along its rib, its edge in soft waves. `wide`: half its width. */
const outline = (cell, i) => { const v = 0.02 + 0.98 * i; return cell === CELL.broad ? Math.min(1, v / 0.10) ** 0.5 * Math.max(0, 1 - ((Math.max(v, 0.34) - 0.34) / 0.66) ** 1.7) ** 0.85 * (0.55 + 0.45 * smooth(v / 0.34)) : Math.min(1, v / 0.10) ** 0.5 * Math.max(0, 1 - ((Math.max(v, 0.42) - 0.42) / 0.58) ** 1.9) ** 0.9 * (0.4 + 0.6 * smooth(v / 0.42)); };
const leaf = (cell, wide, bow, rows, across, own) => net(rows, across, (i, j) => { const x = j * 2 - 1, w = wide * outline(cell, i), up = 0.75, turn = up + bow, a = up - turn * i, z = (Math.sin(up) - Math.sin(a)) / turn, y = (Math.cos(a) - Math.cos(up)) / turn, lift = 0.36 * Math.abs(x) * w + 0.05 * wide * Math.sin(i * 11 + own + x * 2) * x * x; return [x * w * 0.94, y + lift * Math.cos(a), z - lift * Math.sin(a)]; }, { tex: [3, (i, j) => [0.5 + 0.48 * (j * 2 - 1) * outline(cell, i), i * 0.97 + 0.01, cell]] });
/** Stem, leaves and heart of one kind as one shape. */
function body(name, fine) {
  const { leaf: [cell, many, long, wide] } = KINDS[name], parts = [], hairy = name === 'poppy', LOW = rgb(hairy ? '#8b9a4c' : '#6f9440'), TOP = rgb(hairy ? '#a5b066' : '#97b85a');
  parts.push({ g: net(fine ? 14 : 7, fine ? 8 : 5, (i, j) => [i, -j * TAU, mix(1.15, 0.72, i) + 0.9 * smooth((i - 0.93) / 0.07)], { color: [3, (i) => tone(LOW, TOP, i)], tex: [3, (i, j) => [0.2 + 0.6 * Math.abs(j * 2 - 1), (i * 3) % 1, -1]] }), more: { pin: [0, 0, 0, 0], thin: [0.25, 0] } });
  for (let i = 0; i < many; i += 1) { const k = (i + 0.5) / many, t = 0.10 + 0.58 * k, s = long * mix(1.15, 0.72, k) * (0.9 + 0.2 * some(i, 71)), side = (i % 2 ? 1 : -1) * (1.25 + 0.75 * (some(i, 74) - 0.4)); /* to the sides, where a leaf shows its whole face */ parts.push({ g: leaf(CELL[cell], wide / long, 0.85 + 0.5 * some(i, 72), fine ? 10 : 5, fine ? 6 : 2, i * 1.7), tint: [1, 1, 1].map((v) => v * (0.86 + 0.24 * some(i, 73))), more: { pin: [t, side, s, 2], thin: [0.55, 0] } }); }
  for (const p of HEARTS[name](fine)) parts.push({ ...p, more: { pin: [0, 0, 0, 1], ...(p.g.getAttribute('tex') ? {} : { tex: none }), ...p.more } });
  return joined(parts, SIZES);
}

/* ------------------------------------------------------------- a kind -- */

/** The rows of a petal lie closer where it is seen. */
const rowAt = (list, i) => { const k = i * (list.length - 1), a = Math.min(list.length - 2, Math.floor(k)); return mix(list[a], list[a + 1], k - a); };
/** The same net once more with few corners, behind the fine one in its list: that is what throws the shadow. */
const shaded = (g, [rows, across], [r, a]) => { const full = Array.from(g.index.array), at = (i, j) => Math.round((i * rows) / r) * (across + 1) + Math.round((j * across) / a), few = []; for (let i = 0; i < r; i += 1) for (let j = 0; j < a; j += 1) few.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)); g.setIndex([...full, ...few]); g.userData.shade = [[0, full.length], [full.length, few.length]]; return g; };
/** Copies of one shape, one for each of the lists `own` ({ name: [size, numbers] }). */
function many(g, own, count) { const out = new THREE.InstancedBufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) out.setAttribute(n, a); out.setIndex(g.index); for (const [n, [size, list]] of Object.entries(own)) out.setAttribute(n, new THREE.InstancedBufferAttribute(list, size)); out.instanceCount = count; if (g.userData.shade) { out.userData.shade = g.userData.shade; out.setDrawRange(...out.userData.shade[0]); } out.boundingSphere = new THREE.Sphere(V(), 99); return out; }

class Kind {
  constructor(on, name, sheet) {
    const kind = this.kind = KINDS[name]; this.name = name; this.own = { K: { value: kind.K.map((v) => new THREE.Vector4(...v)) }, F: { value: Array.from({ length: FLOWERS }, () => new THREE.Matrix4()) } }; this.own.mark = { value: 0 }; for (const n of ['G', 'R', 'H']) this.own[n] = { value: Array.from({ length: FLOWERS }, () => new THREE.Vector4()) };
    const list = kind.list(), all = this.each = Array.from({ length: FLOWERS }, (_, f) => list.map((p) => { const q = p.slice(); q[0] += (some(f, 81) - 0.5) * 0.4; q[2] = (q[2] + f * 0.37) % 1; q[4] *= 0.98 + 0.04 * some(f * 40 + p[2] * 9, 82); return q; }));
    const lists = (which) => ({ pa: [4, Float32Array.from(which.flatMap(([, q]) => q.slice(0, 4)))], pb: [4, Float32Array.from(which.flatMap(([, q]) => q.slice(4)))], who: [1, Float32Array.from(which, ([f]) => f)] }), of = (f, only = () => true) => all[f].filter(only).map((q) => [f, q]), five = [0, 1, 2, 3, 4], every = five.flatMap((f) => of(f)), green = five.flatMap((f) => of(f, (q) => q[3]));
    // More corners where the tip is round.
    const grid = ([rows, across]) => net(rows, across, (i, j) => [1 - j * 2, kind.ball ? rowAt(kind.ball, i) : 1 - (1 - i) ** 1.45, 0]), small = kind.ball ? [1, 2] : name === 'daisy' ? [2, 1] : [4, 4], less = kind.ball ? [1, 1] : name === 'daisy' ? [2, 1] : [3, 2], nets = { fine: shaded(grid(kind.fine), kind.fine, small), mid: shaded(grid(kind.mid), kind.mid, less), light: grid(kind.light), bud: grid([4, 3]), leaf: grid([6, 5]) }, bodies = { fine: body(name, true), light: body(name, false) }, who = (list1) => ({ who: [1, Float32Array.from(list1)] });
    /** `one[f]`: the flower that opens, drawn as fine as can be; `row`: all five, at the size they are seen. */
    const petals = (q) => !q[3], few = kind.thin ?? (() => true), seen = five.flatMap((f) => of(f, (q) => petals(q) && few(q))); this.shapes = { one: five.map((f) => { const p = of(f, petals), g = of(f, (q) => q[3]); return [many(nets.fine, lists(p), p.length), many(bodies.fine, who([f]), 1), many(nets.leaf, lists(g), g.length)]; }), row: { mid: [-1, ...five].map((not) => { const rest = every.filter(([f]) => f !== not), left = five.filter((f) => f !== not); return [many(nets.mid, lists(rest), rest.length), many(bodies.light, who(left), left.length)]; }), light: [many(nets.light, lists(seen), seen.length), many(bodies.light, who(five), FLOWERS)], bud: [many(nets.bud, lists(green), green.length), many(bodies.light, who(five), FLOWERS)] } };
    const front = list.filter((p) => !p[3]).length, bead = new THREE.SphereGeometry(1, 10, 4, 0, TAU, 0, Math.PI * 0.56).rotateX(Math.PI / 2); this.beads = five.map((f) => { const drops = Array.from({ length: 11 }, (_, i) => [all[f][Math.floor(some(i, 91 + f) * front * (kind.ball ? 0.45 : 1))], [(some(i, 92 + f) - 0.5) * 1.3, 0.42 + 0.46 * some(i, 93 + f), (kind.ball ? 0.75 : 1) * (0.018 + 0.036 * some(i, 94 + f) ** 2), 0]]); return many(bead, { ...lists(drops.map(([q]) => [f, q])), pd: [4, Float32Array.from(drops.flatMap(([, d]) => d))] }, drops.length); });
    const skip = { value: -1 }, none1 = { value: -1 }, row = { ...this.own, skip }, one = { ...this.own, skip: none1 }; this.skip = skip; const mesh = (what, own, casts = true) => { const stuff = flowerStuff(what, own, sheet, false, what === 'petal' ? kind.rim : '', kind.tone), m = shady(new THREE.Mesh(this.shapes.row.bud[0], stuff), casts); if (casts) { m.customDepthMaterial = flowerShade(what, own); m.onBeforeShadow = (...a) => { const d = a[4].userData.shade; if (d) a[4].setDrawRange(...d[1]); }; m.onAfterShadow = (...a) => { const d = a[4].userData.shade; if (d) a[4].setDrawRange(...d[0]); }; } m.frustumCulled = false; on.add(m); return m; };
    this.row = [mesh('petal', row), mesh('body', row)]; this.one = [mesh('petal', one), mesh('body', one), mesh('petal', one, false)]; this.dew = mesh('dew', one, false); this.dew.renderOrder = 3;
  }
  /** `how`: 'bud' (all five shut), 'light' (all five open, farther off) or 'mid'; `one`: which of the five is drawn finest (-1: none). */
  fine(how, one) {
    const s = how === 'mid' ? this.shapes.row.mid[one + 1] : this.shapes.row[how]; this.row.forEach((m, i) => { m.geometry = s[i]; m.castShadow = m.userData.castShadow = how === 'mid'; }); this.skip.value = one; for (const m of [...this.one, this.dew]) m.visible = one >= 0; if (one >= 0) { this.one.forEach((m, i) => { m.geometry = this.shapes.one[one][i]; }); this.dew.geometry = this.beads[one]; }
  }
  dispose() { for (const s of [...this.shapes.one.flat(), ...Object.values(this.shapes.row).flat(2), ...this.beads]) s.dispose(); for (const m of [...this.row, ...this.one, this.dew]) { m.material.dispose(); m.customDepthMaterial?.dispose(); } }
}

/** All twenty. */
export class Phool {
  constructor(on) {
    this.sheet = picture('ghati_petals.webp'); this.kinds = ORDER.map((name) => new Kind(on, name, this.sheet)); const X = V(), Y = V(), Z = V(); this.tmp = { X, Y, Z };
    /** `root`: in the grass; `head`: where its middle is; `look`: which way it looks; `roll`; `size`: its radius when open; `open`: 0 to 1 (a little more is a swing); `glow`: a breath of light; `dew`: 0 to 1; `lean`: how the stem bows, aside and forward. */
    this.flowers = Array.from({ length: 20 }, (_, n) => ({ n, root: V(), head: V(), look: V(0, 0.3, 1), roll: 0, size: 0.15, open: 0, glow: 0, dew: 1, lean: [0, 0], frame: this.kinds[Math.floor(n / FLOWERS)].own.F.value[n % FLOWERS] }));
  }
  /** Give the graphics card what is told. A bud is small: `BUD` of the open flower. `hero`: the flower that opens now (0 to 19, or -1). */
  show(hero = -1) {
    const { X, Y, Z } = this.tmp, now = Math.floor(hero / FLOWERS); this.kinds.forEach((k, r) => { const five = this.flowers.slice(r * FLOWERS, r * FLOWERS + FLOWERS), shut = five.every((f) => f.open < 0.001), open = five.every((f) => f.open > 0.98); k.fine(r === now ? 'mid' : shut ? 'bud' : open ? 'light' : 'mid', r === now ? hero % FLOWERS : -1); }); for (const f of this.flowers) {
      const k = this.kinds[Math.floor(f.n / FLOWERS)], i = f.n % FLOWERS, s = f.size * mix(BUD, 1, smooth(f.open * 1.15)) * (f.open > 1 ? 1 + 0.5 * (f.open - 1) : 1); Z.copy(f.look).normalize(); X.set(0, 1, 0.001).cross(Z).normalize(); Y.copy(Z).cross(X); const c = Math.cos(f.roll), n = Math.sin(f.roll), x = X.clone().multiplyScalar(c).addScaledVector(Y, n), y = Y.clone().multiplyScalar(c).addScaledVector(X, -n);
      f.frame.makeBasis(x.multiplyScalar(s), y.multiplyScalar(s), Z.clone().multiplyScalar(s)).setPosition(f.head); f.scale = s; k.own.G.value[i].set(f.open, f.glow, f.dew * smooth((f.open - 0.3) / 0.5), f.turn ?? 0); k.own.R.value[i].set(f.root.x, f.root.y, f.root.z, k.kind.stem * f.size * mix(0.8, 1, clamp01(f.open))); k.own.H.value[i].set(f.lean[0], f.lean[1], 0.96 + 0.08 * some(f.n, 101), 0.05 * (some(f.n, 102) - 0.5));
    }
  }
  /** A place on petal `p` of flower `n` ([across -1 to 1, up 0 to 1]), in the set. */
  on(n, p, uv, out = V()) { const k = this.kinds[Math.floor(n / FLOWERS)], q = k.each[n % FLOWERS][p], f = this.flowers[n]; return out.set(...petalAt(k.kind.K, uv, q.slice(0, 4), q.slice(4), ownOpen(k.kind.K, q, f.open, f.turn))).applyMatrix4(f.frame); }
  /** The face of flower `n` at [x, y] (its middle 0, its rim 1; not turned with its roll): the foremost petal there, in the set. */
  touch(n, X, Y, out = V()) {
    const kd = this.kinds[Math.floor(n / FLOWERS)], K = kd.kind.K, f = this.flowers[n], c = Math.cos(f.roll), s = Math.sin(f.roll), x = X * c + Y * s, y = -X * s + Y * c, r = Math.hypot(x, y), a = Math.atan2(y, x); let best = null; for (const q of kd.each[n % FLOWERS]) { if (q[3]) continue; const d = Math.atan2(Math.sin(a - q[0]), Math.cos(a - q[0])), side = r * Math.sin(d), wide = q[5]; if (Math.cos(d) < 0.2 || Math.abs(side) > wide * 0.96) continue; const o = ownOpen(K, q, f.open, f.turn), A = q.slice(0, 4), B = q.slice(4); let lo = 0.05, hi = 0.98, p = null; for (let k = 0; k < 7; k += 1) { const v = (lo + hi) / 2; p = petalAt(K, [Math.max(-0.95, Math.min(0.95, side / wide)), v], A, B, o); if (Math.hypot(p[0], p[1]) < r) lo = v; else hi = v; } if (Math.abs(Math.hypot(p[0], p[1]) - r) < 0.08 && (!best || p[2] > best[2])) best = p; } return best ? out.set(...best).applyMatrix4(f.frame) : out.set(x, y, 0.1).applyMatrix4(f.frame);
  }
  remove() { for (const k of this.kinds) k.dispose(); this.sheet.dispose(); }
}
export const BUD = 0.62;
