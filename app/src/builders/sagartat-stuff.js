/**
 * What every part of "Counting back to zero" (sagartat.js) shares: small sums, THE MORNING in every material (one set of numbers, `U`, written once
 * a picture), the sky as a sum of the direction one looks in (the sea and the wet sand mirror the same one), soft shadows, and a heap for nets.
 *
 * Everything is told in the numbers of the set; the set is SIZE times as large as its numbers. Registers nothing.
 */
export const TAU = Math.PI * 2, SIZE = 1.2, EYE = [0, 1.12, 0];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, up = 0.3, down = up) => after(t, from, up) * (1 - after(t, to - down, down));
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
export const quiet = (m, takes = false, casts = false) => { m.userData.castShadow = casts; m.userData.receiveShadow = takes; m.castShadow = casts; m.receiveShadow = takes; return m; };
export const solid = (m, casts = true) => quiet(m, true, casts);
export const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** Soft noise, 0 to 1. */
export const lumps = (x, y, own = 1) => { const f = (k) => k * k * (3 - 2 * k), q = (a, b) => { const v = Math.sin((a * 1.13 + b * 57.7) * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y), u = f(x - i), v = f(y - j); return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
export const clouds = (x, y, own = 1, n = 4) => { let s = 0, a = 0.5, all = 0; for (let i = 0; i < n; i += 1) { s += a * lumps(x, y, own + i); all += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; } return s / all; };

const pictures = new Map(), PLACE = 'assets/textures/';
export function picture(name, { repeat = false, srgb = true } = {}) {
  const key = `${name}|${repeat}|${srgb}`; if (pictures.has(key)) return pictures.get(key);
  const map = new THREE.TextureLoader().load(PLACE + name, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error(`[sagartat] no picture ${name}`); });
  map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 8; pictures.set(key, map); return map;
}
export const allHere = () => [...pictures.values()].every((m) => m.userData.ready);
export const letPicturesGo = () => { for (const m of pictures.values()) m.dispose(); pictures.clear(); };
/** A picture out of numbers: `fn(u, v)`, 0 to 1 each, gives [r, g, b, a]. Never a canvas gradient (Safari draws specks into those). */
export function numbers(W, H, fn, { srgb = false, repeat = false } = {}) {
  const d = new Uint8Array(W * H * 4); for (let j = 0, o = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, o += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) d[o + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

const n = (value) => ({ value });
/** `day`: 0 before the sun, 0.5 its first rim over the sea, 1 clear morning. `fire`: where the flame of the rocket is (in the room) and how strong. */
export const U = { setAt: n(V()), setSize: n(SIZE), beat: n(0), wind: n(0.4), day: n(0), sunTo: n(V(0.66, 0.03, -0.75)), fire: n(new THREE.Vector4(0, 0, 0, 0)), skyBright: n(1) };
/** The sun rises over the sea, on the right, beyond the rocket. */
export const SUN_AZ = 41 * Math.PI / 180;
export const sunAt = (day) => { const e = mix(-0.07, 0.30, day), c = Math.cos(e); return V(Math.sin(SUN_AZ) * c, Math.sin(e), -Math.cos(SUN_AZ) * c); };

/** The sky, calm: deep blue above, a broad band of rose and gold over the sea where the sun will come. `d` a direction of length one. */
export const SKY = `
uniform float day; uniform vec3 sunTo; uniform float skyBright;
vec3 skyAt(vec3 d) {
  float up = max(d.y, 0.0), side = dot(normalize(d.xz + 1e-5), normalize(sunTo.xz)), near = 0.5 + 0.5 * side, s = max(dot(d, sunTo), 0.0), m = smoothstep(0.45, 1.0, day);
  vec3 top = mix(vec3(0.018, 0.050, 0.150), vec3(0.090, 0.270, 0.600), m), mid = mix(vec3(0.075, 0.135, 0.290), vec3(0.270, 0.500, 0.760), m), rose = mix(vec3(0.340, 0.200, 0.255), vec3(0.420, 0.560, 0.680), m), gold = mix(vec3(0.740, 0.300, 0.080), vec3(0.780, 0.540, 0.260), m);
  vec3 low = mix(rose, gold, pow(near, 3.0)); float a = exp(-up * mix(9.0, 7.0, m)), b = exp(-up * 2.6);
  vec3 c = mix(top, mid, b); c = mix(c, low, a * mix(0.55, 1.0, near));
  float on = smoothstep(0.10, 0.55, day); c += vec3(0.9, 0.40, 0.09) * (0.30 * pow(s, 9.0) + 0.55 * pow(s, 70.0)) * on * mix(1.0, 0.55, m); return c * skyBright; }`;
export const SKIES = ['day', 'sunTo', 'skyBright'];
export const share = (s, names) => { for (const k of names) s.uniforms[k] = U[k]; };

/** Shadows with a soft edge: twelve looks into the shadow picture on a small turning disc, in place of the renderer's own sum. */
let softly = null;
export const soften = (s) => {
  if (!softly) { const old = THREE.ShaderChunk.shadowmap_pars_fragment, list = /float getShadow\(([^)]*)\)/.exec(old)?.[1]; softly = list ? old.replace('float getShadow(', `float getShadow(${list}) {
    vec3 c_ = shadowCoord.xyz / shadowCoord.w; c_.z += shadowBias - 0.0006; if (c_.x < 0.0 || c_.x > 1.0 || c_.y < 0.0 || c_.y > 1.0 || c_.z > 1.0) return 1.0;
    float a_ = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum_ = 0.0; vec2 one_ = 5.0 / shadowMapSize;
    for (int i = 0; i < 12; i++) { float r_ = sqrt((float(i) + 0.5) / 12.0), t_ = a_ + float(i) * 2.3999632; sum_ += texture2DCompare(shadowMap, c_.xy + one_ * r_ * vec2(cos(t_), sin(t_)), c_.z); } return sum_ / 12.0; }
  float hardShadow(`) : old; }
  s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', softly);
};
/** Any material becomes one of this place: soft shadows, no fog; `more(s)` may change its program further. `far`: it lies in the air of the morning. */
export function placed(m, key, { more = null, far = 0 } = {}) {
  const own = m.onBeforeCompile?.bind(m); m.fog = false; m.onBeforeCompile = (s, r) => {
    own?.(s, r); more?.(s); soften(s); if (!far) return; share(s, [...SKIES]);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFar_;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 w_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n w_ = instanceMatrix * w_;\n#endif\n vFar_ = (modelMatrix * w_).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFar_; ${SKY}`).replace('#include <opaque_fragment>', `{ vec3 e_ = vFar_ - cameraPosition; float l_ = length(e_); outgoingLight = mix(outgoingLight, skyAt(normalize(vec3(e_.x, 0.02 * l_, e_.z))) * 0.92, 1.0 - exp(-l_ * ${far.toFixed(4)})); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => `sagartat|${key}`; return m;
}
/** For the bodies of the children, whose materials have programs of their own. */
export const joined = (m, key) => placed(m, key);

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
  ball([x, y, z], [a, b, c], hue, n_ = 12, m = 8) { const at = (u, v) => { const p = v * Math.PI, q = u * TAU; return [x + a * Math.sin(p) * Math.sin(q), y + b * Math.cos(p), z + c * Math.sin(p) * Math.cos(q)]; }; const o = this.size; for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n_; i += 1) { const p = at(i / n_, j / m), d = V((p[0] - x) / a ** 2, (p[1] - y) / b ** 2, (p[2] - z) / c ** 2).normalize(); this.corner(p, [d.x, d.y, d.z], typeof hue === 'function' ? hue(i / n_, j / m, p) : hue, [i / n_, j / m]); } for (let j = 0; j < m; j += 1) for (let i = 0; i < n_; i += 1) { const k = o + j * (n_ + 1) + i, l = k + n_ + 1; this.I.push(k, l, k + 1, k + 1, l, l + 1); } return this; }
  /** Any geometry, laid by `m`. */
  add(g, m, hue, uv = null) { const q = g.index ? g.toNonIndexed() : g, p = q.getAttribute('position'), n = q.getAttribute('normal'), t = q.getAttribute('uv'), o = this.size; this.under(m, () => { for (let i = 0; i < p.count; i += 1) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; this.corner(a, [n.getX(i), n.getY(i), n.getZ(i)], typeof hue === 'function' ? hue(a, n.getZ(i)) : hue, uv ? uv(a) : t ? [t.getX(i), t.getY(i)] : [0, 0]); this.I.push(o + i); } }); return this; }
  done() { return shape(this.P, this.N, this.I, { color: [this.C, 3], uv: [this.T, 2] }); }
}
export const at4 = (p = [0, 0, 0], e = [0, 0, 0], s = 1) => new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(e[0], e[1], e[2], 'YXZ')), Array.isArray(s) ? V(...s) : V(s, s, s));
