/**
 * Small sums that every part of "This and that" uses (kinara.js): soft steps, tracks of values over the seconds of a step, pictures as numbers, files of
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
export const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; mesh.castShadow = false; mesh.receiveShadow = takes; return mesh; };
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };

/** Where the early sun stands: over the sea, on the right, a hand high. */
export const SUN = new THREE.Vector3(Math.sin(0.45) * Math.cos(0.23), Math.sin(0.23), -Math.cos(0.45) * Math.cos(0.23));
export const U = { beat: { value: 0 }, wind: { value: 1 }, breath: { value: 0 }, leafMap: { value: null }, setAt: { value: new THREE.Vector3() }, setSize: { value: 1 }, hour: { value: 0 } };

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
/** A file of our own numbers (written by tools/build/kinara-*.js): a heading and lists. Read once. */
export const lists = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; })); return files.get(name); };
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[kinara] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };
/* ------------------------------------------------- the light through the leaves -- */

let leaves = null;
/** Round spots of sun, as they fall through a crown of leaves: many small ones over a few large; it repeats at its edges. */
const spots = () => numbers(256, 256, (u, v) => { let k = 0, q = 0; for (let i = 0; i < 64; i += 1) { const x = some(i, 1), y = some(i, 2), r = 0.022 + 0.055 * some(i, 3) ** 1.6, a = Math.abs(u - x), b = Math.abs(v - y), d = Math.hypot(Math.min(a, 1 - a), Math.min(b, 1 - b)) / r, w = smooth((1.25 - d) / 0.75); if (i % 2) k = Math.max(k, w * (0.6 + 0.4 * some(i, 4))); else q = Math.max(q, w * (0.6 + 0.4 * some(i, 5))); } return [k, q, 0, 1]; }, { repeat: true });
/** What a material needs so that the sun falls on it through the leaves (`how much`: 0 full sun, 1 only spots). The place is the shadow's own, so nothing else has to be handed on. */
export function dapple(s, how) {
  U.leafMap.value ??= leaves = spots(); s.uniforms.leafMap = U.leafMap; s.uniforms.beat = U.beat; const was = THREE.ShaderChunk.lights_fragment_begin, line = /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/; if (!line.test(was)) console.warn('[kinara] no place for the light through the leaves');
  s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D leafMap;' + (/uniform float beat;/.test(s.fragmentShader) ? '' : '\nuniform float beat;') + `
float through(vec2 at, float much) { vec2 w = 0.012 * vec2(sin(beat * 0.61), cos(beat * 0.47)), z = 0.017 * vec2(cos(beat * 0.39 + 1.0), sin(beat * 0.53)); float a = texture2D(leafMap, at * vec2(1.25, 1.6) + w).r, b = texture2D(leafMap, at * vec2(1.9, 2.3) + z + 0.37).g; return mix(1.0, 0.2 + 1.15 * max(a, 0.8 * b), much); }`], ['#include <lights_fragment_begin>', was.replace(line, `$1 directLight.color *= through(vDirectionalShadowCoord[ i ].xy / vDirectionalShadowCoord[ i ].w, ${how});`)]]);
}
export const letLeavesGo = () => { leaves?.dispose(); leaves = null; U.leafMap.value = null; };

export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** A leap: 0 at both ends, 1 at its top. */
export const arc = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));

/** Lays the triangles of `g` largest first, and says how many numbers of its index hold `share` of its whole face: enough for a shadow or a picture in the water. */
export function largest(g, share) {
  const I = g.index.array, P = g.attributes.position.array, n = I.length / 3, size = new Float32Array(n), turn = Array.from({ length: n }, (_, i) => i); let all = 0;
  for (let i = 0; i < n; i += 1) { const a = I[i * 3] * 3, b = I[i * 3 + 1] * 3, c = I[i * 3 + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2]; size[i] = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u); all += size[i]; }
  turn.sort((a, b) => size[b] - size[a]); const J = new I.constructor(I.length); let sum = 0, count = 0; turn.forEach((t, i) => { J.set([I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], i * 3); if (sum < share * all) { sum += size[t]; count = (i + 1) * 3; } }); g.index.array.set(J); g.index.needsUpdate = true; return count;
}
/** Only the larger faces of `mesh` cast its shadow. */
export function lightly(mesh, share = 0.9) { const count = largest(mesh.geometry, share); mesh.onBeforeShadow = () => mesh.geometry.setDrawRange(0, count); mesh.onAfterShadow = () => mesh.geometry.setDrawRange(0, Infinity); return mesh; }
/** The same shape with its larger faces only. */
export function fewer(g, share) { const count = largest(g, share), q = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) q.setAttribute(k, a); q.setIndex(new THREE.BufferAttribute(g.index.array.slice(0, count), 1)); q.boundingSphere = g.boundingSphere; return q; }
