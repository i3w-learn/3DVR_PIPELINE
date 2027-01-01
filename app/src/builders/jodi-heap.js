/**
 * Everything that is painted in "Count and match" lies on one heap (jodi.js): wood, leaves, petals, brass, clay and fruit are one net with one material,
 * so many things cost one draw. Each corner carries its colour and its `trait`: how rough, how much metal, how much light goes through it,
 * and how far the wind moves it. Its third number in `wood` says what it is of (`tag`): 1 wood, 2 a petal that breathes, 2.3 a petal, 3 a leaf, 4 wet fruit, 5 a drop
 * of water, 6 the skin of a mango, 7 the printed tablecloth (`print` says which point of its picture): each has its own fine lines.
 */
import { TAU, U, clamp01, dapple, numbers, patch, shady, smooth, some } from './jodi-stuff.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
let grain = null;
const lines = () => (grain ??= numbers(128, 256, (u, v) => { const w = u * 9 + 0.5 * Math.sin(v * TAU) + 0.35 * Math.sin(v * TAU * 2 + u * 9), ring = 0.5 + 0.5 * Math.sin(w * TAU), fine = some(Math.floor(u * 128), 3), k = 0.62 + 0.24 * ring + 0.14 * fine; return [k, k, k, 1]; }, { repeat: true }));
/** What its light does besides that of an ordinary surface: it goes through leaves and petals from behind. */
export function paint(cloth = null, leafy = 0) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side: THREE.DoubleSide, envMapIntensity: 0.85 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { beat: U.beat, wind: U.wind, breath: U.breath, grainMap: { value: lines() }, clothMap: { value: cloth }, leafy: { value: leafy } });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 trait; attribute vec3 wood; varying vec4 vTrait; varying vec3 vWood; uniform float beat; uniform float wind; uniform float breath;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvTrait = trait; vWood = wood; { float a = beat * 1.7 + position.x * 2.3 + position.y * 1.7, b = beat * 5.1 + position.x * 7.0 + position.z * 9.0; transformed += trait.w * (vec3(sin(a), 0.35 * sin(a * 1.31 + 1.0), 0.6 * cos(a * 0.83)) * 0.022 + vec3(sin(b), cos(b * 1.13), sin(b * 0.9 + 2.0)) * 0.008 * (wind - 1.0)); if (wood.z > 1.9 && wood.z < 2.1) transformed += normal * breath * wood.y * wood.y * (0.012 + 0.012 * sin(beat * 21.0 + wood.x * 5.0 + position.x * 40.0)); }']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec4 vTrait; varying vec3 vWood; uniform sampler2D grainMap; uniform sampler2D clothMap; uniform float leafy;'], ['#include <color_fragment>', `#include <color_fragment>
float kind = vWood.z;
if (kind > 0.5 && kind < 1.5) diffuseColor.rgb *= texture2D(grainMap, vWood.xy).rgb * vec3(1.18, 1.14, 1.08);
else if (kind > 1.9 && kind < 2.5) { float v = vWood.x * 24.0, w = fwidth(v), l = abs(fract(v) - 0.5) * 2.0; diffuseColor.rgb *= 1.0 - 0.3 * l * l * l * (1.0 - 0.7 * vWood.y) * smoothstep(0.7, 0.2, w); }
else if (kind > 2.5 && kind < 3.5) { float m = abs(vWood.x - 0.5) * 2.0, v = vWood.y * 9.0 - m * 2.2, w = fwidth(v), l = abs(fract(v) - 0.5) * 2.0, rib = smoothstep(0.1, 0.03, m) * smoothstep(1.0, 0.7, vWood.y); diffuseColor.rgb *= 1.0 + 0.5 * pow(l, 6.0) * smoothstep(0.7, 0.2, w) * (1.0 - m * 0.6) * smoothstep(0.02, 0.25, m) * smoothstep(0.0, 0.2, vWood.y) - 0.16 * (1.0 - l) + 0.4 * rib; }
else if (kind > 3.5 && kind < 4.5) { float v = vWood.y * 13.0 + 1.5 * sin(vWood.x * 25.0), l = 0.5 + 0.5 * sin(v * 6.28); diffuseColor.rgb *= 0.93 + 0.1 * l; }
else if (kind > 6.5) diffuseColor.rgb *= texture2D(clothMap, vWood.xy).rgb;
else if (kind > 5.5) { vec2 q = vWood.xy * vec2(34.0, 30.0), c = floor(q), f = fract(q) - 0.5; float n = fract(sin(dot(c, vec2(12.9, 78.2))) * 43758.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.62, 0.18), 0.4 * step(0.45, n) * smoothstep(0.2, 0.05, length(f - 0.3 * (n - 0.5))) * smoothstep(0.6, 0.2, fwidth(q.y))); }`], ['#include <roughnessmap_fragment>', 'float roughnessFactor = vTrait.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vTrait.y;'],
      ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { float n = dot(normal, directionalLights[i].direction); outgoingLight += diffuseColor.rgb * (kind > 1.9 && kind < 2.5 ? vec3(1.5, 0.5, 0.6) : vec3(1.05, 1.1, 0.55)) * directionalLights[i].color * RECIPROCAL_PI * vTrait.z * clamp(-n * 0.8 + 0.2, 0.0, 1.0); }
#endif
{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); vec3 fell = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
if (kind > 1.9 && kind < 2.5) outgoingLight += fell * vec3(0.85, 0.62, 0.7) * pow(away, 2.4);
else if (kind > 4.5 && kind < 5.5) {
#if NUM_DIR_LIGHTS > 0
  // Water gathers the sun: bright on the side away from it, a dark rim.
  float in2 = clamp(dot(normal, -directionalLights[0].direction) * 0.9 + 0.35, 0.0, 1.0); outgoingLight = reflectedLight.directSpecular + reflectedLight.indirectSpecular * 0.7 + fell * (0.62 - 0.4 * pow(away, 1.5)) + (diffuseColor.rgb * 0.95 + 0.04) * directionalLights[0].color * 0.2 * in2 * in2;
#endif
} }
#include <opaque_fragment>`]]);
    dapple(s, '0.0 + leafy');
  }; m.customProgramCacheKey = () => 'jodi-heap'; return m;
}
export const letGrainGo = () => { grain?.dispose(); grain = null; };

const PLAIN = [0.8, 0, 0, 0], hue = new THREE.Color(), hue2 = new THREE.Color();
/** A colour between two, as linear numbers. */
export const tint = (a, b = a, k = 0) => { hue.set(a); if (k) hue.lerp(hue2.set(b), clamp01(k)); return [hue.r, hue.g, hue.b]; };

export class Heap {
  constructor() { this.p = []; this.n = []; this.c = []; this.t = []; this.w = []; this.i = []; }
  /** A net of `rows` by `across`: `at(a, b)` gives a place, `color(a, b)` its colour, `trait` a list or `trait(a, b)`; `wood`: how often the grain runs round and along. */
  net(rows, across, at, color, { trait = PLAIN, wood = null, print = null, flip = false, tag = 0 } = {}) {
    const from = this.p.length / 3, g = new THREE.BufferGeometry(), p = [], idx = []; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const a = i / rows, b = j / across; p.push(...at(a, b)); this.c.push(...(typeof color === 'function' ? color(a, b) : color)); this.t.push(...(typeof trait === 'function' ? trait(a, b) : trait)); this.w.push(...(print ? [...print(a, b), tag] : wood ? [b * wood[0] + (wood[2] ?? 0), a * wood[1], 1] : [b, a, tag])); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.getAttribute('normal').array, W = across + 1;
    // Where a round closes, both edges look the same way.
    for (let i = 0; i <= rows; i += 1) { const a = i * W * 3, b = a + across * 3; if (Math.hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]) < 1e-5) for (let q = 0; q < 3; q += 1) { const v = N[a + q] + N[b + q]; N[a + q] = v; N[b + q] = v; } } g.dispose(); this.p.push(...p); this.n.push(...N); // A triangle with two corners in one place is nothing, and is left out.
    const one = (a, b) => Math.abs(p[a * 3] - p[b * 3]) + Math.abs(p[a * 3 + 1] - p[b * 3 + 1]) + Math.abs(p[a * 3 + 2] - p[b * 3 + 2]) < 1e-6; for (let k = 0; k < idx.length; k += 3) { const [a, b, c] = [idx[k], idx[k + 1], idx[k + 2]]; if (!one(a, b) && !one(b, c) && !one(a, c)) this.i.push(a + from, b + from, c + from); } return this;
  }
  /** Turned on a lathe: `profile` is [how wide, how high] from below; stood at `at`. */
  lathe(profile, at, color, how = {}) { const across = how.across ?? 14, rows = profile.length - 1; return this.net(rows, across, (a, b) => { const [r, y] = profile[Math.round(a * rows)], w = b * TAU; const p = [at[0] + Math.sin(w) * r, at[1] + y, at[2] + Math.cos(w) * r]; return how.lay ? how.lay(p) : p; }, typeof color === 'function' ? (a, b) => color(profile[Math.round(a * rows)][1], b) : color, { flip: false, ...how }); }
  /** A round bar along points. */
  bar(points, wide, color, how = {}) { const curve = new THREE.CatmullRomCurve3(points.map((q) => V(...q)), false, 'centripetal'), rows = how.rows ?? 8, across = how.across ?? 8, P = curve.getPoints(rows), F = curve.computeFrenetFrames(rows, false), r = typeof wide === 'function' ? wide : () => wide; return this.net(rows, across, (a, b) => { const i = Math.round(a * rows), w = b * TAU, q = r(a, b); return P[i].clone().addScaledVector(F.normals[i], Math.cos(w) * q).addScaledVector(F.binormals[i], Math.sin(w) * q).toArray(); }, color, { ...how }); }
  /** A soft-edged block. */
  block([x, y, z], [w, h, d], color, how = {}) { const q0 = how.round ?? 0.03, ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sz], c) => [0, 1, 2, 3].map((k) => { const an = c * Math.PI * 0.5 + (k / 3) * Math.PI * 0.5; void sx; void sz; return [Math.sign(Math.cos(c * Math.PI * 0.5 + 0.78)) * (w / 2 - q0) + Math.cos(an) * q0, Math.sign(Math.sin(c * Math.PI * 0.5 + 0.78)) * (d / 2 - q0) + Math.sin(an) * q0]; })), LAY = [[-1, 0.001], [-1, 1], [-1 + (2 * q0) / h, 1.0], [1 - (2 * q0) / h, 1.0], [1 - (0.5 * q0) / h, 1 - (0.3 * q0) / Math.min(w, d)], [1, 1 - (1.6 * q0) / Math.min(w, d)], [1, 0.001]]; return this.net(6, 16, (a, b) => { const [px, pz] = ring[Math.round(b * 16) % 16], [ly, k] = LAY[Math.round(a * 6)]; return [x + px * k, y + (ly * h) / 2, z + pz * k]; }, color, { flip: true, ...how }); }
  /** A leaf: from `at` along `way`, its face to `up`; folded a little along its rib and bent down. */
  leaf(at, way, up, long, wide, color, { bend = 0.35, fold = 0.25, sway = 1, thin = 0.34, rough = 0.95, net = [4, 2] } = {}) { const Y = V(...way).normalize(), Z = V(...up).addScaledVector(Y, -V(...up).dot(Y)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z); return this.net(net[0], net[1], (a, b) => { const e = Math.abs(b - 0.5) * 2, w = wide * Math.sin(Math.PI * Math.min(1, a * 0.97 + 0.02) ** 0.78) * (b - 0.5), z = (e ** 1.4) * fold * wide * Math.sin(Math.PI * a) - bend * long * a * a; return [at[0] + Y.x * a * long + X.x * w + Z.x * z, at[1] + Y.y * a * long + X.y * w + Z.y * z, at[2] + Y.z * a * long + X.z * w + Z.z * z]; }, typeof color === 'function' ? color : (a, b) => color.map((v, i) => v * (Math.abs(b - 0.5) < 0.1 ? [1.45, 1.3, 1.2][i] : 0.94) * (0.72 + 0.4 * a)), { trait: (a) => [rough, 0, thin, sway * (0.35 + 0.65 * a)] }); }
  mesh(stuff, casts = true) { const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['trait', this.t, 4], ['wood', this.w, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(this.i); g.computeBoundingSphere(); return shady(new THREE.Mesh(g, stuff), casts, true); }
}
void smooth;
