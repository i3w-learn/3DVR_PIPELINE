/**
 * The floor of the mango orchard at dusk: brown trodden earth with light and dark patches, thin grass at the feet of the
 * trees and along the edges, dry mango leaves that lie flat, a large old dari under the table and the bench, the round of
 * flower petals, and the long soft shadows that trees and people throw towards the child, for the sun stands low behind.
 *
 * Nearly all of it is worked out where it is seen, on one flat round of 28 triangles (the grain is a photograph of an
 * orchard floor); only the blades of grass, a few leaves and two low stones are things. Far off, the earth becomes the
 * picture (amrai-jagah.js), through the same warm haze that lies before the picture (`AIR`): so there is no line.
 */
import { groundMap } from '../scene/ground-material.js';
import { AIR, G, LOOKUP, mix, RANGOLI, some, SUN, TAU } from './amrai-jagah.js';

/** Where the two low stones lie on which the clay lamps burn: by the trees, far from every foot and every hem. [x, z, how large, turned]. */
export const STONES = [[-1.72, -3.42, 0.24, 0.3], [2.66, -3.46, 0.22, -0.5]];
/** The dari: its middle, half its length and depth, how it lies. */
const DARI = { x: 1.02, z: -2.30, long: 1.27, deep: 0.585, turn: 0.197 };
/** Feet of trees: [x, z, half as wide as the trunk]. */
const TRUNKS = [[-2.50, -2.98, 0.36], [3.02, -4.08, 0.36]];

const f = (v) => v.toFixed(4), v2 = (x, y) => `vec2(${f(x)}, ${f(y)})`, S = Math.hypot(SUN.x, SUN.z), WAY = [-SUN.x / S, -SUN.z / S];

const FLOOR = `
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
float pool(vec2 q, vec2 at, float wide) { q = (q - at) / wide; return exp(-dot(q, q)); }
// How much grass grows at a place: round the trunks, along the edges, and a little right before the child; none where everybody walks.
float grassy(vec2 q) {
  float a = 1.0 - smoothstep(0.35, 1.25, length((q - ${v2(TRUNKS[0][0] - 0.1, TRUNKS[0][1])}) * vec2(0.72, 1.0))), b = 1.0 - smoothstep(0.35, 1.45, length((q - ${v2(TRUNKS[1][0] + 0.1, TRUNKS[1][1])}) * vec2(0.72, 1.0)));
  float side = smoothstep(1.55, 3.1, abs(q.x - 0.2) + 0.30 * (q.y + 1.6)), back = smoothstep(-3.5, -5.2, q.y), front = smoothstep(-1.10, -0.50, q.y) * smoothstep(0.10, 0.65, abs(q.x - 0.1));
  return smoothstep(0.34, 0.74, max(max(max(a, b), side), max(0.95 * back, 0.86 * front)) * 0.85 + 0.80 * (n2(q * 1.9 + 11.0) * 0.6 + n2(q * 5.7 + 2.0) * 0.4 - 0.5)); }
// The shadow of something that stands at 'o' (x, z, half its width), in the light of a sun that is nearly down.
float cast0(vec2 q, vec3 o, float far0) { vec2 e = q - o.xy; float al = dot(e, ${v2(...WAY)}), ac = abs(dot(e, ${v2(-WAY[1], WAY[0])})), w = o.z * (1.0 + 0.16 * al); return (1.0 - smoothstep(w * 0.35, w * 1.30 + 0.05 * al, ac)) * smoothstep(-0.12, 0.08, al) * exp(-max(al, 0.0) / far0); }
// A dry mango leaf in some squares of the floor: rgb, and how much of it there is; 'dark' is the soft edge it lies in.
vec4 leaf0(vec2 q, float many, float seed, float px, inout float dark) {
  const float K = 2.9; vec2 g = q * K + seed, id = floor(g), e = fract(g) - 0.5; float own = h2(id + 0.5); if (own > many) return vec4(0.0); float a = 6.2831853 * h2(id + 3.7), c = cos(a), s = sin(a); e -= 0.30 * (vec2(h2(id + 1.3), h2(id + 5.1)) - 0.5); e = vec2(c * e.x + s * e.y, c * e.y - s * e.x);
  float long0 = 0.215 + 0.085 * h2(id + 8.1), k = e.x / long0; e.y -= 0.050 * (h2(id + 6.6) - 0.5) * 2.0 * (1.0 - k * k); float wide = 0.054 * max(0.0, 1.0 - k * k) * (1.0 + 0.35 * k), aa = px * K; dark = max(dark, (1.0 - smoothstep(-0.02, 0.055, abs(e.y + 0.014) - wide)) * (1.0 - smoothstep(0.85, 1.05, abs(k)))); float stalk = step(k, 0.0) * step(-1.22, k) * (1.0 - smoothstep(0.0, aa, abs(e.y) - 0.004)), in0 = max((1.0 - smoothstep(-aa, aa, abs(e.y) - wide)) * (1.0 - smoothstep(0.96, 1.0, abs(k))), stalk); if (in0 < 0.01) return vec4(0.0);
  float tone = h2(id + 9.2); vec3 col = mix(vec3(0.105, 0.046, 0.018), vec3(0.245, 0.132, 0.042), tone); col = mix(col, vec3(0.105, 0.100, 0.030), step(0.86, h2(id + 2.2))); col *= (e.y > 0.0 ? 1.18 : 0.80) * (0.86 + 0.28 * n2(e * 70.0)); col = mix(col, vec3(0.30, 0.19, 0.085), 0.6 * (1.0 - smoothstep(0.002, 0.004 + aa, abs(e.y)))); return vec4(col, in0); }
// The dari: calm broad stripes of undyed cotton, faded indigo and brick; worn at its edges, with a short fringe.
vec4 dari(vec2 q, float px, out float rim) {
  vec2 p = q - ${v2(DARI.x, DARI.z)}; p = vec2(${f(Math.cos(DARI.turn))} * p.x + ${f(Math.sin(DARI.turn))} * p.y, ${f(Math.cos(DARI.turn))} * p.y - ${f(Math.sin(DARI.turn))} * p.x); p.y += 0.010 * sin(p.x * 3.1 + 1.0); p.x += 0.008 * sin(p.y * 7.0);
  vec2 half0 = ${v2(DARI.long, DARI.deep)}, d = abs(p) - half0 + 0.010 * (n2(q * 34.0) - 0.5) + 0.018 * (n2(q * 6.0) - 0.5); float e = max(d.x, d.y); rim = 1.0 - smoothstep(-0.004, 0.060, e); float in0 = 1.0 - smoothstep(-px, px, e), hair = step(d.y, -0.004) * (1.0 - smoothstep(0.018, 0.050 + 0.02 * h2(vec2(floor(p.y * 110.0), 3.0)), d.x)) * smoothstep(0.52, 0.38, abs(fract(p.y * 110.0) - 0.5) + clamp(px * 60.0 - 0.3, 0.0, 0.3)); 
  float y = p.y / 0.292 + 0.15, x = fract(y), soft0 = max(px / 0.292, 0.012); vec3 c = vec3(0.190, 0.140, 0.086); c = mix(c, vec3(0.022, 0.040, 0.062), smoothstep(0.30 - soft0, 0.30 + soft0, x) * (1.0 - smoothstep(0.62 - soft0, 0.62 + soft0, x))); c = mix(c, vec3(0.150, 0.030, 0.018), smoothstep(0.76 - soft0, 0.76 + soft0, x) * (1.0 - smoothstep(0.86 - soft0, 0.86 + soft0, x)));
  // Each thread of the weft is a little different; where people sit it has paled.
  float far0 = clamp(1.4 - px * 420.0, 0.0, 1.0); c *= 0.90 + 0.20 * n2(vec2(p.x * 7.0, floor(p.y * 150.0))) + far0 * 0.16 * (abs(fract(p.y * 150.0) - 0.5) + abs(fract(p.x * 95.0 + 0.5 * mod(floor(p.y * 150.0), 2.0)) - 0.5) - 0.5); c = mix(c, vec3(0.185, 0.135, 0.085), 0.34 * smoothstep(0.35, 0.8, n2(p * vec2(2.2, 4.0) + 5.0)) + 0.5 * smoothstep(-0.05, 0.0, e)); return vec4(c, max(in0, hair)); }
// The round of petals: broad soft rings, each petal a small spot of its own light and dark. rgb, and how thick they lie.
vec4 petals(vec2 q) {
  vec2 p = (q - round.xy) / round.z; float d = length(p); if (d > 1.12) return vec4(0.0); float a = atan(p.y, p.x), w = 0.022; vec2 g = q * 95.0, id = floor(g); float near1 = 9.0, own = 0.0; for (int i = -1; i <= 1; i += 1) for (int j = -1; j <= 1; j += 1) { vec2 c = id + vec2(float(i), float(j)), o = c + 0.5 + 0.7 * (vec2(h2(c), h2(c + 7.3)) - 0.5); float e = length((g - o) * vec2(1.0, 1.25)); if (e < near1) { near1 = e; own = h2(c + 3.1); } }
  d += 0.020 * (own - 0.5); vec3 gold = vec3(0.72, 0.36, 0.012), sun0 = vec3(0.80, 0.175, 0.006), rose = vec3(0.50, 0.012, 0.055), pale = vec3(0.80, 0.66, 0.50), c; float big = 0.30 + 0.21 * sqrt(abs(cos(a * 4.0))), rim = 0.80 + 0.17 * sqrt(abs(cos(a * 8.0)));
  c = mix(rose, gold, step(0.0, cos(a * 8.0 + 1.5708))); c = mix(sun0, c, smoothstep(0.70, 0.70 + w, d)); c = mix(pale, c, smoothstep(0.585, 0.585 + w, d)); c = mix(gold, c, smoothstep(0.520, 0.520 + w, d)); c = mix(rose, c, smoothstep(big, big + w, d)); c = mix(pale, c, smoothstep(0.20, 0.20 + w, d)); c = mix(sun0, c, smoothstep(0.135, 0.135 + w, d));
  c *= (0.70 + 0.55 * own) * (1.05 - 0.45 * smoothstep(0.25, 0.75, near1)); return vec4(c, (1.0 - smoothstep(rim, rim + 0.03, d)) * 0.96); }`;

/** The round of earth. `u`: the numbers of the clearing (picture, eye, dusk, clock); `folk` are the three who throw a shadow: where, how wide, how much. */
export function floor(u) {
  const g = new THREE.CircleGeometry(9.5, 28).rotateX(-Math.PI / 2); g.translate(0, G, -1.4); u.folk = { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 0.1, 0)) }; u.round = { value: new THREE.Vector3(RANGOLI.x, RANGOLI.z, RANGOLI.r) };
  const map = groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace), normalMap = groundMap('sand_normal.jpg', 1), m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.96, normalScale: new THREE.Vector2(0.34, 0.34) }); m.envMapIntensity = 0.8; for (const x of [map, normalMap]) x.anisotropy = 4;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvAt = position; vMapUv = position.xz * 0.40 + vec2(0.31, 0.12); vNormalMapUv = position.xz * 0.86 + 0.2;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float; varying vec3 vAt; uniform vec3 eye; uniform float dusk; uniform float clock; uniform vec3 round; uniform vec4 folk[3]; float wool = 0.0; ${LOOKUP} ${AIR} ${FLOOR}`)
      .replace('#include <map_fragment>', `vec2 q0 = vAt.xz; float px0 = max(length(dFdx(q0)), length(dFdy(q0))), grass0 = grassy(q0), dark0 = 0.0, rim0; vec4 laid = petals(q0), rug = dari(q0, px0, rim0);
  { vec3 photo = texture2D(map, vMapUv).rgb, mean = textureLod(map, vMapUv, 7.0).rgb; float fine = clamp(dot(photo, vec3(0.333)) / max(dot(mean, vec3(0.333)), 0.02), 0.45, 1.9), green = clamp((photo.g - photo.r) * 9.0, 0.0, 1.0), broad = n2(q0 * 0.62 + 3.0), mid = n2(q0 * 1.7 + 8.0), small0 = n2(q0 * 6.3 + 1.0), grain = n2(q0 * 150.0) * 0.6 + n2(q0 * 70.0) * 0.4;
  // Trodden earth: pale and hard where many go, darker and damp where nobody does.
  float worn = smoothstep(0.30, 0.72, 0.52 * broad + 0.30 * mid + 0.18 * small0); vec3 c = mix(vec3(0.044, 0.030, 0.019), vec3(0.150, 0.102, 0.062), worn); c *= mix(1.0, fine, 0.55) * (0.86 + 0.28 * grain);
  vec3 blade = mix(vec3(0.020, 0.040, 0.011), vec3(0.074, 0.104, 0.027), clamp(0.5 * fine * (0.6 + 0.8 * small0), 0.0, 1.0)) * (0.7 + 0.5 * fine * n2(q0 * vec2(210.0, 60.0))); c = mix(c, blade, clamp(grass0 * (0.66 + 0.6 * green), 0.0, 0.94));
  vec4 one = leaf0(q0, 0.20 + 0.26 * grass0 + 0.16 * smoothstep(0.50, 0.75, broad), 0.0, px0, dark0), two = leaf0(q0, 0.13 + 0.26 * grass0, 17.37, px0, dark0); float clear0 = (1.0 - laid.a) * (1.0 - rug.a);
  c *= 1.0 - 0.45 * dark0 * clear0; c = mix(c, two.rgb, two.a * clear0); c = mix(c, one.rgb, one.a * clear0); c *= 1.0 - 0.55 * rim0 * (1.0 - rug.a); c = mix(c, rug.rgb, rug.a); wool = rug.a; diffuseColor.rgb = mix(c, laid.rgb, laid.a); }`)
      .replace('#include <opaque_fragment>', `{ // Round pools of lantern light; the last sun comes in flat from behind, between the trees, and everything that stands throws a long soft shadow.
  float lamp0 = 0.60 * pool(q0, vec2(-1.55, -1.95), 0.85) + 0.55 * pool(q0, vec2(0.45, -1.75), 1.05) + 0.45 * pool(q0, vec2(1.75, -2.4), 0.90) + 0.9 * pool(q0, ${v2(STONES[0][0], STONES[0][1])}, 0.46) + 0.9 * pool(q0, ${v2(STONES[1][0], STONES[1][1])}, 0.46), breath = 0.97 + 0.03 * sin(clock * 5.3);
  float ac = dot(q0, ${v2(-WAY[1], WAY[0])}), al = dot(q0, ${v2(...WAY)}), fan = ac / (1.0 + 0.030 * al), bars = smoothstep(0.40, 0.66, 0.7 * n2(vec2(fan * 1.15 + 4.0, al * 0.10)) + 0.3 * n2(vec2(fan * 3.1 + 9.0, al * 0.16))), mid0 = (q0.x - 0.6) / 3.4, back = smoothstep(-0.6, -6.0, q0.y) * exp(-mid0 * mid0);
  float shade = 1.0 - 0.62 * max(cast0(q0, ${`vec3(${TRUNKS[0].map(f)})`}, 4.2), cast0(q0, ${`vec3(${TRUNKS[1].map(f)})`}, 4.2)); shade *= 1.0 - 0.42 * cast0(q0, vec3(0.40, -2.05, 0.60), 0.7); for (int i = 0; i < 3; i += 1) shade *= 1.0 - 0.50 * folk[i].w * cast0(q0, folk[i].xyz, 0.75);
  outgoingLight *= (0.62 + 0.52 * bars * (1.0 - 0.6 * wool) + 0.22 * wool) * shade; outgoingLight += diffuseColor.rgb * (vec3(1.0, 0.66, 0.32) * 1.15 * lamp0 * breath * mix(1.0, shade, 0.6) + vec3(1.0, 0.56, 0.22) * (0.55 + 2.4 * back) * bars * shade * (1.0 - dusk)); }
#include <opaque_fragment>`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
  { vec3 d = vAt - eye, far0 = texture2D(baag, baagAt(d)).rgb; float r = length(q0 - vec2(0.0, -0.4)), k = smoothstep(4.4, 8.6, r + 1.1 * (n2(q0 * 0.9) - 0.5)); vec3 mist = air(d); gl_FragColor.rgb = mix(mix(gl_FragColor.rgb, mist, thick(d) * smoothstep(3.0, 8.0, r)), mix(far0, mist, thick(d)), k); }`);
  }; m.customProgramCacheKey = () => 'amrai-zameen'; const mesh = new THREE.Mesh(g, m); mesh.userData = { castShadow: false, receiveShadow: true }; return mesh;
}

/** Tufts of thin grass: each nine blades of one triangle, dark at the root. They stand where the floor is green, and never where somebody walks. */
export function grass(u) {
  const BLADES = 9, at = [], tip = [], normal = [], spots = []; for (let i = 0; i < BLADES; i += 1) { const a = i * 2.399, r = 0.018 + 0.030 * some(i, 301), lean = 0.030 + 0.075 * some(i, 302), h = 0.55 + 0.45 * some(i, 303), w = 0.0050 + 0.0030 * some(i, 304), x = Math.cos(a) * r, z = Math.sin(a) * r, c = Math.cos(a + 1.57 + 0.8 * some(i, 305)), s = Math.sin(a + 1.57 + 0.8 * some(i, 305)); at.push(x - c * w, 0, z - s * w, x + c * w, 0, z + s * w, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean); tip.push(0, 0, 1); for (let k = 0; k < 3; k += 1) normal.push(0, 0.92, 0.39); }
  const add = (x, z, tall) => spots.push([x, z, tall]), ring = (x, z, r0, r1, n, tall, from = 0, to = TAU) => { for (let i = 0; i < n; i += 1) { const a = mix(from, to, (i + some(i, 311 + n)) / n), r = mix(r0, r1, some(i, 312 + n) ** 1.3); add(x + Math.sin(a) * r * 1.25, z + Math.cos(a) * r, tall * (0.65 + 0.6 * some(i, 313))); } };
  ring(TRUNKS[0][0] - 0.05, TRUNKS[0][1], 0.44, 0.78, 26, 0.125, -1.9, 1.9); ring(TRUNKS[1][0], TRUNKS[1][1], 0.44, 0.85, 22, 0.135, -1.9, 1.9);
  for (let i = 0; i < 44; i += 1) { const s = i % 2 ? 1 : -1, k = some(i, 321); add(0.2 + s * mix(2.25, 3.9, some(i, 322)) + (s > 0 ? 0.35 * k : 0), mix(-3.9, -0.7, k), 0.085 + 0.055 * some(i, 323)); } for (let i = 0; i < 26; i += 1) { const a = mix(-0.95, 0.95, (i + some(i, 331)) / 26), r = mix(4.6, 5.8, some(i, 332)); add(0.2 + Math.sin(a) * r, -0.2 - Math.cos(a) * r, 0.12 + 0.07 * some(i, 333)); }
  // A few low ones right before the child: seen only when one looks down.
  for (const [x, z] of [[-1.05, -0.62], [-0.92, -0.50], [-1.30, -0.80], [1.30, -0.66], [1.44, -0.80], [1.18, -0.48], [-0.62, -0.22], [0.86, -0.20], [-1.62, -1.02], [1.86, -1.00]]) add(x, z, 0.055 + 0.02 * some(x * 9, 341));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('tip', new THREE.Float32BufferAttribute(tip, 1)); const m = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), mesh = new THREE.InstancedMesh(g, m, spots.length), o = new THREE.Object3D(), c = new THREE.Color(); m.userData.leafFinished = true;
  spots.forEach(([x, z, tall], i) => { o.position.set(x, G - 0.002, z); o.rotation.set(0, TAU * some(i, 351), 0); o.scale.set(1, tall, 1).multiplyScalar(1); o.scale.x = o.scale.z = 0.8 + 0.5 * some(i, 352); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(...(some(i, 353) > 0.62 ? [0.135, 0.118, 0.036] : [0.062, 0.078, 0.022])).multiplyScalar(0.8 + 0.5 * some(i, 354))); });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float tip; varying float vTip; varying float vFar; uniform float clock;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTip = tip; vFar = length(instanceMatrix[3].xz + vec2(0.0, 0.4)); transformed.x += 0.018 * tip * sin(clock * 1.3 + instanceMatrix[3].x * 3.0 + position.z * 20.0);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * normalize(vec3(0.0, 0.92, 0.39));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTip; varying float vFar;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.45, 1.5, vTip);').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.0;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(1.0, 0.60, 0.22) * 0.55 * vTip; outgoingLight = mix(outgoingLight, vec3(0.150, 0.088, 0.060), 0.55 * smoothstep(3.0, 7.0, vFar));\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'amrai-ghaas';
  mesh.userData = { castShadow: false, receiveShadow: false }; mesh.frustumCulled = false; return mesh;
}

/** Two low flat stones by the trees; on them the clay lamps stand. */
export function stones() {
  const at = [], normal = [], index = [], A = 9, prof = [[0.98, -0.02], [1.0, 0.24], [0.86, 0.40], [0.45, 0.46], [0.0, 0.465]]; for (const [x, z, r, turn] of STONES) { const first = at.length / 3; prof.forEach(([q, h], i) => { for (let j = 0; j <= A; j += 1) { const a = (j / A) * TAU, w = r * q * (1 + 0.16 * Math.sin(a * 2 + x) + 0.07 * Math.sin(a * 5 + z + i * 0.6)), c = Math.cos(a + turn), s = Math.sin(a + turn); at.push(x + c * w * 1.25, G + h * r * (1 + 0.05 * Math.sin(a * 3 + x)), z + s * w * 0.85); } }); for (let i = 0; i < prof.length - 1; i += 1) for (let j = 0; j < A; j += 1) { const a = first + i * (A + 1) + j, b = a + A + 1; index.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at.flatMap((_, i) => (i % 3 ? [] : [at[i] * 1.1 + at[i + 1], at[i + 2] * 1.1 + at[i + 1] * 0.7])), 2)); g.setIndex(index); g.computeVertexNormals(); void normal;
  const m = new THREE.MeshStandardMaterial({ map: groundMap('rockmoss_color.jpg', 1, THREE.SRGBColorSpace), color: '#c8b096', roughness: 0.95 }); m.envMapIntensity = 0.7; const mesh = new THREE.Mesh(g, m); mesh.userData = { castShadow: false, receiveShadow: true }; return mesh;
}
/** Where the clay lamps stand on the stones: x, y, z. */
export const DIYAS = STONES.flatMap(([x, z, r], n) => (n ? [[-0.09, 0.05], [0.10, 0.02]] : [[-0.12, 0.03], [0.02, 0.08], [0.15, 0.00]]).map(([a, b]) => [x + a, G + 0.462 * r, z + b]));
