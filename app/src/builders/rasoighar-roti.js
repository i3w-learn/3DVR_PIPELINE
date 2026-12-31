/**
 * The roti of "Things in our kitchen" (rasoighar.js), from a ball of dough to a balloon.
 *
 * One closed skin whose shape is worked out in the program: a ball, pressed flat, rolled out wider and thinner (the dough keeps its volume), dented where the pin
 * lies on it, then on the hot iron: blisters rise here and there, join, and the whole roti fills like a balloon, its rim lifting off the iron. The browning follows a
 * picture of numbers (tools/build/rasoighar-pictures.js): each place has its own moment.
 *
 * `shape({ r, thick, round })`: radius, half height, how ball-like it is (1 a ball, 0 a flat cake). `puff`, `blister`, `cook` 0 to 1. Registers nothing.
 */
import { TAU, U, patch, picture, shady } from './rasoighar-stuff.js';
import { MORNING, sunlit } from './rasoighar-dhoop.js';

let numbersOf = null, users = 0;
export class Roti {
  constructor(on, { rings = 22, round = 56, own = 0 } = {}) {
    users += 1; numbersOf ??= picture('rasoighar_roti.webp', { raw: true }); const g = new THREE.BufferGeometry(), at = [], list = [], all = rings * 2; for (let i = 0; i <= all; i += 1) for (let j = 0; j <= round; j += 1) { const k = i / all, up = k < 0.5, d = up ? k * 2 : (1 - k) * 2; at.push(Math.sin((d * Math.PI) / 2) ** 0.9, (j / round) * TAU, up ? 1 : -1); } for (let i = 0; i < all; i += 1) for (let j = 0; j < round; j += 1) { const a = i * (round + 1) + j, b = a + round + 1; list.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(at.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(list);
    const u = this.u = { form: { value: new THREE.Vector4(0.028, 0.028, 1, own) }, puff: { value: 0 }, blister: { value: 0 }, cook: { value: 0 }, under: { value: 0 }, pin: { value: new THREE.Vector4(0, 1, 0, 0.0205) }, fold: { value: 0 }, spots: { value: numbersOf }, setAt: U.setAt, setSize: U.setSize, curtain: U.curtain, stir: { value: 0 }, beat: U.beat };
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86, metalness: 0 });
    const SHAPE = /* glsl */ `uniform vec4 form, pin; uniform float puff, blister, fold, stir, beat; uniform sampler2D spots;
vec2 lay(float d, float a) { return vec2(sin(a), cos(a)) * d; }
vec3 skin(float d, float a, float s) {
  float uneven = 1.0 + (1.0 - form.z) * (0.028 * sin(a * 2.0 + form.w * 5.0) + 0.018 * sin(a * 3.0 + 1.0 + form.w) + 0.007 * sin(a * 7.0 + form.w * 3.0)); vec2 q = lay(d, a); vec4 N = texture2D(spots, q * 0.5 + 0.5); float n = mix(7.0, 2.0, form.z), fall = pow(max(1.0 - pow(min(d, 1.0), n), 0.0), 1.0 / n), R = form.x * uneven * (1.0 - 0.055 * puff), h = form.y; vec3 p = vec3(q.x * R, h + s * h * fall, q.y * R);
  float dome = pow(max(1.0 - pow(min(d, 1.0), 2.3), 0.0), 0.62), swell = (0.92 + 0.10 * sin(q.x * 3.0 + form.w) * cos(q.y * 2.4) + 0.12 * (N.g - 0.3) * (1.0 - 0.6 * puff)); float full = 0.54 * form.x; float lift = puff * full * 0.44 * smoothstep(0.25, 1.0, d);
  if (s > 0.0) p.y += max(puff * full * dome * swell, blister * 0.012 * N.g * smoothstep(1.0, 0.8, d)) + lift; else p.y += lift + blister * 0.0012 * smoothstep(0.6, 1.0, d);
  p.y -= fold * (p.x * p.x * 0.7 + p.z * p.z) / max(form.x, 0.01) * 0.55; p.y += puff * 0.0012 * sin(beat * 9.0 + d * 5.0) * stir * dome;
  // Under the pin: a dent across, and a soft roll of dough before it.
  float c = cos(pin.z), sn = sin(pin.z), along = p.x * sn + p.z * c - pin.x, D = abs(along), rp = pin.w; float low = D < rp ? pin.y - sqrt(max(rp * rp - D * D, 0.0)) : 1.0; p.y = min(p.y, max(low, 0.0006)); return p; }`;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SHAPE}\nuniform vec3 setAt; uniform float setSize; varying vec3 vAt; varying vec2 vLay; varying float vSide, vD;`],
      ['#include <beginnormal_vertex>', 'vec3 P0 = skin(position.x, position.y, position.z); float e1 = 0.016, dd = position.x > 0.5 ? -e1 : e1; vec3 A = skin(max(position.x + dd, 0.001), position.y, position.z) - P0, B = skin(max(position.x, 0.02), position.y + 0.05, position.z) - skin(max(position.x, 0.02), position.y - 0.05, position.z); vec3 objectNormal = position.x > 0.985 ? vec3(sin(position.y), 0.25 * position.z, cos(position.y)) : cross(A, B) * sign(dd) * position.z; objectNormal = length(objectNormal) > 1e-12 ? normalize(objectNormal) : vec3(0.0, position.z, 0.0); if (dot(objectNormal, vec3(0.0, position.z, 0.0)) < 0.0 && position.x < 0.9) objectNormal = -objectNormal;'],
      ['#include <begin_vertex>', 'vec3 transformed = P0; vLay = lay(mix(position.x, asin(min(position.x, 1.0)) * 0.6366, 0.62 * puff), position.y); vSide = position.z; vD = position.x;'], ['#include <project_vertex>', '#include <project_vertex>\nvAt = ((modelMatrix * vec4(transformed, 1.0)).xyz - setAt) / setSize;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vAt; varying vec2 vLay; varying float vSide, vD; uniform sampler2D spots; uniform float cook, under, puff, setSize; uniform vec4 form; ${MORNING}
vec3 bend(vec3 N, float h, float face) { vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize((abs(det) + 1e-12) * N - g); }`],
        ['#include <color_fragment>', /* glsl */ `#include <color_fragment>
vec2 L = vSide > 0.0 ? vLay : vec2(-vLay.x, vLay.y).yx; float cs = cos(form.w * 2.3), sn = sin(form.w * 2.3); L = mat2(cs, sn, -sn, cs) * L; vec4 S = texture2D(spots, L * 0.485 + 0.5), F = texture2D(spots, L * 1.7 + 0.21); float K = vSide > 0.0 ? cook : under;
vec3 raw = vec3(0.60, 0.44, 0.255), done = vec3(0.64, 0.465, 0.26); vec3 c = mix(raw, done, smoothstep(0.0, 0.5, K)); c *= 0.94 + 0.12 * F.r; c = mix(c, vec3(0.74, 0.66, 0.52), 0.32 * smoothstep(0.45, 0.8, F.g) * (1.0 - form.z)); // flour
float brown = smoothstep(1.0 - 0.72 * K, 1.18 - 0.5 * K, S.r + 0.25 * K * S.g), tan0 = smoothstep(0.9 - 0.65 * K, 1.5 - 0.7 * K, S.r + 0.2 * S.g); c = mix(c, vec3(0.50, 0.28, 0.10), 0.55 * tan0 * step(0.02, K)); c = mix(c, vec3(0.26, 0.105, 0.03), 0.88 * brown * step(0.02, K)); c = mix(c, vec3(0.085, 0.036, 0.016), 0.8 * smoothstep(0.55, 1.0, K) * S.b); diffuseColor.rgb = c; float relief = 0.0011 * S.g * K + 0.00035 * F.g - 0.0006 * brown;`],
        ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bend(normal, relief * setSize, faceDirection);'], ['#include <lights_fragment_begin>', sunlit('vAt')],
        // Light goes a little way into dough, and through the skin of a full roti.
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nvec3 sunIn = directionalLights[0].color * morning(vAt); float wrap = clamp(0.5 - 0.5 * dot(normal, directionalLights[0].direction), 0.0, 1.0); reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.72, 0.40) * sunIn * (0.05 + 0.10 * puff) * wrap;\n#endif'], ['#include <opaque_fragment>', 'if (!(dot(outgoingLight, vec3(1.0)) < 400.0)) outgoingLight = diffuseColor.rgb;\n#include <opaque_fragment>'],
      ]); }; m.customProgramCacheKey = () => 'rasoighar-roti';
    this.mesh = shady(new THREE.Mesh(g, m), false, true); this.mesh.frustumCulled = false; this.mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.mesh.customDepthMaterial.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SHAPE}`], ['#include <begin_vertex>', 'vec3 transformed = skin(position.x, position.y, position.z);']]); }; on.add(this.mesh);
  }
  /** `k` 0 a ball, 1 rolled out to `wide`: the dough stays as much as it was. */
  rolled(k, wide = 0.108, ball = 0.0285) { const V = (4 / 3) * ball ** 3, r = ball + (wide - ball) * k, round = Math.max(0, 1 - k * 3.2) ** 1.2, half = V / (r * r) / (4 / 3 + (2 - 4 / 3) * (1 - round)); this.u.form.value.set(r, Math.min(ball, half), round, this.u.form.value.w); return { r, tall: 2 * Math.min(ball, half) }; }
  /** The pin over it: how far from the middle, how high its axis, turned by. */
  pin(away, y, turn = 0) { this.u.pin.value.set(away, y, turn, 0.0205); }
  /** `k`: how far its edges hang down while it lies over a hand. */
  hang(k) { this.u.fold.value = k; }
  noPin() { this.u.pin.value.y = 1; }
  heat({ puff = 0, blister = 0, cook = 0, under = cook, stir = 0 }) { const u = this.u; u.puff.value = puff; u.blister.value = blister; u.cook.value = cook; u.under.value = under; u.stir.value = stir; }
  remove() { this.mesh.geometry.dispose(); this.stuff.dispose(); this.mesh.customDepthMaterial.dispose(); users -= 1; if (!users) { numbersOf?.dispose(); numbersOf = null; } }
}
