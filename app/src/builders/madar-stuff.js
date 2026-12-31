/**
 * Small sums that every part of "How a butterfly grows" uses (madar.js): soft steps, tracks of values over the seconds of a step, springs that die away,
 * a smooth way through places, pictures as numbers, and what all of its own materials share (`U`: the clock, the two suns, the air).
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
export const shady = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };

/** Where the low morning sun stands, seen from the child: behind the girl, at the left; and the open sky before her. */
export const GLOW = new THREE.Vector3(-4.2, 2.8, -2.6).normalize(), SUN = new THREE.Vector3(-2.6, 3.0, 5.2).normalize();
export const U = { beat: { value: 0 }, wind: { value: 1 }, breath: { value: 0 }, pollen: { value: 0 }, leafMap: { value: null }, warm: { value: new THREE.Vector4(0, 0, 0, 0) }, warmHand: { value: new THREE.Vector4(0, -9, 0, 0) }, warmWide: { value: 0.5 }, sunTo: { value: SUN }, glowTo: { value: GLOW } };

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const loader = new THREE.TextureLoader();
/** One picture file; `ready` in its userData once it is there. */
export function picture(file, { raw = false, repeat = false } = {}) { const map = loader.load(`assets/textures/${file}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; }); map.colorSpace = raw ? THREE.NoColorSpace : THREE.SRGBColorSpace; map.anisotropy = 8; if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping; return map; }
const wide = { Int16Array, Uint16Array, Uint8Array, Int8Array, Float32Array }, files = new Map();
/** A file of our own numbers (shapes of the girl: tools/build/indriya-*.js, taken over unchanged): a heading and lists. Read once. */
export const lists = (name) => { if (!files.has(name)) files.set(name, fetch(`assets/textures/${name}`).then((r) => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then((file) => { const long = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, long))), out = {}; for (const [n, kind, from, count] of head.arrays) out[n] = new wide[kind](file, 4 + long + from, count); return { head, lists: out }; })); return files.get(name); };
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[madar] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };

/* ------------------------------------------------ shapes, gathered into one mesh */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** A colour as it is written on a screen, for `numbers` with `srgb`. */
export const hex = (h) => { const n = Number.parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
/** A sheet of `nu` by `nv` squares; `at(u, v)`, both 0 to 1, gives each corner as [x, y, z]. */
export function sheet(nu, nv, at, closed = false) {
  const p = [], uv = [], index = [];
  for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nv; j += 1) { p.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i += 1) for (let j = 0; j < nv; j += 1) { const a = i * (nv + 1) + j, b = a + nv + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  if (closed) { const n = g.getAttribute('normal'); for (let i = 0; i <= nu; i += 1) { const a = i * (nv + 1), b = a + nv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } } return g;
}
/** A tube through points [x, y, z, radius]. */
export function pipe(list, across = 7, cap = false) {
  const pts = list.map(([x, y, z]) => V(x, y, z)), n = pts.length - 1, frames = []; let lead = V(0.31, 0.11, 0.94);
  pts.forEach((_, i) => { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), side = lead.clone().addScaledVector(t, -lead.dot(t)).normalize(); lead = side; frames.push([side, V().crossVectors(t, side)]); });
  const rows = cap ? [0, ...list.keys(), n] : [...list.keys()], size = (r) => (cap && (r === 0 || r === rows.length - 1) ? 0 : list[rows[r]][3]);
  return sheet(rows.length - 1, across, (u, v) => { const r = Math.round(u * (rows.length - 1)), i = rows[r], a = v * TAU, k = size(r); return [0, 1, 2].map((q) => pts[i].getComponent(q) + k * (Math.cos(a) * frames[i][0].getComponent(q) + Math.sin(a) * frames[i][1].getComponent(q))); }, true);
}
/** All of them as one, each with what it is made of (`own`: kind, a number of its own, and its place on the sheet). */
export class Heap {
  constructor() { this.p = []; this.n = []; this.o = []; this.i = []; }
  add(g, kind, { m = null, seed = 0 } = {}) { if (m) g.applyMatrix4(m); const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv'), first = this.p.length / 3; for (let i = 0; i < p.count; i += 1) { this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i)); this.o.push(kind, seed, t?.getX(i) ?? 0, t?.getY(i) ?? 0); } const turn = m && m.determinant() < 0; if (g.index) for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => first + g.index.getX(i + q)); this.i.push(a, turn ? c : b, turn ? b : c); } else for (let i = 0; i < p.count; i += 1) this.i.push(first + i); g.dispose(); return this; }
  mesh(material, { casts = true, takes = true } = {}) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('own', new THREE.Float32BufferAttribute(this.o, 4)); g.setIndex(this.i); const mesh = shady(new THREE.Mesh(g, material), casts, takes); mesh.frustumCulled = false; this.triangles = this.i.length / 3; return mesh; }
}


/* ------------------------------------------------- the light through the leaves -- */

let leaves = null;
/** Round spots of sun, as they fall through a crown of leaves: many small ones over a few large; it repeats at its edges. */
const spots = () => numbers(256, 256, (u, v) => { let k = 0, q = 0; for (let i = 0; i < 64; i += 1) { const x = some(i, 1), y = some(i, 2), r = 0.022 + 0.055 * some(i, 3) ** 1.6, a = Math.abs(u - x), b = Math.abs(v - y), d = Math.hypot(Math.min(a, 1 - a), Math.min(b, 1 - b)) / r, w = smooth((1.25 - d) / 0.75); if (i % 2) k = Math.max(k, w * (0.6 + 0.4 * some(i, 4))); else q = Math.max(q, w * (0.6 + 0.4 * some(i, 5))); } return [k, q, 0, 1]; }, { repeat: true });
/** What a material needs so that the sun falls on it through the leaves (`how much`: 0 full sun, 1 only spots). The place is the shadow's own, so nothing else has to be handed on. */
export function dapple(s, how) {
  U.leafMap.value ??= leaves = spots(); s.uniforms.leafMap = U.leafMap; s.uniforms.beat = U.beat; const was = THREE.ShaderChunk.lights_fragment_begin, line = /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \][^;]*;)/; if (!line.test(was)) console.warn('[madar] no place for the light through the leaves');
  s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nuniform sampler2D leafMap;' + (/uniform float beat;/.test(s.fragmentShader) ? '' : '\nuniform float beat;') + `
float through(vec2 at, float much) { vec2 w = 0.012 * vec2(sin(beat * 0.61), cos(beat * 0.47)), z = 0.017 * vec2(cos(beat * 0.39 + 1.0), sin(beat * 0.53)); float a = texture2D(leafMap, at * vec2(2.3, 3.1) + w).r, b = texture2D(leafMap, at * vec2(3.4, 4.3) + z + 0.37).g; return mix(1.0, 0.2 + 1.15 * max(a, 0.8 * b), much); }`], ['#include <lights_fragment_begin>', was.replace(line, `$1 directLight.color *= through(vDirectionalShadowCoord[ i ].xy / vDirectionalShadowCoord[ i ].w, ${how});`)]]);
}
export const letLeavesGo = () => { leaves?.dispose(); leaves = null; U.leafMap.value = null; };
