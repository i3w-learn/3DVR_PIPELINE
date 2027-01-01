/**
 * The milkweed (aak, मदार) of "How a butterfly grows" (madar.js): a stem with broad, thick, waxy leaves, and a bare twig above them.
 *
 * All sizes are in the bush's own metres: the big leaf is 1.9 long, which stands for the 14 cm of a real one, and every animal is as large beside it as in
 * life. `P(u, v)` is a place on the big leaf: u from its base (0) to its tip (1), v from the lower edge (-1) to the upper (1); `flat(u, v)` the same place
 * in the leaf's own plane, in metres: there the bites are.
 *
 * BITES are rounds taken out of the leaf (`bites`, each [x, y, radius] in its own plane). The leaf is five thin sheets, one behind the other, so where it is
 * bitten its pale thick flesh is seen. Registers nothing.
 */
import { Heap, U, clamp01, mix, patch, pipe, quiet, shady, smooth, some, V } from './madar-stuff.js';

export const LONG = 1.9, THICK = 0.016, MOST = 28;
const HALF = 0.43, BASE = V(0.98, -0.2, 0.02), UP = 0.40, LEAN = -0.42;
const A = V(-Math.cos(UP), Math.sin(UP), 0.06).normalize(), C0 = V(Math.sin(UP), Math.cos(UP), 0).addScaledVector(A, -V(Math.sin(UP), Math.cos(UP), 0).dot(A)).normalize(), N0 = V().crossVectors(C0, A).normalize(), C = C0.clone().multiplyScalar(Math.cos(LEAN)).addScaledVector(N0, Math.sin(LEAN)), N = V().crossVectors(C, A).normalize();
/** Half the leaf's width at `u`. */
export const half = (u) => { const k = clamp01(u); return HALF * Math.max(0.02, 1.88 * (k + 0.006) ** 0.44 * Math.max(0, 1 - k) ** 0.45 * (1 + 0.012 * Math.sin(k * 31))); };
export const flat = (u, v) => [u * LONG, v * half(u)];
export function P(u, v, lift = 0, out = V()) {
  const w = half(u), y = v * w, a = Math.abs(v), z = 0.16 * a ** 1.4 * w + 0.030 * a * a * Math.sin(u * 13 + (v > 0 ? 0 : 1.7)) - 0.17 * (u - 0.35) ** 2 * (u > 0.35 ? 1 : 0.4) + lift;
  return out.copy(BASE).addScaledVector(A, u * LONG).addScaledVector(C, y).addScaledVector(N, z);
}
/** Straight up from the leaf's face, and straight out from its upper edge. */
export const face = (u, v) => { const a = P(Math.min(1, u + 0.01), v), b = P(Math.max(0, u - 0.01), v), c = P(u, v + 0.02), d = P(u, v - 0.02), n = V().crossVectors(c.sub(d), a.sub(b)).normalize(); return n.dot(N) < 0 ? n.negate() : n; };
export const ALONG = A, ACROSS = C, FRONT = N;
/** From the leaf's plane back to u and v. */
export const onLeaf = (x, y) => { const u = x / LONG; return [u, y / half(u)]; };

/** The twig: where it is at `k` (0 its tip at the left, 1 where it leaves the picture). */
const TWIG = [[0.0, 1.062, 0.02, 0.008], [0.06, 1.052, 0.01, 0.015], [0.14, 1.047, 0.0, 0.021], [0.35, 1.075, 0.0, 0.025], [0.7, 1.10, -0.02, 0.030], [1.2, 1.17, -0.06, 0.036], [1.9, 1.30, -0.12, 0.043], [3.2, 1.62, -0.25, 0.052], [4.6, 1.95, -0.45, 0.06]];
/** Where the pupa hangs. */
export const HANG = V(0.16, 1.048 - 0.021, 0.0);

function sheetOf(nu, nv, at, deep, own) { const p = [], f = [], d = [], idx = []; for (let i = 0; i <= nu; i += 1) for (let j = 0; j <= nv; j += 1) { const u = i / nu, v = (j / nv) * 2 - 1, q = at(u, v); p.push(q.x, q.y, q.z); f.push(...flat(u, v)); d.push(deep, own); } for (let i = 0; i < nu; i += 1) for (let j = 0; j < nv; j += 1) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('flat2', new THREE.Float32BufferAttribute(f, 2)); g.setAttribute('deep', new THREE.Float32BufferAttribute(d, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const joined = (list) => { const g = new THREE.BufferGeometry(), idx = []; let from = 0; for (const [n, size] of [['position', 3], ['normal', 3], ['flat2', 2], ['deep', 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(list.flatMap((q) => Array.from(q.getAttribute(n).array)), size)); for (const q of list) { for (const i of q.index.array) idx.push(i + from); from += q.getAttribute('position').count; } g.setIndex(idx); list.forEach((q) => q.dispose()); return g; };

/** One whole leaf for itself: its middle at 0, its tip towards +x, its face towards +z. */
export const small = () => { const g = sheetOf(14, 6, (u, v) => P(u, v), -1, 1.05), m = new THREE.Matrix4().makeBasis(A, C, N).transpose(); g.applyMatrix4(m.multiply(new THREE.Matrix4().makeTranslation(...P(0.5, 0).negate().toArray()))); g.computeVertexNormals(); return g; };
/** What a leaf is made of: a waxy grey-green with a pale midrib; soft broad veins, no lines; the sun shines through it. */
export function leafStuff(u) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.46, side: THREE.DoubleSide, alphaToCoverage: true, envMapIntensity: 0.55 });
  m.onBeforeCompile = (s) => {
    s.uniforms.bites = u.bites; s.uniforms.many = u.many; s.uniforms.fresh = u.fresh; s.uniforms.gone = u.gone;
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec2 flat2; attribute vec2 deep; varying vec2 vF; varying vec2 vD;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvF = flat2; vD = deep;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec2 vF; varying vec2 vD; uniform vec4 bites[${MOST}]; uniform int many; uniform float fresh; uniform vec2 gone; float cut; float bump; float thin; float fineV; float ribs;
float h2(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y * 7.13); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
float grain(vec2 p, float f) { float w = fwidth(p.x) + fwidth(p.y); return (vn(p * f) - 0.5) * (1.0 - smoothstep(0.25, 0.9, w * f)); }`],
    ['#include <color_fragment>', `{
  cut = 1.0; if (vD.x >= 0.0) for (int i = 0; i < ${MOST}; i += 1) { if (i >= many) break; vec4 b = bites[i]; vec2 q = vF - b.xy; float a = atan(q.y, q.x); cut = min(cut, length(q) - b.z * (1.0 + 0.014 * sin(a * 9.0 + b.w) + 0.008 * sin(a * 17.0 + b.w * 2.0))); }
  // What is left tipward of the bites is eaten too: a front with round scallops, which goes on with them. (gone: where it is, and how far it leans.)
  if (vD.x >= 0.0 && gone.x < 5.0) { float s = vF.y * 7.4 + 0.6, sc = abs(fract(s) - 0.5); cut = min(cut, gone.x + gone.y * (vF.y + 0.1) - 0.055 * (1.0 - 4.0 * sc * sc) + 0.05 - vF.x); }
  float w = fwidth(cut) + 1e-5; diffuseColor.a = clamp(cut / w + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.05) discard;
  vec2 p = vF; float y = abs(p.y), mid = 0.021 * (1.0 - 0.72 * clamp(p.x / ${LONG.toFixed(1)}, 0.0, 1.0)), rib = 1.0 - smoothstep(mid * 0.55, mid * 1.25, y);
  float q = (p.x - 0.62 * y + 0.55 * y * y) / 0.155 + 0.5 * step(0.0, p.y), s = abs(fract(q) - 0.5) * 0.155, edge = (1.0 - smoothstep(0.18, 0.40, y)), vein = (1.0 - smoothstep(0.0, 0.0165, s)) * (1.0 - rib) * edge; float hill = smoothstep(0.0, 0.0775, s) * (1.0 - rib);
  float cloud = 0.6 * (vn(p * 3.1 + 7.0) - 0.5) + 0.4 * (vn(p * 9.0) - 0.5), fine = grain(p, 60.0) + 0.7 * grain(p, 210.0) + 0.6 * grain(p, 900.0) + 0.6 * grain(p, 3600.0);
  vec3 green = mix(vec3(0.036, 0.112, 0.022), vec3(0.070, 0.172, 0.034), 0.5 + cloud), bloom = vec3(0.24, 0.36, 0.20);
  vec3 c = mix(green, bloom, 0.13 + 0.20 * cloud + 0.07 * hill); c *= 1.0 + 0.20 * fine; // small veins between the large ones, soft and pale: a net seen only from near
  { vec2 k = vec2(q * 2.6 + 0.35 * vn(p * 9.0), y / 0.052 + 0.9 * vn(p * 14.0 + 3.0)), f2 = abs(fract(k) - 0.5), wk = fwidth(k); fineV = max((1.0 - smoothstep(0.02, 0.085, 0.5 - f2.x)) * (1.0 - smoothstep(0.10, 0.30, wk.x)), (1.0 - smoothstep(0.02, 0.10, 0.5 - f2.y)) * (1.0 - smoothstep(0.10, 0.30, wk.y))) * (1.0 - rib) * (1.0 - vein) * mix(0.28, 1.0, smoothstep(0.012, 0.035, wk.x)); }
  c = mix(c, vec3(0.21, 0.33, 0.105), 0.22 * fineV); c = mix(c, vec3(0.27, 0.38, 0.14), 0.55 * vein); c = mix(c, vec3(0.46, 0.53, 0.30), 0.85 * rib);
  float under = vD.x > 0.99 ? 1.0 : 0.0; c = mix(c, c * 0.9 + vec3(0.05, 0.06, 0.045), under);
  if (vD.x > 0.01 && vD.x < 0.99) c = vec3(0.40, 0.50, 0.20);
  float rim = vD.x >= 0.0 ? 1.0 - smoothstep(0.0, 0.010, cut) : 0.0; c = mix(c, vec3(0.40, 0.50, 0.20), 0.75 * rim); bump = 0.0030 * hill + 0.0035 * rib + 0.0014 * vein + 0.0011 * grain(p, 60.0) + 0.0003 * grain(p, 210.0) + 0.00006 * grain(p, 900.0) + 0.00002 * grain(p, 3600.0); thin = 1.0 - 0.55 * rib; ribs = max(0.75 * vein, 0.38 * fineV); c *= vD.y; diffuseColor.rgb = c;
}`],
    ['#include <normal_fragment_maps>', '{ vec3 vp = -vViewPosition, dx = dFdx(vp), dy = dFdy(vp); float unit = length(dx) / max(1e-6, length(dFdx(vF))); float hx = dFdx(bump) * unit, hy = dFdy(bump) * unit; vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 g = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - 0.9 * g); }'],
    ['#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / 0.10;'],
    ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ float back = 0.0; vec3 hue = vec3(0.0); for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) hue += directionalLights[i].color * max(0.0, -dot(normal, directionalLights[i].direction)); outgoingLight += hue * thin * mix(diffuseColor.rgb * vec3(1.25, 1.20, 0.30), vec3(0.34, 0.36, 0.075), 0.10 + 0.30 * ribs) * 0.34;
  float down_ = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + hue * 0.03) * 0.8 * down_; }
#endif
#include <opaque_fragment>`]]);
  }; m.customProgramCacheKey = () => 'madar-leaf'; return m;
}
/** Bark and green stem. */
function woodStuff() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.4 }); m.onBeforeCompile = (s) => {
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vO; varying vec3 vP; varying float vHigh;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvO = own; vP = position; vHigh = (modelMatrix * vec4(position, 1.0)).y;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec4 vO; varying vec3 vP; varying float vHigh; float h3(vec3 p) { p = fract(p * vec3(0.1031, 0.1137, 0.1373)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z * 9.7); } float vn3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }'],
      ['#include <color_fragment>', 'if (vHigh < -0.01) discard; { float n = vn3(vP * vec3(22.0, 60.0, 60.0)) * 0.6 + vn3(vP * vec3(70.0, 190.0, 190.0)) * 0.4; if (vO.x < 0.5) diffuseColor.rgb = mix(vec3(0.115, 0.070, 0.042), vec3(0.30, 0.215, 0.140), n); else if (vO.x < 1.5) { float m = vn3(vP * vec3(30.0, 9.0, 30.0)); diffuseColor.rgb = mix(vec3(0.21, 0.30, 0.13), vec3(0.36, 0.44, 0.26), m) * (0.9 + 0.2 * n); } else diffuseColor.rgb = mix(vec3(0.60, 0.50, 0.58), vec3(0.36, 0.25, 0.42), smoothstep(0.2, 0.9, vO.z)); diffuseColor.rgb *= mix(0.45, 1.0, smoothstep(0.0, 0.22, vHigh)); }']]);
  }; m.customProgramCacheKey = () => 'madar-wood'; return m;
}

export class Patta {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.u = { bites: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, many: { value: 0 }, fresh: { value: 0 }, gone: { value: new THREE.Vector2(9, 0) } };
    const list = [[0, 46, 14], [0.25, 40, 8], [0.5, 40, 8], [0.75, 40, 8], [1, 40, 8]].map(([k, a, b]) => sheetOf(a, b, (u, v) => P(u, v, -THICK * k * (1 - 0.6 * Math.abs(v) ** 6)), k, 1));
    // The other leaves of the bush: the same leaf, turned about the stem, higher and lower.
    const more = (m, dim) => { const g = sheetOf(22, 8, (u, v) => P(u, v).sub(BASE), -1, dim); g.applyMatrix4(m); g.computeVertexNormals(); return g; }, T = (x, y, z, ry, rz, k, rx = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(k, k, k));
    const others = [more(T(1.08, 0.02, -0.02, 2.75, 0.1, 0.92), 0.86), more(T(0.98, -0.95, -0.1, 0.55, 0.12, 0.95, -0.25), 0.74), more(T(1.1, -1.0, -0.1, 2.5, 0.0, 0.9, -0.2), 0.7), more(T(0.98, 1.5, -0.1, 0.3, -0.1, 0.8), 0.9), more(T(1.02, 1.55, -0.1, 2.9, -0.05, 0.8), 0.86)];
    this.leaves = shady(new THREE.Mesh(joined(list), leafStuff(this.u)), false, true); this.leaves.frustumCulled = false; this.group.add(this.leaves); this.others = shady(new THREE.Mesh(joined(others), this.leaves.material), false, true); this.others.frustumCulled = false; this.group.add(this.others);
    const h = new Heap(); h.add(pipe([[1.10, -3.2, -0.12, 0.085], [1.06, -1.6, -0.08, 0.075], [1.03, -0.95, -0.06, 0.07], [1.02, -0.2, -0.05, 0.062], [1.04, 0.5, -0.06, 0.056], [1.05, 1.5, -0.1, 0.05], [1.02, 2.6, -0.14, 0.04], [1.0, 3.6, -0.2, 0.03]], 10), 1); 
    const tw = new Heap(); tw.add(pipe(TWIG, 10, true), 0);
    for (const [x, y, s] of [[0.44, 1.082, 1], [0.95, 1.135, 1]]) tw.add(pipe([[x, y, 0, 0.012], [x - 0.03, y + s * 0.035, 0.01, 0.010], [x - 0.045, y + s * 0.055, 0.014, 0.004]], 6, true), 0);
    this.wood = h.mesh(woodStuff()); this.group.add(this.wood); this.twig = tw.mesh(this.wood.material); this.group.add(this.twig);
    const small = [more(T(0.005, 1.062, 0.02, 0.2, -1.35, 0.078), 1.1), more(T(0.015, 1.062, 0.02, 1.9, -0.25, 0.064), 1.0)]; this.tip = shady(new THREE.Mesh(joined(small), this.leaves.material), false, true); this.tip.frustumCulled = false; this.group.add(this.tip); void quiet; void some; void mix; void smooth; void U;
  }
  /** `list`: [x, y, radius] of every bite so far, in the leaf's own plane. */
  bitten(list, front = 9) { this.u.gone.value.set(front, 0.10); const B = this.u.bites.value, n = Math.min(MOST, list.length); for (let i = 0; i < n; i += 1) B[i].set(list[i][0], list[i][1], Math.max(0.0001, list[i][2]), i * 1.7); this.u.many.value = n; }
  remove() { for (const m of [this.leaves, this.others, this.wood, this.twig, this.tip]) m.geometry.dispose(); this.leaves.material.dispose(); this.wood.material.dispose(); }
}
