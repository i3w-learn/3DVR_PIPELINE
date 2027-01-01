/**
 * The light that is only for people in "Things in our classroom" (khadiya.js). (dhoop: sunshine.)
 *
 * The sun, the sky and the shadows are those of khadiya-roshni.js. A face with the sun behind it would be dark: `inHouse(material, { person })` adds a warm light
 * from the child's side to a standard material (`U.front`: [x, y, z, how strong], in the metres of the street). Registers nothing.
 */
import { U, patch } from './khadiya-stuff.js';

export function inHouse(m, { person = 0 } = {}) {
  if (m.userData.inHouse) return m; m.userData.inHouse = true; if (!person) return m; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = function lit(s, r) {
    was?.call(m, s, r); Object.assign(s.uniforms, { setAt: U.setAt, front: U.front, dawnTo: U.sunTo });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nuniform vec3 setAt; varying vec3 vAt;'], ['#include <project_vertex>', '#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.0)).xyz - setAt;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec4 front; uniform vec3 dawnTo;'], ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ /* the low sun behind the shoulder: a golden edge */ vec3 M = inverseTransformDirection(normal, viewMatrix); float edge = pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 2.6) * smoothstep(-0.15, 0.65, dot(M, dawnTo)); reflectedLight.directDiffuse += vec3(1.0, 0.66, 0.28) * edge * 0.62 * (0.35 + material.diffuseColor); }
if (front.w > 0.0) { vec3 N = inverseTransformDirection(normal, viewMatrix), to = normalize(front.xyz - vAt); float n = clamp(dot(N, to) * 0.8 + 0.2, 0.0, 1.0); reflectedLight.directDiffuse += material.diffuseColor * vec3(1.0, 0.90, 0.76) * front.w * ${person.toFixed(3)} * n * n; }`]]);
  };
  m.customProgramCacheKey = () => `${key?.() ?? ''}-front${person}`; return m;
}
