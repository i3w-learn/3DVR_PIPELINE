/**
 * What every part of the pond of "Take away: frogs on the pond" (talaiya.js) shares: small sums, how pictures come in, where the water stands, where the
 * five leaves lie, and soft shadows in every material. The sums and the soft shadows were worked out for the lake of "Day and night" (jheel-stuff.js).
 *
 * Registers nothing.
 */
import { soften } from './jheel-stuff.js';
export { COVER, TAU, V, after, bands, blend, clamp, clamp01, dots, hold, lumps, mix, numbers, numbersOf, picture, pop, quiet, shape, smooth, soften, some, swing, track } from './jheel-stuff.js';
export { during, drift } from './talaiya-jan.js';
import { mix, smooth, clamp01 } from './jheel-stuff.js';

/** Where the child's eyes are on a flat screen, in the numbers of the set; how high the water stands. */
export const EYE = [0, 1.12, 0], WATER = 0.655;
/** The five leaves: how far each is to the side; all lie in one row, `LEAF_Z` before the child; how wide one is. */
export const LEAVES = [-1.2, -0.6, 0, 0.6, 1.2], LEAF_Z = -1.32, LEAF_R = 0.246, LEAF_TOP = 0.016;
export const hex = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** Colours of a mesh, no casting; a mesh that casts and takes. */
export const solid = (mesh, casts = true, takes = true) => { mesh.userData.castShadow = casts; mesh.userData.receiveShadow = takes; mesh.castShadow = casts; mesh.receiveShadow = takes; return mesh; };
/** Soft shadows and no black specks, for a material that may have a program of its own already. */
export function joined(m, key) {
  const own = m.onBeforeCompile.bind(m); m.fog = false; m.onBeforeCompile = (s, r) => { own(s, r); soften(s); s.fragmentShader = s.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = max(gl_FragColor.rgb, vec3(0.0));\n#include <tonemapping_fragment>'); }; m.customProgramCacheKey = () => `talaiya|${key}`; return m;
}
/** Put lines into a material's own program; says so when a line is not found. */
export const patch = (text, pairs) => { let out = text; for (const [a, b] of pairs) { if (!out.includes(a)) console.warn('[talaiya] not found in the program:', a.slice(0, 60)); out = out.replace(a, b); } return out; };
/** Many small nets in one: each { at, normal?, uv?, hue?, index } of plain lists. */
export function gathered(parts) {
  const P = [], N = [], T = [], C = [], W = [], I = []; for (const p of parts) { const o = P.length / 3, n = p.at.length / 3; for (const v of p.at) P.push(v); for (const v of p.normal ?? new Array(n * 3).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0))) N.push(v); for (const v of p.uv ?? new Array(n * 2).fill(0)) T.push(v); for (const v of p.hue ?? new Array(n * 3).fill(1)) C.push(v); for (const v of p.sway ?? new Array(n * 2).fill(0)) W.push(v); for (const v of p.index) I.push(v + o); }
  const g = new THREE.BufferGeometry(); for (const [name, l, k] of [['position', P, 3], ['normal', N, 3], ['uv', T, 2], ['color', C, 3], ['sway', W, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(l, k)); g.setIndex(P.length / 3 < 65536 ? new THREE.Uint16BufferAttribute(I, 1) : new THREE.Uint32BufferAttribute(I, 1)); return g;
}
/** The edge of the pond: the bank at the far side and at the left and right. More than 0 on land, in metres. */
export function inland(x, z) { const far = -z - (7.6 + 0.5 * Math.sin(x * 0.6 + 1) + 0.25 * Math.sin(x * 1.7)), left = -x - (3.3 - 0.28 * (z + 2) + 0.18 * Math.sin(z * 1.9)), right = x - (4.6 - 0.24 * (z + 2) + 0.2 * Math.sin(z * 1.6 + 2)), near = z - 0.15 + 0.05 * Math.sin(x * 2.3); return Math.max(far, left, right, near); }
/** How high the ground is: the bed of the pond, a rounded bank, the field. */
export function ground(x, z) { const d = inland(x, z), up = smooth((d + 0.35) / 0.9); return mix(WATER - 0.12 - 0.4 * smooth(-d / 2.2), WATER + mix(0.13, 0.05, smooth((z + 1.2) / 0.8)) + 0.05 * Math.sin(x * 1.3 + z) * clamp01(d), up); }
