/**
 * The long stone bench in "Patterns" (rangoli.js) on which every row is laid: a high step with six round hollows and a groove
 * that joins them, a wall of calm lime behind it, and before it a low step where the things lie ready for the child. Six
 * places, the same all through the lesson: what belongs in the last one is the question. Over the wall hangs a cloth of one deep
 * calm colour with a fine border, so that each thing stands out before it. Registers nothing.
 */
import { LIT, Pile, along, at, block, kindsOf, lotus, bloom, slab, sunlit } from './rangoli-patthar.js';
import { TAU, V, clamp01, mix, quiet, shady, smooth } from './rangoli-stuff.js';

/** The high step: its top, how deep the row stands, from where to where it goes; the low wall behind it, as high as the hips of the two; the narrow shelf for the things the child may choose. */
export const BENCH = { top: 1.09, z: -1.6, front: -1.40, back: -1.84, half: 1.86, wall: 1.52, low: 0.955, lowFront: -1.13, lowZ: -1.262, floor: 0.60 };
/** Where the things lie that the child may choose: the low shelf; with a headset on the step before it, which is nearer, so that they are large and hide nothing of the row. Set by rangoli.js at every moment. */
export const SHELF = { y: BENCH.low, z: BENCH.lowZ }, NEAR = { y: 0.60, z: -0.97, front: -0.745, half: 1.80 };
/** The six places from left to right, and how far they are from each other. */
export const STEP = 0.5, PLACES = Array.from({ length: 6 }, (_, i) => (i - 2.5) * STEP);
const HOLLOW = 0.15, DEEP = 0.026, GROOVE = 0.07, SHALLOW = 0.013;
/** How far below the top the stone is at a place of the high step. */
export function sunk(x, z) {
  const dz = z - BENCH.z, k = Math.round(x / STEP + 2.5), cx = (Math.min(5, Math.max(0, k)) - 2.5) * STEP, r = Math.hypot(x - cx, dz) / HOLLOW, bowl = DEEP * (1 - smooth(clamp01((r - 0.25) / 0.75))), g = Math.abs(dz) / GROOVE, run = SHALLOW * (1 - smooth(clamp01((g - 0.2) / 0.8))); return Math.max(bowl, run);
}
/** How far a ball of radius `r` sinks in there: it does not feel what is narrower than itself. */
export function rests(x, r) { let low = 1; for (let i = -6; i <= 6; i += 1) { const a = (i / 6) * 0.62, y = sunk(x + r * Math.sin(a), BENCH.z); low = Math.min(low, y + r * (1 - Math.cos(a))); } return low; }

const STONE = '#8f4a34', PALE = '#a65f42', LIME = '#a65f42';
export class Chauki {
  constructor(set) {
    const B = BENCH, P = new Pile((x, y, z, nx, ny) => { let k = 1; if (z > B.front - 0.02 && y < B.top && ny < 0.5) k *= 1 - 0.28 * smooth((y - B.low - 0.08) / 0.12) * (z < B.front + 0.03 ? 1 : 0); k *= 1 - 0.3 * Math.exp(-Math.max(0, y) * 6); if (z < B.back + 0.01 && y > B.top - 0.01) k *= 1 - 0.3 * Math.exp(-(y - B.top) * 14); return k; }); this.group = new THREE.Group(); set.add(this.group); const W = B.half * 2, mid = (B.front + B.back) / 2;
    /* below the high step; the step itself is laid with its hollows */ P.add('stone', slab(W, B.top - 0.09, B.front - B.back, 0.02), at(0, (B.top - 0.09) / 2, mid), STONE, { flat: true }); this.top();
    /* the wall behind; the cloth hangs over it (rangoli-parda.js) */ P.add('stone', slab(W - 0.06, B.wall - 0.5, 0.1, 0.02), at(0, 0.5 + (B.wall - 0.5) / 2 - 0.005, B.back - 0.055), LIME, { flat: true });
    /* the low step, its lip and the carving on its front */ P.add('stone', slab(W, B.low - 0.05, B.lowFront - B.front - 0.02, 0.02), at(0, (B.low - 0.05) / 2, (B.lowFront + B.front) / 2 - 0.01), STONE, { flat: true }); P.add('stone', block(W + 0.04, 0.06, B.lowFront - B.front + 0.03, 0.022, 2), at(0, B.low - 0.03, (B.lowFront + B.front) / 2 + 0.01), PALE);
    const n = 11, T = new Pile(() => 0.9); for (let i = 0; i < n; i += 1) { const x = -W / 2 + ((i + 0.5) * W) / n; T.add('stone', i % 2 ? bloom(0.085, 4, 0.02) : lotus(0.115, 8, 0.024), at(x, 0.5, B.lowFront - 0.02), PALE); } for (const y of [0.33, 0.66]) P.add('stone', slab(W, 0.03, 0.03, 0.01), at(0, y, B.lowFront - 0.015), PALE);
    /* the ends: a carved cheek with a volute on each side */ for (const e of [-1, 1]) { P.add('stone', block(0.16, B.top + 0.06, B.front - B.back + 0.06, 0.03, 1), at(e * (B.half + 0.06), (B.top + 0.06) / 2, mid), PALE); P.add('stone', block(0.14, B.low + 0.05, B.lowFront - B.front + 0.05, 0.03, 1), at(e * (B.half + 0.05), (B.low + 0.05) / 2, (B.lowFront + B.front) / 2), PALE); P.add('stone', block(0.2, B.wall + 0.1, 0.22, 0.03, 2), at(e * (B.half + 0.07), (B.wall + 0.1) / 2, B.back - 0.06), PALE); }
    /* the terrace behind it, where the two stand */ P.add('stone', slab(W + 0.5, B.floor, 1.5, 0.03), at(0, B.floor / 2, B.back - 0.12 - 0.75), STONE, { flat: true }); for (const e of [-1, 1]) for (let k = 0; k < 2; k += 1) P.add('stone', slab(0.5, B.floor - 0.19 * (k + 1), 1.0, 0.02), at(e * (B.half + 0.5 + 0.46 * k), (B.floor - 0.19 * (k + 1)) / 2, B.back - 0.9), k % 2 ? STONE : PALE, { flat: true });
    this.meshes = P.build(this.group, { casts: true, room: null }); this.carved = new THREE.Group(); this.group.add(this.carved); T.build(this.carved, { casts: false, room: null }); void TAU; void along; void kindsOf;
    /* the step before the bench, only there for who wears a headset */ const S = new Pile(() => 1), deep = NEAR.front - B.lowFront, sm = (NEAR.front + B.lowFront) / 2, sw = NEAR.half * 2; this.near = new THREE.Group(); set.add(this.near); this.near.visible = false; S.add('stone', slab(sw, NEAR.y - 0.05, deep - 0.03, 0.02), at(0, (NEAR.y - 0.05) / 2, sm - 0.015), STONE, { flat: true }); S.add('stone', block(sw + 0.05, 0.055, deep + 0.02, 0.022, 2), at(0, NEAR.y - 0.0275, sm + 0.01), PALE); for (let i = 0; i < 9; i += 1) S.add('stone', i % 2 ? bloom(0.070, 4, 0.02) : lotus(0.095, 8, 0.024), at(-sw / 2 + ((i + 0.5) * sw) / 9, 0.40, NEAR.front - 0.028), PALE); for (const y of [0.27, 0.515]) S.add('stone', slab(sw, 0.025, 0.03, 0.01), at(0, y, NEAR.front - 0.022), PALE); S.build(this.near, { casts: false, room: null });
  }
  /** The slab with the hollows: one skin that follows `sunk`. */
  top() {
    const B = BENCH, xs = [], zs = [], W = B.half + 0.03, z1 = B.front + 0.03, z0 = B.back; const nx = 72; for (let i = 0; i <= nx; i += 1) xs.push(-W + (2 * W * i) / nx); { const at0 = [0, 0.09, 0.15, 0.20, 0.24, 0.28, 0.33, 0.39, 0.455]; for (const v of at0) zs.push(z0 + v); zs.push(z1 - 0.022, z1 - 0.008, z1, z1); } const p = [], c = [], uv = [], n = [], id = [], hue = new THREE.Color(PALE), m = zs.length, e = 0.004;
    for (const x of xs) zs.forEach((z, j) => { const d = sunk(x, z), roundy = j === m - 3 ? 0.006 : j === m - 2 ? 0.026 : j === m - 1 ? 0.095 : j === m - 4 ? 0.0 : 0, y = B.top - d - roundy; p.push(x, y, z); const gx = (sunk(x + e, z) - sunk(x - e, z)) / (2 * e), gz = (sunk(x, z + e) - sunk(x, z - e)) / (2 * e), out = j === m - 3 ? 0.6 : j === m - 2 ? 2.6 : j === m - 1 ? 30 : 0, l = Math.hypot(gx, 1, gz + out); n.push(gx / l, 1 / l, (gz + out) / l); const k = mix(1, 0.7, clamp01(d / DEEP)) * (1 - 0.3 * Math.exp(-(z - z0) * 16)); c.push(hue.r * k, hue.g * k ** 1.1, hue.b * k ** 1.25); uv.push(x / 1.1, (z - y) / 1.1); });
    for (let i = 0; i < nx; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = i * m + j, b = a + 1, q = a + m, r = q + 1; id.push(a, b, q, b, r, q); } const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', n, 3], ['color', c, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(id);
    /* the hollow that waits: a warm light in it that breathes */ const base = kindsOf().stone, M = this.mat = new THREE.MeshStandardMaterial({ map: base.map, normalMap: base.normalMap, normalScale: new THREE.Vector2(0.55, 0.55), roughness: 0.62, vertexColors: true, envMapIntensity: 0.6 }); this.wait = { value: new THREE.Vector3(0, 0, 0) }; this.pass = { value: new THREE.Vector2(-9, 0) };
    sunlit(M, { name: 'chauki', front: false, more: (shader) => { shader.uniforms.uWait = this.wait; shader.uniforms.uPass = this.pass; shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uWait; uniform vec2 uPass;').replace('#include <opaque_fragment>', `{ float d = length(vPlace.xz - vec2(uWait.x, ${B.z.toFixed(3)})), soft = exp(-d * d / 0.016), wide = exp(-d * d / 0.07); outgoingLight += uHue * uWait.y * (0.62 * soft + 0.20 * wide);
  float q = (vPlace.x - uPass.x) / 0.2; outgoingLight += diffuseColor.rgb * uHue * uPass.y * exp(-q * q) * 0.9; }\n#include <opaque_fragment>`); } });
    this.slab = shady(new THREE.Mesh(g, M), false, true); this.group.add(this.slab); void LIT; void V; void quiet;
  }
  /** `x`: which place waits, `k`: how strongly (0 to 1), `pass`: where the light is that goes along the row, `much`: how strong. */
  show(x, k, pass = -9, much = 0) { this.wait.value.set(x, k, 0); this.pass.value.set(pass, much); }
}
