/**
 * Small sums that every part of "The Lion and the Mouse" uses (vanraj.js): soft steps, values over the
 * seconds of a step, a way through places, and what all materials of the clearing share (`U`: the clock,
 * the wind, the sun, the spots of light that fall through the leaves). Registers nothing.
 */
import { TAU, clamp01, mix, ramp, smooth } from './vanraj-form.js';

export { TAU, clamp01, mix, ramp, smooth };
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** A number from 0 to 1 that is always the same for the same two numbers. */
export const some = (i, own = 1) => { const v = Math.sin(i * 127.1 + own * 311.7) * 43758.5453; return v - Math.floor(v); };
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** Numbers, lists or records of numbers between `a` and `b`. What only `a` has is kept while it fades. */
export function blend(a, b, k) {
  if (typeof b === 'number') return typeof a === 'number' ? a + (b - a) * k : b;
  if (Array.isArray(b)) return b.map((v, i) => blend(a?.[i], v, k));
  if (b && typeof b === 'object') return Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)]));
  return k < 0.5 && a !== undefined ? a : b;
}
/** A value over time: `keys` are [second, value] in turn; it goes softly from one to the next. A value may be a list. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); }
  return keys.at(-1)[1];
}
/** A smooth way through places [second, x, y, z]: it stands where two of them are the same, and is never a straight line. */
export function way(t, keys) {
  const n = keys.length, out = [0, 0, 0]; if (t <= keys[0][0] || n === 1) return keys[0].slice(1, 4); if (t >= keys[n - 1][0]) return keys[n - 1].slice(1, 4);
  let i = 0; while (t >= keys[i + 1][0]) i += 1; const a = keys[i], b = keys[i + 1], h = b[0] - a[0], k = (t - a[0]) / h, still = (p, q) => Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) + Math.abs(p[3] - q[3]) < 1e-6;
  const speed = (j, c) => (j === 0 || j === n - 1 || still(keys[j], keys[j - 1]) || still(keys[j], keys[j + 1]) ? 0 : (keys[j + 1][c] - keys[j - 1][c]) / (keys[j + 1][0] - keys[j - 1][0])), k2 = k * k, k3 = k2 * k;
  for (let c = 1; c < 4; c += 1) out[c - 1] = (2 * k3 - 3 * k2 + 1) * a[c] + (k3 - 2 * k2 + k) * h * speed(i, c) + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * h * speed(i + 1, c);
  return out;
}
/** Neither throws a shadow nor (unless told) takes one. */
export const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; mesh.castShadow = false; mesh.receiveShadow = takes; return mesh; };
/** Throws a shadow (unless told not to) and takes one. */
export const solid = (mesh, casts = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = true; mesh.castShadow = casts; mesh.receiveShadow = true; return mesh; };

/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false, mips = true } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  map.magFilter = THREE.LinearFilter; map.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; map.generateMipmaps = mips; map.anisotropy = 4; map.needsUpdate = true; return map;
}
/** A picture file; `userData.ready` when it is here. */
const files = new Map();
export function picture(name, { srgb = true, repeat = false } = {}) {
  const key = `${name}|${repeat}|${srgb}`; if (files.has(key)) return files.get(key);
  const map = new THREE.TextureLoader().load(`assets/textures/${name}`, () => { map.userData.ready = true; }, undefined, () => { map.userData.ready = true; console.error('[vanraj] no picture', name); });
  map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.anisotropy = 8; files.set(key, map); return map;
}
export const allHere = () => [...files.values()].every((m) => m.userData.ready);
export function letPicturesGo() { for (const m of files.values()) m.dispose(); files.clear(); }

/** Corners, how they lean and more as one geometry. `more`: { name: [list, size] }. */
export function shape(P, N, index, more = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P instanceof Float32Array ? P : new Float32Array(P), 3)); if (N) g.setAttribute('normal', new THREE.BufferAttribute(N instanceof Float32Array ? N : new Float32Array(N), 3));
  for (const [name, [list, size]] of Object.entries(more)) g.setAttribute(name, new THREE.BufferAttribute(list instanceof Float32Array ? list : new Float32Array(list), size)); g.setIndex(index); if (!N) g.computeVertexNormals(); return g;
}

/* ----------------------------------------------------------- the light -- */

/** Where the sun stands: high on the left, a little before the picture, so that faces have light and shadow. */
export const SUN = [-0.52, 0.76, 0.4];
/** Holes in the leaves: soft round spots of light, some large, some small, that repeat on every side. */
const spots = () => numbers(128, 128, (u, v) => { let s = 0; for (let i = 0; i < 34; i += 1) { let a = Math.abs(u - some(i, 3)), b = Math.abs(v - some(i, 4)); a = Math.min(a, 1 - a); b = Math.min(b, 1 - b); const r = 0.035 + 0.085 * some(i, 5) ** 2; s += (0.55 + 0.45 * some(i, 6)) * (1 - ramp(0.55, 1.1, Math.hypot(a, b) / r)); } return [clamp01(s), clamp01(s), clamp01(s), 1]; }, { repeat: true });
export const U = { beat: { value: 0 }, wind: { value: 1 }, sunTo: { value: new THREE.Vector3(...SUN).normalize() }, leafy: { value: 1 }, holes: { value: null }, warm: { value: new THREE.Color('#ffdfae') }, glow: { value: 1 }, dusk: { value: 0 }, gale: { value: 0 }, /* his open mouth: where in the room, and how wide; no hair of the chest is seen in it */ bite: { value: new THREE.Vector4(0, 0, 0, 0) }, setAt: { value: new THREE.Vector3() } };
export const lightUp = () => { U.holes.value ??= spots(); return U; };
export const lightOut = () => { U.holes.value?.dispose(); U.holes.value = null; };
/** How much sun comes through the leaves at a place in the room: 0 in their shade, 1 in a spot of light. */
export const DAPPLE = `uniform sampler2D holes; uniform float leafy; uniform vec3 sunTo; uniform float beat; uniform vec3 warm; uniform float glow; uniform vec3 setAt;
float dapple(vec3 w) { w -= setAt; vec2 q = w.xz - sunTo.xz * (w.y / sunTo.y); vec2 a = q * 0.31 + vec2(0.012 * sin(beat * 0.5) + beat * 0.0035, 0.01 * sin(beat * 0.37 + 1.0)), b = q.yx * 0.43 + vec2(0.4 - 0.012 * sin(beat * 0.61), 0.2 + 0.014 * sin(beat * 0.43)); float s = max(texture2D(holes, a).r, 0.85 * texture2D(holes, b).r); return mix(1.0, s, leafy); }`;
/** Put into a material that reckons its light in every point: the sun only comes through the holes. `floor`: how light the shade is. */
export const throughLeaves = (floor = 0.34) => `#include <lights_fragment_end>\n  { float d = dapple(vRoom); reflectedLight.directDiffuse *= mix(${floor.toFixed(2)}, 1.06, d); }`;

/**
 * A material for what stands in the clearing: like any other, but the sun only comes through the holes in the leaves. `more`: GLSL
 * that may change `diffuseColor` (the place in the room is `vRoom`); `move`: GLSL that may move `transformed`.
 */
export function underLeaves(m, { more = '', move = '', floor = 0.34, extra = {}, head = '', name = '' } = {}) {
  lightUp(); const shared = head.split('\n').filter((l) => l.startsWith('varying')).join('\n'); m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, extra); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float beat; uniform float wind; varying vec3 vRoom;\n${head}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${move}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  q = instanceMatrix * q;\n#endif\n  vRoom = (modelMatrix * q).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRoom;\n${shared}\n${Object.keys(extra).map((k) => `uniform sampler2D ${k};`).join('\n')}\n${DAPPLE}`).replace('#include <color_fragment>', `${more.includes('vColor') ? '' : '#include <color_fragment>'}\n${more}`).replace('#include <lights_fragment_end>', throughLeaves(floor));
  }; m.customProgramCacheKey = () => `vanraj-leafy|${name}|${floor}`; return m;
}
