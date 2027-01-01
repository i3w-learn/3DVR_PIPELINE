/**
 * The hair of the boy of "Top, middle, bottom" (baramda.js) and the ribbons in it (after "My family", kutumb-baal.js). Under the cap no
 * hair stands up through it (`cap`: a plane on the head; what is above it is not drawn).
 *
 * Its shapes come from tools/build/baramda-boy-hair.js (assets/textures/baramda_hair_<who>.bin). The light on hair runs in two bands across the hairs, one pale
 * and one warm, as on real hair. What hangs (plaits, a pony tail) is fast to the head above and follows the chest below: `follow(m)`.
 */
import { TAU, lists, mix, numbers, patch, quiet, shady, smooth, some } from './baramda-jan.js';

/** The hairs, seen from near: u across them. Red is how light a hair is, green pushes the shine, alpha is how far it reaches at an edge. */
export const strands = () => { const W = 256, fine = Array.from({ length: W }, (_, i) => some(i, 2)), broad = Array.from({ length: 32 }, (_, i) => some(i, 6)), at = (l, x) => { const n = l.length, q = (((x % 1) + 1) % 1) * n, i = Math.floor(q), k = smooth(q - i); return mix(l[i % n], l[(i + 1) % n], k); }; return numbers(W, 64, (u, v) => { const x = u + 0.006 * Math.sin(v * TAU), a = 0.55 * at(fine, x) + 0.45 * at(broad, x), b = 0.5 * at(fine, x + 0.37) + 0.5 * at(broad, x + 0.21 + 0.01 * Math.sin(v * TAU)); return [0.3 + 0.7 * a, b, 0, at(fine, x + 0.11) * 0.55 + at(broad, x + 0.5) * 0.45]; }, { repeat: true }); };
const BEND = ['#include <begin_vertex>', '#include <begin_vertex>\ntransformed = mix(transformed, (chestTo * vec4(transformed, 1.0)).xyz, hold); if (tuck > 0.5 && hold > 0.02) transformed = vec3(0.0, -0.2, -0.3); /* plaits inside a hood */'];
/** The colour of each one's hair, how white it is (white hair shines softly and lets light through), and the hue of the second, warmer shine. */
const HUE = { munia: ['#241510', 0], chiku: ['#2a1912', 0] };

export class Baal {
  constructor(on, who, map) {
    this.group = new THREE.Group(); on.add(this.group); this.own = !map; this.map = map ?? strands(); const [hue, white] = HUE[who]; this.u = { chestTo: { value: new THREE.Matrix4() }, hairs: { value: this.map }, white: { value: white }, cap: { value: new THREE.Vector4(0, 1, 0, 99) }, tuck: { value: 0 } }; this.nets = {};
    const m = this.stuff = new THREE.MeshStandardMaterial({ color: hue, roughness: 0.7, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide, alphaToCoverage: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 along; attribute vec3 look; attribute float hold; attribute vec2 comb; uniform mat4 chestTo; uniform float tuck; varying vec3 vAlong; varying vec3 vLook; varying vec2 vComb; varying vec3 vOnHead;'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 run = mix(along, (chestTo * vec4(along, 0.0)).xyz, hold); objectNormal = mix(objectNormal, (chestTo * vec4(objectNormal, 0.0)).xyz, hold); vAlong = normalMatrix * run; vLook = look; vComb = comb; vOnHead = position;'], BEND]);
      s.fragmentShader = patch(s.fragmentShader, [
        ['#include <common>', '#include <common>\nvarying vec3 vAlong; varying vec3 vLook; varying vec2 vComb; uniform sampler2D hairs; uniform float white; varying vec3 vOnHead; uniform vec4 cap; vec4 hair;'],
        ['#include <color_fragment>', 'if (dot(vOnHead, cap.xyz) > cap.w || (cap.w < 50.0 && vOnHead.z + 0.6 * vOnHead.y > 0.86)) discard; hair = texture2D(hairs, vComb); diffuseColor.rgb *= mix((0.35 + 1.3 * hair.r) * mix(0.86, 1.18, vLook.z), (0.72 + 0.42 * hair.r) * mix(0.93, 1.05, vLook.z), white); diffuseColor.a = smoothstep(0.42, 0.62, vLook.y * 1.35 + (hair.a - 0.5) * 0.9 * (1.0 - vLook.y)); if (diffuseColor.a < 0.02) discard;'],
        ['#include <normal_fragment_maps>', 'normal = normalize(normal + normalize(cross(normalize(vAlong), normal)) * (hair.g - 0.5) * 0.35);'],
        ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = mix(vLook.x, 0.55 + 0.45 * vLook.x, white); reflectedLight.indirectDiffuse *= deep; reflectedLight.directDiffuse *= mix(0.55, 1.0, deep) * mix(1.0, 0.72, white); reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.6 * deep * (1.0 - 0.6 * white); }'],
        ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ vec3 T = normalize(vAlong), V = geometryViewDir; float open = vLook.x * vLook.x; vec3 seen = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.002)); float lit = clamp(max(seen.r, max(seen.g, seen.b)) * 0.9, 0.0, 1.0);
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { vec3 L = directionalLights[i].direction, H = normalize(L + V), hue = directionalLights[i].color * RECIPROCAL_PI * (i == 0 ? sunHere_ : 1.0); float push = (hair.g - 0.5) * 0.34, a = dot(normalize(T + normal * (push + 0.05)), H), b = dot(normalize(T + normal * (push - 0.22)), H), n = dot(normal, L), on = smoothstep(-0.15, 0.4, n) * mix(0.25, 1.0, lit); hue = min(hue, vec3(0.62, 0.56, 0.48)); outgoingLight += (1.0 - 0.55 * white) * hue * open * on * (vec3(0.105, 0.094, 0.084) * pow(max(1e-4, 1.0 - a * a), 160.0) + vec3(0.075, 0.036, 0.019) * (1.0 - white) * pow(max(1e-4, 1.0 - b * b), 34.0) * (0.3 + 0.9 * hair.r)); float edge = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.5); outgoingLight += hue * mix(vec3(0.12, 0.062, 0.03), vec3(0.3, 0.25, 0.19), white) * edge * clamp(0.35 - dot(V, L), 0.0, 1.0) * open; }
}
#endif
#include <opaque_fragment>`],
      ]);
    }; m.customProgramCacheKey = () => 'baramda-hair';
    const c = this.cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, envMapIntensity: 0.9, side: THREE.DoubleSide }); c.onBeforeCompile = (s) => {
      s.uniforms.chestTo = this.u.chestTo; s.uniforms.tuck = this.u.tuck; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float hold; attribute vec3 kind; attribute vec2 knit; uniform mat4 chestTo; uniform float tuck; varying vec3 vKind; varying vec2 vKnit;'], ['#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = mix(objectNormal, (chestTo * vec4(objectNormal, 0.0)).xyz, hold); vKind = kind; vKnit = knit;'], BEND]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vKind; varying vec2 vKnit;'],
        // Knitted ribs: stitches like small leaning drops, one row over the other.
        ['#include <color_fragment>', '#include <color_fragment>\nfloat stitch = 0.0; vec2 rib = vec2(0.0); if (vKind.z > 0.5) { float wide = vKind.z > 1.5 ? 44.0 : 44.0, tall = vKind.z > 1.5 ? 12.0 : 22.0; vec2 q = vec2(vKnit.x * wide, vKnit.y * tall); float c = fract(q.x) - 0.5, side = sign(c), y = fract(q.y + abs(c) * 1.1), fade = 1.0 - smoothstep(0.3, 0.9, max(fwidth(q.x), fwidth(q.y))); stitch = fade * (1.0 - smoothstep(0.12, 0.3, abs(abs(c) - 0.24)) * 0.7) * (0.62 + 0.38 * sin(y * 3.1416)); rib = vec2(side * (abs(c) - 0.24) * -1.0, 0.0) * fade; diffuseColor.rgb *= mix(1.0 - 0.18 * (1.0 - fade), 0.58 + 0.6 * stitch, fade); }'],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vKind.y;']]);
    }; c.customProgramCacheKey = () => 'baramda-worn';
    this.ready = lists(`baramda_hair_${who}.bin`).then((d) => { if (!this.gone) this.make(d); }).catch((e) => console.error('[baramda] no hair', who, e));
  }
  make({ head, lists: l }) {
    const far = head.far / 32767, wraps = head.wraps / 32767, sphere = new THREE.Sphere(new THREE.Vector3(0, -0.4, 0), 2.6), list = (a, s) => Float32Array.from(a, (v) => v * s);
    for (const key of ['near', 'far']) {
      const set = (g, name, a, n, norm = true) => g.setAttribute(name, new THREE.BufferAttribute(a, n, norm)), g = new THREE.BufferGeometry(), out = { all: [], g: [] }; set(g, 'position', list(l[`${key}:at`], far), 3, false); set(g, 'normal', list(l[`${key}:normal`], 1 / 127), 3, false); set(g, 'along', l[`${key}:along`], 3); set(g, 'comb', list(l[`${key}:uv`], wraps), 2, false); set(g, 'look', l[`${key}:look`], 3); set(g, 'hold', l[`${key}:hold`], 1); g.setIndex(new THREE.BufferAttribute(l[`${key}:index`], 1)); g.boundingSphere = sphere; out.all.push(shady(new THREE.Mesh(g, this.stuff), false)); out.g.push(g);
      if (l[`${key}:cIndex`].length) { const c = new THREE.BufferGeometry(), hue = l[`${key}:cHue`]; set(c, 'position', list(l[`${key}:cAt`], far), 3, false); set(c, 'normal', list(l[`${key}:cNormal`], 1 / 127), 3, false); set(c, 'color', Float32Array.from(hue, (v) => (v / 255) ** 2.2), 3, false); const kind = l[`${key}:cKind`]; set(c, 'kind', Float32Array.from(kind, (v, i) => (i % 3 === 2 ? v : v / 255)), 3, false); set(c, 'knit', l[`${key}:cUv`], 2); set(c, 'hold', l[`${key}:cHold`], 1); c.setIndex(new THREE.BufferAttribute(l[`${key}:cIndex`], 1)); c.boundingSphere = sphere; out.all.push(shady(new THREE.Mesh(c, this.cloth), false)); out.g.push(c); }
      this.group.add(...out.all); this.nets[key] = out;
    }
    this.done = true; this.detail(true);
  }
  detail(near) { this.near = near; for (const [key, n] of Object.entries(this.nets)) for (const m of n.all) m.visible = (key === 'near') === near; }
  /** 1: plaits and ribbons are inside a hood and not seen. */
  tuck(k) { this.u.tuck.value = k; }
  follow(m) { this.u.chestTo.value.copy(m); }
  remove() { this.gone = true; for (const n of Object.values(this.nets)) n.g.forEach((g) => g.dispose()); if (this.own) this.map.dispose(); this.stuff.dispose(); this.cloth.dispose(); }
}
void quiet;
