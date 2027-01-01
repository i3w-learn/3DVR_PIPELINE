/**
 * Small sums that every part of "Sight words" uses (savera.js): soft steps, tracks of values over the seconds of a step, pictures as numbers, files of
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

/** Soft spots of light or dark (`sprites` of finish-kit.js), told in lists: `add([x, y, z], [wide, high], [red, green, blue, how strong])`. */
export const spots = (s) => { const { add } = s, c = new THREE.Color(); s.add = ([x, y, z], [w, h], [r, g, b, k]) => add(x, y, z, w, h, c.setRGB(r, g, b), k); return s; };

export const U = { poolA: { value: new THREE.Vector4(0, 0, 0, 3) }, poolB: { value: new THREE.Vector4(0, 0, 0, -1) }, lampOn: { value: 1 }, beat: { value: 0 }, wind: { value: 1 }, setAt: { value: new THREE.Vector3() }, tiles: { value: null }, fire: { value: new THREE.Vector4(0, 0, 0, 0) }, lit: { value: new THREE.Vector4(0, 0, 0, 0) }, lampHue: { value: new THREE.Vector3(1, 0.72, 0.38) }, indoors: { value: 0 }, win: { value: new THREE.Vector4(-8.6, -7.6, 0.7, 1.7) }, winX: { value: -3.3 }, air: { value: new THREE.Vector3(0.7, 0.66, 0.6) }, key: { value: new THREE.Vector4(0, 0, 0, 0) }, keyHue: { value: new THREE.Vector3(1, 0.93, 0.84) }, warm: { value: 0 }, front: { value: new THREE.Vector4(0, 0, 0, 0) }, sunTo: { value: new THREE.Vector3(0, 1, 0) } };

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
/** A file of our own numbers (written by tools/build/savera-make.js): a heading and lists. Read once. */
export const lists = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; })); return files.get(name); };
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[goonj] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };
