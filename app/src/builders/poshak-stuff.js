/**
 * Small sums that every part of "Our clothes" uses (poshak.js): soft steps, tracks of values over the seconds of a step, springs that die away,
 * a smooth way through places, pictures as numbers, and what all of its own materials share (`U`).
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
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Numbers, lists or records of numbers between `a` and `b`; what only one of them has is mixed with nothing. */
export function blend(a, b, k) {
  if (typeof b === 'number' || typeof a === 'number') return mix(a ?? 0, b ?? 0, k); if (Array.isArray(b)) return b.map((v, i) => (Array.isArray(a) ? blend(a[i], v, k) : v)); if (Array.isArray(a)) return k < 1 ? a : b;
  if ((b && typeof b === 'object') || (a && typeof a === 'object')) { const out = {}; for (const n of new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])) out[n] = blend(a?.[n], b?.[n], k); return out; } return k < 0.5 ? a ?? b : b ?? a;
}
/** A value over time: `keys` are [second, value]; it goes softly from one to the next. A value may be a list. */
export function track(t, keys) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); } return keys.at(-1)[1]; }
/** A smooth way through places [second, x, y, z]: it rests where two of them are the same. */
export function way(t, keys, out = [0, 0, 0]) {
  const n = keys.length; if (t <= keys[0][0] || n === 1) { for (let c = 0; c < 3; c += 1) out[c] = keys[0][c + 1]; return out; } if (t >= keys[n - 1][0]) { for (let c = 0; c < 3; c += 1) out[c] = keys[n - 1][c + 1]; return out; }
  let i = 0; while (t >= keys[i + 1][0]) i += 1; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, still = (p, q) => Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) + Math.abs(p[3] - q[3]) < 1e-6;
  const speed = (j, c) => (j === 0 || j === n - 1 || still(keys[j], keys[j - 1]) || still(keys[j], keys[j + 1]) ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0])), k2 = k * k, k3 = k2 * k;
  for (let c = 1; c < 4; c += 1) out[c - 1] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * speed(i, c) + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * speed(i + 1, c); return out;
}
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; if (casts) plainly(mesh, mesh.isSkinnedMesh ? 0.036 : 0.03); return mesh; };
/**
 * A soft shadow needs no small corners: behind the triangles of a shape stands a second, coarse list of them (corners that share a small cube become one),
 * and only the shadow is drawn from it. Costs a moment once, and saves about two thirds of the shadow's triangles in every picture.
 */
export function plainly(mesh, cube = 0.03) {
  const g = mesh.geometry, index = g.index; if (mesh.isInstancedMesh || !index || (index.count < 900 && !g.userData.plain)) return mesh;
  if (!g.userData.plain) { const q = withPlain(g.getAttribute('position'), index.array, cube); g.setIndex(q.index); g.userData.plain = q; g.setDrawRange(0, q.full); }
  mesh.onBeforeShadow = () => g.setDrawRange(g.userData.plain.full, g.userData.plain.few); mesh.onAfterShadow = () => g.setDrawRange(...(g.userData.thin ?? [0, g.userData.plain.full])); return mesh;
}
/** Behind both lists stands a third one for a piece that hangs small on the line: corners in one small cube, with nearly the same place in the picture, become one. */
export function thinned(g, cube, place = 'position') {
  const q = g.userData.plain; if (!q || q.thin) return; const p = g.getAttribute(place), uv = g.getAttribute('uv'), all = g.index.array, best = new Map(), key = (i) => `${Math.round(p.getX(i) / cube)},${Math.round(p.getY(i) / cube)},${Math.round(p.getZ(i) / cube)},${Math.round(uv.getX(i) * 4)},${Math.round(uv.getY(i) * 4)},${n ? `${Math.round(n.getX(i) * 0.9)},${Math.round(n.getZ(i) * 0.9)}` : ''}`, n = g.getAttribute(place === 'hung' ? 'hungNormal' : 'normal'), off = (v) => Math.abs(v / cube - Math.round(v / cube)), keys = new Map();
  for (let j = 0; j < q.full; j += 1) { const i = all[j]; if (keys.has(i)) continue; const k = key(i), far = off(p.getX(i)) + off(p.getY(i)) + off(p.getZ(i)); keys.set(i, k); if (!best.has(k) || far < best.get(k)[1]) best.set(k, [i, far]); }
  const few = []; for (let j = 0; j < q.full; j += 3) { const [a, b, c] = [0, 1, 2].map((n) => best.get(keys.get(all[j + n]))[0]); if (a !== b && b !== c && a !== c) few.push(a, b, c); }
  const next = new all.constructor(all.length + few.length); next.set(all); next.set(few, all.length); q.thin = [all.length, few.length]; g.setIndex(new THREE.BufferAttribute(next, 1));
}
/** The list `l` of triangles with its coarse one behind it. */
export function withPlain(p, l, cube) {
  const seen = new Map(), to = new Map(), at = (i) => { if (to.has(i)) return to.get(i); const k = `${Math.round(p.getX(i) / cube)},${Math.round(p.getY(i) / cube)},${Math.round(p.getZ(i) / cube)}`; if (!seen.has(k)) seen.set(k, i); to.set(i, seen.get(k)); return seen.get(k); };
  const few = [], had = new Set(); for (let i = 0; i < l.length; i += 3) { const a = at(l[i]), b = at(l[i + 1]), c = at(l[i + 2]); if (a === b || b === c || a === c) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); few.push(a, b, c); }
  const all = new (p.count > 65535 ? Uint32Array : Uint16Array)(l.length + few.length); all.set(l); all.set(few, l.length); return { index: new THREE.BufferAttribute(all, 1), full: l.length, few: few.length };
}

/** What all of its own materials share: the clock, how hard the wind blows, how cold it is (red cheeks), how wet things are. */
export const U = { beat: { value: 0 }, wind: { value: 0.4 }, cold: { value: 0 }, wet: { value: 0 }, snowy: { value: 0 } };

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const loader = new THREE.TextureLoader();
/** One picture file; `ready` in its userData once it is there. */
export function picture(file, { raw = false, repeat = false } = {}) { const map = loader.load(`assets/textures/${file}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; }); map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; return map; }
const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array }, files = new Map();
/** A file of our own numbers (written by tools/build/poshak-*.js): a heading and lists. Read once. */
export const lists = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; })); return files.get(name); };
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[poshak] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };
