/**
 * Only the arms of somebody in "Things in our classroom" (khadiya.js), for the steps that show from very near what two hands do. (baahu: arm.)
 *
 * Where chalk, a book or a pencil is seen large, the whole person would stand like a giant beside it. So all skin but the arms from the elbow on is drawn together into one point, and over
 * the elbow lies a short sleeve of cotton, closed at its end. The joints of the fingers are a little darker and redder than the rest: one sees that they bend. Registers nothing.
 */
import { CLOTH, Dher } from './khadiya-saaman.js';
import { TAU, mix, patch, shady } from './khadiya-stuff.js';

/** All skin but the arms that are asked for goes into one point. */
const GATHER = `if (armOn.x > 0.5) { float s = position.x < 0.0 ? -1.0 : 1.0; vec3 S = armAt * vec3(s, 1.0, 1.0), D = vec3(s * 0.56464, -0.82534, 0.0), q = position - S; float a = dot(q, D), R = length(q - a * D), seen = s > 0.0 ? armOn.y : armOn.z; if (seen < 0.5 || a < armOn.w || R > 0.13) transformed = (getBoneMatrix(s > 0.0 ? armIds.x : armIds.y) * vec4(S + D * armOn.w, 1.0)).xyz; }`, SAYS = 'uniform vec4 armOn; uniform vec3 armAt; uniform vec2 armIds;';
/** The shadow of arms alone: for the net that throws it. */
export function armShade(u) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SAYS}`], ['#include <skinning_vertex>', `#include <skinning_vertex>\n${GATHER}`]]); }; m.customProgramCacheKey = () => 'khadiya-armshade'; return m; }
/** Gives the skin of body, arms and hands the two abilities; returns what is set later. */
export function armed(m) {
  const u = { armOn: { value: new THREE.Vector4(0, 0, 0, 0.1) }, armAt: { value: new THREE.Vector3(0.1, 0.7, 0) }, armIds: { value: new THREE.Vector2(6, 30) } }, was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = function armedSkin(s, r) {
    was.call(m, s, r); Object.assign(s.uniforms, u); s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\n${SAYS} varying float vKnuck; float digit(float i) { return step(8.5, i) * step(i, 24.5) + step(32.5, i) * step(i, 48.5); }`],
      ['#include <skinning_vertex>', `#include <skinning_vertex>
vKnuck = 4.0 * skinWeight.x * skinWeight.y * digit(skinIndex.x) * digit(skinIndex.y);
${GATHER}`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vKnuck;'], ['#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), vec3(0.84, 0.66, 0.60), 0.75 * smoothstep(0.25, 0.95, vKnuck));']]);
  }; m.customProgramCacheKey = () => `${key()}-armed`; return u;
}

/** The same cloth, but behind the elbow it thins out to nothing, over `long` metres: in a headset the child may turn the head and would else see where the sleeve ends. */
export function thinning(stuff, long) {
  const m = stuff.clone(), was = stuff.onBeforeCompile, key = stuff.customProgramCacheKey, far = { value: long }; m.transparent = true; m.onBeforeCompile = function thin(s, r) {
    was.call(stuff, s, r); s.uniforms.thinOver = far; s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nvarying float vAlong;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvAlong = position.y;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying float vAlong; uniform float thinOver;'], ['#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(-0.85 * thinOver, -0.05 * thinOver, vAlong);']]);
  }; m.customProgramCacheKey = () => `${key.call(stuff)}-thin`; return m;
}

/** A short sleeve over the elbow: `from`, `to` metres before and after it, `r` how wide; it is laid along the lower arm. */
export function sleeve(stuff, { from, to, r, hue, rim, full = 1.1 }) {
  const d = new Dher().of(CLOTH), L = to - from, fold = (u, v) => 1 + 0.045 * Math.sin(v * 17 + 2.2 * Math.sin(u * TAU)) * (1 - v) + 0.03 * Math.sin(u * TAU * 3 + v * 9), N = 22, K = 16;
  d.net(N, K, (u, v) => { const w = v < 0.3 ? Math.sin((v / 0.3) * Math.PI / 2) ** 0.7 : 1, a = -u * TAU, R = Math.max(0.0004, r * w * mix(full, 0.94, Math.min(1, v * 1.15) ** 0.7) * fold(u, v)); return { p: [Math.sin(a) * R, from + L * 0.86 * v, Math.cos(a) * R], c: hue, u: [u * 0.25, v * L], a: 0.9 }; }, true);
  d.lathe([[r * 0.90, from + L * 0.85], [r * 1.02, from + L * 0.86], [r * 1.03, from + L * 0.98], [r * 0.98, to], [r * 0.80, to - 0.002], [r * 0.78, from + L * 0.9]], [0, 0, 0], rim, { across: 26 }); const m = shady(d.mesh(stuff), true, true); m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; return m;
}
