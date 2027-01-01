/**
 * What the farm yard of "The Little Red Hen" (fasal.js) is measured by: small sums that
 * everybody uses, how the ground lies (`land`), the hen's own field (`bed`), where everything
 * stands (`SEAT`), and the light all its materials share (`U`).
 *
 * The three lazy friends have the right side, each a place of its own: the duck in her tub in
 * front, the dog before the plain wall of the mud terrace, the cat on her low cot up on that
 * terrace, against the pale field. Her own field lies IN the ground in the middle, her work place at
 * its left edge, house, oven and millstone further left. The front of the middle is her stage: there
 * she asks, and there they all eat. So nobody ever stands before anybody.
 *
 * Registers nothing.
 */
import { cloudNoise } from './manghar-sky.js';

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** 0 before second `from`, 1 when `over` seconds have gone; and up and down again. */
export const after = (t, from, over = 0.3) => smooth((t - from) / over);
export const during = (t, from, to, fade = 0.3) => after(t, from, fade) * (1 - after(t, to - fade, fade));
/** Up and down like a thrown ball: 0 at both ends, 1 in the middle. */
export const arc = (k) => (k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k));
export const wave = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(Math.PI * k));
/** Comes a little too far and settles. */
export const pop = (t, from, over = 0.42) => { const k = clamp01((t - from) / over); return k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };
/** A number from 0 to 1 for the i-th of many, the same every time. */
export const some = (i, k = 1) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/** Anything made of numbers, lists and names, mixed. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : b && typeof b === 'object' ? Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])) : b);
/** A value over time: `keys` are [second, value] in turn (a value may be a list); it goes softly from one to the next. */
export function track(t, keys) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i += 1) { const [a, u] = keys[i], [b, v] = keys[i + 1]; if (t < b) return blend(u, v, smooth((t - a) / Math.max(1e-6, b - a))); }
  return keys.at(-1)[1];
}
/** For what has soft edges: a half covered dot never lets the page behind the picture shine through. */
export const SOLID = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
/** Whether a mesh throws a shadow and takes one. */
export const quiet = (mesh, takes = false, casts = false) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; return mesh; };
/** A picture as numbers: `fn(u, v)` from 0 to 1 gives [r, g, b, a], each 0 to 1. */
export function numbers(W, H, fn, { srgb = false, repeat = false } = {}) {
  const data = new Uint8Array(W * H * 4); for (let j = 0, at = 0; j < H; j += 1) for (let i = 0; i < W; i += 1, at += 4) { const c = fn((i + 0.5) / W, (j + 0.5) / H); for (let q = 0; q < 4; q += 1) data[at + q] = clamp01(c[q]) * 255 + 0.5; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; map.wrapS = map.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

/* ------------------------------------------------------------- how the ground lies */

/** How high the ground of the yard is where the child is nearest to it. */
export const G = 0.16;
/** Flat at our feet, then up a gentle slope as far as her field goes, so that it is seen from above; nearly flat to the house; behind the yard the great field climbs. */
export function land(x, z) {
  const near = -2.15 - z, up = near <= 0 ? 0 : near < 0.8 ? near * near / 1.6 : near - 0.4, far = Math.max(0, -7.6 - z), wide = Math.max(0, Math.abs(x) - 6.5);
  return G + 0.14 * Math.min(up, 1.9) + 0.045 * clamp(up - 1.9, 0, 3.2) + (far < 2 ? far * far / 4 : far - 1) * 0.075 + 0.02 * wide + 0.006 * Math.sin(x * 1.7 + z * 0.9) * Math.sin(z * 1.3 - x * 0.4);
}

/** The hen's field, a plot in the ground: its front edge and its back edge, left and right, and how deep its earth lies. */
export const BED = { front: [-1.12, 0.46, -2.5], back: [-1.2, 0.56, -3.98], deep: 0.05, rows: [0.17, 0.5, 0.83] };
/** A place of the field: `u` from left to right, `v` from front to back. */
export function bed(u, v, out = [0, 0, 0]) {
  const { front: f, back: b } = BED; out[0] = mix(mix(f[0], b[0], v), mix(f[1], b[1], v), u); out[2] = mix(f[2], b[2], v); out[1] = land(out[0], out[2]) - BED.deep; return out;
}

/** The way of the water: from under the spout of the pump forward along her field to the little gate, and there into it. [x, z] */
export const CHANNEL = [[-1.36, -4.86], [-1.5, -4.62], [-1.52, -4.2], [-1.49, -3.7], [-1.5, -3.2], [-1.5, -2.94], [-1.44, -2.77], [-1.33, -2.71], [-1.22, -2.71], [-1.1, -2.71]];

/** The mud terrace round the foot of the tree: [left, right, front, back], how high. The cot stands on it. */
export const DECK = { x0: 1.86, x1: 4.6, z0: -3.62, z1: -5.7, high: 0.4 };
/** Where they all stand, in the set: [x, z]. */
export const SEAT = {
  hello: [-0.5, -2.3], ask: [-0.62, -2.32], door: [-2.62, -6.0], gate: [-1.27, -2.71], pump: [-1.24, -5.1],
  tub: [0.85, -2.65], dog: [2.1, -3.2], cot: [2.76, -4.12], tree: [3.95, -5.0], oven: [-3.25, -3.5], mill: [-2.35, -1.6],
};
/** What lies under the cot. */
export const deck = () => land(DECK.x0 + 0.6, DECK.z0) + DECK.high;
export const on = ([x, z], up = 0) => [x, land(x, z) + up, z];

/* ------------------------------------------------------------ what all materials share */

export const U = {
  beat: { value: 0 }, wind: { value: 0.3 }, spots: { value: null }, sunTo: { value: V(-0.55, 0.62, 0.42).normalize() }, sunHue: { value: new THREE.Color('#ffe6bd') }, skyHue: { value: new THREE.Color('#bcd4f2') }, air: { value: new THREE.Color('#e9dcc0') }, night: { value: 0 },
  /** How old the wheat is: 0 bare, 1 shoots, 2 green and tall, 3 gold, 4 stubble. The great field behind goes by it too. */
  age: { value: 0 }, great: { value: 0 },
  /** The three rows of her field, front to back: how far each is opened, how far closed again, how far the water has come, how wet it is. */
  rows: { value: [new THREE.Vector4(), new THREE.Vector4(), new THREE.Vector4()] }, shade: { value: 0 },
  /** How much sun falls through the leaves: none at night. */
  dapple: { value: 1 },
};
export const freshNoise = () => { U.spots.value = cloudNoise(); return U.spots.value; };

/** Turns the normal by what a picture says: `how` is a vec2, over the picture place `at`. */
export const LEAN = (at, how) => `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(${at}), s1 = dFdy(${at}); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y;
  float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big); vec2 l = ${how}; normal = normalize(normal + (T * k * l.x + B * k * l.y) * faceDirection); }`;
export const DULL = (k = 0.05) => `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${k.toFixed(3)}; reflectedLight.indirectSpecular *= ${k.toFixed(3)};`;

/* ------------------------------------------------------------ shapes, gathered into one mesh */

/** A sheet of `nu` by `nv` squares; `at(u, v)`, both 0 to 1, gives each corner as [x, y, z]; `closed`: its two long sides meet. */
export function sheet(nu, nv, at, closed = false) {
  const p = [], uv = [], index = [];
  for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nv; j += 1) { p.push(...at(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i += 1) for (let j = 0; j < nv; j += 1) { const a = i * (nv + 1) + j, b = a + nv + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  if (closed) { const n = g.getAttribute('normal'); for (let i = 0; i <= nu; i += 1) { const a = i * (nv + 1), b = a + nv, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); } } return g;
}
/** A tube through points [x, y, z, radius]; `cap` closes its ends. */
export function pipe(list, across = 7, cap = false) {
  const pts = list.map(([x, y, z]) => V(x, y, z)), n = pts.length - 1, frames = []; let lead = V(0.31, 0.11, 0.94);
  pts.forEach((_, i) => { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), side = lead.clone().addScaledVector(t, -lead.dot(t)).normalize(); lead = side; frames.push([side, V().crossVectors(t, side)]); });
  const rows = cap ? [0, ...list.keys(), n] : [...list.keys()], size = (r) => (cap && (r === 0 || r === rows.length - 1) ? 0 : list[rows[r]][3]);
  return sheet(rows.length - 1, across, (u, v) => { const r = Math.round(u * (rows.length - 1)), i = rows[r], a = v * TAU, k = size(r); return [0, 1, 2].map((q) => pts[i].getComponent(q) + k * (Math.cos(a) * frames[i][0].getComponent(q) + Math.sin(a) * frames[i][1].getComponent(q))); }, true);
}
