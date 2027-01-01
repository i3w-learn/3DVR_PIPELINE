/**
 * THE STEP WELL of "Simple sentences" (baoli.js): a court of warm sandstone in the desert, made to go down to water.
 *
 * In front of the child runs a low wall, on it the small players come near. Behind it lies the terrace where children run and the camel walks; over it stands the
 * old gate that carries the print. Behind the terrace the well opens: green water, and across it the flights of steps that cross like a woven pattern, a gallery
 * with cusped arches on the right, two small domed pavilions and a tree on the left, and far off the dunes. Behind the child: the wall of the court with its door,
 * niches, water pots and a neem in a round seat.
 *
 * Everything that is stone is one net and one drawing call; the picture of the stone is worked out from numbers (tools/build/baoli-make.js). Registers nothing.
 */
import { AIR, Heap, TAU, U, V, clamp01, misty, mix, picture, quiet, rgb, shape, smooth, some, spotted } from './baoli-stuff.js';

/** The measures all others go by (metres; the child's floor is 0, its eye 1.26 high at z 0.22). */
export const PLACE = { wall: 0.62, wallZ: -1.34, floor: 0.46, edge: -3.56, lip: -2.86, notch: 3.3, water: -0.06, gateZ: -3.36, lintel: 2.62 };
const STONE = 0, LIME = 1, WOOD = 2, SAND = 3, CLAY = 4, ROSE = '#cf8f68', PALE = '#e2bd8c', HONEY = '#d9a673', DEEP = '#b87852';

export class Bau extends Heap {
  K = []; now = STONE; as(kind) { this.close(); this.now = kind; return this; } close() { while (this.K.length < this.size * 2) this.K.push(this.now, this.own ?? 0); }
  /** A block with broken edges, only the sides that can be seen: `sides` of 'l r d u b f' (left, right, down, up, back, front). `low`: how dark it is at its foot. */
  box([w, h, d], [x, y, z], hue, { sides = 'lrubf', edge = 0.014, yaw = 0, low = 1, own = some(this.size, 3) } = {}) {
    this.close(); this.own = own; const c = typeof hue === 'string' ? rgb(hue) : hue, H = [w / 2, h / 2, d / 2], e = Math.min(edge, ...H.map((v) => v * 0.9)), id = {}, own_ = [], o = this.size, cs = Math.cos(yaw), sn = Math.sin(yaw), has = (ax, s) => sides.includes(['l', 'd', 'b', 'r', 'u', 'f'][ax + (s > 0 ? 3 : 0)]), turn = (p) => [p[0] * cs + p[2] * sn, p[1], p[2] * cs - p[0] * sn];
    for (let ax = 0; ax < 3; ax += 1) for (const s of [1, -1]) { if (!has(ax, s)) continue; const a = (ax + 1) % 3, b = (ax + 2) % 3; for (const i of [1, -1]) for (const j of [1, -1]) { const k = [0, 0, 0], p = [0, 0, 0], n = [0, 0, 0]; k[ax] = s; k[a] = i; k[b] = j; p[ax] = s * H[ax]; p[a] = i * (H[a] - (has(a, i) ? e : 0)); p[b] = j * (H[b] - (has(b, j) ? e : 0)); n[ax] = s; id[`${ax}:${k}`] = own_.length; own_.push(p); const q = turn(p), m = turn(n), dark = mix(low, 1, clamp01(p[1] / h + 0.5)); this.P.push(q[0] + x, q[1] + y, q[2] + z); this.N.push(...m); this.C.push(c[0] * dark, c[1] * dark, c[2] * dark); this.T.push(0, 0); } }
    const tri = (A, B, C) => { if (A === undefined || B === undefined || C === undefined) return; const [a, b, d2] = [own_[A], own_[B], own_[C]], u = b.map((t, i) => t - a[i]), r = d2.map((t, i) => t - a[i]), n = [u[1] * r[2] - u[2] * r[1], u[2] * r[0] - u[0] * r[2], u[0] * r[1] - u[1] * r[0]], out = n.reduce((t, g, i) => t + g * (a[i] + b[i] + d2[i]), 0); if (out >= 0) this.I.push(o + A, o + B, o + C); else this.I.push(o + A, o + C, o + B); }, quad = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); };
    for (let ax = 0; ax < 3; ax += 1) for (const s of [1, -1]) { if (!has(ax, s)) continue; const a = (ax + 1) % 3, b = (ax + 2) % 3; quad(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const k = [0, 0, 0]; k[ax] = s; k[a] = i; k[b] = j; return id[`${ax}:${k}`]; })); }
    for (let ax = 0; ax < 3; ax += 1) { const a = (ax + 1) % 3, b = (ax + 2) % 3; for (const i of [1, -1]) for (const j of [1, -1]) { if (!has(a, i) || !has(b, j)) continue; const key = (f, s) => { const k = [0, 0, 0]; k[ax] = s; k[a] = i; k[b] = j; return id[`${f}:${k}`]; }; quad(key(a, -1), key(a, 1), key(b, 1), key(b, -1)); } } for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) if (has(0, i) && has(1, j) && has(2, k)) tri(id[`0:${[i, j, k]}`], id[`1:${[i, j, k]}`], id[`2:${[i, j, k]}`]);
    return this;
  }
  /** Turned on a lathe: rows of [radius, height] from below. */
  lathe(rows, [x, y, z], hue, across = 12, dark = null) { this.close(); this.own = some(this.size, 3); const c = typeof hue === 'string' ? rgb(hue) : hue, m = rows.length - 1; return this.sheet(across, m, (u, v) => { const t = v * m, i = Math.min(m - 1, Math.floor(t)), k = t - i, r = mix(rows[i][0], rows[i + 1][0], k), h = mix(rows[i][1], rows[i + 1][1], k), a = u * TAU; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r]; }, dark ? (u, v) => c.map((q) => q * dark(v)) : c); }
  /**
   * A wall with an opening under a cusped arch, seen from its front: from `x0` to `x1` and `y0` to `y1` at `z`, the opening `half` wide to each side, springing at `spring`,
   * `rise` high; `deep` thick. `turn` moves each place as it likes (to stand at a side of the court).
   */
  arch({ x0, x1, y0, y1, half, spring, rise, deep, cusps = 5, n = 20, hue = PALE, inner = DEEP, put = (p) => p, way = (q) => q }) {
    this.close(); this.own = some(this.size, 3); const c = rgb(hue), ci = rgb(inner), mid = (x0 + x1) / 2, top = (k) => { const s = Math.abs(k); return spring + rise * ((1 - s ** 2.1) ** 0.62) - 0.055 * rise * Math.abs(Math.cos(((k + 1) / 2) * Math.PI * cusps)) * (cusps ? 1 : 0); };
    const quad = (a, b, d, e, nor, h, h2 = h) => { const o = this.size; for (const [p, q] of [[a, h], [b, h], [d, h2], [e, h2]]) { this.P.push(...put(p)); this.N.push(...way(nor)); this.C.push(...q); this.T.push(0, 0); } this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, F = [0, 0, 1];
    if (mid - half > x0 + 0.001) { quad([x0, y0, 0], [mid - half, y0, 0], [mid - half, y1, 0], [x0, y1, 0], F, c.map((v) => v * 0.86), c); quad([mid + half, y0, 0], [x1, y0, 0], [x1, y1, 0], [mid + half, y1, 0], F, c.map((v) => v * 0.86), c); }
    for (let i = 0; i < n; i += 1) { const a = -1 + (2 * i) / n, b = -1 + (2 * (i + 1)) / n, xa = mid + a * half, xb = mid + b * half, ya = top(a), yb = top(b); quad([xa, ya, 0], [xb, yb, 0], [xb, y1, 0], [xa, y1, 0], F, c); const l = Math.hypot(xb - xa, yb - ya) || 1; if (deep) quad([xa, ya, -deep], [xb, yb, -deep], [xb, yb, 0], [xa, ya, 0], [(yb - ya) / l, -(xb - xa) / l, 0], ci.map((v) => v * 0.30), ci.map((v) => v * 0.72)); }
    if (deep) { quad([mid - half, y0, 0], [mid - half, y0, -deep], [mid - half, top(-1), -deep], [mid - half, top(-1), 0], [1, 0, 0], ci); quad([mid + half, y0, -deep], [mid + half, y0, 0], [mid + half, top(1), 0], [mid + half, top(1), -deep], [-1, 0, 0], ci); } return this;
  }
  done() { this.close(); return shape(this.P, this.N, this.I, { color: [this.C, 3], kind: [this.K, 2] }); }
}

/** Stone, lime, wood, sand and clay in one material; the picture lies on each side as it faces. */
export function bauStuff(key, { from = 6, thick = 0.021 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, envMapIntensity: 0.4 }), map = picture('baoli_stone.webp', { repeat: true }), relief = picture('baoli_stone_n.webp', { repeat: true, srgb: false });
  return misty(m, key, { from, thick, more: (s) => {
    Object.assign(s.uniforms, { stone: { value: map }, relief: { value: relief }, spots: { value: spotted() } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 kind; flat varying vec2 vKind; varying vec3 vFlat; varying vec3 vPut;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vKind = kind; vFlat = normal; vPut = position;\n#ifdef USE_INSTANCING\n  vPut = (instanceMatrix * vec4(position, 1.0)).xyz; vFlat = mat3(instanceMatrix) * normal;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D stone; uniform sampler2D relief; uniform sampler2D spots; flat varying vec2 vKind; varying vec3 vFlat; varying vec3 vPut; vec2 lie_; vec3 across_; vec3 up_;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 w = abs(vFlat); if (w.y > 0.62) { lie_ = vPut.xz; across_ = vec3(1.0, 0.0, 0.0); up_ = vec3(0.0, 0.0, 1.0); } else if (w.x > w.z) { lie_ = vPut.zy; across_ = vec3(0.0, 0.0, 1.0); up_ = vec3(0.0, 1.0, 0.0); } else { lie_ = vPut.xy; across_ = vec3(1.0, 0.0, 0.0); up_ = vec3(0.0, 1.0, 0.0); }
  lie_ = lie_ * 0.62 + vec2(vKind.y * 7.3, vKind.y * 3.1); vec3 t = mix(texture2D(stone, lie_).rgb, texture2D(stone, lie_.yx * 1.7 + 0.31).rgb, 0.45); t = mix(t, vec3(0.80, 0.62, 0.44), 0.18); /* beds one way, grain the other: never the look of wood */ t *= 0.90 + 0.20 * texture2D(spots, lie_ * 1.9).g; vec4 b = texture2D(spots, vPut.xz * 0.11 + vPut.y * 0.13);
  if (vKind.x < 0.5) diffuseColor.rgb *= t / vec3(0.80, 0.62, 0.44) * (0.90 + 0.20 * b.r) * (0.93 + 0.14 * vKind.y);
  else if (vKind.x < 1.5) { float l = dot(t, vec3(0.333)); diffuseColor.rgb *= 0.80 + 0.34 * b.g + 0.35 * (l - 0.6); }
  else if (vKind.x < 2.5) diffuseColor.rgb *= 0.72 + 0.6 * texture2D(stone, lie_.yx * vec2(1.0, 0.25)).g;
  else if (vKind.x < 3.5) diffuseColor.rgb *= 0.86 + 0.28 * b.r; else diffuseColor.rgb *= 0.86 + 0.30 * b.g; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 r = (texture2D(relief, lie_).xy * 2.0 - 1.0) * (vKind.x < 0.5 ? 0.85 : vKind.x < 1.5 ? 0.45 : 0.25); normal = normalize(normal + (viewMatrix * vec4(across_ * r.x + up_ * r.y, 0.0)).xyz); }`);
  } });
}

const jig = (i, own, k = 0.06) => 1 + k * (some(i, own) - 0.5);
/** What is near and throws shadows: low wall, terrace, gate. */
function near() {
  const b = new Bau(), { wall, wallZ, floor, edge, lip, notch } = PLACE; let n = 0;
  // The low wall: coping stones, and a course of blocks under them.
  for (let x = -3.6; x < 3.6;) { const w = 0.74 + 0.22 * some(n, 5); b.box([w - 0.006, 0.085, 0.31], [x + w / 2, wall - 0.0425 - 0.003 * some(n, 6), wallZ + 0.004 * some(n, 9)], n % 3 === 1 ? HONEY : PALE, { sides: 'lrubfd', edge: 0.018 }); x += w; n += 1; }
  for (let r = 0; r < 2; r += 1) for (let x = -3.6 - 0.2 * r; x < 3.6;) { const w = 0.56 + 0.3 * some(n, 7), h = 0.267; b.box([w - 0.006, h - 0.006, 0.26], [x + w / 2, 0.003 + h * (r + 0.5), wallZ], [ROSE, HONEY, PALE][Math.floor(some(n, 8) * 3)], { sides: 'lrfb', low: r ? 1 : 0.8, edge: 0.012 }); x += w; n += 1; }
  b.box([7.3, 0.53, 0.2], [0, 0.265, wallZ], DEEP, { sides: 'f', low: 0.7 }); /* what one sees in the joints */
  // The terrace: big worn flags. Between the posts of the gate it ends early: there the water comes up to the feet of the players.
  for (let r = 0, z = wallZ - 0.1; z > edge + 0.05; r += 1) { const end = z > lip + 0.02 ? lip : edge, d = Math.min(0.56, z - end) < 0.2 ? z - end : Math.min(0.56, z - end), last = z <= lip + 0.02; for (let x = -7.4 + 0.45 * (r % 2); x < 7.4;) { let w = 0.86 + 0.34 * some(n, 10); if (last && x < -notch && x + w > -notch - 0.25) w = -notch - x; if (last && x < notch && x >= -notch - 0.01) { x = notch; continue; } b.box([w - 0.008, 0.2, d - 0.008], [x + w / 2, floor - 0.1 - 0.004 * some(n, 11), z - d / 2], [HONEY, PALE, ROSE, HONEY][Math.floor(some(n, 12) * 4)], { sides: last ? 'lruf' : 'ruf', edge: 0.013 }); x += w; n += 1; } z -= d; }
  b.flat([[-7.4, floor - 0.03, wallZ], [7.4, floor - 0.03, wallZ], [7.4, floor - 0.03, lip + 0.02], [-7.4, floor - 0.03, lip + 0.02]], [0, 1, 0], rgb('#8a5a3c')); /* what one sees in the joints */
  // Its edge goes down to the water; each post of the gate stands on a pier of its own.
  b.box([2 * notch, 0.7, 0.3], [0, floor - 0.55, lip + 0.13], ROSE, { sides: 'b', low: 0.6 }); for (const s of [-1, 1]) b.box([4.2, 0.9, 1.0], [s * (notch + 2.1), floor - 0.64, (lip + edge) / 2 + 0.16], DEEP, { sides: s > 0 ? 'lb' : 'rb', low: 0.45 });
  return b;
}
/** The gate that carries the print: two carved posts, brackets like open lotus leaves, a beam, and over it a band of deep green lime in a frame. */
function gate(b, fine) { /* `fine`: a second net for what is too small to throw a shadow one would see */
  const { gateZ: z, lintel } = PLACE, floor = 0.42, half = 3.92, W = 0.46;
  for (const s of [-1, 1]) { const x = s * half; b.box([W + 0.22, 0.20, W + 0.10], [x, floor + 0.10, z], ROSE, { edge: 0.02, low: 0.8 }); b.box([W + 0.12, 0.12, W + 0.04], [x, floor + 0.26, z], PALE, { edge: 0.03 });
    b.box([W, 1.02, W - 0.06], [x, floor + 0.83, z], HONEY, { edge: 0.05, low: 0.86 }); b.box([W + 0.06, 0.10, W], [x, floor + 1.39, z], PALE, { edge: 0.035 }); b.box([W, 0.62, W - 0.06], [x, floor + 1.75, z], ROSE, { edge: 0.05 });
    /* a rose in the post */ for (let k = 0; k < 8; k += 1) { const a = (k / 8) * TAU, r = 0.085; fine.box([0.062, 0.062, 0.03], [x + Math.cos(a) * r, floor + 1.75 + Math.sin(a) * r, z + (W - 0.06) / 2 + 0.006], PALE, { sides: 'lrudf', edge: 0.026 }); } fine.box([0.09, 0.09, 0.045], [x, floor + 1.75, z + (W - 0.06) / 2 + 0.008], PALE, { sides: 'lrudf', edge: 0.03 });
    /* brackets, three steps out */ for (let k = 0; k < 3; k += 1) b.box([0.24 + 0.24 * k, 0.085, W - 0.02], [x - s * (0.02 + 0.13 * k), floor + 2.10 + 0.0 + 0.085 * (k - 0.5), z], k % 2 ? HONEY : PALE, { sides: 'lrdubf', edge: 0.026 }); }
  /* one long stone: no joint may look like a crack behind what is read */ const L = 9.0, y0 = lintel; b.box([L, 0.24, 0.50], [0, y0 + 0.12, z + 0.02], '#b06c4a', { sides: 'lrdubf', edge: 0.022 });
  // Lotus leaves along the foot of the beam.
  { const w = 0.18; for (let x = -L / 2 + w / 2; x < L / 2; x += w) fine.box([w * 0.86, 0.075, 0.02], [x, y0 + 0.055, z + 0.275], '#bd7b58', { sides: 'lrudf', edge: 0.034 }); }
  // The green band behind the letters, its frame, and the crest.
  b.as(LIME).box([L - 0.5, 0.92, 0.1], [0, y0 + 0.24 + 0.46, z - 0.13], '#1d5a4e', { sides: 'f', low: 0.86 }).as(STONE); for (const s of [-1, 1]) b.box([0.42, 0.92, 0.36], [s * (L / 2 - 0.21), y0 + 0.70, z + 0.0], ROSE, { sides: 'lrfb', edge: 0.03 });
  b.box([L, 0.15, 0.56], [0, y0 + 1.235, z + 0.02], PALE, { sides: 'lrdubf', edge: 0.03 }); b.box([L - 0.3, 0.96, 0.04], [0, y0 + 0.72, z - 0.2], HONEY, { sides: 'b' });
  for (let x = -L / 2 + 0.25; x < L / 2; x += 0.5) fine.lathe([[0.17, 0], [0.19, 0.06], [0.14, 0.18], [0.0, 0.30]], [x, y0 + 1.31, z + 0.02], HONEY, 7);
}

/** One flight of steps against a wall, going up to the right (`s` 1) or left: from (x, y) `w` wide and `h` high, `d` deep, `n` steps. `put`, `way`: where that side of the well stands. */
function flight(b, { x, y, w, h, d, n, s, put, way }) {
  const quad = (pts, nor, hue) => { b.close(); const o = b.size; for (const p of pts) { b.P.push(...put(p)); b.N.push(...way(nor)); b.C.push(...hue); b.T.push(0, 0); } b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); }, top = rgb('#e6c090'), front = rgb('#c48c60'), rise = rgb('#a8714c');
  for (let i = 0; i < n; i += 1) { const a = x + (s > 0 ? i : n - 1 - i) * (w / n), c = a + w / n, up = y + ((i + 1) * h) / n; quad([[a, y, d], [c, y, d], [c, up, d], [a, up, d]], [0, 0, 1], front); quad([[a, up, d], [c, up, d], [c, up, 0], [a, up, 0]], [0, 1, 0], top); const e = s > 0 ? a : c, lo = up - h / n; if (s > 0) quad([[e, lo, 0], [e, lo, d], [e, up, d], [e, up, 0]], [-1, 0, 0], rise); else quad([[e, lo, d], [e, lo, 0], [e, up, 0], [e, up, d]], [1, 0, 0], rise); }
}
/** One side of the well: rows of flights that meet in points, a ledge over each row. `long` in pairs of flights of `w`. */
function bank(b, { pairs, w, rows, put, way }) {
  let y = PLACE.water - 0.25, z = 0; const quad = (pts, nor, hue, hue2 = hue) => { b.close(); b.own = some(b.size, 4); const o = b.size; pts.forEach((p, i) => { b.P.push(...put(p)); b.N.push(...way(nor)); b.C.push(...(i < 2 ? hue : hue2)); b.T.push(0, 0); }); b.I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (const [h, d] of rows) { const all = pairs * 2 * w; for (let p = 0; p < pairs * 2; p += 1) { b.own = some(p, 17 + z); const x = p * w; quad([[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]], [0, 0, 1], rgb('#9a6240'), rgb('#c48d62')); flight(b, { x, y, w, h: h * 0.96, d, n: 6, s: p % 2 ? -1 : 1, put, way }); } y += h; quad([[0, y, z + 0.05], [all, y, z + 0.05], [all, y, z - d - 0.25], [0, y, z - d - 0.25]], [0, 1, 0], rgb('#e6c092')); quad([[0, y - 0.09, z + 0.05], [all, y - 0.09, z + 0.05], [all, y, z + 0.05], [0, y, z + 0.05]], [0, 0, 1], rgb('#dcb080')); z -= d + 0.25; } return { y, z };
}
/** A small pavilion with a dome. */
function chhatri(b, [x, y, z], k = 1) {
  b.box([1.9 * k, 0.24 * k, 1.9 * k], [x, y + 0.12 * k, z], HONEY, { edge: 0.03 }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.lathe([[0.12, 0.24], [0.12, 0.36], [0.08, 0.40], [0.075, 1.25], [0.12, 1.32], [0.14, 1.42]].map(([r, h]) => [r * k, h * k]), [x + i * 0.72 * k, y, z + j * 0.72 * k], PALE, 8);
  for (const j of [1, -1]) b.arch({ x0: -0.80 * k, x1: 0.80 * k, y0: 1.36 * k, y1: 1.66 * k, half: 0.62 * k, spring: 1.36 * k, rise: 0.22 * k, deep: 0.10 * k, cusps: 3, n: 12, put: (p) => [x + p[0], y + p[1], z + j * (0.78 * k) + (j > 0 ? p[2] : -p[2])], way: (q) => [q[0], q[1], q[2] * j] }); for (const j of [1, -1]) b.box([0.10 * k, 0.24 * k, 1.5 * k], [x + j * 0.75 * k, y + 1.54 * k, z], PALE, { sides: 'lr' });
  b.box([2.15 * k, 0.09 * k, 2.15 * k], [x, y + 1.70 * k, z], PALE, { sides: 'lrubfd', edge: 0.03 }); b.lathe([[0.80, 1.74], [0.86, 1.90], [0.80, 2.14], [0.60, 2.38], [0.30, 2.54], [0.09, 2.62], [0.10, 2.70], [0.03, 2.80], [0.0, 2.95]].map(([r, h]) => [r * k, h * k]), [x, y, z], ROSE, 14, (v) => 0.86 + 0.18 * v);
}
/** All that lies beyond the terrace and behind the child: seen, lit, but throwing no shadow into the picture. */
function far() {
  const b = new Bau(), { edge, floor } = PLACE, back = -12.6, side = 6.6;
  const end = bank(b, { pairs: 5, w: 1.32, rows: [[1.18, 0.62], [1.16, 0.62]], put: ([x, y, z]) => [x - side, y, back + z], way: (q) => q });
  const right = bank(b, { pairs: 3, w: 1.50, rows: [[1.18, 0.62], [1.16, 0.62]], put: ([x, y, z]) => [side - z, y, back + x], way: ([x, y, z]) => [-z, y, x] }), left = bank(b, { pairs: 3, w: 1.50, rows: [[1.18, 0.62], [1.16, 0.62]], put: ([x, y, z]) => [-side + z, y, edge - x], way: ([x, y, z]) => [z, y, -x] }); void right; void left;
  const y = end.y, z = back + end.z; // the rim of the well
  b.as(SAND); for (const [x0, x1, z0, z1] of [[-60, 60, -60, z], [-60, -side - 1.7, z, 12], [side + 1.7, 60, z, 12]]) { b.close(); const o = b.size, c = rgb('#dcb37c'), n = 6; for (let j = 0; j <= n; j += 1) for (let i = 0; i <= n; i += 1) { b.P.push(mix(x0, x1, i / n), y - 0.02, mix(z0, z1, j / n)); b.N.push(0, 1, 0); b.C.push(...c); b.T.push(0, 0); } for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const k = o + j * (n + 1) + i, l = k + n + 1; b.I.push(k, l, k + 1, k + 1, l, l + 1); } } b.as(STONE);
  // A gallery on the right, its arches open to the well.
  { const x = side + 1.95, w = 1.5; for (let i = 0; i < 6; i += 1) { const z0 = edge - 9.0 + i * w; b.arch({ x0: 0, x1: w, y0: y, y1: y + 2.35, half: 0.54, spring: y + 1.25, rise: 0.62, deep: 0.34, cusps: 5, n: 14, hue: i % 2 ? PALE : HONEY, put: (p) => [x - p[2], p[1], z0 + p[0]], way: ([a, u, c]) => [-c, u, a] }); b.box([0.50, 0.16, 0.30], [x - 0.06, y + 0.08, z0], PALE); } b.box([0.10, 2.4, 9.4], [x + 1.7, y + 1.2, edge - 4.5], '#7d5138', { sides: 'l', low: 0.42 }); b.box([1.0, 0.13, 9.5], [x - 0.06, y + 2.41, edge - 4.5], PALE, { sides: 'ludb', edge: 0.03 }); for (let i = 0; i < 12; i += 1) b.box([0.16, 0.34, 0.46], [x + 0.05, y + 2.62, edge - 8.75 + i * 0.77], HONEY, { sides: 'lrub', edge: 0.06 }); }
  chhatri(b, [-5.0, y, -15.4], 1.15); chhatri(b, [-9.0, y, -9.2], 1.0); chhatri(b, [4.4, y, -17.5], 0.85);
  // The floor under the child.
  { let n = 0; for (let r = 0; r < 7; r += 1) for (let q = 0; q < 9; q += 1) { b.box([1.0, 0.1, 0.8], [-4.0 + q, -0.05 - 0.003 * some(n, 21), wallBack(r)], [HONEY, PALE, ROSE][Math.floor(some(n, 22) * 3)], { sides: 'u' }); n += 1; } }
  // The terrace ends at a wall on each side, as high as the rim of the well.
  for (const s of [-1, 1]) b.box([1.6, 2.3, 4.2], [s * 7.75, y - 1.10, edge + 1.9], HONEY, { sides: s > 0 ? 'lub' : 'rub', edge: 0.03, low: 0.8 });
  void floor; return b;
}
/** What the child sees when it turns round: a house with a green door, walls with niches, water pots. Its own mesh, so that it costs nothing while the child looks at the print. */
/** Three nets: the back (0), the side to the left (-1) and to the right (1): each is there only when it can be seen. */
function behind() {
  const b = new Bau(), walls = { '-1': new Bau(), 1: new Bau() };
  // Side walls with niches, the back wall with its door.
  const zb = 3.45, side2 = 4.0; for (const [x0, x1, half, spring, rise, deep] of [[-4, -1.35, 0.52, 1.25, 0.42, 0.28], [-1.35, 1.35, 0.72, 1.62, 0.62, 0.42], [1.35, 4, 0.52, 1.25, 0.42, 0.28]]) b.arch({ x0, x1, y0: half > 0.6 ? 0 : 0.55, y1: 2.9, half, spring: spring + (half > 0.6 ? 0 : 0.2), rise, deep, n: 34, put: (p) => [-p[0], p[1], zb - p[2]], way: ([a, u, c]) => [-a, u, -c] });
  b.box([2.62, 0.55, 0.3], [-2.68, 0.275, zb + 0.15], HONEY, { sides: 'lrbu', low: 0.8, edge: 0.03 }).box([2.62, 0.55, 0.3], [2.68, 0.275, zb + 0.15], HONEY, { sides: 'lrbu', low: 0.8, edge: 0.03 }); for (const x of [-2.68, 2.68]) b.as(LIME).box([1.3, 1.8, 0.02], [x, 1.35, zb + 0.29], '#2d6b60', { sides: 'b' }).as(STONE); b.as(WOOD).box([1.6, 2.4, 0.02], [0, 1.2, zb + 0.44], '#173b36', { sides: 'b' }).box([0.74, 2.3, 0.05], [-0.37, 1.15, zb + 0.40], '#35786f', { sides: 'lrub' }).box([0.74, 2.3, 0.05], [0.38, 1.15, zb + 0.40], '#35786f', { sides: 'lrub' }); for (const x of [-0.37, 0.38]) for (const yy of [0.45, 1.1, 1.75]) b.box([0.5, 0.46, 0.03], [x, yy, zb + 0.375], '#4b9186', { sides: 'lrubd', edge: 0.02 }); b.as(STONE);
  b.box([8.4, 0.16, 0.5], [0, 2.98, zb + 0.08], PALE, { sides: 'lrubd', edge: 0.03 }); for (let i = 0; i < 15; i += 1) b.lathe([[0.17, 0], [0.19, 0.06], [0.15, 0.16], [0.05, 0.25], [0, 0.3]], [-3.85 + i * 0.55, 3.06, zb + 0.1], HONEY, 8);
  for (const s of [-1, 1]) { const TOP = 2.15, b = walls[s]; for (const [x0, x1] of [[-1.25, 1.1], [1.1, 3.45]]) { b.arch({ x0, x1, y0: 0.55, y1: TOP, half: 0.46, spring: 1.15, rise: 0.44, deep: 0.26, n: 30, hue: x0 > 0 ? PALE : HONEY, put: (p) => [s * side2 - s * p[2], p[1], s > 0 ? p[0] : x0 + x1 - p[0]], way: ([a, u, c]) => [-s * c, u, s * a] }); const m = (x0 + x1) / 2; b.as(LIME).box([0.02, 1.2, 1.0], [s * (side2 + 0.25), 1.1, m], '#2d6b60', { sides: s > 0 ? 'l' : 'r' }).as(STONE); }
    b.box([0.3, 0.55, 4.7], [s * (side2 - 0.14), 0.275, 1.1], HONEY, { sides: 'lrubf', low: 0.8, edge: 0.03 }); b.box([0.5, 0.14, 4.8], [s * (side2 + 0.1), TOP + 0.06, 1.1], PALE, { sides: 'lrubfd', edge: 0.035 }); for (let i = 0; i < 9; i += 1) b.lathe([[0.17, 0], [0.19, 0.06], [0.15, 0.16], [0.05, 0.25], [0, 0.3]], [s * (side2 + 0.1), TOP + 0.13, -1.0 + i * 0.53], HONEY, 10); b.box([0.5, TOP + 0.1, 0.34], [s * (side2 + 0.1), TOP / 2, -1.28], ROSE, { edge: 0.05, low: 0.8 }); }
  // Water pots, one on the other, and a big jar: turned round and smooth.
  b.as(CLAY); const line = new THREE.CatmullRomCurve3([[0.02, 0], [0.12, 0.012], [0.205, 0.09], [0.222, 0.17], [0.185, 0.255], [0.11, 0.315], [0.094, 0.35], [0.118, 0.378], [0.136, 0.39], [0.124, 0.398], [0.09, 0.36], [0.085, 0.30]].map(([r, h]) => V(r, h, 0))).getPoints(20), pot = (x, y0, z0, k, hue) => b.lathe(line.map((q) => [q.x * k, q.y * k]), [x, y0, z0], hue, 24, (v) => 0.72 + 0.36 * smooth(v * 2.4)); pot(-2.95, 0, 2.35, 1.6, '#b9623a'); pot(-2.2, 0, 2.75, 1.15, '#ad5733'); pot(-2.95, 0.60, 2.35, 1.0, '#c87446'); pot(2.9, 0, 2.5, 1.7, '#b4623c'); pot(-3.95, 0.55, -0.07, 0.8, '#b9623a'); pot(3.95, 0.55, 2.27, 0.8, '#c87446'); b.as(STONE); return [walls[-1], b, walls[1]];
}
const wallBack = (r) => -0.82 + 0.8 * r + 0.0;

/** The dunes far off, three soft backs in the haze. */
function dunes() { const b = new Heap(); for (const [z, h, own, hue] of [[-52, 4.2, 1, '#e8c795'], [-40, 3.0, 2, '#edcd9b'], [-30, 1.5, 3, '#efd0a0']]) b.sheet(28, 2, (u, v) => { const x = mix(-70, 70, u), c = h * (0.55 + 0.45 * Math.sin(x * 0.075 + own * 2.1) * Math.sin(x * 0.031 + own)) ; return [x, 1.9 + c * smooth(v * 1.02), z - 6 * v]; }, rgb(hue)); return b.done(); }

/**
 * The water: deep green, never quite still. The steps of the far bank, the domes over it and the sky stand in it on their heads, broken by the ripples; where the sun strikes
 * a ripple it glitters, and the glitter wanders. All of it is reckoned, nothing is drawn twice. `ring`: where it was touched (x, z), and how long ago.
 */
function water() {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, spots: { value: spotted() }, ring: { value: new THREE.Vector3(0, 0, 99) } }, vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 vAt; uniform sampler2D spots; uniform float beat; uniform vec3 ring; ${AIR}
vec2 slope(vec2 p) { vec4 a = texture2D(spots, p * 0.13 + beat * vec2(0.011, 0.007)), b = texture2D(spots, p * 0.37 + beat * vec2(-0.019, 0.015) + 0.4), c = texture2D(spots, p * 0.95 + beat * vec2(0.031, 0.024)); vec2 g = (a.rg - 0.5) * 0.055 + (b.gb - 0.5) * 0.050 + (c.br - 0.5) * 0.024;
  vec2 o = p - ring.xy; float d = length(o), w = ring.z * 1.5; g += (o / max(d, 0.02)) * 0.20 * sin((d - w) * 15.0) * exp(-abs(d - w) * 3.2) * exp(-ring.z * 0.85) * step(ring.z, 6.0); return g; }
/* a small pavilion, seen from before: posts, roof, dome */ float dome(vec2 p, float k) { p /= k; float post = step(abs(abs(p.x) - 0.72), 0.10) * step(p.y, 1.5) * step(0.0, p.y), roof = step(abs(p.x), 1.07) * step(abs(p.y - 1.62), 0.17), cap = step(length(vec2(p.x / 0.86, (p.y - 1.76) / 0.86)), 1.0) * step(1.7, p.y); return max(max(post, roof), cap); }
void main() { vec3 v = normalize(vAt - cameraPosition); float far = length(vAt - cameraPosition); vec2 g = slope(vAt.xz); vec3 n = normalize(vec3(g.x, 1.0, g.y * 1.7)); vec3 r = reflect(v, n); r.y = abs(r.y) * 1.65; /* so that the domes come into it too */
  float back = (-12.6 - vAt.z) / min(r.z, -0.001), sideT = ((r.x > 0.0 ? 6.6 : -6.6) - vAt.x) / (abs(r.x) < 0.001 ? 0.001 : r.x), t = min(back, sideT), h = vAt.y + r.y * t, along = back < sideT ? vAt.x + r.x * t : vAt.z + r.z * t;
  vec3 sky = airAt(r) * 0.92; vec2 q = vAt.xy + r.xy * ((-15.4 - vAt.z) / min(r.z, -0.001)); float on = max(dome(q - vec2(-5.0, 2.2), 1.15), dome(q - vec2(4.0, 2.2), 0.95)); sky = mix(sky, vec3(0.62, 0.34, 0.21), on * 0.85);
  float row = fract(h / 1.17), zig = abs(fract(along / 2.64) * 2.0 - 1.0), tread = smoothstep(0.35, 0.65, fract((h + 0.02) * 5.2)), lit = 0.30 + 0.44 * smoothstep(-0.12, 0.12, zig - row) + 0.10 * tread; vec3 stone_ = mix(vec3(0.30, 0.17, 0.10), vec3(0.86, 0.56, 0.34), lit) * (0.72 + 0.28 * smoothstep(0.0, 0.22, row)); vec3 seen = mix(stone_, sky, smoothstep(2.15, 2.40, h));
  float f = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 4.0); vec3 body = mix(vec3(0.003, 0.135, 0.100), vec3(0.012, 0.265, 0.190), texture2D(spots, vAt.xz * 0.06 + 0.2).r); vec3 c = mix(body, seen * vec3(0.46, 0.92, 0.74), clamp(0.18 + 0.60 * f, 0.0, 0.58)); c += vec3(0.02, 0.10, 0.08) * smoothstep(0.02, 0.07, length(g));
  /* under the terrace and the piers it is dark */ c *= 0.55 + 0.45 * smoothstep(-2.9, -4.1, vAt.z);
  /* the glitter: each small flake lights when its ripple turns to the sun, then the next one; most under the sun */ vec2 cell = vAt.xz * vec2(3.4, 7.5) + vec2(beat * 0.10, sin(beat * 0.4) * 0.3), id = floor(cell), in_ = fract(cell) - 0.5; float own = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453), wink = pow(max(0.0, sin(beat * (1.1 + 1.6 * own) + own * 40.0)), 5.0), flake = smoothstep(0.44, 0.10, length(in_ * vec2(1.0, 1.25) + (vec2(own, fract(own * 7.0)) - 0.5) * 0.25)), px = atan(vAt.x - cameraPosition.x, -(vAt.z - cameraPosition.z)), sx = atan(sunTo.x, max(0.15, abs(sunTo.z))); float path = exp(-pow((px - clamp(sx, -0.55, 0.55)) * 2.6, 2.0)); c += (skySun * 1.25 + 0.10) * flake * wink * (0.16 + 0.95 * path) * step(0.35, own);
  c = mix(c, airAt(vec3(v.x, 0.03, v.z)), clamp(1.0 - exp(-max(far - 7.0, 0.0) * 0.012), 0.0, 0.07)); gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }); const w = quiet(new THREE.Mesh(new THREE.PlaneGeometry(13.2, 9.95).rotateX(-Math.PI / 2), m)); w.position.set(0, PLACE.water, -7.72); return w;
}

export class Ghar {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); const put = (g, m, casts, takes = true) => { const q = quiet(new THREE.Mesh(g, m), takes, casts); q.frustumCulled = false; this.group.add(q); return q; };
    const m = bauStuff('bau'); { /* only the gate throws shadows, without its small carvings */ const g = new Bau(), fine = near(); gate(g, fine); this.near = put(fine.done(), m, false); this.gate = put(g.done(), m, true); } this.far = put(far().done(), m, false); this.back = behind().map((b) => put(b.done(), m, false));  this.stuffs = [m]; const sand = misty(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.3 }), 'dune', { from: 8, thick: 0.030 }); this.dunes = put(dunes(), sand, false, false); this.water = water(); this.group.add(this.water); void V;
  }
  /** `way`: where the child looks. The court behind is only there when it turns its head. */
  /** The water was touched at (x, z), `s` seconds ago. */
  ripple(x, z, s) { this.water.material.uniforms.ring.value.set(x, z, s); }
  tick(clock, way, all) { U.beat.value = clock; const turn = Math.atan2(way.x, -way.z), far = Math.abs(turn); this.back[0].visible = all || turn < -0.2 || far > 2.2; this.back[1].visible = all || far > 1.2; this.back[2].visible = all || turn > 0.2 || far > 2.2; }
}
