/**
 * What the house and the yard of "Rain Rain Go Away" are measured by and made
 * of: where the house stands, the numbers every wet thing goes by (`U`), and
 * stones, walls and boxes that wear a photograph.
 *
 * The house stands a little to the left and is turned, so that one looks along
 * its veranda. Things of the house are given as the house counts them: x along
 * its front (+ to the open yard), z out into the yard, 0 at the veranda's edge.
 */
import { groundMap } from '../scene/ground-material.js';
import { cloudNoise } from './manghar-sky.js';
import { place } from './terrain.js';

export const TAU = Math.PI * 2;
export const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
/** A number from 0 to 1 that is always the same for the same two. */
export const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** Two sets of numbers, `k` of the way from one to the other. */
export const blend = (a, b, k) => (typeof b === 'number' ? mix(a ?? b, b, k) : Array.isArray(b) ? b.map((v, i) => blend(a?.[i], v, k)) : Object.fromEntries(Object.keys(b).map((n) => [n, blend(a?.[n], b[n], k)])));

/** The yard's ground (it rises a little from the child to the house), the stone step, the veranda's floor. */
export const G = 0.15, STEP = 0.35, F = 0.55;
/** How far the step comes out, and where it ends (the house's numbers). The roof's water falls on its front edge. */
export const TREAD = { z: 0.52, x: 1.0 };
/** Where the house's own zero is, and how far it is turned. */
export const HOUSE = { x: -0.85, z: -2.2, turn: 0.576 };
const C = Math.cos(HOUSE.turn), S = Math.sin(HOUSE.turn);
/** From the house's numbers to the yard's, and back. */
export const outOf = (x, z) => [HOUSE.x + x * C + z * S, HOUSE.z - x * S + z * C];
export const into = (x, z) => [(x - HOUSE.x) * C - (z - HOUSE.z) * S, (x - HOUSE.x) * S + (z - HOUSE.z) * C];
/** The low edge of the roof: how high, how far out; how steep; from where to where it runs. */
export const EAVE = { y: 2.15, z: 0.4, slope: 0.6, x0: -3.7, x1: 1.62, ridge: -2.7 };
/** The hollows between the tiles, where the water comes from. */
export const ACROSS = 0.205, VALLEYS = Array.from({ length: 26 }, (_, i) => EAVE.x1 - 0.1 - i * ACROSS);
/** The low places of the yard, where the water stands: x, z, how wide, how deep from front to back. */
export const POOLS = [[1.52, -2.84, 1.5, 0.38], [2.75, -4.05, 1.1, 0.46], [0.75, -4.9, 0.95, 0.42], [4.3, -5.35, 0.8, 0.5], [2.6, -6.3, 1.2, 0.36], [2.45, -2.35, 0.55, 0.5], [5.4, -3.7, 0.9, 0.5], [0.16, -1.74, 0.46, 0.42]];
/** The brook the roof's water has made: from the step through two pools and out at the gate, to the fields. The paper boat goes this way. */
export const BROOK = [[0.2, -2.0], [0.55, -2.08], [0.98, -2.38], [1.42, -2.88], [2.05, -3.5], [2.6, -4.1], [2.3, -5.05], [2.42, -6.2], [2.08, -7.2], [2.5, -9.0]];

/** What all wet things share: the clock, how wet it is, how hard it rains, what the sky is like. */
export const U = {
  beat: { value: 0 }, wet: { value: 1 }, rain: { value: 1 }, wind: { value: 0.5 }, sunny: { value: 0 }, lamp: { value: 1 },
  high: { value: new THREE.Color('#8e9db0') }, low: { value: new THREE.Color('#c3ccd0') }, spots: { value: null },
};
export const freshNoise = () => { U.spots.value = cloudNoise(); };

/** What stands in water besides the place itself: the two children (six soft round colours each) and the ball; from where one looks; and the two lamps. */
export const SEE = { folk: { value: Array.from({ length: 13 }, () => new THREE.Vector4(0, -9, 0, 0.1)) }, dyes: { value: Array.from({ length: 13 }, () => new THREE.Color()) }, eye: { value: new THREE.Vector3(0, 1.26, 0.22) }, lamps: { value: [new THREE.Vector3(), new THREE.Vector3()] } };
export const SEEN = `uniform vec4 folk[13]; uniform vec3 dyes[13]; uniform vec3 eye; uniform vec3 lamps[2];
/** The children, as water at p sees them that is looked at along a line which leaves it in direction d. */
vec4 seenFolk(vec3 p, vec3 d) {
  vec4 got = vec4(0.0); for (int i = 0; i < 13; i += 1) { vec3 o = folk[i].xyz - p; float t = dot(o, d); if (t < 0.0) continue; float r = folk[i].w, k = smoothstep(r * 1.25, r * 0.75, length(o - d * t)); got.rgb = mix(got.rgb, dyes[i], k); got.a = max(got.a, k); } return got;
}
/** The light of a lamp on moving water: narrow to the sides, drawn out long towards who looks. */
vec3 lampsOn(vec3 p, vec3 d, float tight) {
  vec3 c = vec3(0.0); for (int i = 0; i < 2; i += 1) { vec3 to = lamps[i] - p; float az = atan(d.x * to.z - d.z * to.x, dot(d.xz, to.xz)), el = asin(clamp(d.y, -1.0, 1.0)) - atan(to.y, length(to.xz)); c += vec3(1.0, 0.47, 0.15) * exp(-az * az / (tight * tight) - el * el * 1.5) / (0.6 + 0.12 * dot(to, to)); } return c;
}`;

export const quiet = (mesh, takes = true) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };

/**
 * A wet thing under a grey sky: no hard points of light (they would be specks and thin white lines), but a soft pale
 * sheen where one looks along it. `more`: { head, color, end } go into the shader; `sheen`: how much.
 */
export function wetted(m, key, { sheen = 0.4, head = '', color = '', end = '', uniforms = {} } = {}) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vOn; varying vec3 vUp; uniform float beat; uniform float wet; uniform float rain; uniform float sunny; uniform float lamp; uniform vec3 high; uniform vec3 low; uniform sampler2D spots; float gloss = 1.0;\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.12 * sunny; reflectedLight.indirectSpecular *= 0.0;')
      .replace('#include <opaque_fragment>', `{ float along = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * smoothstep(-0.25, 0.2, vUp.y); outgoingLight += mix(high, low, 0.5) * along * gloss * wet * ${sheen.toFixed(3)}; ${end} }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sawan-${key}`; return m;
}

/** A photograph of the ground as a stuff. */
export const photo = (file, { rough = 0.95, bump = 1, normal = true, ...more } = {}) => new THREE.MeshStandardMaterial({
  vertexColors: true, map: groundMap(`${file}_color.jpg`, 1, THREE.SRGBColorSpace), ...(normal && { normalMap: groundMap(`${file}_normal.jpg`, 1), normalScale: new THREE.Vector2(bump, bump) }), roughness: rough, ...more,
});

/**
 * Pieces of one stuff as one mesh: { geometry, matrix, color, ao }. The photograph lies on each in metres (`tile`), from the
 * side it is most turned to. `ao(x, y, z, normal)`: how light that corner is.
 */
export function pile(list, material, { tile = 1.4, casts = false, takes = true } = {}) {
  const at = [], uv = [], normal = [], paint = [], index = [], P = new THREE.Vector3(), N = new THREE.Vector3(), c = new THREE.Color();
  list.forEach(({ geometry: g, matrix: m = new THREE.Matrix4(), color, ao = null }, one) => {
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), b = at.length / 3, off = some(one, 3.1) * 7;
    for (let i = 0; i < p.count; i += 1) {
      N.fromBufferAttribute(n, i); P.fromBufferAttribute(p, i);
      uv.push(...(Math.abs(N.y) > 0.6 ? [P.x, P.z] : Math.abs(N.x) > 0.6 ? [P.z, P.y] : [P.x, P.y]).map((v) => v / tile + off));
      P.applyMatrix4(m); N.transformDirection(m); c.set(color).multiplyScalar(ao ? ao(P.x, P.y, P.z, N) : 1);
      at.push(P.x, P.y, P.z); normal.push(N.x, N.y, N.z); paint.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < g.index.count; i += 1) index.push(b + g.index.getX(i));
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n));
  g.setIndex(index); const mesh = quiet(new THREE.Mesh(g, material), takes); mesh.userData.castShadow = casts; return mesh;
}
/** A plain box cut into some rows, for shade in its corners. */
export const box = (w, h, d, x, y, z, color, { ao = null, ry = 0, rz = 0, cols = 1, rows = 1 } = {}) => ({ geometry: new THREE.BoxGeometry(w, h, d, cols, rows, 1), matrix: place(x, y, z, { ry, rz }), color, ao });
