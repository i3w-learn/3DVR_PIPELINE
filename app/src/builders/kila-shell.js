/**
 * Humpty's shell: the shape of a real egg, what it is made of, and how it
 * breaks.
 *
 * SHAPE. An egg (`round`: how wide it is at a height), a little more pointed at
 * the top. In front it is worked like clay: hollows for the eyes, a soft brow, a
 * small nose, cheeks, a chin (`rise`: how far forward the face is at a place of
 * it). Lids and lips in kila-face.js are pieces of this same surface.
 *
 * STUFF. Warm off-white with pores one can see from close by, soft clouds of
 * colour and a few pale speckles; a gentle shine; the light sinks in a little
 * where it ends, and comes through at the rim.
 *
 * CRACKS. They start at one place high on the forehead (`HURT`) and run from it
 * in zigzags, never through an eye. A place of the shell is written as if one
 * looked down on that place (`flatten`, a map without folds), and in that map lie
 * the lines, how far each spot is from the nearest one, when the crack gets
 * there, and how each small piece between them leans. In the middle a piece is
 * missing: a true hole with the shell's thickness at its edge, and under it the
 * soft white skin every egg has. The missing piece lies about in two parts.
 */
import { clamp01, mix, smooth, some, TAU } from './sawan-stuff.js';

/** Half as high, half as wide, how pointed. Metres; the middle of the egg is 0. */
export const EGG = { a: 0.3, b: 0.236, k: 0.135 };
/** How wide it is at height y. */
export const round = (y) => { const c = Math.min(1, Math.max(-1, y / EGG.a)); return EGG.b * Math.sqrt(1 - c * c) * (1 - EGG.k * c); };
const bump = (dx, dy, sx, sy) => Math.exp(-((dx / sx) ** 2) - ((dy / sy) ** 2));
/** The eyes: where; half as wide as they open, how far over and under the middle; the ball (three half-widths), and how far it is turned outwards. */
/** The whole face sits so much higher than the numbers of `carve` say: the clothes need room below it. */
const LIFT = 0.02;
export const EYE = { x: 0.087, y: 0.05 + LIFT, w: 0.051, up: 0.0425, low: 0.033, ball: [0.076, 0.069, 0.05], turn: 0.36 };
export const NOSE = -0.01, MOUTH = { y: -0.071 + LIFT, w: 0.071 };
/** What the face adds to the egg. */
export function carve(x, high) {
  const s = Math.abs(x), y = high - LIFT; if (s > 0.2 || y > 0.21 || y < -0.17) return 0;
  // Soft round hollows for the eyes, a button of a nose, full cheeks: a child's face, no bones in it.
  return -0.0105 * bump(s - EYE.x, y - 0.053, 0.06, 0.052) + 0.003 * bump(s - 0.085, y - 0.122, 0.06, 0.022)
    + 0.023 * bump(x, y - NOSE, 0.0185, 0.0165) + 0.0035 * bump(x, y - NOSE - 0.02, 0.016, 0.02)
    + 0.0105 * bump(s - 0.124, y + 0.036, 0.042, 0.032) + 0.005 * bump(x, y + 0.071, 0.07, 0.032) + 0.0035 * bump(x, y + 0.128, 0.04, 0.02);
}
/** How far forward the face is at a place of it. */
export const rise = (x, y) => { const r = round(y); return Math.sqrt(Math.max(0, r * r - x * x)) + carve(x, y); };
/** The way the face looks at a place. */
export function lean(x, y, out) { const e = 0.003, dx = (rise(x + e, y) - rise(x - e, y)) / (2 * e), dy = (rise(x, y + e) - rise(x, y - e)) / (2 * e), l = Math.hypot(dx, dy, 1); return out.set(-dx / l, -dy / l, 1 / l); }
/** A place of the bare egg: `phi` round it (0 is the front), and `off` over it. */
export function onEgg(phi, y, off = 0, out = new THREE.Vector3()) {
  const e = 0.002, r = round(y), slope = (round(Math.min(EGG.a, y + e)) - round(Math.max(-EGG.a, y - e))) / (2 * e), l = Math.hypot(1, slope), R = r + off / l; return out.set(Math.sin(phi) * R, y - (off * slope) / l, Math.cos(phi) * R);
}

/* ------------------------------------------------------------ the cracks -- */

/** Where it hit the ground: high on the forehead, towards his left. */
const HURT = (() => { const y = 0.198, phi = 0.56, d = new THREE.Vector3((Math.sin(phi) * round(y)) / EGG.b, y / EGG.a, (Math.cos(phi) * round(y)) / EGG.b).normalize(); const side = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(side).normalize(); return { d, side, up, scale: 0.25 }; })();
const T0 = new THREE.Vector3();
/** From a place of the shell to the flat map round the hurt place, in metres; and back. */
export function flatten(x, y, z) { T0.set(x / EGG.b, y / EGG.a, z / EGG.b).normalize(); const k = (2 * HURT.scale) / (1.0001 + T0.dot(HURT.d)); return [T0.dot(HURT.side) * k, T0.dot(HURT.up) * k]; }
export function unflatten(u, v, off = 0, out = new THREE.Vector3()) {
  const q = (u * u + v * v) / (4 * HURT.scale * HURT.scale), w = (1 - q) / (1 + q), k = 1 / (1 + q) / HURT.scale; out.copy(HURT.d).multiplyScalar(w).addScaledVector(HURT.side, u * k).addScaledVector(HURT.up, v * k).normalize();
  const y = heightOf(out), phi = Math.atan2(out.x, out.z); onEgg(phi, y, off, out); if (out.z > 0) out.z += carve(out.x, out.y); return out;
}
/** The direction above is that of the egg pressed to a ball; its height on the true egg. */
function heightOf(d) { let lo = -EGG.a, hi = EGG.a; const want = d.y / Math.max(1e-6, Math.hypot(d.x, d.z)); for (let i = 0; i < 26; i += 1) { const y = (lo + hi) / 2, have = (y / EGG.a) / Math.max(1e-6, round(y) / EGG.b); if (have < want) lo = y; else hi = y; } return (lo + hi) / 2; }

/** The hole: nine corners in that map. */
export const HOLE = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + 0.35 * (some(i, 401) - 0.5), r = 0.0215 * (0.8 + 0.42 * some(i, 402)); return [Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.92]; });
/** Where the great cracks run: through these places of the face (x, y), or behind it (phi, y, 'back'). */
const WAYS = [
  [[0.045, 0.19], [0.004, 0.204], [-0.045, 0.18], [-0.09, 0.187], [-0.13, 0.16]],
  [[0.06, 0.232], [0.02, 0.256], [-0.03, 0.272]],
  [[0.128, 0.172], [0.156, 0.126], [0.171, 0.09], [0.19, 0.04], [0.186, -0.01]],
  [[1.15, 0.19, 1], [1.5, 0.15, 1], [1.8, 0.165, 1], [2.2, 0.11, 1]],
  [[0.077, 0.172], [0.036, 0.159], [0.006, 0.152]],
];
function network() {
  const lines = [], jag = (a, b, own, into) => { const far = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(far / 0.012)), nx = -(b[1] - a[1]) / far, ny = (b[0] - a[0]) / far; for (let i = 1; i <= n; i += 1) { const k = i / n, o = i === n ? 0 : (some(own * 17 + i, 411) - 0.5) * 0.0105; into.push([mix(a[0], b[0], k) + nx * o, mix(a[1], b[1], k) + ny * o]); } };
  WAYS.forEach((way, w) => {
    const to = way.map(([x, y, back]) => (back ? flatten(Math.sin(x) * round(y), y, Math.cos(x) * round(y)) : flatten(x, y, Math.sqrt(Math.max(0, round(y) ** 2 - x * x))))), first = to[0], from = HOLE.reduce((a, c) => (Math.hypot(c[0] - first[0], c[1] - first[1]) < Math.hypot(a[0] - first[0], a[1] - first[1]) ? c : a)), line = [from];
    let a = from; to.forEach((b, i) => { jag(a, b, w * 9 + i, line); a = b; }); lines.push({ line, wide: w === 4 ? 0.8 : 1 });
    // Small branches that die out soon.
    for (let i = 0; i < 3; i += 1) { const at = Math.floor(line.length * (0.22 + 0.24 * i)), p = line[at], q = line[Math.min(line.length - 1, at + 1)]; if (!p || !q || w === 4) continue; const s = i % 2 ? 1 : -1, t = Math.atan2(q[1] - p[1], q[0] - p[0]) + s * (0.75 + 0.4 * some(w * 5 + i, 412)), l = 0.018 + 0.026 * some(w * 5 + i, 413), out = [p]; jag(p, [p[0] + Math.cos(t) * l, p[1] + Math.sin(t) * l], 60 + w * 5 + i, out); lines.push({ line: out, wide: 0.6 }); }
  });
  // Links from one great crack to the next, near the middle: the pieces that are loose.
  const main = lines.filter((l) => l.wide >= 0.8).map((l) => ({ l: l.line, a: Math.atan2(l.line[3][1], l.line[3][0]) })).sort((p, q) => p.a - q.a);
  main.forEach(({ l }, i) => { const n = main[(i + 1) % main.length].l; for (const [at, wide] of [[2, 1], [5, 0.8]]) { const p = l[Math.min(l.length - 1, at)], q = n[Math.min(n.length - 1, at + 1)], out = [p], r = (Math.hypot(...p) + Math.hypot(...q)) / 2, a0 = Math.atan2(p[1], p[0]), a1 = Math.atan2(q[1], q[0]), d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), m = [Math.cos(a0 + d / 2) * r, Math.sin(a0 + d / 2) * r]; jag(p, m, 90 + i * 3 + at, out); jag(m, q, 120 + i * 3 + at, out); lines.push({ line: out, wide }); } });
  lines.push({ line: [...HOLE, HOLE[0]], wide: 1 }); return lines;
}

const SIZE = 512, HALF = 0.42;
/** The map as a picture: how far to the nearest crack (0 to 12 mm), when it gets there, how the piece leans (two numbers). */
function crackMap() {
  const N = SIZE, far = new Float32Array(N * N).fill(1), data = new Uint8Array(N * N * 4), at = (v) => ((v + HALF) / (2 * HALF)) * N - 0.5, back = (i) => ((i + 0.5) / N) * 2 * HALF - HALF, REACH = 0.012;
  for (const { line, wide } of network()) for (let q = 0; q < line.length - 1; q += 1) {
    const [ax, ay] = line[q], [bx, by] = line[q + 1], dx = bx - ax, dy = by - ay, l = Math.max(1e-9, dx * dx + dy * dy), thin = wide * mix(1, 0.55, clamp01(Math.hypot(ax, ay) / 0.3));
    for (let j = Math.max(0, Math.floor(at(Math.min(ay, by) - REACH))); j <= Math.min(N - 1, Math.ceil(at(Math.max(ay, by) + REACH))); j += 1) for (let i = Math.max(0, Math.floor(at(Math.min(ax, bx) - REACH))); i <= Math.min(N - 1, Math.ceil(at(Math.max(ax, bx) + REACH))); i += 1) { const x = back(i), y = back(j), t = clamp01(((x - ax) * dx + (y - ay) * dy) / l), d = Math.hypot(x - ax - dx * t, y - ay - dy * t) / REACH + (1 - thin) * 0.055, k = j * N + i; if (d < far[k]) far[k] = d; }
  }
  // The pieces: fields that cracks close in. Each leans its own way, by a hair.
  const piece = new Int32Array(N * N).fill(-1), stack = []; let many = 0;
  for (let s = 0; s < N * N; s += 1) { if (piece[s] !== -1 || far[s] < 0.17) continue; many += 1; stack.push(s); piece[s] = many; let count = 0; const seen = []; while (stack.length) { const k = stack.pop(), i = k % N; count += 1; seen.push(k); for (const n of [i > 0 ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (n >= 0 && n < N * N && piece[n] === -1 && far[n] >= 0.17) { piece[n] = many; stack.push(n); } } if (count > 9000) for (const k of seen) piece[k] = 0; }
  for (let round0 = 0; round0 < 5; round0 += 1) for (let k = N; k < N * N - N; k += 1) if (piece[k] === -1) { const n = [k - 1, k + 1, k - N, k + N].map((q) => piece[q]).find((v) => v > 0); if (n) piece[k] = n; }
  for (let k = 0; k < N * N; k += 1) { const x = back(k % N), y = back(Math.floor(k / N)), id = Math.max(0, piece[k]); data[k * 4] = 255 * clamp01(far[k]); data[k * 4 + 1] = 255 * clamp01(Math.hypot(x, y) / HALF); data[k * 4 + 2] = id ? 255 * some(id, 421) : 128; data[k * 4 + 3] = id ? 255 * some(id, 422) : 128; }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; return map;
}

/* ---------------------------------------------------------- what it is of -- */

/** Pores and clouds, as numbers: how the surface leans (two), how high it is, how much of a speckle. It meets itself at its edges. */
function poreMap() {
  const N = 256, h = new Float32Array(N * N), spot = new Float32Array(N * N), wrap = (v) => ((v % N) + N) % N, cloud = new Float32Array(N * N);
  const lay = (list, cells, own, much) => { for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = (i / N) * cells, v = (j / N) * cells, a = Math.floor(u), b = Math.floor(v), s = smooth(u - a), t = smooth(v - b), g = (x, y) => some((x % cells) * 57 + (y % cells), own); list[j * N + i] += much * (mix(mix(g(a, b), g(a + 1, b), s), mix(g(a, b + 1), g(a + 1, b + 1), s), t) - 0.5); } };
  lay(cloud, 4, 431, 0.5); lay(cloud, 9, 432, 0.3); lay(cloud, 21, 433, 0.2); lay(h, 34, 434, 0.5); lay(h, 70, 435, 0.35);
  const dot = (list, x, y, r, deep) => { for (let j = -Math.ceil(r); j <= r; j += 1) for (let i = -Math.ceil(r); i <= r; i += 1) { const d = Math.hypot(i, j) / r; if (d < 1) list[wrap(Math.round(y) + j) * N + wrap(Math.round(x) + i)] += deep * (1 - d * d) ** 2; } };
  for (let i = 0; i < 620; i += 1) dot(h, some(i, 436) * N, some(i, 437) * N, 1.4 + 2.0 * some(i, 438) ** 2, -0.6 - 0.8 * some(i, 439));
  for (let i = 0; i < 44; i += 1) { const x = some(i, 441) * N, y = some(i, 442) * N, r = 1.6 + 4.2 * some(i, 443) ** 3; for (let q = 0; q < 4; q += 1) dot(spot, x + (some(i * 5 + q, 444) - 0.5) * r * 1.4, y + (some(i * 5 + q, 445) - 0.5) * r * 1.4, r * (0.6 + 0.5 * some(i * 5 + q, 446)), 0.6); }
  const data = new Uint8Array(N * N * 4), at = (i, j) => h[wrap(j) * N + wrap(i)];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = j * N + i, x = (at(i - 1, j) - at(i + 1, j)) * 0.5, y = (at(i, j - 1) - at(i, j + 1)) * 0.5; data[k * 4] = 255 * clamp01(0.5 + x * 0.5); data[k * 4 + 1] = 255 * clamp01(0.5 + y * 0.5); data[k * 4 + 2] = 255 * clamp01(0.5 + cloud[k] + 0.1 * h[k]); data[k * 4 + 3] = 255 * clamp01(spot[k]); }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

/** The numbers the shell goes by, shared by everything that is made of it. */
export function shellNumbers() {
  return {
    cracks: { value: crackMap() }, pores: { value: poreMap() }, crack: { value: 0 }, fallen: { value: 0 }, joy: { value: 0 }, blush: { value: 1 }, glow: { value: 0 }, sweep: { value: -1 },
    slot: { value: new THREE.Vector4() }, slot2: { value: new THREE.Vector4() }, hole: { value: HOLE.map(([x, y]) => new THREE.Vector2(x, y)) },
  };
}
const v3 = (v) => `vec3(${v.toArray().map((n) => n.toFixed(5)).join(', ')})`;
/** The edges of the mouth, the same in the shader as in kila-face.js: `slot` = half width, height, bend, how high over it; `slot2.x` = how low under it. */
export const SLOT = `float mouthTop(float u) { return slot.y + slot.z * u * u - slot.z * 0.35 + slot.w * sqrt(max(0.0, 1.0 - u * u)) * (1.0 - 0.14 * exp(-(u / 0.17) * (u / 0.17))); }
float mouthFoot(float u) { return slot.y + slot.z * u * u - slot.z * 0.35 - slot2.x * sqrt(max(0.0, 1.0 - pow(abs(u), 2.4))); }`;

/**
 * The stuff of the shell. Each corner says in `own` what it is: a tint (three numbers) and a kind:
 * 0 the shell itself (it has the cracks, the holes for eyes and mouth), from 1 on a piece laid on it: 1 none of the tint, 1.36 all of it, 1.46 and wet.
 */
export function shellStuff(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.44, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float;
uniform mat3 normalMatrix; varying vec4 vOwn; varying vec3 vOn; varying vec3 vUp; uniform sampler2D cracks; uniform sampler2D pores; uniform float crack; uniform float fallen; uniform float joy; uniform float blush; uniform float glow; uniform float sweep; uniform vec4 slot; uniform vec4 slot2; uniform vec2 hole[9];
${SLOT}
vec3 bend = vec3(0.0); float dent = 0.0, split = 0.0, wetness = 0.0;
float hump(vec2 d, vec2 s) { d /= s; return exp(-dot(d, d)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  { vec3 p = vOn; bool bare = vOwn.a < 0.5;
  if (bare && p.z > 0.0 && slot2.x > 0.002) { float mu = p.x / slot.x; if (abs(mu) < 1.0 && p.y < mouthTop(mu) && p.y > mouthFoot(mu)) discard; }
  if (bare && p.z > 0.0) { vec2 o = vec2(abs(p.x) - ${EYE.x}, p.y - ${EYE.y}); o /= vec2(${(EYE.w * 1.02).toFixed(5)}, o.y > 0.0 ? ${(EYE.up * 1.2).toFixed(5)} : ${(EYE.low * 1.26).toFixed(5)}); if (dot(o, o) < 1.0) discard; }
  // Pores and clouds of colour, laid on from the three sides.
  vec3 w = pow(abs(normalize(vUp)), vec3(5.0)); w /= w.x + w.y + w.z; vec4 a = texture2D(pores, p.xy * 3.6), b = texture2D(pores, p.zy * 3.6 + 0.37), c = texture2D(pores, p.xz * 3.6 + 0.71); vec4 soft = a * w.z + b * w.x + c * w.y;
  bend = vec3((a.r - 0.5) * w.z + (c.r - 0.5) * w.y, (a.g - 0.5) * w.z + (b.g - 0.5) * w.x, (b.r - 0.5) * w.x + (c.g - 0.5) * w.y) * 1.1;
  float cloud = soft.b - 0.5, broad = texture2D(pores, p.xy * 0.9 + p.z * 0.4).b - 0.5;
  vec3 shell = vec3(0.7, 0.585, 0.425); shell *= 1.0 + 0.14 * cloud + 0.18 * broad; shell = mix(shell, shell * vec3(1.02, 0.93, 0.8), smoothstep(0.1, -0.2, p.y) * 0.5);
  // A few pale speckles, most of them to the sides and at the top.
  float where = p.z < 0.0 ? 1.0 : smoothstep(0.1, 0.19, length(p.xy - vec2(0.0, 0.01))); vec4 fine = texture2D(pores, p.xy * 7.3 + p.z * 2.1 + 0.19); shell = mix(shell, vec3(0.33, 0.18, 0.09), (0.85 * smoothstep(0.12, 0.6, soft.a) + 0.7 * smoothstep(0.25, 0.8, fine.a)) * mix(0.22, 1.0, where));
  vec3 f = p - vec3(0.0, ${LIFT}, 0.0);
  // Warm cheeks, a warm tip of the nose, and the soft red round the lids.
  float ck = hump(vec2(abs(f.x) - 0.13, f.y + 0.034 - 0.006 * joy), vec2(0.04, 0.03)), tip = hump(f.xy - vec2(0.0, ${NOSE.toFixed(4)}), vec2(0.022, 0.02)), front = step(0.0, f.z);
  shell = mix(shell, vec3(0.88, 0.32, 0.21), front * (0.82 * ck * blush * (0.8 + 0.35 * joy) + 0.2 * tip)); float rimEye = hump(vec2(abs(f.x) - ${EYE.x}, (f.y - 0.055) * 1.15), vec2(0.06)); shell = mix(shell, vec3(0.66, 0.44, 0.3), 0.2 * front * rimEye);
  // Clay has soft shade in its hollows: beside the nose, under the lip, and the fold of a smile.
  float hollow = 0.3 * hump(vec2(f.x, f.y - ${(NOSE - 0.0205).toFixed(4)}), vec2(0.02, 0.0065));
  { vec2 pit = vec2(abs(f.x) - slot.x * 1.07, p.y - slot.y - slot.z * 0.64); hollow += (0.35 + 0.25 * joy) * exp(-dot(pit, pit) / 0.00006); }
  shell *= mix(vec3(1.0), vec3(0.72, 0.5, 0.4), clamp(hollow, 0.0, 0.9) * front);
  if (!bare) { shell = mix(shell, vOwn.rgb, clamp((vOwn.a - 1.0) * 2.5, 0.0, 0.92)); wetness = smoothstep(1.36, 1.46, vOwn.a); }
  // The cracks.
  if (bare && crack > 0.0) {
    vec3 d = normalize(p / vec3(${EGG.b}, ${EGG.a}, ${EGG.b})); float kk = ${(2 * HURT.scale).toFixed(4)} / (1.0001 + dot(d, ${v3(HURT.d)})); vec2 q = vec2(dot(d, ${v3(HURT.side)}), dot(d, ${v3(HURT.up)})) * kk;
    if (fallen > 0.5 && dot(q, q) < 0.0016) { bool in0 = false; vec2 last = hole[8]; for (int i = 0; i < 9; i += 1) { vec2 h = hole[i]; if ((h.y > q.y) != (last.y > q.y) && q.x < (last.x - h.x) * (q.y - h.y) / (last.y - h.y) + h.x) in0 = !in0; last = h; } if (in0) discard; }
    vec2 uv = q / ${(2 * HALF).toFixed(3)} + 0.5; if (uv.x > 0.004 && uv.x < 0.996 && uv.y > 0.004 && uv.y < 0.996) {
      vec4 k = texture2D(cracks, uv); float gone = smoothstep(0.0, 0.05, crack - k.g), e = 1.0 / ${SIZE}.0, dx = texture2D(cracks, uv + vec2(e, 0.0)).r - texture2D(cracks, uv - vec2(e, 0.0)).r, dy = texture2D(cracks, uv + vec2(0.0, e)).r - texture2D(cracks, uv - vec2(0.0, e)).r;
      float wide = mix(0.19, 0.12, smoothstep(0.05, 0.75, k.g)), px = fwidth(k.r); split = smoothstep(wide + px * 0.6, wide * 0.72, k.r) * gone; float edge = smoothstep(wide * 3.2, wide * 0.9, k.r) * gone;
      vec3 S = ${v3(HURT.side)}, U = ${v3(HURT.up)}; bend -= (S * dx + U * dy) * 3.2 * edge * (1.0 - split); bend += (S * (k.b - 0.5) + U * (k.a - 0.5)) * 0.42 * gone;
      shell = mix(shell, shell * 1.05 + 0.015, edge * (1.0 - split) * 0.8); shell = mix(shell, vec3(0.115, 0.05, 0.028), 0.93 * split); }
  }
  diffuseColor.rgb = shell; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.46, 0.33, smoothstep(0.08, 0.24, vOn.y)), 0.3, wetness);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + normalMatrix * bend * faceDirection * (1.0 - 0.8 * wetness));')
      .replace('#include <opaque_fragment>', `{
  vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse; float light = min(1.3, dot(fall, vec3(0.333)) / max(0.05, dot(diffuseColor.rgb, vec3(0.333)))), away = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.4);
  outgoingLight += vec3(1.0, 0.66, 0.36) * away * (0.1 + 0.24 * light) * (1.0 - split);
#if NUM_DIR_LIGHTS > 0
  float sun = dot(normal, directionalLights[0].direction); outgoingLight += diffuseColor.rgb * directionalLights[0].color * 0.3183 * vec3(0.4, 0.24, 0.13) * smoothstep(-0.7, 0.1, sun) * (1.0 - smoothstep(0.0, 0.7, sun)) * (1.0 - split);
#endif
  // A light that runs once over him, when he is well again.
  float run = exp(-pow((vOn.y + vOn.x * 0.35 - sweep) / 0.05, 2.0)); outgoingLight += vec3(1.0, 0.82, 0.5) * (0.5 * run * step(-0.9, sweep) + 0.14 * glow);
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'kila-shell'; return m;
}

/* ------------------------------------------------------------- the shapes -- */

/** Give a geometry its tint and kind. */
export function owned(g, tint = [1, 1, 1], kind = 0) { const n = g.getAttribute('position').count, list = new Float32Array(n * 4); for (let i = 0; i < n; i += 1) list.set([...tint, kind], i * 4); g.setAttribute('own', new THREE.BufferAttribute(list, 4)); return g; }

/** The shell with its face: many small corners in front, few behind; it ends inside the trousers. */
export function shellShape() {
  const phis = [], ys = []; for (let i = 0; i <= 68; i += 1) { const k = (i / 68) * 2 - 1, a = Math.abs(k); phis.push(Math.sign(k) * (a < 0.7 ? (a / 0.7) * 0.86 : mix(0.86, Math.PI, ((a - 0.7) / 0.3) ** 1.25))); }
  for (let i = 0; i <= 7; i += 1) ys.push(EGG.a * Math.cos((i / 7) ** 1.0 * 0.95)); const top = ys.at(-1); for (let i = 1; i <= 44; i += 1) ys.push(mix(top, -0.13, i / 44)); for (let i = 1; i <= 4; i += 1) ys.push(mix(-0.13, -0.215, i / 4));
  const at = [], index = [], P = new THREE.Vector3(), n = phis.length; for (const y of ys) for (const phi of phis) { onEgg(phi, y, 0, P); if (P.z > 0) P.z += carve(P.x, P.y); at.push(P.x, P.y, P.z); }
  for (let j = 0; j < ys.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; if (j) index.push(a, b, a + 1); index.push(b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.computeVertexNormals();
  const N = g.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < ys.length; j += 1) { const a = j * n, b = a + n - 1; v.fromBufferAttribute(N, a).add(w.fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); } for (let i = 0; i < n; i += 1) N.setXYZ(i, 0, 1, 0);
  return owned(g);
}

const THICK = 0.0055, INSIDE = [0.93, 0.83, 0.72], EDGE = [0.95, 0.87, 0.77];
/** The edge of the hole, as thick as the shell, and the soft white skin under it. */
export function holeShape() {
  const at = [], own = [], index = [], P = new THREE.Vector3(), n = HOLE.length, put = (u, v, off, tint, kind) => { unflatten(u, v, off, P); at.push(P.x, P.y, P.z); own.push(...tint, kind); return at.length / 3 - 1; };
  const steps = 3, ring = []; HOLE.forEach((p, i) => { const q = HOLE[(i + 1) % n]; for (let s = 0; s < steps; s += 1) ring.push([mix(p[0], q[0], s / steps), mix(p[1], q[1], s / steps)]); });
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], [a, b, c, d] = [put(p[0], p[1], 0.0002, EDGE, 1.4), put(q[0], q[1], 0.0002, EDGE, 1.4), put(p[0], p[1], -THICK, [0.72, 0.56, 0.42], 1.4), put(q[0], q[1], -THICK, [0.72, 0.56, 0.42], 1.4)]; index.push(a, b, c, b, d, c); });
  const mid = put(0, 0, -THICK - 0.001, [0.96, 0.84, 0.74], 1.4), rows = [0.5, 1.12].map((k, r) => ring.map(([u, v]) => put(u * k, v * k, -THICK - 0.001, r ? [0.6, 0.42, 0.31] : [0.95, 0.82, 0.71], 1.4)));
  ring.forEach((_, i) => { const j = (i + 1) % ring.length; index.push(mid, rows[0][i], rows[0][j], rows[0][i], rows[1][i], rows[0][j], rows[0][j], rows[1][i], rows[1][j]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 4)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** The two parts of the piece that fell out. Each lies round its own middle, its outside up (+y). `grown`: a little larger than true, so that it is seen. */
export function pieceShapes(grown = 1.25) {
  const cut = [[HOLE[0], [0.004, 0.003], [-0.003, -0.002], HOLE[5]]], sides = [[...cut[0], HOLE[6], HOLE[7], HOLE[8]], [HOLE[5], cut[0][2], cut[0][1], HOLE[0], HOLE[1], HOLE[2], HOLE[3], HOLE[4]]];
  return sides.map((poly) => {
    const mu = poly.reduce((s, p) => s + p[0], 0) / poly.length, mv = poly.reduce((s, p) => s + p[1], 0) / poly.length, O = unflatten(mu, mv, 0), N = unflatten(mu, mv, 0.01).sub(O).normalize(), turn = new THREE.Quaternion().setFromUnitVectors(N, new THREE.Vector3(0, 1, 0)), P = new THREE.Vector3(), at = [], own = [], index = [];
    const put = (u, v, off, tint, kind) => { unflatten(u, v, off, P).sub(O).applyQuaternion(turn).multiplyScalar(grown); at.push(P.x, P.y + THICK * 0.5, P.z); own.push(...tint, kind); return at.length / 3 - 1; }, n = poly.length, big = (p, k) => [mix(mu, p[0], k), mix(mv, p[1], k)];
    for (const [off, tint, kind, way] of [[0, [1, 1, 1], 1, 1], [-THICK, INSIDE, 1.4, -1]]) { const mid = put(mu, mv, off, tint, kind), rows = [0.55, 1].map((k) => poly.map((p) => put(...big(p, k), off, tint, kind))); for (let i = 0; i < n; i += 1) { const j = (i + 1) % n, t = [[mid, rows[0][i], rows[0][j]], [rows[0][i], rows[1][i], rows[0][j]], [rows[0][j], rows[1][i], rows[1][j]]]; for (const [a, b, c] of t) index.push(...(way > 0 ? [a, b, c] : [a, c, b])); } }
    for (let i = 0; i < n; i += 1) { const p = poly[i], q = poly[(i + 1) % n], [a, b, c, d] = [put(...p, 0, EDGE, 1.4), put(...q, 0, EDGE, 1.4), put(...p, -THICK, EDGE, 1.4), put(...q, -THICK, EDGE, 1.4)]; index.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(own, 4)); g.setIndex(index); g.computeVertexNormals(); return g;
  });
}
