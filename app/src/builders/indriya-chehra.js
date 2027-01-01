/**
 * The girl's face in "Our five senses" (indriya.js): her skin with lids and lips that close all the way, lashes, ears and milk teeth, and all
 * that it can do.
 *
 * The net was worked out by tools/build/indriya-face.js (assets/textures/indriya_face.bin), its paint by indriya-skin.js (indriya_skin.webp). Here
 * it is only mixed: `show({ shut: 0.3, smile: 1, … })` moves each corner as far as the parts of the face ask, and only those corners that move.
 *
 * SKIN. Light sinks into it: where the sun's light ends it goes on a little, in red; it shines through ears and nostrils when the
 * low sun stands behind them; along the outline lies the pale down of a child's cheek. Lips, lids' edges and the tip of the nose are moist.
 */
import { U, clamp01, dapple, lists, patch, picture, quiet, shady, smooth } from './indriya-stuff.js';

/** The stuff of all her skin: face, neck, arms and hands (those have no sheet, but a colour at each corner). */
export function skinStuff({ map = null, corners = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: corners, roughness: 0.55, metalness: 0, envMapIntensity: 0.8 });
  m.onBeforeCompile = (s) => {
    s.uniforms.glowTo = U.glowTo; s.uniforms.warm = U.warm; s.uniforms.pollen = U.pollen; s.uniforms.warmHand = U.warmHand; s.uniforms.warmWide = U.warmWide; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 look; varying vec3 vLook; varying float vWarm; varying vec3 vHere; uniform vec4 warm; uniform vec4 warmHand; uniform float warmWide;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvLook = look; vHere = position;'],
      // The light that shows a part lies on the part itself: eyes, ears, nose, lips (in the space of her head), or a hand (where it is now).
      ['#include <project_vertex>', corners ? '#include <project_vertex>\nvWarm = warmHand.w * smoothstep(warmWide, warmWide * 0.35, distance(transformed, warmHand.xyz));' : `#include <project_vertex>
{ vec3 p = position; float ax = abs(p.x), f = smoothstep(0.1, 0.45, p.z); vec2 e = vec2((ax - 0.332) / 0.3, p.y / 0.27), n = vec2(p.x / 0.17, (p.y + 0.25) / 0.17), l = vec2(p.x / 0.27, (p.y + 0.545) / 0.13);
float r = length(e); /* round the eyes: lids, brows and the top of the cheeks, least in the middle, so that closed lids are no bars of light */ vWarm = 1.15 * warm.x * f * (0.08 + 0.92 * smoothstep(0.5, 1.0, r)) * exp(-pow(max(r - 0.95, 0.0) / 0.42, 2.0)) + warm.y * smoothstep(0.8, 0.9, ax) * smoothstep(0.36, 0.22, abs(p.y + 0.08)) * smoothstep(0.3, 0.12, p.z) + warm.z * smoothstep(0.5, 0.7, p.z) * exp(-dot(n, n) * dot(n, n)) + warm.w * f * exp(-dot(l, l) * dot(l, l)); }`]]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', '#include <common>\nvarying vec3 vLook; varying float vWarm; varying vec3 vHere; uniform float pollen; uniform vec3 glowTo;'],
      // The dust of the rose on the tip of her nose.
      ['#include <color_fragment>', `#include <color_fragment>${corners ? '' : `
if (pollen > 0.01) { vec3 q = vHere * 130.0, c = floor(q); float n = fract(sin(dot(c, vec3(12.9, 78.2, 37.7))) * 43758.5), d = length((vHere - vec3(0.012, -0.262, 0.93)) * vec3(1.0, 1.15, 0.6)), k = smoothstep(0.155, 0.03, d); float grain = smoothstep(1.02 - k * 1.05, 1.1 - k * 1.05, n) * smoothstep(0.62, 0.3, length(fract(q) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.56, 0.03), pollen * max(0.5 * k * k, 0.95 * grain * step(0.02, k))); }`}`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.56, 0.2, vLook.z);'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float deep = max(vLook.x, 0.0); reflectedLight.indirectDiffuse *= pow(vec3(deep), vec3(0.72, 1.0, 1.12)); reflectedLight.directDiffuse *= pow(vec3(mix(1.0, deep, 0.7)), vec3(0.7, 1.0, 1.1)) * smoothstep(0.12, 0.55, deep); float wet = smoothstep(0.0, 0.7, vLook.z); reflectedLight.directSpecular *= mix(0.42, 1.0, wet) * smoothstep(0.0, 0.6, deep); reflectedLight.indirectSpecular *= mix(0.7, 1.0, wet) * smoothstep(0.0, 0.7, deep); /* Under the hair nothing shines, and dry skin never turns white. */ float bare = smoothstep(0.03, 0.16, diffuseColor.r); reflectedLight.directSpecular *= bare; reflectedLight.directSpecular /= 1.0 + reflectedLight.directSpecular / mix(0.045, 0.4, wet); /* never more than that, and no hard edge */ reflectedLight.indirectSpecular *= bare; }`],
      ['#include <opaque_fragment>', `{
  vec3 own = diffuseColor.rgb, N0 = normal; float away = 1.0 - clamp(dot(N0, geometryViewDir), 0.0, 1.0); vec3 fall = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) {
    vec3 L = directionalLights[i].direction, hue = directionalLights[i].color * RECIPROCAL_PI; float n = dot(N0, L);
    // Where the light ends it has gone in and comes out warm.
    vec3 w = vec3(0.42, 0.17, 0.1), sunk = clamp((n + w) / (1.0 + w), 0.0, 1.0); sunk = sunk * sunk * (0.9 + 0.1 * sunk) - clamp(n, 0.0, 1.0) * clamp(n, 0.0, 1.0); outgoingLight += own * hue * max(sunk, 0.0) * vec3(0.95, 0.62, 0.5) * mix(0.35, 1.0, vLook.x) * 0.75;
    // Thin flesh with the light behind it.
    outgoingLight += own * hue * vec3(1.25, 0.4, 0.2) * vLook.y * clamp(-n * 0.9 + 0.08, 0.0, 1.0);
  }
  #endif
  #if NUM_DIR_LIGHTS > 0
  // The low sun lies along her outline as a warm rim.
  outgoingLight += (own * 0.8 + 0.06) * directionalLights[0].color * RECIPROCAL_PI * pow(away, 2.6) * clamp(dot(N0, directionalLights[0].direction) + 0.3, 0.0, 1.0) * smoothstep(0.25, 0.8, vLook.x);
  #endif
  outgoingLight += own * vec3(2.1, 1.12, 0.3) * vWarm + vec3(0.1, 0.045, 0.004) * vWarm;
  outgoingLight += fall * (0.16 * away * away + 0.42 * pow(away, 4.0)) * vec3(1.0, 0.92, 0.84) * smoothstep(0.2, 0.9, vLook.x);
}
#include <opaque_fragment>`],
    ]);
    dapple(s, corners ? '0.6' : '0.0');
  };
  m.customProgramCacheKey = () => `indriya-skin${map ? 1 : 0}${corners ? 1 : 0}`; return m;
}

export class Chehra {
  constructor(on) {
    this.group = new THREE.Group(); on.add(this.group); this.map = picture('indriya_skin.webp'); this.stuff = skinStuff({ map: this.map }); this.was = {}; this.ready = lists('indriya_face.bin').then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[indriya] no face', e));
  }
  make({ head, lists: l }) {
    this.head = head; const n = head.corners, P = 1.6 / 32767, g = this.g = new THREE.BufferGeometry(); this.at0 = Float32Array.from(l.at, (v) => v * P); this.n0 = Float32Array.from(l.normal, (v) => v / 127); this.at = this.at0.slice(); this.n = this.n0.slice();
    g.setAttribute('position', new THREE.BufferAttribute(this.at, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(this.n, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true)); g.setAttribute('look', new THREE.BufferAttribute(l.look, 3, true)); g.setIndex(new THREE.BufferAttribute(l.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1.7);
    // Each part of the face can be done by one side alone (a wink, one brow, one ear): `L` is her left, +x.
    this.parts = {}; for (const name of head.targets) { const i = l[`${name}:i`], p = Float32Array.from(l[`${name}:p`], (v) => (v * 0.5) / 32767), m = Float32Array.from(l[`${name}:n`], (v) => (v * 2) / 127); this.parts[name] = { i, p, m, side: Float32Array.from(i, (k) => smooth(this.at0[k * 3] / 0.12 + 0.5)) }; }
    const touched = new Set(); for (const { i } of Object.values(this.parts)) for (const k of i) touched.add(k); this.moves = Uint16Array.from(touched); void n;
    const [from, many] = head.lash, all = l.index, rest = new Uint16Array(all.length - many); rest.set(all.subarray(0, from)); rest.set(all.subarray(from + many), from); g.setIndex(new THREE.BufferAttribute(rest, 1)); const hair = this.g2 = new THREE.BufferGeometry(); for (const name of ['position', 'normal', 'uv', 'look']) hair.setAttribute(name, g.getAttribute(name)); hair.setIndex(new THREE.BufferAttribute(all.slice(from, from + many), 1)); hair.boundingSphere = g.boundingSphere;
    this.dark = new THREE.MeshBasicMaterial({ color: '#150a07', side: THREE.DoubleSide }); this.mesh = shady(new THREE.Mesh(g, this.stuff), false); /* her head's shadow is thrown by a plain round shape, which is not seen itself */ this.round = new THREE.SphereGeometry(1, 16, 12).scale(0.84, 0.86, 0.78).translate(0, -0.14, 0.02); this.none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); this.group.add(shady(new THREE.Mesh(this.round, this.none), true, false)); this.lash = quiet(new THREE.Mesh(hair, this.dark)); this.group.add(this.mesh, this.lash); this.done = true;
  }
  /** `how`: { part: how much, or [her left, her right] }. The way of a lid is bent round the ball by its half way. */
  show(how) {
    if (!this.done) return; const { at, n, at0, n0, parts } = this; for (const k of this.moves) for (let q = k * 3; q < k * 3 + 3; q += 1) { at[q] = at0[q]; n[q] = n0[q]; }
    const lay = (name, a, b) => { const t = parts[name]; if (!t || (Math.abs(a) < 0.002 && Math.abs(b) < 0.002)) return; const { i, p, m, side } = t; for (let j = 0, o = 0; j < i.length; j += 1, o += 3) { const w = b + (a - b) * side[j], k = i[j] * 3; at[k] += p[o] * w; at[k + 1] += p[o + 1] * w; at[k + 2] += p[o + 2] * w; n[k] += m[o] * w; n[k + 1] += m[o + 1] * w; n[k + 2] += m[o + 2] * w; } };
    for (const [name, v] of Object.entries(how)) { const [a, b] = Array.isArray(v) ? v : [v, v]; lay(name, a, b); if (parts[`${name}Half`]) lay(`${name}Half`, 4 * clamp01(a) * (1 - clamp01(a)), 4 * clamp01(b) * (1 - clamp01(b))); }
    this.g.getAttribute('position').needsUpdate = true; this.g.getAttribute('normal').needsUpdate = true;
  }
  remove() { this.round?.dispose(); this.none?.dispose(); this.gone = true; this.g?.dispose(); this.g2?.dispose(); this.dark?.dispose(); this.map.dispose(); this.stuff.dispose(); }
}
