/**
 * The light in and round the house of "My home" (gharaunda.js). (dhoop: sunshine.)
 *
 * Out of doors: the sun with its shadows, and the sky. In the rooms: no shadow map could be fine enough for four rooms and a garden, so what reaches a
 * place in a room is worked out in every material itself. `lit`: how bright the lamp of each room burns; `air`: how much of the light from all sides comes in;
 * `indoors` 1 or 2: the child stands in a room below or above, and the sun comes only through that room's own window (`win`), with a soft edge; `key`: the soft light of the
 * open side, from which faces get their shape. `inHouse(material)` puts all that into any standard material. Registers nothing.
 */
import { U, patch } from './gharaunda-stuff.js';

/** The house in metres before the child, who stands at 0 and looks along -z: its front, its back wall, half its width, the ground it stands on, the two floors, how high a room is. */
/* `room`: so much farther forward the front stands while the child is in a room, so that no wall is close behind anybody. */
export const HOUSE = { front: -6.6, back: -9.9, half: 3.3, ground: -0.6, floor: [-0.24, 2.08], tall: 2.2, eave: 4.18, room: 1.1 };
/** The rooms in the order in which their lamps are counted: which floor, from where to where. */
export const ROOMS = { kitchen: { i: 0, x: [-3.3, 0], y: HOUSE.floor[0] }, sitting: { i: 1, x: [0, 3.3], y: HOUSE.floor[0] }, bedroom: { i: 2, x: [-3.3, 0], y: HOUSE.floor[1] }, bathroom: { i: 3, x: [0, 3.3], y: HOUSE.floor[1] } };
/** Where the lamp of each room hangs; that of the bedroom stands beside the bed. */
export const LAMPS = [[-1.65, 1.62, -8.2], [1.65, 1.62, -8.2], [-0.66, 3.02, -9.28], [1.65, 3.94, -8.2]];
const f = (v) => v.toFixed(3), v3 = (a) => `vec3(${a.map(f).join()})`, H = HOUSE;
const PARS = /* glsl */ `
varying vec3 vAt; uniform vec4 lit, win, key, fire, front; uniform vec3 lampHue, air, keyHue; uniform float indoors, winX, warm;
int roomOf(vec3 p) { if (abs(p.x) > ${f(H.half + 0.05)} || p.z < ${f(H.back - 0.05)} || p.z > ${f(H.front + 0.02)} + min(indoors, 1.0) * ${f(H.room + 0.1)} || p.y < ${f(H.floor[0] - 0.05)} || p.y > ${f(H.eave)} + min(indoors, 1.0) * 0.8) return -1; bool up = indoors > 0.5 ? indoors > 1.5 : p.y > ${f(H.floor[1] - 0.05)}; return (up ? 2 : 0) + (p.x > 0.0 ? 1 : 0); }
/* the sun: everywhere out of doors; in a room only through its window, past the bars */
float sunHere(vec3 p, vec3 L) { if (indoors < 0.5 || roomOf(p) < 0) return 1.0; float far = (winX - p.x) / (abs(L.x) < 0.001 ? 0.001 : L.x); if (far < 0.0) return 0.0; vec2 q = p.zy + L.zy * far; float s = 0.008 + 0.012 * far; float o = smoothstep(win.x - s, win.x + s, q.x) * smoothstep(win.y + s, win.y - s, q.x) * smoothstep(win.z - s, win.z + s, q.y) * smoothstep(win.w + s, win.w - s, q.y); float k = fract((q.x - win.x) / (win.y - win.x) * 3.0), w = (win.y - win.x) / 3.0, bar = min(k, 1.0 - k) * w; return o * mix(1.0, smoothstep(0.011 - s * 0.5, 0.011 + s, bar), min(1.0, 0.03 / s)); }`;
const WAYS = LAMPS.map(v3);
const SUM = (flame, person) => /* glsl */ `
{ int room = roomOf(vAt); vec3 N = inverseTransformDirection(normal, viewMatrix); vec3 hue = material.diffuseColor;
  if (room >= 0) { vec3 at = room == 0 ? ${WAYS[0]} : room == 1 ? ${WAYS[1]} : room == 2 ? ${WAYS[2]} : ${WAYS[3]}; float on = room == 0 ? lit.x : room == 1 ? lit.y : room == 2 ? lit.z : lit.w;
    float deep = smoothstep(${f(H.front - 0.05)}, ${f(H.front - 1.4)}, vAt.z); vec3 let0 = mix(air, air * 0.72, deep); reflectedLight.indirectDiffuse *= let0; reflectedLight.indirectSpecular *= mix(vec3(0.5), vec3(0.9), on) * (0.4 + 0.6 * let0);
    vec3 to = at - vAt; float d2 = dot(to, to), n = max(dot(N, to) / sqrt(d2), 0.0), wrap = 0.62 * n + 0.38 * (0.5 + 0.5 * dot(N, normalize(to))); reflectedLight.directDiffuse += hue * lampHue * on * (2.1 * wrap / (0.9 + d2) + 0.20);
    vec3 R = reflect(-geometryViewDir, normal), Lv = normalize((viewMatrix * vec4(to, 0.0)).xyz); float gl = pow(max(dot(R, Lv), 0.0), mix(140.0, 6.0, material.roughness)); /* what steel and brass see of the room: a pale ceiling, the walls, the dark below, the bright window and the open side */ if (material.specularColor.r > 0.2) { vec3 W = inverseTransformDirection(R, viewMatrix); float bl = 0.10 + 0.55 * material.roughness, side = (room == 1 || room == 3) ? 1.0 : -1.0; vec3 own = room == 0 ? vec3(0.62, 0.36, 0.12) : room == 1 ? vec3(0.24, 0.36, 0.15) : room == 2 ? vec3(0.22, 0.20, 0.46) : vec3(0.40, 0.62, 0.60); vec3 see = mix(own * 0.32, own * 0.9, smoothstep(-0.5 - bl, 0.25 + bl, W.y)); see = mix(see, vec3(0.95, 0.86, 0.72), 0.75 * smoothstep(0.35 - bl, 0.75 + bl, W.y)); vec2 q = vec2(W.z - 0.15, W.y - 0.12) / (0.34 + bl); see += vec3(1.5, 1.45, 1.35) * smoothstep(0.1, 0.75, W.x * side) * exp(-dot(q, q) * 2.2); see += vec3(0.46, 0.43, 0.38) * smoothstep(0.35, 0.95, W.z) * smoothstep(-0.35, 0.15, W.y); reflectedLight.indirectSpecular += material.specularColor * see * (0.30 + 0.55 * on) * (0.55 + 0.45 * air) * 1.15; }
    reflectedLight.directSpecular += lampHue * on * gl * material.specularColor * mix(5.0, 0.35, material.roughness) / (0.6 + 0.4 * d2);
    if (indoors > 0.5 && key.w > 0.0) { vec3 k = key.xyz - vAt; float q2 = dot(k, k), m = dot(N, k) / sqrt(q2), soft = clamp(m * 0.78 + 0.22, 0.0, 1.0); reflectedLight.directDiffuse += hue * keyHue * key.w * soft * soft / (0.7 + 0.3 * q2); vec3 Hk = normalize(normalize((viewMatrix * vec4(k, 0.0)).xyz) + geometryViewDir); reflectedLight.directSpecular += keyHue * key.w * material.specularColor * pow(max(dot(normal, Hk), 0.0), mix(220.0, 10.0, material.roughness)) * mix(3.0, 0.3, material.roughness) / (0.7 + 0.3 * q2); } }
  ${flame ? 'if (fire.w > 0.003) { vec3 to = fire.xyz - vAt; float d2 = dot(to, to) + 0.0009; float n = clamp(dot(N, to) / sqrt(d2) * 0.75 + 0.25, 0.0, 1.0); reflectedLight.directDiffuse += (hue + 0.55 * material.specularColor) * vec3(0.16, 0.42, 1.6) * fire.w * n / (1.0 + d2 * 420.0); }' : ''}
  ${person ? `if (front.w > 0.0) { /* a warm light from the child's side, only on people: eyes and smiles are read from where the child stands */ vec3 to = normalize(front.xyz - vAt); float n = clamp(dot(N, to) * 0.8 + 0.2, 0.0, 1.0); reflectedLight.directDiffuse += hue * vec3(1.0, 0.90, 0.76) * front.w * ${f(person)} * n * n; }` : ''}
}`;
const begin = (chunk) => chunk.replace(/(getDirectionalLightInfo\( directionalLight,[^;]*;)/, '$1\n#if UNROLLED_LOOP_INDEX == 0\ndirectLight.color *= sunHere(vAt, sunWay);\n#endif\n');

/** Puts the light of the house into a standard material: call once, after its own `onBeforeCompile` is set. `flame`: the blue fire lights it too. `person`: how much of the light that is only for people it takes (`front`: [x, y, z, how strong]). */
export function inHouse(m, { flame = false, person = 0 } = {}) {
  if (m.userData.inHouse) return m; m.userData.inHouse = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = function house(s, r) {
    was?.call(m, s, r); Object.assign(s.uniforms, { setAt: U.setAt, lit: U.lit, win: U.win, winX: U.winX, key: U.key, fire: U.fire, lampHue: U.lampHue, air: U.air, keyHue: U.keyHue, indoors: U.indoors, warm: U.warm, front: U.front });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nuniform vec3 setAt; varying vec3 vAt;'], ['#include <project_vertex>', `#include <project_vertex>
{ vec4 here = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
here = instanceMatrix * here;
#endif
vAt = (modelMatrix * here).xyz - setAt; }`]]);
    let text = s.fragmentShader; const chunk = THREE.ShaderChunk.lights_fragment_begin; text = text.includes('#include <lights_fragment_begin>') ? text.replace('#include <lights_fragment_begin>', `vec3 sunWay = vec3(0.0, 1.0, 0.0);\n#if NUM_DIR_LIGHTS > 0\nsunWay = inverseTransformDirection(directionalLights[0].direction, viewMatrix);\n#endif\n${begin(chunk)}`) : begin(text).replace('IncidentLight directLight;', 'IncidentLight directLight;\nvec3 sunWay = vec3(0.0, 1.0, 0.0);\n#if NUM_DIR_LIGHTS > 0\nsunWay = inverseTransformDirection(directionalLights[0].direction, viewMatrix);\n#endif');
    /* what a skin or a hair adds of the sun by itself goes by the same */ text = text.replace(/hue = directionalLights\[i\]\.color/g, 'hue = (i == 0 ? sunHere(vAt, inverseTransformDirection(directionalLights[0].direction, viewMatrix)) : 1.0) * directionalLights[i].color');
    s.fragmentShader = patch(text, [['#include <common>', `#include <common>\n${PARS}`], ['#include <lights_fragment_end>', `#include <lights_fragment_end>${SUM(flame, person)}`]]);
  };
  m.customProgramCacheKey = () => `${key?.() ?? ''}-house${flame ? 'f' : ''}${person || ''}`; return m;
}
