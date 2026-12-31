/**
 * The morning sun of "Our money" (dukaan.js). (dhoop: sunshine.)
 *
 * The sun comes in at the open left side of the shop, under a shutter that goes up, and nowhere else. Which place has sun is worked out in the material itself:
 * the ray from a place to the sun goes out through the opening or not, with a soft edge that grows with the way, past the post. So the light climbs over floor,
 * counter and faces as the shutter rises, and no shadow map has to be as large as the shop.
 *
 * Registers nothing.
 */
import { U, patch } from './dukaan-stuff.js';

export const LEFT = -1.62;
/** The open side (its z from, to; low wall, lintel), and where the sun stands, seen from the counter. */
export const SUNNY = { from: -1.2, to: 1.5, low: 0.56, high: 2.72 }, SUN = new THREE.Vector3(-0.80, 0.335, 0.45).normalize();
const f = (v) => v.toFixed(4), S = SUNNY, POST = 1.27;
export const MORNING = /* glsl */ `uniform float shutter;
vec3 morning(vec3 p) {
  vec3 L = vec3(${f(SUN.x)}, ${f(SUN.y)}, ${f(SUN.z)}); float far = max(0.0, (${f(LEFT)} - p.x) / L.x); vec2 q = p.zy + L.zy * far; float s = 0.008 + 0.012 * far, lid = mix(${f(S.low - 0.12)}, ${f(S.high)}, shutter);
  float in0 = smoothstep(${f(S.from + 0.05)} - s, ${f(S.from + 0.05)} + s, q.x) * smoothstep(${f(S.to - 0.05)} + s, ${f(S.to - 0.05)} - s, q.x) * smoothstep(${f(S.low)} - s, ${f(S.low)} + s, q.y) * smoothstep(lid + s, lid - s, q.y);
  float post = smoothstep(0.035 + s, max(0.0, 0.035 - s), abs(q.x - ${f(POST)}));
  return vec3(in0 * (1.0 - 0.55 * post * min(1.0, 0.05 / (s + 0.004))));
}`;
export const POST_AT = POST;
/** three's own light sum, with the first light (the sun) only where the opening lets it in. `at`: the varying that holds the place in the metres of the set. */
export const sunlit = (at) => THREE.ShaderChunk.lights_fragment_begin.replace(/(getDirectionalLightInfo\( directionalLight,[^;]*;)/, `$1\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= morning(${at});\n#endif`);
/** Any standard material of a person: the sun reaches it only through the opening. Call once, after its own `onBeforeCompile` is set. */
export function inSun(m) {
  if (m.userData.inSun) return m; m.userData.inSun = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = function sunIn(s, r) { was?.call(m, s, r); Object.assign(s.uniforms, { setAt: U.setAt, setSize: U.setSize, shutter: U.shutter }); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nuniform vec3 setAt; uniform float setSize; varying vec3 vSunAt;'], ['#include <project_vertex>', '#include <project_vertex>\nvSunAt = ((modelMatrix * vec4(transformed, 1.0)).xyz - setAt) / setSize;']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vSunAt;\n${MORNING}`], ['#include <lights_fragment_begin>', sunlit('vSunAt')]]).replace(/hue = directionalLights\[i\]\.color/g, 'hue = (i == 0 ? morning(vSunAt) : vec3(1.0)) * directionalLights[i].color'); }; m.customProgramCacheKey = () => `${key?.() ?? ''}-sun`; return m;
}
