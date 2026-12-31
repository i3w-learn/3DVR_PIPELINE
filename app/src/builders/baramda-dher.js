/**
 * Making things out of pieces for "Top, middle, bottom; before, after, between" (baramda.js): boards with rounded edges, bands and tubes along a line, rounds
 * laid over each other from an outline, all collected into one net; and what they are made of: teak, paint, plaster, rubber, cloth. Registers nothing.
 */
import { Heap, TAU, V, clamp, clamp01, dots, joined, mix, picture, rgb, smooth, solid, some } from './baramda-stuff.js';

const A = V(), B = V(), C = V(), E = new THREE.Euler(), Q = new THREE.Quaternion();
export class Dher extends Heap {
  spin = 0;
  /**
   * A board with round edges: `size` [across, up, deep], `at` its middle, `turn` [x, y, z]; `r` how round; `hue` a colour (lighter where it is worn, on its edges:
   * `worn`); `along` 0, 1 or 2: which way its grain runs. No two boards show the same piece of the wood.
   */
  board(size, at, hue, { r = 0.006, turn = [0, 0, 0], along = 0, worn = 0.22, tone = 0.10, own = null } = {}) {
    const n = own ?? (this.spin += 1), k0 = 1 + tone * (some(n, 3) * 2 - 1), H = size.map((v) => v / 2), R = Math.min(r, ...H.map((v) => v * 0.98)), base = typeof hue === 'string' ? rgb(hue) : hue; Q.setFromEuler(E.set(...turn)); const o2 = [some(n, 5), some(n, 7)], [s1, s2] = [0, 1, 2].filter((q) => q !== along);
    for (let ax = 0; ax < 3; ax += 1) for (const s of [1, -1]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, from = this.size, line = (q) => [-H[q], -H[q] + R, H[q] - R, H[q]]; for (const b of line(v)) for (const a of line(u)) { const c = [0, 0, 0]; c[ax] = s * H[ax]; c[u] = a; c[v] = b; const inner = c.map((w, q) => clamp(w, -H[q] + R, H[q] - R)), d = c.map((w, q) => w - inner[q]), l = Math.hypot(...d) || 1, p = inner.map((w, q) => w + d[q] / l * R), edge = Math.max(Math.abs(d[u]), Math.abs(d[v])) > 1e-9 ? 1 : 0; A.set(...p).applyQuaternion(Q); B.set(...d).normalize().applyQuaternion(Q); this.P.push(A.x + at[0], A.y + at[1], A.z + at[2]); this.N.push(B.x, B.y, B.z); const t = k0 * (1 + worn * edge); this.C.push(...base.map((w) => w * t)); this.T.push(p[along] / 0.95 + o2[0], (p[s1] + p[s2]) / 0.42 + o2[1]); }
      for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const a = from + j * 4 + i, b = a + 1, c = a + 4, d = c + 1; if (s > 0) this.I.push(a, b, c, b, d, c); else this.I.push(a, c, b, b, c, d); } } return this;
  }
  /** A flat round band along `line(k)`: `wide(k)`, `high(k)` its halves, `out(k, p)` what is up. Closed at both ends when these go to nothing. */
  band(line, { rows = 12, cols = 8, wide, high, out, hue, uv = 1 }) {
    const o = this.size, c = typeof hue === 'string' ? rgb(hue) : hue, w = typeof wide === 'function' ? wide : () => wide, h = typeof high === 'function' ? high : () => high, up = typeof out === 'function' ? out : () => out;
    for (let i = 0; i <= rows; i += 1) { const k = i / rows, p = line(k), a = line(Math.min(1, k + 0.01)), b = line(Math.max(0, k - 0.01)); A.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]).normalize(); B.set(...up(k, p)); C.crossVectors(A, B).normalize(); B.crossVectors(C, A).normalize(); for (let j = 0; j <= cols; j += 1) { const t = (j / cols) * TAU, x = Math.cos(t), y = Math.sin(t), W = w(k), Y = h(k), n = [0, 1, 2].map((q) => C.getComponent(q) * x * Y + B.getComponent(q) * y * W), l = Math.hypot(...n) || 1; for (let q = 0; q < 3; q += 1) this.P.push(p[q] + C.getComponent(q) * x * W + B.getComponent(q) * y * Y); this.N.push(...n.map((v) => v / l)); this.C.push(...(typeof c === 'function' ? c(k, x, y) : c)); this.T.push(k * uv, j / cols); } }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = o + i * (cols + 1) + j, b = a + 1, d = a + cols + 1, e = d + 1; this.I.push(a, d, b, b, d, e); } return this;
  }
  /** Rounds over each other: `rings` lists of [x, y, z] of the same length, closed; each row takes its colour from `hues[row]`; where it changes the edge is sharp. */
  loft(rings, hues, { cap = false, flip = false } = {}) {
    { /* which way round the outline was drawn does not matter */ const big = rings.reduce((a, r) => (Math.hypot(r[0][0] - r[r.length >> 1][0], r[0][2] - r[r.length >> 1][2]) > Math.hypot(a[0][0] - a[a.length >> 1][0], a[0][2] - a[a.length >> 1][2]) ? r : a)); let area = 0; big.forEach((p, i) => { const q = big[(i + 1) % big.length]; area += p[2] * q[0] - q[2] * p[0]; }); if (area < 0) rings = rings.map((r) => [...r].reverse()); }
    const n = rings[0].length, at = (i, j) => rings[clamp(i, 0, rings.length - 1)][((j % n) + n) % n]; for (let i = 0; i < rings.length - 1; i += 1) { const o = this.size, c = typeof hues[i] === 'string' ? rgb(hues[i]) : hues[i]; for (const r of [i, i + 1]) for (let j = 0; j < n; j += 1) { const p = at(r, j), a = at(r, j + 1), b = at(r, j - 1), sharp = hues[i] !== hues[r === i ? i - 1 : r] , u = at(r === i && sharp ? i : r - 1, j), v = at(r === i + 1 && sharp ? i + 1 : r + 1, j); A.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); B.set(v[0] - u[0], v[1] - u[1], v[2] - u[2]); C.crossVectors(A, B).normalize(); if (flip) C.negate(); if (!(C.lengthSq() > 0.5)) C.set(0, 1, 0); this.P.push(...p); this.N.push(C.x, C.y, C.z); this.C.push(...(typeof c === 'function' ? c(j / n, p) : c)); this.T.push(p[0] * 6, p[2] * 6); }
      for (let j = 0; j < n; j += 1) { const a = o + j, b = o + ((j + 1) % n), d = a + n, e = b + n; if (flip) this.I.push(a, d, b, b, d, e); else this.I.push(a, b, d, b, e, d); } }
    if (cap) { const o = this.size, last = rings.at(-1), m = [0, 1, 2].map((q) => last.reduce((s, p) => s + p[q], 0) / n), c = typeof hues.at(-1) === 'string' ? rgb(hues.at(-1)) : hues.at(-1), y = flip ? -1 : 1; for (const p of [m, ...last]) { this.P.push(...p); this.N.push(0, y, 0); this.C.push(...(typeof c === 'function' ? c(0, p) : c)); this.T.push(p[0] * 6, p[2] * 6); } for (let j = 0; j < n; j += 1) { const a = o + 1 + j, b = o + 1 + ((j + 1) % n); if (flip) this.I.push(o, b, a); else this.I.push(o, a, b); } } return this;
  }
  /** Turned on a wheel: `line` [[radius, height], ...] round `at`; which is out follows from the way the line goes (upwards: out). */
  pot(line, at, hue, sides = 24) { const c = typeof hue === 'string' ? rgb(hue) : hue; return this.loft(line.map(([r, y]) => Array.from({ length: sides }, (_, j) => { const a = (j / sides) * TAU; return [at[0] + r * Math.sin(a), at[1] + y, at[2] + r * Math.cos(a)]; })), line.map(() => c)); }
}
/** Every triangle looks the way its corners look. */
export function righted(g) { const P = g.getAttribute('position'), N = g.getAttribute('normal'), I = g.index.array, n = V(); for (let i = 0; i < I.length; i += 3) { A.fromBufferAttribute(P, I[i]); B.fromBufferAttribute(P, I[i + 1]).sub(A); C.fromBufferAttribute(P, I[i + 2]).sub(A); B.cross(C); n.fromBufferAttribute(N, I[i]); A.fromBufferAttribute(N, I[i + 1]); n.add(A); A.fromBufferAttribute(N, I[i + 2]); n.add(A); if (B.dot(n) < 0) { const t = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = t; } } return g; }

/** The light that the lake throws up on walls and hulls: soft moving patches, `beat` seconds. No lines: two slow broad waves laid over each other. */
export const GLINT = { beat: { value: 0 }, glint: { value: 1 } };
const glinting = (m, much) => Object.assign(m, { onBeforeCompile: (s) => { Object.assign(s.uniforms, GLINT); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = (modelMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn; uniform float beat, glint;').replace('#include <opaque_fragment>', `{ vec2 q = vec2(vIn.x + vIn.z * 0.8, vIn.y * 1.5) * 5.2; float a = sin(q.x + 1.3 * sin(q.y * 0.9 + time_ * 0.62) + time_ * 0.50), b = sin(q.y * 1.35 - 1.2 * sin(q.x * 0.8 - time_ * 0.47) - time_ * 0.40), c = pow(max(0.0, 1.0 - abs(a + b) * 0.62), 2.0); outgoingLight += diffuseColor.rgb * vec3(1.0, 0.90, 0.66) * c * glint * ${much}; }\n#include <opaque_fragment>`.replaceAll('time_', 'beat')); } });
/**
 * The walls: fine plaster, laid by hand (tones only, no lines), darker towards the corners; and on the wall with the shelf the low sun, as it falls through a
 * window with six panes: a soft golden slanting light high up, over everybody's head, where nothing is written.
 */
const plastered = (m) => Object.assign(m, { onBeforeCompile: (s) => { Object.assign(s.uniforms, GLINT); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vIn; uniform float beat;
float hash_(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float soft_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash_(i), hash_(i + vec2(1.0, 0.0)), f.x), mix(hash_(i + vec2(0.0, 1.0)), hash_(i + vec2(1.0)), f.x), f.y); }`).replace('#include <opaque_fragment>', `{ vec2 q = vec2(vIn.x + vIn.z, vIn.y); float far_ = length(vWall * 6.0) * 0.0, grain = (soft_(q * 3.1) - 0.5) * 0.075 + (soft_(q * 11.0 + 7.0) - 0.5) * 0.045 + (soft_(q * 74.0) - 0.5) * 0.050; outgoingLight *= 1.0 + grain + far_;
  if (vIn.z < -0.3) { vec2 c = (vIn.xy - vec2(0.35, 0.85)) / vec2(2.25, 1.55); outgoingLight *= 1.0 - 0.34 * smoothstep(0.35, 1.25, length(c));
    vec2 w = vec2(vIn.x - 0.16 + (vIn.y - 1.5) * 0.42, vIn.y - 1.47 - 0.16 * vIn.x); float e = 0.045 + 0.02 * soft_(q * 2.0); vec2 box = smoothstep(vec2(0.92, 0.36) + e, vec2(0.92, 0.36) - e, abs(w)); float bars = smoothstep(0.018 - e * 0.2, 0.018 + e * 0.75, abs(abs(w.x) - 0.31)) * smoothstep(0.018 - e * 0.2, 0.018 + e * 0.75, abs(w.y)); float leaf = 0.80 + 0.20 * soft_(q * vec2(3.0, 4.0) + vec2(0.35 * sin(beat * 0.31), 0.25 * sin(beat * 0.23)));
    outgoingLight += diffuseColor.rgb * vec3(1.55, 1.02, 0.46) * box.x * box.y * mix(0.40, 1.0, bars) * leaf * 0.62; } }
#include <opaque_fragment>`.replace('float far_ = length(vWall * 6.0) * 0.0, ', 'float ').replace(' + far_', '')); } });
const stuffs = new Map();
/** What things are made of. The same stuff is one material for all. */
export function stuff(kind) {
  if (stuffs.has(kind)) return stuffs.get(kind); const M = (o) => joined(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), `stuff-${kind}`), make = {
    wood: () => M({ map: picture('baramda_wood.webp', { repeat: true }), roughness: 0.62, envMapIntensity: 0.7 }), paint: () => M({ roughness: 0.42, envMapIntensity: 0.8 }), hull: () => joined(glinting(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, envMapIntensity: 0.9 }), '0.34'), 'stuff-hull'), plaster: () => joined(plastered(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 })), 'stuff-plaster'), rubber: () => M({ map: dimples(), roughness: 0.72, envMapIntensity: 0.6 }),
    canvas: () => M({ roughness: 0.92, envMapIntensity: 0.5, side: THREE.DoubleSide }), brass: () => M({ roughness: 0.30, metalness: 0.85, envMapIntensity: 1.5 }), clay: () => M({ roughness: 0.80, envMapIntensity: 0.6 }), wet: () => M({ roughness: 0.28, envMapIntensity: 1.1, side: THREE.DoubleSide }),
  }; const m = make[kind](); stuffs.set(kind, m); return m;
}
/** The foot bed of a chappal: rows of small soft dimples. */
let bed = null; const dimples = () => { const N = 256, n = 15, d = new Uint8Array(N * N * 4); for (let j = 0, o = 0; j < N; j += 1) for (let i = 0; i < N; i += 1, o += 4) { const y = (j + 0.5) / N * n, row = Math.floor(y), x = (i + 0.5) / N * n + (row % 2) * 0.5, r = Math.hypot(x - Math.floor(x) - 0.5, y - row - 0.5), k = smooth((0.40 - r) / 0.18); d[o] = 255 - 58 * k; d[o + 1] = 255 - 38 * k; d[o + 2] = 255 - 14 * k; d[o + 3] = 255; } bed = dots(d, N, N, { repeat: true, colour: true }); return bed; };
export const stuffsGo = () => { bed?.dispose(); bed = null; for (const m of stuffs.values()) m.dispose(); stuffs.clear(); };
export const mesh = (heap, kind, { casts = true } = {}) => solid(new THREE.Mesh(righted(heap.done()), typeof kind === 'string' ? stuff(kind) : kind), casts);
void clamp01; void mix; void smooth;
