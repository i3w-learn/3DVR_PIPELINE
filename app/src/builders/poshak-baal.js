/**
 * Hair in "Our clothes" (poshak.js): the girl's with two plaits that swing, her brother's short locks, mother's with a low knot and jasmine.
 *
 * tools/build/poshak-hair.js made the shapes (assets/textures/poshak_hair.bin). Each corner knows which way its hairs run; the light runs across them in two
 * bands, one pale and one warm, as on real hair, and each hair is a little lighter or darker than the next.
 */
import { TAU, lists, mix, numbers, patch, plainly, quiet, shady, smooth, some } from './poshak-stuff.js';

/** The hairs, seen from near: u across them. Red is how light a hair is, green pushes the shine. */
const strands = () => { const W = 256, fine = Array.from({ length: W }, (_, i) => some(i, 2)), broad = Array.from({ length: 32 }, (_, i) => some(i, 6)), at = (l, x) => { const n = l.length, q = (((x % 1) + 1) % 1) * n, i = Math.floor(q), k = smooth(q - i); return mix(l[i % n], l[(i + 1) % n], k); }; return numbers(W, 64, (u, v) => { const x = u + 0.006 * Math.sin(v * TAU), a = 0.5 * at(fine, x) + 0.5 * at(broad, x), b = 0.45 * at(fine, x + 0.37) + 0.55 * at(broad, x + 0.21 + 0.01 * Math.sin(v * TAU)); return [0.3 + 0.7 * a, b, 0, 1]; }, { repeat: true }); };
let hairs = null, stuff = [null, null];
/** `parted`: a line of skin runs from her forehead to the crown. */
function hairStuff(parted) {
  const w = parted ? 1 : 0; if (stuff[w]) return stuff[w]; hairs ??= strands(); const m = stuff[w] = new THREE.MeshStandardMaterial({ color: '#2a1912', roughness: 0.72, metalness: 0, envMapIntensity: 0.5 });
  m.onBeforeCompile = (s) => {
    s.uniforms.hairs = { value: hairs }; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 flow; attribute vec4 hue; attribute vec2 strand; varying vec3 vFlow; varying vec4 vHue; varying vec2 vStrand; varying vec3 vSpot;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvSpot = position; vFlow = normalMatrix * flow; vHue = hue; vStrand = strand;']]);
    s.fragmentShader = patch(s.fragmentShader, [
      ['#include <common>', '#include <common>\nvarying vec3 vFlow; varying vec4 vHue; varying vec2 vStrand; varying vec3 vSpot; uniform sampler2D hairs; vec4 hair; float bare;'],
      ['#include <color_fragment>', 'bare = smoothstep(0.2, 0.45, max(vHue.r, vHue.g)); hair = texture2D(hairs, vStrand * vec2(1.0, 0.35)); diffuseColor.rgb = mix(diffuseColor.rgb * (0.42 + 1.35 * hair.r), vHue.rgb * vHue.rgb, bare);' + (parted ? '{ float w = 0.0125 * smoothstep(-0.42, 0.1, vSpot.z) * smoothstep(0.2, 0.5, vSpot.y) * (0.9 + 0.35 * hair.g), k = 1.0 - smoothstep(w * 0.55, w * 1.5 + 0.004, abs(vSpot.x + 0.003 * sin(vSpot.z * 17.0))); k *= step(0.002, w); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.125, 0.07), k * 0.9); bare = max(bare, k); }' : '')],
      ['#include <normal_fragment_maps>', 'normal = normalize(normal + normalize(cross(normalize(vFlow), normal) + 1e-5) * (hair.g - 0.5) * 0.5 * (1.0 - bare));'],
      ['#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float deep = vHue.a; reflectedLight.indirectDiffuse *= deep; reflectedLight.directDiffuse *= mix(0.45, 1.0, deep); reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.6 * deep; }'],
      ['#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
{ vec3 T = normalize(vFlow), V = geometryViewDir; float open = vHue.a * vHue.a * (1.0 - bare); vec3 seen = reflectedLight.directDiffuse / max(diffuseColor.rgb, vec3(0.002)); float lit = clamp(max(seen.r, max(seen.g, seen.b)) * 0.9, 0.0, 1.0);
  for (int i = 0; i < NUM_DIR_LIGHTS; i += 1) { vec3 L = directionalLights[i].direction, H = normalize(L + V), hue = directionalLights[i].color * RECIPROCAL_PI; float push = (hair.g - 0.5) * 0.34, a = dot(normalize(T + normal * (push + 0.05)), H), b = dot(normalize(T + normal * (push - 0.22)), H), n = dot(normal, L), on = smoothstep(-0.15, 0.4, n) * mix(0.25, 1.0, lit); hue = min(hue, vec3(0.7, 0.64, 0.56)); /* the band of light is broken up by the single hairs, so that it never lies there as one flat patch */ outgoingLight += hue * open * on * (vec3(0.062, 0.052, 0.044) * pow(max(1e-4, 1.0 - a * a), 54.0) * smoothstep(0.2, 0.85, hair.r) + vec3(0.085, 0.041, 0.022) * pow(max(1e-4, 1.0 - b * b), 24.0) * (0.2 + 1.0 * hair.r)); float edge = pow(1.0 - clamp(dot(normal, V), 0.0, 1.0), 3.5); outgoingLight += hue * vec3(0.13, 0.068, 0.034) * edge * clamp(0.35 - dot(V, L), 0.0, 1.0) * open; }
}
#endif
#include <opaque_fragment>`],
    ]);
  }; m.customProgramCacheKey = () => `poshak-hair${w}`; return m;
}
export const letHairGo = () => { hairs?.dispose(); for (const m of stuff) m?.dispose(); hairs = null; stuff = [null, null]; };

export class Baal {
  /** `kind`: girl, boy or ma. */
  constructor(on, kind) { this.group = new THREE.Group(); on.add(this.group); this.plaits = []; this.gs = []; this.ready = lists('poshak_hair.bin').then((d) => { if (!this.gone) this.make(d, kind); }).catch((e) => console.error('[poshak] no hair', e)); if (kind === 'girl') for (const s of [1, -1]) { const h = new THREE.Group(); h.position.set(s * 0.86, -0.46, -0.44); h.userData = { s, lean: s * 0.13 }; this.group.add(h); this.plaits.push(h); } }
  make({ lists: l }, kind) {
    const net = (n, flip = false) => { const g = new THREE.BufferGeometry(), set = (a, list, k, norm) => g.setAttribute(a, new THREE.BufferAttribute(list, k, norm)), turn = (a) => (flip ? a.map((v, i) => (i % 3 ? v : -v)) : a); set('position', turn(l[`${n}:at`]), 3); set('normal', turn(l[`${n}:normal`]), 3, true); set('flow', turn(l[`${n}:flow`]), 3, true); set('strand', l[`${n}:strand`], 2); set('hue', l[`${n}:hue`], 4, true); let i = l[`${n}:index`]; if (flip) { i = i.slice(); for (let k = 0; k < i.length; k += 3) { const q = i[k]; i[k] = i[k + 1]; i[k + 1] = q; } } g.setIndex(new THREE.BufferAttribute(i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2.4); this.gs.push(g); return g; };
    this.mesh = shady(new THREE.Mesh(net(kind), hairStuff(kind !== 'boy')), false); this.group.add(this.mesh); for (const [i, h] of this.plaits.entries()) h.add(shady(plainly(new THREE.Mesh(net('plait', i === 1), hairStuff(false)), 0.13), true)); this.done = true;
  }
  remove() { this.gone = true; for (const g of this.gs) g.dispose(); }
}
void quiet;
