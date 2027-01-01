/**
 * THE FOUR COLOURS of "Sort by colour" (dhulai.js). Everything that is sorted, and the tubs, is made of these stuffs. A colour here stays that colour in the low
 * golden sun and in the shade of the tree: the light makes it brighter or darker, but does not mix its own gold or blue into it (`PURE`). So yellow is never
 * orange and blue is never grey. Registers nothing.
 */
import { patch } from './dhulai-stuff.js';
import { LOOK, W } from './dhulai-paani.js';
import { DAPPLE, SHADE } from './dhulai-ghar.js';

export const RANG = {
  red: { main: '#cf0826', light: '#e4283f', deep: '#97061a', splash: [1.0, 0.16, 0.16] },
  blue: { main: '#0c52dc', light: '#2f74f2', deep: '#083695', splash: [0.16, 0.45, 1.0] },
  yellow: { main: '#ffbe00', light: '#ffd030', deep: '#e09a00', splash: [1.0, 0.76, 0.10] },
  green: { main: '#0c9a38', light: '#2bb552', deep: '#07682a', splash: [0.18, 0.92, 0.36] },
};
export const linear = (h) => new THREE.Color(h);
/** What every coloured stuff carries: where it is in the yard, the shade of the tree, its own colour kept clean. `body`: more lines for the colour, `after`: more lines at the end. */
export function rang(m, key, { head = '', vertex = [], colour = '', rough = '', normal = '', after = '', uniforms = {} } = {}) {
  const own = m.userData.own = { glow: { value: 0 }, wetness: { value: 0 }, ...uniforms };
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, W, { dapple: DAPPLE }, own);
    s.vertexShader = patch(s.vertexShader, [['#include <common>', `#include <common>\nvarying vec3 vHere; varying vec3 vOwn; uniform mat4 toSet;`], ['#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position; vHere = (toSet * modelMatrix * vec4(position, 1.0)).xyz;'], ...vertex]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec3 vHere; varying vec3 vOwn; uniform float glow, wetness; ${LOOK} ${SHADE}\n${head}`], ['#include <map_fragment>', `#include <map_fragment>\n${colour}`], ['#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${rough}`], ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>\n{ float k = mix(1.0, shadeAt(vHere), 0.75); vec3 c = max(diffuseColor.rgb, vec3(0.0005)), got = (reflectedLight.directDiffuse * mix(0.30, 1.0, k) + reflectedLight.indirectDiffuse) / c; float l = dot(got, vec3(0.32, 0.53, 0.15)); l = 0.10 + 0.84 * l; l = l > 0.90 ? 0.90 + (l - 0.90) * 0.40 : l; reflectedLight.directDiffuse = diffuseColor.rgb * mix(got, vec3(1.0), 0.85) * 0.0 + diffuseColor.rgb * l * mix(vec3(1.0), sunHue, 0.10) * (1.0 + 0.35 * glow); reflectedLight.indirectDiffuse = vec3(0.0); reflectedLight.directSpecular *= k; }`], ['#include <opaque_fragment>', `${after}\n#include <opaque_fragment>`], ['#include <tonemapping_fragment>', '#include <tonemapping_fragment>\n{ /* the film takes strength out of bright colours; here it is given back, only highlights stay white */ float m = clamp(min(gl_FragColor.r, min(gl_FragColor.g, gl_FragColor.b)), 0.0, 1.0); gl_FragColor.rgb = clamp(gl_FragColor.rgb - vec3(0.66 * m * (1.0 - m)), 0.0, 1.0); }']]); };
  m.customProgramCacheKey = () => `dhulai-rang-${key}`; return m;
}
/**
 * Enamel on iron: glass melted on, so it shows the sky and the yard. `chips`: at most two small places where it has sprung off: [angle, height, how large].
 * `cover`: over how wide an angle a wet cloth hangs over the near rim: the rim is not drawn under it, and it throws its small soft shade.
 */
export function enamel(colour, chips = [], { inside = null, rough = 0.2, glaze = 1 } = {}) {
  const e = [...chips, [0, -9, 0.001], [0, -9, 0.001]].slice(0, 2).map((v) => new THREE.Vector3(...v)); return rang(new THREE.MeshStandardMaterial({ color: linear(colour), roughness: rough, metalness: 0, envMapIntensity: 0.55, side: THREE.DoubleSide }), 'enamel', { uniforms: { chips: { value: e }, inner: { value: linear(inside ?? colour) }, cover: { value: 0 }, glaze: { value: glaze } }, head: 'uniform float cover, glaze; uniform vec3 chips[2], inner; float worn;', colour: `{ float a = atan(vOwn.x, vOwn.z), r = length(vOwn.xz); if (cover > 0.0) { if (vOwn.y > 0.262 && abs(a) < cover) discard; float side = (abs(a) - cover - 0.10) * r, low = 0.150 - vOwn.y; vec2 q = max(vec2(side, low), 0.0); float d = length(q); diffuseColor.rgb *= mix(1.0, 0.50 + 0.50 * smoothstep(0.0, 0.055, d), gl_FrontFacing ? 1.0 : 0.0); } if (!gl_FrontFacing) diffuseColor.rgb = inner; worn = 0.0; float ring = 0.0; for (int i = 0; i < 2; i += 1) { float da = a - chips[i].x; da -= 6.2832 * floor(da / 6.2832 + 0.5); vec2 p = vec2(da * r, vOwn.y - chips[i].y); float d = length(p) / chips[i].z + 0.9 * (texture2D(lumps, vOwn.xy * 6.0 + vOwn.z * 5.0).r - 0.5); worn = max(worn, smoothstep(1.0, 0.86, d)); ring = max(ring, smoothstep(1.55, 1.1, d)); } diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, vec3(0.9), 0.35), ring * (1.0 - worn)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.085, 0.075, 0.07), worn); }`, rough: 'roughnessFactor = mix(roughnessFactor, 0.7, worn);',
    after: '{ vec3 n2 = normalize(mat3(toSet) * inverseTransformDirection(normal, viewMatrix)), e2 = normalize(vHere - (toSet * vec4(cameraPosition, 1.0)).xyz); vec2 w = texture2D(lumps, vOwn.xy * 1.3 + vOwn.z).rg - 0.5; n2 = normalize(n2 + vec3(w.x, w.y, w.x) * 0.05); vec3 d = reflect(e2, n2), up = yardSoft(vHere, d); up = mix(vec3(dot(up, vec3(0.3, 0.55, 0.15))), up, 0.25); float c = clamp(-dot(e2, n2), 0.0, 1.0), f = (0.07 + 0.75 * pow(1.0 - c, 3.2)) * (1.0 - worn) * glaze; outgoingLight = mix(outgoingLight, up * 1.25, clamp(f, 0.0, 0.62)) + sunHue * shadeAt(vHere) * (2.2 * sunIn(d, 260.0) + 0.16 * sunIn(d, 14.0)) * glaze * (1.0 - worn); }' });
}
