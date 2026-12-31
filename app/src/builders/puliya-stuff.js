/**
 * Small sums that every part of the stream of "The Greedy Dog" uses (puliya.js): soft
 * steps, tracks of values over the seconds of a step, pictures made of numbers, nets,
 * and the light of the late afternoon that all of its own materials share.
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

/** What all materials of the place share: the lesson's clock, the wind, where the set stands and how large it is, the sun, and how far the evening has come. */
export const U = {
  beat: { value: 0 }, wind: { value: 1 }, setAt: { value: V() }, setSize: { value: 1 }, sunTo: { value: V(-0.55, 0.62, 0.42).normalize() }, sunHue: { value: new THREE.Color('#ffd9a0') },
  skyHue: { value: new THREE.Color('#a9c8ec') }, airHue: { value: new THREE.Color('#f3d9ae') }, dusk: { value: 0 }, level: { value: 0 },
};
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
  const key = `${name}|${repeat}|${srgb}`; if (pictures.has(key)) return pictures.get(key); const map = new THREE.TextureLoader().load(`assets/textures/${name}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error(`[puliya] no picture ${name}`); });
  map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 8; pictures.set(key, map); return map;
}
export const allHere = () => [...pictures.values()].every((m) => m.userData.ready);
export const letPicturesGo = () => { for (const m of pictures.values()) m.dispose(); pictures.clear(); };
/** A geometry from lists of numbers. */
export function shape(P, N, I, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size)); g.setIndex(I.length && I.every?.((v) => v < 65536) ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); if (!N) g.computeVertexNormals(); return g;
}
export const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
export const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
