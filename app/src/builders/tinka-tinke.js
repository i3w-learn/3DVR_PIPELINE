/**
 * FIBRES of "Birds and their nests" (tinka.js): straws, sticks, strips of grass, roots and thread, each a single bent one. A nest is some hundreds of them (tinka-ghonsla.js), drawn
 * in one go. A fibre is a bow through three points; a round one is a narrow band that always turns its face to who looks and is shaded round, a flat one lies as its own `n` says.
 *
 * Every fibre has its turn (`order`, 0 to 1): `grown` says how far the nest has come, and the fibre whose turn it is runs in from its first end to its last, as a beak pulls it. So a
 * nest at every moment is a pure sum of one number. Registers nothing.
 */
import { U, patch, shady } from './tinka-stuff.js';

const HEAD = `#include <common>
attribute vec3 fa; attribute vec3 fb; attribute vec3 fc; attribute vec3 fn; attribute vec4 fl; attribute vec3 fh; uniform float grown, stir, beat, loose; varying vec3 vHue; varying vec4 vFib;
/* fl: half as wide as it is, whose turn, a number of its own, 0 round or 1 flat */
vec3 bow(float t) { float q = 1.0 - t; vec3 p = fa * q * q + fb * 2.0 * q * t + fc * t * t; float w = fl.x * (1.0 - step(0.5, fl.w)); p += w * 0.55 * vec3(sin(t * 9.0 + fl.z * 40.0), cos(t * 7.0 + fl.z * 60.0), sin(t * 11.0 + fl.z * 20.0)); p += stir * 0.012 * sin(beat * 23.0 + fl.z * 50.0) * vec3(0.6, 1.0, 0.5) * t; return p; }`;
const BODY = (shade) => `float k_ = clamp((grown - fl.y) / 0.018 + 0.0, 0.0, 1.0); k_ = grown >= 0.9999 ? 1.0 : k_; float t_ = uv.y * k_; vec3 c_ = bow(t_), d_ = bow(min(1.0, t_ + 0.04)) - bow(max(0.0, t_ - 0.04)); d_ = normalize(d_ + vec3(1e-5, 2e-5, 1e-5));
 vec3 eye_ = ${shade ? '(inverse(modelViewMatrix) * vec4(0.0, 0.0, 1.0, 0.0)).xyz' : '(inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - c_'}; vec3 out_ = mix(eye_, fn, step(0.5, fl.w)); vec3 side_ = normalize(cross(d_, out_) + vec3(1e-6)); vec3 up_ = normalize(cross(side_, d_));
 float e_ = min(uv.y, 1.0 - uv.y), thin_ = mix(0.42, 1.0, smoothstep(0.0, 0.10, e_)) * mix(1.0, mix(0.25, 1.0, smoothstep(0.0, 0.35, 1.0 - uv.y)), step(0.5, fl.w)); vec3 transformed = c_ + side_ * position.x * fl.x * 2.0 * thin_ * step(0.002, k_);`;

export function fibreStuff() {
  const own = { grown: { value: 1 }, stir: { value: 0 }, loose: { value: 0 }, dim: { value: 1 } }, m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { beat: U.beat, ...own });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', HEAD], ['#include <beginnormal_vertex>', `${BODY(false)}\n vec3 objectNormal = up_; vHue = fh; vFib = vec4(uv.x * 2.0 - 1.0, uv.y * distance(fa, fc) + fl.z * 7.0, fl.z, fl.w);`], ['#include <begin_vertex>', '']]);
    s.vertexShader = s.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vSide = normalize(normalMatrix * side_);').replace('void main() {', 'varying vec3 vSide;\nvoid main() {');
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vHue; varying vec4 vFib; varying vec3 vSide; uniform float dim; float dots_(vec2 p) { return fract(sin(dot(floor(p), vec2(12.99, 78.23))) * 43758.5); } float soft_(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots_(i), dots_(i + vec2(1.0, 0.0)), f.x), mix(dots_(i + vec2(0.0, 1.0)), dots_(i + vec2(1.0, 1.0)), f.x), f.y); }'],
      ['#include <color_fragment>', `{ float a = vFib.x, line = soft_(vec2(a * 3.2 + vFib.z * 90.0, vFib.y * 14.0)), patchy = soft_(vec2(vFib.z * 31.0, vFib.y * 9.0)); diffuseColor.rgb = vHue * (0.70 + 0.34 * line + 0.26 * patchy) * dim; if (vFib.w > 0.5) diffuseColor.rgb *= 0.86 + 0.24 * smoothstep(0.0, 0.35, abs(a)) - 0.12 * smoothstep(0.75, 1.0, abs(a)); }`],
      ['#include <normal_fragment_maps>', '{ float a = clamp(vFib.x, -0.96, 0.96), k = vFib.w > 0.5 ? 0.45 : 1.0; vec3 s1 = normalize(vSide) * (dot(vSide, vSide) > 0.0 ? 1.0 : 0.0); vec3 n1 = normal; if (dot(n1, vViewPosition) < 0.0) n1 = -n1; normal = normalize(n1 * sqrt(1.0 - k * a * a) + s1 * a * k); }'],
      ['#include <opaque_fragment>', '{ /* the sun comes a little through straw and grass */ float b = 0.0;\n#if NUM_DIR_LIGHTS > 0\n b = clamp(-dot(normal, directionalLights[0].direction), 0.0, 1.0) * 0.25;\n outgoingLight += diffuseColor.rgb * directionalLights[0].color * b * 0.16;\n#endif\n }\n#include <opaque_fragment>']]);
  }; m.customProgramCacheKey = () => 'tinka-fibre';
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = (s) => { Object.assign(s.uniforms, { beat: U.beat, ...own }); s.vertexShader = patch(s.vertexShader, [['#include <common>', HEAD], ['#include <begin_vertex>', `${BODY(true)} vHue = fh; vFib = vec4(0.0);`]]); }; d.customProgramCacheKey = () => 'tinka-fibre-shade';
  return { m, d, own };
}
/** The band that all fibres are drawn from. */
const band = (n) => { const p = [], uv = [], nn = [], index = []; for (let i = 0; i <= n; i += 1) for (const x of [-0.5, 0.5]) { p.push(x, i / n, 0); uv.push(x + 0.5, i / n); nn.push(0, 0, 1); } for (let i = 0; i < n; i += 1) index.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2); return { p, uv, nn, index }; };
const C = new THREE.Color();

/** `list`: fibres { a, b, c: its three points, r: half its width, n: which way a flat one faces, hue, order, flat }. `most`: room for so many (for things held in a beak, set anew each frame). */
export class Tinke {
  constructor(on, list, { fine = 5, casts = true, most = list.length, sorted = true } = {}) {
    if (sorted) { list = [...list].sort((p, q) => (p.order ?? 0) - (q.order ?? 0)); } const b = band(fine), g = this.g = new THREE.InstancedBufferGeometry(), n = Math.max(most, 1); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nn, 3)); g.setIndex(b.index);
    this.A = Object.fromEntries([['fa', 3], ['fb', 3], ['fc', 3], ['fn', 3], ['fl', 4], ['fh', 3]].map(([k, z]) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * z), z); g.setAttribute(k, a); return [k, a]; })); this.orders = list.map((f) => f.order ?? 0); this.list = list; list.forEach((f, i) => this.set(i, f, i)); g.instanceCount = list.length; this.many = list.length; const s = this.stuff = fibreStuff(), mesh = this.mesh = shady(new THREE.Mesh(g, s.m), casts); mesh.customDepthMaterial = s.d; mesh.frustumCulled = false; on.add(mesh); this.fine = fine;
  }
  set(i, { a, b, c, r, n = [0, 1, 0], hue = '#b89a5c', order = 0, flat = false, own }, seed = i) { const { fa, fb, fc, fn, fl, fh } = this.A; fa.setXYZ(i, ...a); fb.setXYZ(i, ...b); fc.setXYZ(i, ...c); fn.setXYZ(i, ...n); fl.setXYZW(i, r, order, own ?? ((seed * 0.6180339) % 1), flat ? 1 : 0); if (typeof hue === 'string') C.set(hue); else C.setRGB(...hue); fh.setXYZ(i, C.r, C.g, C.b); }
  /** So far the nest has grown, 0 to 1. What has not come yet is not drawn. */
  grow(k) { this.stuff.own.grown.value = k; let n = this.many; if (k < 0.9999) { let lo = 0, hi = this.many; while (lo < hi) { const m = (lo + hi) >> 1; if (this.orders[m] <= k) lo = m + 1; else hi = m; } n = lo; } this.g.instanceCount = Math.ceil(n * (this.part ?? 1)); this.mesh.visible = n > 0; }
  /** Held things: `list` as above, this very moment. */
  now(list) { list.forEach((f, i) => this.set(i, { ...f, order: -1 }, f.seed ?? i)); this.g.instanceCount = list.length; this.mesh.visible = list.length > 0; for (const a of Object.values(this.A)) a.needsUpdate = true; }
  stir(k) { this.stuff.own.stir.value = k; }
  get triangles() { return this.g.instanceCount * this.fine * 2; }
  remove() { this.mesh.removeFromParent(); this.g.dispose(); this.stuff.m.dispose(); this.stuff.d.dispose(); }
}
