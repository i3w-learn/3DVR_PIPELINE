/**
 * What the place of "This and that" (kinara.js) is made with: a heap that gathers pieces into one net, soft noise, THE MORNING in every material (`S`, one set of numbers), the
 * sky as a sum of the direction one looks in (sea and wet sand mirror the same one), how high the shore lies, and how the waves come in. (dher: heap.) Registers nothing.
 */
import { SUN, TAU, clamp01, mix, numbers, picture, quiet, shady, smooth, some } from './kinara-stuff.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), dim = (c, k) => c.map((v) => v * k);
/** Soft noise, 0 to 1; and four of them on top of each other. */
export const lumps = (x, y, own = 1) => { const f = (k) => k * k * (3 - 2 * k), q = (a, b) => { const v = Math.sin((a * 1.13 + b * 57.7) * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
export const clouds = (x, y, own = 1, n = 4) => { let s = 0, a = 0.5, all = 0; for (let i = 0; i < n; i += 1) { s += a * lumps(x, y, own + i); all += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; } return s / all; };

const n = (value) => ({ value });
/** The clock, the sun, and for each thing that is taught how far it is lit up (0 to 1). */
export const S = { beat: n(0), sunTo: n(SUN.clone()), setAt: n(V()), gBoat: n(0), gCrab: n(0), gShells: n(0), gSail: n(0), gLight: n(0), gShips: n(0), gRock: n(0), surge: n(0), spark: n(0) };
/** What lights up near us; the rest is far out. */
const NEAR = ['gBoat', 'gCrab', 'gShells', 'gRock'];

/* ------------------------------------------------ the shore, in the numbers of the set: +z is land */
/** The level of the sea; `ground`: how high the sand lies; the same sum stands in GLSL below. */
export const SEA = -0.112;
const slope = (z) => { const d = Math.max(0, -z - 2.4); return -Math.min(1.6, 0.022 * d + 0.004 * d * d); };
export const ground = (x, z) => slope(z) + (z > -2 ? (0.030 * (lumps(x * 0.9, z * 0.9, 4) - 0.5)) * smooth((z + 2) / 1.5) : 0) + 1.5 * smooth((z - 4.5) / 8) * (0.55 + 0.6 * lumps(x * 0.22, z * 0.22, 7)) - 1.1 * smooth((z - 13) / 8) * (0.55 + 0.6 * lumps(x * 0.22, z * 0.22, 7));
/** One wave comes in every WAVE seconds. */
export const WAVE = 5.6;
export const SHORE = `
uniform float surge; /* how far a touched wave comes */
uniform float beat; const float SEA = ${SEA.toFixed(3)}, WAVE = ${WAVE.toFixed(2)};
float slopeAt(float z) { float d = max(0.0, -z - 2.4); return -min(1.6, 0.022 * d + 0.004 * d * d); }
float hs(float k) { return fract(sin(k * 91.17 + 3.1) * 4375.85); }
/* how far the thin water runs up the sand: x: its edge now, y: the farthest edge of this wave, z: 0 to 1 through the wave */
vec3 edgeAt(float x) { float k = floor(beat / WAVE), f = fract(beat / WAVE), top = mix(-3.95, -3.30, hs(k)) + 0.16 * sin(x * 0.9 + k * 2.1) + 0.09 * sin(x * 2.3 + k) + 0.035 * sin(x * 5.9 + k * 4.0), low = -6.2, q = clamp(f / 0.34, 0.0, 1.0), b = clamp((f - 0.40) / 0.60, 0.0, 1.0); return vec3(mix(mix(low, top, 1.0 - pow(1.0 - q, 2.1)), -5.85, pow(b, 1.55)) + 0.34 * surge, top, f); }
/* the wave that is still out: x: where its back is, y: how high */
vec2 rollAt(float x) { float f = fract(beat / WAVE), k = floor(beat / WAVE) + 1.0, z = mix(-17.0, -6.4, pow(f, 0.92)) + 0.35 * sin(x * 0.23 + k) + 0.12 * sin(x * 0.7 + k * 3.0); return vec2(z, 0.30 * smoothstep(0.05, 0.62, f) * (1.0 - 0.75 * smoothstep(0.84, 1.0, f)) * (0.82 + 0.25 * sin(x * 0.31 + k * 1.7)) * (1.0 + 0.9 * surge)); }`;
/** The sky of a clear early morning: blue above, a broad band of rose and gold over the sea, most of it where the sun is. */
export const SKY = `
uniform vec3 sunTo;
vec3 skyAt(vec3 d) { float up = max(d.y, 0.0), near = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(sunTo.xz)), s = max(dot(d, sunTo), 0.0);
  vec3 top = vec3(0.040, 0.170, 0.440), mid = vec3(0.120, 0.330, 0.600), low = mix(vec3(0.680, 0.470, 0.300), vec3(1.000, 0.540, 0.170), near * near);
  vec3 c = mix(top, mid, exp(-up * 2.7)); c = mix(c, low, exp(-up * 6.5) * mix(0.72, 1.0, near)); return c + vec3(0.80, 0.36, 0.08) * (0.16 * pow(s, 8.0) + 0.40 * pow(s, 60.0)); }`;
export const share = (s, names) => { for (const k of names) s.uniforms[k] = S[k]; };
/** Any material becomes one of this place: no fog of the app, but the air of the morning (`far`: how thick, a metre); `more(s)` may change its program further. */
export function placed(m, key, { more = null, far = 0, glow = null } = {}) {
  m.fog = false; m.onBeforeCompile = (s) => {
    more?.(s); if (glow) share(s, [glow]); if (far) share(s, ['sunTo']); if (!far && !glow) return;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFar_;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w_ = instanceMatrix * w_;\n#endif\n vFar_ = (modelMatrix * w_).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFar_; ${glow ? `uniform float ${glow};` : ''} ${far ? SKY : ''}`).replace('#include <opaque_fragment>', `{ vec3 e_ = vFar_ - cameraPosition; float l_ = length(e_); ${far ? `outgoingLight = mix(outgoingLight, skyAt(normalize(vec3(e_.x, 0.03 * l_, e_.z))) * 0.90, 1.0 - exp(-l_ * ${far.toFixed(5)}));` : ''} ${glow ? `{ float r_ = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.0); vec3 g_ = vec3(1.0, 0.72, 0.26); outgoingLight = mix(outgoingLight, outgoingLight * ${NEAR.includes(glow) ? '1.16' : '1.22'} + g_ * (${glow === 'gBoat' ? '0.02 + 0.16 * r_' : NEAR.includes(glow) ? '0.03 + 0.30 * r_' : '0.05 + 0.62 * r_'}), ${glow}); }` : ''} }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `kinara|${key}`; return m;
}
/** The plain stuff of painted and natural things: colours at the corners, a grain of wood or stone out of numbers. */
export function painted(key, { rough = 0.7, grain = 0, far = 0, glow = null, two = false, env = 0.6, more = null } = {}) {
  return placed(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, envMapIntensity: env, side: two ? THREE.DoubleSide : THREE.FrontSide }), key, { far, glow, more: (s) => { more?.(s); if (!grain) return; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGr = uv;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vGr; float g1_(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float g2_(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(g1_(i), g1_(i + vec2(1, 0)), f.x), mix(g1_(i + vec2(0, 1)), g1_(i + 1.0), f.x), f.y); }`).replace('#include <color_fragment>', `#include <color_fragment>\n{ vec2 q_ = vGr; float a_ = g2_(q_ * vec2(3.0, 60.0)), b_ = g2_(q_ * vec2(9.0, 170.0)), c_ = g2_(q_ * vec2(2.2, 7.0)), w_ = clamp(1.4 - fwidth(q_.y) * 90.0, 0.0, 1.0); diffuseColor.rgb *= 1.0 + ${grain.toFixed(2)} * ((a_ - 0.5) * 0.55 + (b_ - 0.5) * 0.35 * w_ + (c_ - 0.5) * 0.5); }`); } });
}

/** A geometry from lists of numbers. */
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(I); if (!N) g.computeVertexNormals(); return g;
}
/** Collects pieces into one net: places, directions, colours, and where a picture lies on them. */
export class Heap {
  P = []; N = []; C = []; T = []; I = []; M = null;
  get size() { return this.P.length / 3; }
  /** Everything put in while `fn` runs is moved by `m` first. */
  under(m, fn) { const was = this.M; this.M = was ? was.clone().multiply(m) : m; fn(this); this.M = was; return this; }
  corner(p, n_, c, t) { const a = V(...p), b = V(...n_); if (this.M) { a.applyMatrix4(this.M); b.transformDirection(this.M); } this.P.push(a.x, a.y, a.z); this.N.push(b.x, b.y, b.z); this.C.push(...c); this.T.push(...t); }
  /** A sheet of (n + 1) x (m + 1) corners: `at(u, v)` gives a place; `hue(u, v, p)` its colour; `uv(u, v, p)`. */
  sheet(n_, m, at, hue, uv = (u, v) => [u, v], flip = false) {
    const o = this.size, E = 1e-3, q = V(), a = V(), b = V();
    for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n_; i += 1) { const u = i / n_, v = j / m, c = at(u, v), u0 = at(Math.max(0, u - E), v), u1 = at(Math.min(1, u + E), v), v0 = at(u, Math.max(0, v - E)), v1 = at(u, Math.min(1, v + E)); a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]); q.crossVectors(a, b).normalize(); if (flip) q.negate(); if (!(q.lengthSq() > 0.5)) q.set(0, 1, 0); this.corner(c, [q.x, q.y, q.z], typeof hue === 'function' ? hue(u, v, c) : hue, uv(u, v, c)); }
    for (let j = 0; j < m; j += 1) for (let i = 0; i < n_; i += 1) { const k = o + j * (n_ + 1) + i, l = k + n_ + 1; if (flip) this.I.push(k, l, k + 1, k + 1, l, l + 1); else this.I.push(k, k + 1, l, k + 1, l + 1, l); } return this;
  }
  /** A round body about the upright: `rows` of [height, radius]; `more(a, v)` widens it. */
  turned(rows, across, hue, { uv = (u, v) => [u, v], from = 0, to = TAU } = {}) {
    const o = this.size, L = rows.length; let run = 0; const long = rows.map((r, i) => { if (i) run += Math.hypot(r[0] - rows[i - 1][0], r[1] - rows[i - 1][1]); return run; });
    rows.forEach(([y, r], i) => { const p = rows[Math.max(0, i - 1)], q = rows[Math.min(L - 1, i + 1)], dy = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dy, dr) || 1; for (let j = 0; j <= across; j += 1) { const a = mix(from, to, j / across), s = Math.sin(a), c = Math.cos(a); this.corner([s * r, y, c * r], [s * dy / l, -dr / l, c * dy / l], typeof hue === 'function' ? hue(j / across, long[i] / run, [s * r, y, c * r]) : hue, uv(j / across, long[i] / run)); } });
    for (let i = 0; i < L - 1; i += 1) for (let j = 0; j < across; j += 1) { const k = o + i * (across + 1) + j, l = k + across + 1; this.I.push(k, k + 1, l, k + 1, l + 1, l); } return this;
  }
  /** A round thing along a line of [x, y, z, radius]. */
  tube(line, sides, hue, long = 1) {
    const way = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; return V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); }), o = this.size, S = []; let last = Math.abs(way[0].y) > 0.8 ? V(1, 0, 0) : V(0, 1, 0); for (const w of way) { const s = V().crossVectors(last, w).normalize(); S.push(s); last = V().crossVectors(w, s); } let run = 0;
    line.forEach((p, i) => { if (i) run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1], p[2] - line[i - 1][2]); const R = V().crossVectors(way[i], S[i]); for (let j = 0; j <= sides; j += 1) { const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), q = [0, 1, 2].map((k) => S[i].getComponent(k) * c + R.getComponent(k) * s); this.corner([p[0] + q[0] * p[3], p[1] + q[1] * p[3], p[2] + q[2] * p[3]], q, typeof hue === 'function' ? hue(j / sides, i / (line.length - 1), p) : hue, [j / sides, run * long]); } });
    for (let i = 0; i < line.length - 1; i += 1) for (let j = 0; j < sides; j += 1) { const k = o + i * (sides + 1) + j, l = k + sides + 1; this.I.push(k, k + 1, l, k + 1, l + 1, l); } return this;
  }
  /** A box with broken edges, its middle at `at`; the long way of the picture lies along `grain` (0 x, 1 y, 2 z). */
  block([x, y, z], [w, h, d], hue, { grain = 0, r = 0.008, tile = 1, own = 0 } = {}) {
    const H = [w / 2, h / 2, d / 2], C = [x, y, z], tone = (p) => (typeof hue === 'function' ? hue(p) : hue);
    for (let a = 0; a < 3; a += 1) for (const s of [1, -1]) { const b = (a + 1) % 3, c = (a + 2) % 3, o = this.size, L = [-1, -1, 1, 1].map((k, i) => k * (H[b] - (i === 0 || i === 3 ? 0 : r))), K = [-1, -1, 1, 1].map((k, i) => k * (H[c] - (i === 0 || i === 3 ? 0 : r)));
      for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4; i += 1) { const e = (i === 0 || i === 3) || (j === 0 || j === 3), p = [0, 0, 0], m = [0, 0, 0]; p[a] = s * (H[a] - (e ? r : 0)); p[b] = L[i]; p[c] = K[j]; m[a] = s; if (i === 0) m[b] = -0.8; if (i === 3) m[b] = 0.8; if (j === 0) m[c] = -0.8; if (j === 3) m[c] = 0.8; const l = Math.hypot(...m), g = p[grain], q = grain === b ? p[c] : p[b]; const P = p.map((v, k) => v + C[k]); this.corner(P, m.map((v) => v / l), tone(P), [(grain === a ? p[b] : q) * tile + own * 0.37, (grain === a ? p[c] : g) * tile + own * 0.61]); }
      for (let j = 0; j < 3; j += 1) for (let i = 0; i < 3; i += 1) { const k = o + j * 4 + i; if (s > 0) this.I.push(k, k + 1, k + 4, k + 1, k + 5, k + 4); else this.I.push(k, k + 4, k + 1, k + 1, k + 4, k + 5); } } return this;
  }
  /** A plain box for what is far out: twelve triangles. */
  box([x, y, z], [w, h, d], hue) { const H = [w / 2, h / 2, d / 2], C = [x, y, z]; for (let a = 0; a < 3; a += 1) for (const s of [1, -1]) { const b = (a + 1) % 3, c = (a + 2) % 3, o = this.size, m = [0, 0, 0]; m[a] = s; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[a] = s * H[a]; p[b] = i * H[b]; p[c] = j * H[c]; this.corner(p.map((v, k) => v + C[k]), m, hue, [0, 0]); } if (s > 0) this.I.push(o, o + 1, o + 2, o, o + 2, o + 3); else this.I.push(o, o + 2, o + 1, o, o + 3, o + 2); } return this; }
  ball([x, y, z], [a, b, c], hue, n_ = 12, m = 8) { const at = (u, v) => { const p = v * Math.PI, q = u * TAU; return [x + a * Math.sin(p) * Math.sin(q), y + b * Math.cos(p), z + c * Math.sin(p) * Math.cos(q)]; }; const o = this.size; for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n_; i += 1) { const p = at(i / n_, j / m), d = V((p[0] - x) / a ** 2, (p[1] - y) / b ** 2, (p[2] - z) / c ** 2).normalize(); this.corner(p, [d.x, d.y, d.z], typeof hue === 'function' ? hue(i / n_, j / m, p) : hue, [i / n_, j / m]); } for (let j = 0; j < m; j += 1) for (let i = 0; i < n_; i += 1) { const k = o + j * (n_ + 1) + i, l = k + n_ + 1; this.I.push(k, l, k + 1, k + 1, l, l + 1); } return this; }
  /** Any geometry, laid by `m`. */
  add(g, m, hue, uv = null) { const q = g.index ? g.toNonIndexed() : g, p = q.getAttribute('position'), n = q.getAttribute('normal'), t = q.getAttribute('uv'), o = this.size; this.under(m, () => { for (let i = 0; i < p.count; i += 1) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; this.corner(a, [n.getX(i), n.getY(i), n.getZ(i)], typeof hue === 'function' ? hue(a, n.getZ(i)) : hue, uv ? uv(a) : t ? [t.getX(i), t.getY(i)] : [0, 0]); this.I.push(o + i); } }); return this; }
  done() { return shape(this.P, this.N, this.I, { color: [this.C, 3], uv: [this.T, 2] }); }
}
export const at4 = (p = [0, 0, 0], e = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
export { TAU, clamp01, mix, numbers, picture, quiet, shady, smooth, some };
