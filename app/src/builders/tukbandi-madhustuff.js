/**
 * Small sums that every part of the flower valley of "Rhyming words" uses (tukbandi.js): soft steps, tracks of values over the
 * seconds of a step, pictures as numbers, and what its own materials share (`U`). Registers nothing.
 */
export const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
export const after = (t, from, over = 0.3) => smooth((t - from) / over), during = (t, from, to, up = 0.3, down = up) => after(t, from, up) * (1 - after(t, to - down, down));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Soft wandering between -1 and 1. */
export const drift = (t, own = 0) => 0.5 * Math.sin(t * 0.83 + own * 1.7) + 0.31 * Math.sin(t * 1.37 + own * 4.1) + 0.19 * Math.sin(t * 2.31 + own * 2.3);
/** Comes with a small swing over its end. */
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Numbers, lists or records of numbers between `a` and `b`; what only one of them has is mixed with nothing. */
export function blend(a, b, k) {
  if (typeof b === 'number' || typeof a === 'number') return mix(a ?? 0, b ?? 0, k);
  if (Array.isArray(b)) return b.map((v, i) => (Array.isArray(a) ? blend(a[i], v, k) : v));
  if (Array.isArray(a)) return k < 1 ? a : b;
  if ((b && typeof b === 'object') || (a && typeof a === 'object')) { const out = {}; for (const n of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) out[n] = blend(a?.[n], b?.[n], k); return out; }
  return k < 0.5 ? a ?? b : b ?? a;
}
/** A value over time: `keys` are [second, value]; it goes softly from one to the next. */
export function track(t, keys) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); } return keys.at(-1)[1]; }

/** Whether a mesh throws a shadow, and takes one. */
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
export const quiet = (mesh, takes = false) => shady(mesh, false, takes);

/** What all own materials share: the seconds of the lesson, the wind, how far down the slope the sun has come (a height), and its colour. */
export const U = { beat: { value: 0 }, wind: { value: 1 }, dawn: { value: 0 }, sunHue: { value: new THREE.Color(1, 0.8, 0.5) } };

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const loader = new THREE.TextureLoader(), waits = new Set();
/** One picture file. `allHere()` is true once every picture and file asked for has come (or cannot). */
export function picture(file, { raw = false, repeat = false } = {}) { const one = {}; waits.add(one); const map = loader.load(`assets/textures/${file}`, () => waits.delete(one), undefined, () => { waits.delete(one); console.error('[tukbandi] no picture', file); }); map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; return map; }
export const waitFor = (promise) => { const one = {}; waits.add(one); return promise.finally(() => waits.delete(one)); };
export const allHere = () => waits.size === 0;
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[tukbandi] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };

/** A net of `rows` x `across` cells: `at(i, j)` gives a corner's place, i and j from 0 to 1; `more`: { name: [size, (i, j) => numbers] }. */
export function net(rows, across, at, more = {}) {
  const n = (rows + 1) * (across + 1), p = new Float32Array(n * 3), uv = new Float32Array(n * 2), g = new THREE.BufferGeometry(), index = [], own = Object.entries(more).map(([name, [size, fn]]) => [name, size, fn, new Float32Array(n * size)]);
  for (let i = 0, k = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1, k += 1) { p.set(at(i / rows, j / across), k * 3); uv.set([j / across, i / rows], k * 2); for (const [, size, fn, list] of own) list.set([fn(i / rows, j / across)].flat(), k * size); }
  for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + across + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); for (const [name, size, , list] of own) g.setAttribute(name, new THREE.BufferAttribute(list, size)); g.setIndex(index); g.computeVertexNormals(); return g;
}
/** Several shapes as one; each { g, m: where, tint: [r, g, b] or none, more: { name: numbers } }. All must have the same lists. */
export function joined(parts, sizes = {}) {
  let n = 0, k = 0; for (const { g } of parts) { n += g.getAttribute('position').count; k += g.index ? g.index.count : g.getAttribute('position').count; }
  const lists = { position: 3, normal: 3, color: 3, ...sizes }, out = {}, index = new (n > 65535 ? Uint32Array : Uint16Array)(k), N = new THREE.Matrix3(), v = V(); for (const [name, size] of Object.entries(lists)) out[name] = new Float32Array(n * size);
  let at = 0, to = 0; for (const { g, m, tint = [1, 1, 1], more = {} } of parts) {
    const P = g.getAttribute('position'), D = g.getAttribute('normal'), C = g.getAttribute('color'); if (m) N.getNormalMatrix(m);
    for (let i = 0; i < P.count; i += 1) { v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); out.position.set([v.x, v.y, v.z], (at + i) * 3); v.fromBufferAttribute(D, i); if (m) v.applyMatrix3(N).normalize(); out.normal.set([v.x, v.y, v.z], (at + i) * 3); out.color.set(C ? [C.getX(i), C.getY(i), C.getZ(i)] : tint, (at + i) * 3);
      for (const [name, size] of Object.entries(sizes)) { const A = g.getAttribute(name); for (let q = 0; q < size; q += 1) out[name][(at + i) * size + q] = more[name] ? [more[name]].flat()[q] : A ? A.array[i * size + q] : 0; } }
    if (g.index) for (let i = 0; i < g.index.count; i += 1) index[to + i] = g.index.array[i] + at; else for (let i = 0; i < P.count; i += 1) index[to + i] = at + i;
    at += P.count; to += g.index ? g.index.count : P.count; g.dispose();
  }
  const g = new THREE.BufferGeometry(); for (const [name, size] of Object.entries(lists)) g.setAttribute(name, new THREE.BufferAttribute(out[name], size)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
}
export const rgb = (hue) => { const c = new THREE.Color(hue); return [c.r, c.g, c.b]; };
export const tone = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
