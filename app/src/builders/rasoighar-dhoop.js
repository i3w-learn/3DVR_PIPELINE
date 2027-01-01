/**
 * The morning sun of "Things in our kitchen" (rasoighar.js). (dhoop: sunshine.)
 *
 * The sun comes through ONE window in the left wall and nowhere else. Which place has sun is worked out in the material itself: the ray from a place to the sun
 * meets the wall inside the window or not, with a soft edge that grows with the way, past the posts, and through the cotton of the curtain it comes thin and
 * golden. So the light sweeps in over counter and faces as the curtain opens, and no shadow map has to be as large as the room.
 *
 * Registers nothing.
 */
import { U, patch } from './rasoighar-stuff.js';

export const LEFT = -1.95;
/** The window (its z from, to; its posts between), and where the sun stands, seen from the counter. It begins behind what a screen shows: the word stands before calm wall. */
export const SUNNY = { from: -0.28, to: 2.1, low: 0.9, high: 2.76, posts: [0.1, 1.1] }, SUN = new THREE.Vector3(-0.84, 0.36, 0.42).normalize();
const f = (v) => v.toFixed(4), S = SUNNY;
export const MORNING = /* glsl */ `uniform float curtain;
vec3 morning(vec3 p) {
  vec3 L = vec3(${f(SUN.x)}, ${f(SUN.y)}, ${f(SUN.z)}); float far = max(0.0, (${f(LEFT)} - p.x) / L.x); vec2 q = p.zy + L.zy * far; float s = 0.008 + 0.011 * far;
  float in0 = smoothstep(${f(S.from + 0.06)} - s, ${f(S.from + 0.06)} + s, q.x) * smoothstep(${f(S.to - 0.06)} + s, ${f(S.to - 0.06)} - s, q.x) * smoothstep(${f(S.low + 0.03)} - s, ${f(S.low + 0.03)} + s, q.y) * smoothstep(${f(S.high - 0.03)} + s, ${f(S.high - 0.03)} - s, q.y);
  float post = 0.0; post += smoothstep(0.022 + s, max(0.0, 0.022 - s), abs(q.x - ${f(S.posts[0])})) + smoothstep(0.022 + s, max(0.0, 0.022 - s), abs(q.x - ${f(S.posts[1])}));
  /* the curtain is pushed to the end at the child's side */ float edge = mix(${f(S.from - 0.14)}, ${f(S.to + 0.14)}, 0.76 * curtain), cloth = smoothstep(edge - 0.02 - s, edge + 0.02 + s, q.x);
  /* to the right it dies away softly, before it comes to the fridge and the far wall: nothing there is burnt white, and nobody's shadow stands on the fridge */
  in0 *= 1.0 - smoothstep(0.78, 1.26, p.x);
  return in0 * (1.0 - 0.6 * min(1.0, post) * min(1.0, 0.03 / (s + 0.004))) * mix(vec3(1.0), vec3(0.26, 0.165, 0.07) , cloth);
}`;
/** three's own light sum, with the first light (the sun) only where the window lets it in. `at`: the varying that holds the place in the metres of the set. */
export const sunlit = (at) => THREE.ShaderChunk.lights_fragment_begin.replace(/(getDirectionalLightInfo\( directionalLight,[^;]*;)/, `$1\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= morning(${at});\n#endif`);
/** Any standard material of a person or a beast: the sun reaches it only through the window. Call once, after its own `onBeforeCompile` is set. */
export function inSun(m) {
  if (m.userData.inSun) return m; m.userData.inSun = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = function sunIn(s, r) { was?.call(m, s, r); Object.assign(s.uniforms, { setAt: U.setAt, setSize: U.setSize, curtain: U.curtain }); s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nuniform vec3 setAt; uniform float setSize; varying vec3 vSunAt;'], ['#include <project_vertex>', '#include <project_vertex>\nvSunAt = ((modelMatrix * vec4(transformed, 1.0)).xyz - setAt) / setSize;']]); s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vSunAt;\n${MORNING}`], ['#include <lights_fragment_begin>', sunlit('vSunAt')]]).replace(/hue = directionalLights\[i\]\.color/g, 'hue = (i == 0 ? morning(vSunAt) : vec3(1.0)) * directionalLights[i].color'); }; m.customProgramCacheKey = () => `${key?.() ?? ''}-sun`; return m;
}
