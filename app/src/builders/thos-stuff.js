/**
 * Small sums that every part of "3D shapes" uses (thos.js): soft steps, values over the
 * seconds of a step, pictures made of numbers, nets, and the light of the first morning sun that its own materials share.
 *
 * Registers nothing.
 */
export const TAU = Math.PI * 2;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Up within `rise`, there until `till`, and away within `fall`. */
export const hold = (t, rise, till, fall) => smooth(clamp01(t / rise)) * (1 - smooth(clamp01((t - till) / fall)));
/** A swing that dies away: begins at once, `fast` turns a second. */
export const swing = (t, fast, die) => (t <= 0 ? 0 : Math.sin(t * fast * TAU) * Math.exp(-t * die) * (1 - smooth((t - 3.4) / 0.8)));
/** Numbers, lists or records of numbers between `a` and `b`. */
export function blend(a, b, k) {
  if (typeof b === 'number') return typeof a === 'number' ? a + (b - a) * k : b;
  if (Array.isArray(b)) return b.map((v, i) => blend(a?.[i], v, k));
  if (b && typeof b === 'object') return Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)]));
  return b;
}
/** A value over time: `keys` are [second, value] in turn (a value may be a list or a record); it goes softly from one to the next. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); }
  return keys.at(-1)[1];
}
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
export const solid = (mesh, casts = true) => quiet(mesh, true, casts);
/** A picture made of numbers (Safari draws specks into soft pictures from a canvas). */
export function dots(data, W, H, { srgb = false, repeat = false, mips = true } = {}) {
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const pictures = new Map();
/** A picture from app/assets/textures. */
export function picture(name, { repeat = false, srgb = true } = {}) {
  const key = `${name}|${repeat}|${srgb}`; if (pictures.has(key)) return pictures.get(key); const map = new THREE.TextureLoader().load(`assets/textures/${name}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error(`[thos] no picture ${name}`); });
  map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 8; pictures.set(key, map); return map;
}
export const allHere = () => [...pictures.values()].every((m) => m.userData.ready);
export const letPicturesGo = () => { for (const m of pictures.values()) m.dispose(); pictures.clear(); };
/** A geometry from lists of numbers. */
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); if (!N) g.computeVertexNormals(); return g;
}
export const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/** What all materials of the house know: where the set lies in the room and how large it is, the time, the wind. */
export const U = { setAt: { value: V() }, setSize: { value: 1 }, beat: { value: 0 }, wind: { value: 0.5 }, hour: { value: 0 } };
/** The air of the day: clear deep blue above, warm and low towards the sun on the right. `hour`: 0 the morning, 1 the golden evening. `d`: which way one looks. */
export const AIR = `
uniform float hour;
vec3 airAt(vec3 d) { float up = max(d.y, 0.0), sun = max(0.0, dot(normalize(d), normalize(vec3(0.86, 0.16, -0.48)))); vec3 low = mix(mix(vec3(0.74, 0.76, 0.68), vec3(0.96, 0.72, 0.42), pow(sun, 2.0)), mix(vec3(0.86, 0.56, 0.36), vec3(1.05, 0.58, 0.22), pow(sun, 2.0)), hour), high = mix(vec3(0.085, 0.300, 0.620), vec3(0.120, 0.210, 0.450), hour); vec3 c = mix(low, mix(mix(vec3(0.42, 0.62, 0.76), vec3(0.62, 0.48, 0.46), hour), high, smoothstep(0.17, 0.78, up)), smoothstep(-0.02, 0.27, up)); return c + vec3(0.30, 0.17, 0.05) * pow(sun, 14.0); }`;
/**
 * Shadows with a soft edge, as a low sun through morning air throws them: twelve looks into the shadow picture on a small turning disc, in place of
 * the hard sum of the renderer. Goes into any material's shader.
 */
/** People only: a soft light from before them and a pale warm bounce from the floor, so that no face is ever dark in the shade of its own hair. `albedo`: what the light falls on. */
export const KIND = { value: 1 };
export const kindly = (albedo, deep = '1.0', much = 1) => `{ vec3 n_ = normalize(normal), f_ = normalize((viewMatrix * vec4(0.22, 0.30, 1.0, 0.0)).xyz), d_ = normalize((viewMatrix * vec4(0.0, -1.0, 0.45, 0.0)).xyz); float a_ = 0.5 + 0.5 * dot(n_, f_), b_ = max(0.0, 0.35 + 0.65 * dot(n_, d_)); reflectedLight.indirectDiffuse += ${albedo} * (${deep}) * ${much.toFixed(2)} * kind_ * (vec3(1.0, 0.86, 0.70) * 0.50 * a_ * a_ + vec3(1.0, 0.74, 0.52) * 0.20 * b_); }`;
/** White cloth in the sun stays cloth: nothing is brighter than about 232 of 255. */
export const softWhite = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
  { float l_ = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), h_ = max(0.0, l_ - 0.80); gl_FragColor.rgb *= (l_ - h_ + 0.11 * (1.0 - exp(-h_ / 0.11))) / max(l_, 0.001); }`); };
/** For edges that are thinned by alpha to coverage: the colour is simply set, but the picture itself stays opaque, or the page would shine through every hair. */
export const COVER = () => ({ alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
let softly = null; export const soften = (s) => { if (!softly) { const old = THREE.ShaderChunk.shadowmap_pars_fragment, list = /float getShadow\(([^)]*)\)/.exec(old)?.[1]; softly = list ? old.replace('float getShadow(', `float getShadow(${list}) {
    vec3 c_ = shadowCoord.xyz / shadowCoord.w; c_.z += shadowBias - 0.0006; if (c_.x < 0.0 || c_.x > 1.0 || c_.y < 0.0 || c_.y > 1.0 || c_.z > 1.0) return 1.0;
    float a_ = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum_ = 0.0; vec2 one_ = 6.5 / shadowMapSize;
    for (int i = 0; i < 12; i++) { float r_ = sqrt((float(i) + 0.5) / 12.0), t_ = a_ + float(i) * 2.3999632; sum_ += texture2DCompare(shadowMap, c_.xy + one_ * r_ * vec2(cos(t_), sin(t_)), c_.z); } return sum_ / 12.0; }
  float hardShadow(`) : old; } s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', softly); };
/** What stands further off lies in the morning mist; `more`: further changes to the shader. */
export function misty(m, key, { from = 3.4, thick = 0.030, more = null } = {}) {
  m.onBeforeCompile = (s) => { softWhite(s);
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 setAt; uniform float setSize; uniform float beat; uniform float wind; varying vec3 vSet; varying vec3 vEyeSet;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 at_ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  at_ = instanceMatrix * at_;\n#endif\n  vSet = ((modelMatrix * at_).xyz - setAt) / setSize; vEyeSet = (cameraPosition - setAt) / setSize; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float beat; varying vec3 vSet; varying vec3 vEyeSet; ${AIR}`)
      .replace('#include <opaque_fragment>', `{ vec3 far_ = vSet - vEyeSet; float d_ = length(far_), k_ = 1.0 - exp(-max(0.0, d_ - ${from.toFixed(2)}) * ${thick.toFixed(4)} * (1.25 - 0.35 * smoothstep(0.2, 2.6, vSet.y))); vec3 a_ = airAt(vec3(far_.x, max(0.02 * d_, far_.y), far_.z) / d_); outgoingLight = mix(outgoingLight, a_ * 0.92, clamp(k_, 0.0, 0.94)); }\n#include <opaque_fragment>`);
    more?.(s); soften(s);
  }; m.customProgramCacheKey = () => `thos-place-${key}`; return m;
}
/** Collects pieces into one net: places, directions, colours, and where a picture lies on them. */
export class Heap {
  P = []; N = []; C = []; T = []; I = [];
  get size() { return this.P.length / 3; }
  /** A sheet of (n + 1) x (m + 1) corners: `at(u, v)` gives a place; `hue(u, v, p)` its colour; `uv(u, v, p)`. */
  sheet(n, m, at, hue, uv = (u, v) => [u, v], flip = false) {
    const o = this.size, E = 1e-3, p = [], q = V(), a = V(), b = V(); for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n; i += 1) { const u = i / n, v = j / m, c = at(u, v); p.push(c); const u0 = at(Math.max(0, u - E), v), u1 = at(Math.min(1, u + E), v), v0 = at(u, Math.max(0, v - E)), v1 = at(u, Math.min(1, v + E)); a.set(u1[0] - u0[0], u1[1] - u0[1], u1[2] - u0[2]); b.set(v1[0] - v0[0], v1[1] - v0[1], v1[2] - v0[2]); q.crossVectors(a, b).normalize(); if (flip) q.negate(); if (!(q.lengthSq() > 0.5)) q.set(0, 1, 0); this.P.push(...c); this.N.push(q.x, q.y, q.z); this.C.push(...(typeof hue === 'function' ? hue(u, v, c) : hue)); this.T.push(...uv(u, v, c)); }
    for (let j = 0; j < m; j += 1) for (let i = 0; i < n; i += 1) { const k = o + j * (n + 1) + i, l = k + n + 1; if (flip) this.I.push(k, l, k + 1, k + 1, l, l + 1); else this.I.push(k, k + 1, l, k + 1, l + 1, l); } return this;
  }
  /** A round thing along a line of [x, y, z, radius]: a post, a bough. */
  tube(line, sides, hue, long = 1) { const way = line.map((p, i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)]; return V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); }), flat = way.some((w) => Math.abs(w.x) > 0.9), S = way.map((w) => V(flat ? 0 : 1, 0, flat ? 1 : 0).cross(w).normalize()), R = way.map((w, i) => V().crossVectors(w, S[i])), o = this.size; let run = 0; line.forEach((p, i) => { if (i) run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1], p[2] - line[i - 1][2]); for (let j = 0; j <= sides; j += 1) { const a = (j / sides) * TAU, c = Math.cos(a), s = Math.sin(a), n = [0, 1, 2].map((k) => S[i].getComponent(k) * c + R[i].getComponent(k) * s); this.P.push(p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3]); this.N.push(...n); this.C.push(...(typeof hue === 'function' ? hue(j / sides, i / (line.length - 1), p) : hue)); this.T.push((j / sides) * 1, run * long); } }); for (let i = 0; i < line.length - 1; i += 1) for (let j = 0; j < sides; j += 1) { const k = o + i * (sides + 1) + j, l = k + sides + 1; this.I.push(k, k + 1, l, k + 1, l + 1, l); } return this; }
  /** A flat piece with straight corners [x, y, z] each, all with one direction. */
  flat(corners, n, hue, uv = null) { const o = this.size; corners.forEach((p, i) => { this.P.push(...p); this.N.push(...n); this.C.push(...hue); this.T.push(...(uv ? uv[i] : [p[0], p[1]])); }); for (let i = 1; i < corners.length - 1; i += 1) this.I.push(o, o + i, o + i + 1); return this; }
  done() { return shape(this.P, this.N, this.I, { color: [this.C, 3], uv: [this.T, 2] }); }
}

let noise = null;
/** Soft spots of three sizes, as numbers; the picture repeats. */
export function spotted(N = 128) {
  if (noise) return noise; const d = new Uint8Array(N * N * 4), at = (n, own) => (x, y) => { const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y), u = smooth(X - i), v = smooth(Y - j), q = (a, b) => some(((a % n) + n) % n * 57 + ((b % n) + n) % n, own); return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v); }, A = at(4, 1), B = at(8, 2), C = at(16, 3), D = at(32, 4);
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = i / N, y = j / N, k = (j * N + i) * 4; d[k] = 255 * (0.55 * A(x, y) + 0.3 * B(x, y) + 0.15 * C(x, y)); d[k + 1] = 255 * (0.6 * B(x, y) + 0.4 * C(x, y)); d[k + 2] = 255 * (0.5 * C(x, y) + 0.5 * D(x, y)); d[k + 3] = 255; } noise = dots(d, N, N, { repeat: true }); return noise;
}
export const letSpotsGo = () => { noise?.dispose(); noise = null; };
