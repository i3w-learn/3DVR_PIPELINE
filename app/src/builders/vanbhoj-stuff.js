/**
 * Small sums that every part of "Describing words" uses (vanbhoj.js): soft steps, tracks of values over the seconds of a step, pictures as numbers, files of
 * our own numbers, and what all of its own materials share (`U`: the clock, the wind, where the sun stands).
 *
 * Registers nothing.
 */
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); }, ramp = (a, b, x) => smooth((x - a) / (b - a));
export const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, up = 0.3, down = up) => after(t, from, up) * (1 - after(t, to - down, down));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Soft wandering between -1 and 1. */
export const drift = (t, own = 0) => 0.5 * Math.sin(t * 0.83 + own * 1.7) + 0.31 * Math.sin(t * 1.37 + own * 4.1) + 0.19 * Math.sin(t * 2.31 + own * 2.3);
/** Numbers, lists or records of numbers between `a` and `b`; what only one of them has is mixed with nothing. */
export function blend(a, b, k) {
  if (typeof b === 'number' || typeof a === 'number') return mix(a ?? 0, b ?? 0, k); if (Array.isArray(b)) return b.map((v, i) => (Array.isArray(a) ? blend(a[i], v, k) : v)); if (Array.isArray(a)) return k < 1 ? a : b;
  if ((b && typeof b === 'object') || (a && typeof a === 'object')) { const out = {}; for (const n of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) out[n] = blend(a?.[n], b?.[n], k); return out; } return k < 0.5 ? a ?? b : b ?? a;
}
/** A value over time: `keys` are [second, value]; it goes softly from one to the next. A value may be a list or a record. */
export function track(t, keys) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); } return keys.at(-1)[1]; }
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };

/** Soft spots of light or dark (`sprites` of finish-kit.js), told in lists: `add([x, y, z], [wide, high], [red, green, blue, how strong])`. */
export const spots = (s) => { const { add } = s, c = new THREE.Color(); s.add = ([x, y, z], [w, h], [r, g, b, k]) => add(x, y, z, w, h, c.setRGB(r, g, b), k); return s; };

export const U = { beat: { value: 0 }, wind: { value: 1 }, folk: { value: 1.05 } };
/** Light that is only for people: however the sun stands, a cheek or an eye that is darker than `folk` asks is lifted to it by warm light from the child's side, softly shaded, so that eyes and smile are read and skin has one colour all day. Needs `own`, the light so far (`fall`), the normal and how open the place is. */
export const FOLK = (own, fall, normal, open) => `{ const vec3 W = vec3(0.3, 0.55, 0.15); float got = dot(${fall}, W) / max(dot(${own}, W), 0.002), side = dot(${normal}, normalize(vec3(-0.45, 0.3, 0.84))), want = folk * (0.5 + 0.5 * clamp(side * 0.75 + 0.25, 0.0, 1.0)) * mix(0.4, 1.0, clamp(${open}, 0.0, 1.0)); outgoingLight += ${own} * vec3(1.06, 0.99, 0.86) * max(0.0, want - got); }`;

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
/** A colour as it is written on a screen, for `numbers` with `srgb`. */
export const hex = (h) => { const n = Number.parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const loader = new THREE.TextureLoader();
/** One picture file; `ready` in its userData once it is there. */
export function picture(file, { raw = false, repeat = false } = {}) { const map = loader.load(`assets/textures/${file}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; }); map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; return map; }
const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array }, files = new Map();
/** A file of our own numbers (written by tools/build/vanbhoj-make.js): a heading and lists. Read once. */
export const lists = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; })); return files.get(name); };
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[vanbhoj] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };

/* ---- for the skins of the animals (from the fair of the race) ---- */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function dots(data, W, H, { srgb = false, repeat = false, mips = true } = {}) {
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
/** A geometry from lists of numbers. */
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); if (!N) g.computeVertexNormals(); return g;
}
/** For edges that are thinned by alpha to coverage: the colour is simply set, but the picture itself stays opaque, or the page would shine through every hair. */
export const COVER = () => ({ alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
let softly = null; export const soften = (s) => { if (!softly) { const old = THREE.ShaderChunk.shadowmap_pars_fragment, list = /float getShadow\(([^)]*)\)/.exec(old)?.[1]; softly = list ? old.replace('float getShadow(', `float getShadow(${list}) {
    vec3 c_ = shadowCoord.xyz / shadowCoord.w; c_.z += shadowBias - 0.0006; if (c_.x < 0.0 || c_.x > 1.0 || c_.y < 0.0 || c_.y > 1.0 || c_.z > 1.0) return 1.0;
    float a_ = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), sum_ = 0.0; vec2 one_ = 6.5 / shadowMapSize;
    for (int i = 0; i < 12; i++) { float r_ = sqrt((float(i) + 0.5) / 12.0), t_ = a_ + float(i) * 2.3999632; sum_ += texture2DCompare(shadowMap, c_.xy + one_ * r_ * vec2(cos(t_), sin(t_)), c_.z); } return sum_ / 12.0; }
  float hardShadow(`) : old; } s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', softly); };
