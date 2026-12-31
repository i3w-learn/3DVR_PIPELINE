/**
 * The teddy of "Our five senses" (indriya.js), with fur one wants to touch: over his plain body lie layers of the same net, each a little farther out, and in each
 * only the hairs that are that long are left. Where he is pressed (`press`) his body gives and the hairs lie down; when he is stroked they turn after the hand.
 * He sits 1 high; his middle is the ground under him, he looks along +z.
 */
import { Heap, tint } from './indriya-heap.js';
import { TAU, mix, patch, shady, smooth, some } from './indriya-stuff.js';

const LAYERS = 5, HONEY = '#b9742f', DARK = '#8d4f1c', PALE = '#e9c48c';
/** Egg-shaped parts: middle, half sizes, turned about z and x, colour, how long the fur is, how fine the net. */
const PARTS = [
  { c: [0, 0.29, 0], r: [0.235, 0.265, 0.2], hue: (n) => tint(HONEY, PALE, smooth((n[2] - 0.62) / 0.25) * smooth((0.75 - Math.abs(n[1])) / 0.3)), fur: 1, net: [9, 13] },
  { c: [0, 0.735, 0.02], r: [0.232, 0.212, 0.205], hue: () => tint(HONEY, HONEY, 0), fur: 1, net: [9, 13] },
  { c: [0, 0.675, 0.19], r: [0.105, 0.08, 0.075], hue: () => tint(PALE, PALE, 0), fur: 0.42, net: [5, 9] },
  ...[1, -1].flatMap((m) => [
    { c: [0.178 * m, 0.912, 0], r: [0.083, 0.083, 0.04], hue: (n) => tint(HONEY, PALE, smooth((n[2] - 0.55) / 0.3)), fur: 0.7, net: [6, 9] },
    { c: [0.258 * m, 0.345, 0.075], r: [0.07, 0.165, 0.07], z: 0.42 * m, x: -0.5, hue: () => tint(HONEY, DARK, 0.12), fur: 0.8, net: [6, 8] },
    { c: [0.158 * m, 0.09, 0.2], r: [0.083, 0.185, 0.085], z: 0.0, x: 1.42, y: 0.32 * m, hue: (n) => tint(HONEY, PALE, smooth((n[1] - 0.84) / 0.1)), fur: 0.75, net: [7, 9] },
  ]),
];


export class Bhalu {
  constructor(on, stuff) {
    this.group = new THREE.Group(); this.group.visible = false; on.add(this.group); this.u = { press: { value: new THREE.Vector4(0, 0, 0, 0) }, press2: { value: new THREE.Vector4(0, 0, 0, 0) }, comb: { value: new THREE.Vector3() }, squash: { value: 0 } };
    const P = [], N = [], C = [], L = [], idx = []; for (let l = 0; l < LAYERS; l += 1) for (const q of PARTS) {
      const from = P.length / 3, [rows, across] = q.net, M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q.x ?? 0, q.y ?? 0, q.z ?? 0, 'YZX')), v = new THREE.Vector3(), k = l / (LAYERS - 1);
      for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const a = (i / rows) * Math.PI, b = (j / across) * TAU, n = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)]; v.set(n[0] * q.r[0], n[1] * q.r[1], n[2] * q.r[2]).applyMatrix4(M); P.push(v.x + q.c[0], v.y + q.c[1], v.z + q.c[2]); v.set(n[0] / q.r[0], n[1] / q.r[1], n[2] / q.r[2]).normalize().applyMatrix4(M); N.push(v.x, v.y, v.z); C.push(...q.hue(n)); L.push(k, q.fur); }
      for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1; if (i) idx.push(a, c, b); if (i < rows - 1) idx.push(b, c, d); }
    }
    const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['fur', L, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); this.one = idx.length / LAYERS;
    const m = this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.7 }), give = `
uniform vec4 press; uniform vec4 press2; uniform vec3 comb; uniform float squash; attribute vec2 fur; varying vec2 vFur; varying vec3 vSkin;
vec3 given(vec3 p, vec3 n) { for (int i = 0; i < 2; i += 1) { vec4 q = i == 0 ? press : press2; float k = q.w * smoothstep(0.2, 0.0, distance(p, q.xyz)); p -= n * k * 0.085; } p.y *= 1.0 - 0.14 * squash; p.xz *= 1.0 + 0.1 * squash; return p; }`;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>${give}`], ['#include <begin_vertex>', `vFur = fur; vSkin = position; vec3 transformed = given(position, normal); { float flat2 = 1.0 - 0.7 * max(press.w * smoothstep(0.24, 0.04, distance(position, press.xyz)), press2.w * smoothstep(0.24, 0.04, distance(position, press2.xyz))), l = fur.x * fur.y * 0.052; transformed += normal * l * flat2 + (vec3(0.0, -0.5, 0.0) + comb) * l * fur.x; }`]]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec2 vFur; varying vec3 vSkin; uniform vec3 comb;
float some2(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`], ['#include <color_fragment>', `#include <color_fragment>
vec3 q = vSkin * 92.0 + 0.5 * sin(vSkin.yzx * 31.0); vec3 cell = floor(q); float own = some2(cell), long2 = 0.35 + 0.65 * own; if (vFur.x > 0.01) { /* no hair over his eyes and his nose */ if (distance(vec3(abs(vSkin.x), vSkin.yz), vec3(0.088, 0.775, 0.2)) < 0.044 || distance(vSkin, vec3(0.0, 0.717, 0.255)) < 0.036) discard; float thin = length(fract(q) - 0.5) / 0.78; if (vFur.x > long2 || thin > 1.0 - 0.72 * vFur.x / long2) discard; }
float curl = 0.5 + 0.5 * sin(vSkin.x * 47.0 + 2.0 * sin(vSkin.y * 39.0)) * sin(vSkin.y * 43.0 + vSkin.z * 37.0); diffuseColor.rgb *= mix(0.36, 1.12, vFur.x) * (0.82 + 0.26 * own) * (0.9 + 0.16 * curl);`],
        ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * vec3(1.0, 0.86, 0.62) * 0.9 * pow(away, 2.0) * vFur.x; }\n#include <opaque_fragment>']]);
    }; m.customProgramCacheKey = () => 'indriya-fur'; this.fur = shady(new THREE.Mesh(g, m), false, true); this.group.add(this.fur); this.g = g;
    // His shadow is thrown by the plain body alone.
    const low = this.low = new THREE.BufferGeometry(); low.setAttribute('position', g.getAttribute('position')); low.setIndex(idx.slice(0, this.one)); this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.shade = shady(new THREE.Mesh(low, this.none), true, false); this.group.add(this.shade);
    // Eyes, nose, a smile in thread, a red ribbon.
    const h = new Heap(), ball = (c, r, hue, trait, flat = 1) => h.net(6, 8, (a, b) => { const p = a * Math.PI, w = b * TAU; return [c[0] + Math.sin(p) * Math.sin(w) * r, c[1] + Math.cos(p) * r * flat, c[2] + Math.sin(p) * Math.cos(w) * r * 0.8]; }, hue, { trait, flip: true }), black = tint('#130806'), wet = [0.07, 0, 0, 0];
    for (const m2 of [1, -1]) ball([0.088 * m2, 0.775, 0.215], 0.029, black, wet); ball([0, 0.717, 0.268], 0.031, tint('#2a120b'), [0.32, 0, 0, 0], 0.72); const thread = tint('#3a1a0e'), P2 = (x) => [x, 0.652 - 0.022 * Math.cos((x / 0.055) * 1.57) + 0.006, 0.272 - 1.6 * x * x]; h.bar([[0, 0.7, 0.278], [0, 0.665, 0.277], [0, 0.638, 0.272]], 0.0042, thread, { rows: 3, across: 5 }); h.bar([-0.055, -0.03, 0, 0.03, 0.055].map((x) => P2(x)), 0.0042, thread, { rows: 8, across: 5 });
    const RED = (a, b) => tint('#a3151a', '#d3302e', 0.4 + 0.4 * Math.sin(b * TAU)), y = 0.535; h.net(2, 16, (a, b) => { const w = b * TAU, r = 0.172 + 0.02 * Math.sin(a * Math.PI); return [Math.sin(w) * r, y + (a - 0.5) * 0.05, 0.015 + Math.cos(w) * r * 0.98]; }, RED, { trait: [0.6, 0, 0, 0], flip: true }); for (const m2 of [1, -1]) { h.net(6, 8, (a, b) => { const w = b * TAU, o = Math.sin(Math.PI * Math.min(1, a * 0.94 + 0.03)) ** 0.6 * mix(0.3, 1, a); return [m2 * (0.012 + 0.125 * a), y + 0.0 + Math.cos(w) * 0.052 * o + 0.022 * a, 0.21 + Math.sin(w) * 0.02 * o - 0.05 * a * a]; }, RED, { trait: [0.6, 0, 0, 0], flip: m2 > 0 }); h.net(4, 2, (a, b) => [m2 * (0.01 + 0.055 * a) + (b - 0.5) * 0.045, y - 0.02 - 0.125 * a - (Math.abs(b - 0.5) < 0.1 && a > 0.9 ? -0.02 : 0), 0.212 + 0.018 * Math.sin(a * 3)], RED, { trait: [0.6, 0, 0, 0.2] }); } ball([0, y + 0.002, 0.222], 0.026, tint('#b41d1f'), [0.6, 0, 0, 0]); this.trim = h.mesh(stuff, false); this.group.add(this.trim); void some;
  }
  /** How deep the place `p` (his own measure) lies under the ends of his hairs as they lie now; below 0: it is free. `presses`: [x, y, z, how much]; the same dents as in the shader above. */
  deep(p, presses, comb = [0, 0, 0], squash = 0) {
    this.eggs ??= PARTS.map((q) => { const turn = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q.x ?? 0, q.y ?? 0, q.z ?? 0, 'YZX')); return { r: q.r, fur: q.fur, back: turn.clone().setPosition(...q.c).invert(), turn: turn.transpose(), l: new THREE.Vector3(), n: new THREE.Vector3(), w: new THREE.Vector3(), h: new THREE.Vector3() }; }); let most = -9; const wide = 1 + 0.1 * squash, x = p.x / wide, y = p.y / (1 - 0.14 * squash), z = p.z / wide;
    for (const { r, fur, back, turn, l, n, w, h } of this.eggs) {
      l.set(x, y, z).applyMatrix4(back); const k = Math.hypot(l.x / r[0], l.y / r[1], l.z / r[2]); if (k > 2.2) continue; n.set(l.x / r[0] ** 2, l.y / r[1] ** 2, l.z / r[2] ** 2); const steep = Math.max(1e-6, n.length()), under = (k * (1 - k)) / steep; n.divideScalar(steep); l.divideScalar(Math.max(k, 1e-3));
      let dent = 0, flat = 0; for (const q of presses) { const d = w.set(q[0], q[1], q[2]).applyMatrix4(back).distanceTo(l); dent += q[3] * smooth(1 - d / 0.2) * 0.085; flat = Math.max(flat, q[3] * smooth((0.24 - d) / 0.2)); }
      const hair = fur * 0.0416 * (1 - 0.7 * flat + n.dot(h.set(comb[0], comb[1] - 0.5, comb[2]).applyMatrix4(turn))); /* ears and legs are thin: they give less */ most = Math.max(most, under - dent * (Math.min(...r) < 0.1 ? 0.4 : 1) + Math.max(0, hair));
    }
    return most;
  }
  /** Where he is touched, in his own measure: two places [x, y, z, how much]; `comb`: which way his hairs are stroked; `squash` 0 to 1. */
  feel({ press = null, press2 = null, comb = [0, 0, 0], squash = 0 }) { const u = this.u; if (press) u.press.value.set(...press); else u.press.value.w = 0; if (press2) u.press2.value.set(...press2); else u.press2.value.w = 0; u.comb.value.set(...comb); u.squash.value = squash; this.trim.scale.set(1 + 0.1 * squash, 1 - 0.14 * squash, 1 + 0.1 * squash); }
  remove() { this.g.dispose(); this.low.dispose(); this.none.dispose(); this.stuff.dispose(); this.trim.geometry.dispose(); }
}
