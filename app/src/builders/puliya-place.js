/**
 * The place of "The Greedy Dog" (puliya.js): a clear stream through a hill village. The set is as large as life and its middle is
 * the middle of the bridge: the stream comes from far behind (-z) and runs under the planks towards the child, the lane is
 * on the left bank, home on the right one. The top of the banks is 0, the water stands at LEVEL.
 *
 * Near: planks, posts and ropes, stones, sand under clear water. Then the banks. Far: one painted picture (textures/puliya_far.webp), soft and pale, so that the
 * dog and the words stand out before it; ground and water run out into it without an edge.
 *
 * Registers nothing.
 */
import { FARVIEW, LEVEL, RIPPLES, WET, WETHEAD, mirrored, twin } from './puliya-water.js';
import { Corners, Many, NEAR, back, moved, relay } from './puliya-near.js';
import { clamp01, mix, mix3, picture, quiet, rgb, shape, smooth, solid, some, TAU, U, V } from './puliya-stuff.js';

/* ------------------------------------------------------------- how it lies -- */

/** The middle of the stream and half its width, at a depth of the set. */
export const middle = (z) => (z > 0 ? 0.04 * z : -0.045 * z * z);
export const half = (z) => 1.14 + (z > 0 ? 0.22 * smooth(z / 1.6) : 0.1 * Math.sin(z * 1.1) - 0.02 * z);
/** How far from the edge of the water: positive in the stream. */
const within = (x, z) => half(z) - Math.abs(x - middle(z)) + 0.045 * Math.sin(x * 5.3 + z * 3.1) + 0.03 * Math.sin(z * 9.1 - x * 2.2);
export const inside = (x, z) => within(NEAR.on ? back(x, z) : x, z);
export function ground(x0, z) {
  const x = NEAR.on ? back(x0, z) : x0, d = within(x, z); if (d > 0) return LEVEL - 0.34 * smooth(d / 0.62) - 0.02 * Math.sin(x * 3.1 + 1) * Math.sin(z * 2.7) * smooth(d / 0.5);
  const up = smooth(-d / 0.36), far = Math.max(0, -d - 0.5); return LEVEL * (1 - up) + up * (0.008 * Math.sin(x * 4.7 + z * 2.1) + 0.006 * Math.sin(z * 7.3 - x * 3.3)) + 0.02 * far * smooth((-z - 1.2) / 3) * (1 + 0.8 * Math.sin(x * 0.9 + z * 0.6));
}
/** The top of the planks: a little higher in the middle. */
export const LONG = 1.5;
export const deck = (x) => 0.012 + 0.045 * (1 - (clamp01(Math.abs(NEAR.on ? back(x, 0) : x) / LONG)) ** 2);
/** Where one walks: on the planks or on the bank. */
export const floor = (x, z = 0) => (Math.abs(NEAR.on ? back(x, 0) : x) < LONG && Math.abs(z) < 0.3 ? deck(x) : ground(x, z));
/** How much a spot belongs to the trodden way: the lane on the left, the way to the house on the right. */
const WAYS = [[[-1.4, 0], [-2.2, 0.03], [-3.2, -0.1], [-4.4, -0.7], [-5.6, -1.9], [-7, -4]], [[1.4, 0], [2.1, 0.0], [2.8, -0.15], [3.5, -0.8], [4.05, -1.9], [4.4, -3.2]]];
export function trodden(x, z) { let best = 9; for (const w of WAYS) for (let i = 0; i < w.length - 1; i += 1) { const [a, b] = [w[i], w[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], k = clamp01(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); best = Math.min(best, Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k)); } return 1 - smooth((best - 0.2) / 0.22); }

/* -------------------------------------------------------------- its stuffs -- */

const TILE = { wood: [0, 0, 512, 512], fern: [512, 0, 512, 256], tuft: [512, 256, 256, 256], tuftB: [768, 256, 256, 256], stone: [0, 512, 256, 256], mud: [256, 512, 256, 256], thatch: [512, 512, 256, 256], fringe: [768, 512, 256, 256], soil: [0, 768, 256, 256], bone: [256, 768, 256, 256], front: [512, 768, 512, 256] };
/** A spot of one of the pictures on the sheet, `u` across and `v` up. */
export const onSheet = (name, u, v) => { const [x, y, w, h] = TILE[name]; return [(x + 1.5 + (w - 3) * u) / 1024, 1 - (y + h - 1.5 - (h - 3) * v) / 1024]; };
export const sheet = () => picture('puliya_sheet.webp');
/** Whatever is painted from the sheet: colour of the corner times the picture. `wet`: it can lie in the water. */
export function sheetStuff({ wet = true, wind = 0, cut = false, two = false, rough = 0.95, key = '', lit = 0 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: sheet(), vertexColors: true, roughness: rough, metalness: 0, envMapIntensity: 0.35, side: two ? THREE.DoubleSide : THREE.FrontSide, ...(cut ? { alphaTest: 0.42, alphaToCoverage: true } : {}) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { rings: U.rings, beat: U.beat, setAt: U.setAt, setSize: U.setSize, level: U.level, calm: U.calm, burst: U.burst, dusk: U.dusk, wind: U.wind });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWorld; ${wind ? 'uniform float beat; uniform float wind; attribute float bend;' : ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>${wind ? `\n  { vec3 root = vec3(0.0);\n#ifdef USE_INSTANCING\n  root = instanceMatrix[3].xyz;\n#endif\n  float w = wind * bend * ${wind.toFixed(3)}; transformed.x += w * (sin(beat * 1.3 + root.x * 1.7 + root.z * 0.9) + 0.45 * sin(beat * 3.1 + root.x * 5.1 + position.y * 3.0)); transformed.z += w * 0.5 * sin(beat * 1.7 + root.z * 2.3); }` : ''}`)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  { vec4 w = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n  w = instanceMatrix * w;\n#endif\n  vWorld = (modelMatrix * w).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${wet ? `${RIPPLES}\n${WETHEAD}` : 'varying vec3 vWorld;'}`)
      .replace('#include <opaque_fragment>', `${wet ? `{ vec3 c = outgoingLight; ${WET} outgoingLight = c; }` : ''}\n#include <opaque_fragment>`);
    // Both sides of a leaf are lit from above; light comes through it.
    if (cut) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    void lit;
  };
  m.customProgramCacheKey = () => `puliya-sheet${wet ? 1 : 0}${wind}${cut ? 1 : 0}${key}`; return m;
}

/* -------------------------------------------------------------- the ground -- */

function land(set) {
  const xs = [], zs = [9.8, 8.2, 6.8, 5.5, 4.4, 3.5, 2.85]; for (let i = 0; i <= 48; i += 1) { const k = (i / 48) * 2 - 1; xs.push(3.4 * k + 5.6 * k ** 5); } for (let j = 0; j <= 34; j += 1) { const k = j / 34; zs.push(2.4 - 5.2 * k - 6.4 * k ** 4); }
  const P = [], C = [], I = [], n = xs.length, grass = rgb('#9aa886'), dry = rgb('#d8cba6'); for (const z of zs) for (const x of xs) { P.push(x, ground(x, z), z); const d = inside(x, z), t = trodden(x, z); C.push(smooth((d + 0.16) / 0.1), t * (1 - smooth((d + 0.1) / 0.1)), 0.8 + 0.2 * smooth((-d) / 0.3)); }
  void grass; void dry; for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i; I.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, envMapIntensity: 0.25 }), maps = { sandMap: { value: picture('sand_color.jpg', { repeat: true }) }, soilMap: { value: picture('earth_color.jpg', { repeat: true }) }, grassMap: { value: picture('grass_color.jpg', { repeat: true }) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, maps, { rings: U.rings, beat: U.beat, setAt: U.setAt, setSize: U.setSize, level: U.level, calm: U.calm, burst: U.burst, dusk: U.dusk, farView: U.far });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWorld; attribute vec3 kind; varying vec3 vKind;').replace('#include <project_vertex>', '#include <project_vertex>\n  vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz; vKind = kind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${RIPPLES}\n${WETHEAD}\n${FARVIEW.replace('uniform float dusk;', '')}\nuniform sampler2D sandMap; uniform sampler2D soilMap; uniform sampler2D grassMap; varying vec3 vKind; float gNear;`)
      .replace('#include <color_fragment>', `{ vec2 p = onSet(vWorld); float under = max(0.0, (level - vWorld.y) / setSize);
  // Seen through moving water the bed swims a little.
  if (under > 0.0) { vec3 see = normalize(vWorld - cameraPosition); vec2 top = onSet(vWorld - see * (level - vWorld.y) / min(see.y, -0.12)); p += lean(top) * min(under, 0.3) * 1.6; }
  vec3 s1 = texture2D(sandMap, p * 0.9).rgb, s2 = texture2D(sandMap, p.yx * 2.7 + 0.31).rgb, e1 = texture2D(soilMap, p * 0.42).rgb, g1 = mix(texture2D(grassMap, p * 2.3).rgb, texture2D(grassMap, p.yx * 5.3 + 0.31).rgb, 0.42), big = texture2D(soilMap, p * 0.11 + 0.2).rgb; float grain = dot(s1, vec3(0.6)) + dot(s2, vec3(0.5)), n = big.g * 2.6 - 0.35;
  vec3 sand = vec3(0.262, 0.176, 0.092) * (0.45 + 1.0 * grain); sand *= 0.9 + 0.14 * sin(p.y * 38.0 + 3.0 * sin(p.x * 5.0) + 2.0 * sin(p.y * 4.0 + p.x * 2.0)) * smoothstep(0.02, 0.2, under);
  // Grass that is short and not loud: olive, paler where it is dry.
  float gl = dot(g1, vec3(0.33, 0.5, 0.17)), el = dot(e1, vec3(0.33, 0.5, 0.17)); vec3 green = mix(vec3(0.078, 0.140, 0.040), vec3(0.215, 0.215, 0.072), clamp(n + 0.4 * (el - 0.25) * 4.0, 0.0, 1.0)) * (0.22 + 6.0 * gl) , way = vec3(0.335, 0.208, 0.112) * (0.5 + 0.75 * grain) * (0.8 + 0.8 * el);
  float path = smoothstep(0.34, 0.62, vKind.y + (el - 0.26) * 1.5 + 0.08 * (grain - 0.6)), wetland = smoothstep(0.35, 0.7, vKind.x + (el - 0.25) * 1.2); vec3 c = mix(green, way, path); c = mix(c, sand, wetland); diffuseColor.rgb = c * vKind.z; }`)
      .replace('#include <opaque_fragment>', `{ vec3 c = outgoingLight; ${WET} vec3 look = vWorld - cameraPosition; float far = smoothstep(5.2, 9.4, length((vWorld.xz - setAt.xz) / setSize + vec2(0.0, 0.6))); outgoingLight = c; gNear = far; }\n#include <opaque_fragment>`)
      // It runs out into the painted valley.
      .replace('#include <colorspace_fragment>', '{ vec3 d = normalize(vWorld - cameraPosition); d.y = min(d.y, -0.012); gl_FragColor.rgb = mix(gl_FragColor.rgb, farAt(normalize(d)), gNear); }\n#include <colorspace_fragment>');
  };
  m.customProgramCacheKey = () => 'puliya-land'; const mesh = solid(new THREE.Mesh(shape(P, null, I, { kind: [C, 3] }), m), false); mesh.frustumCulled = false; set.add(mesh); return mesh;
}

/* -------------------------------------------------------------- the bridge -- */

/** A plank with worn edges: along z, its middle at 0, its top at 0. */
function plank() {
  const W = 0.069, L = 0.235, H = 0.028, r = 0.007, ring = [[-W + r, 0], [W - r, 0], [W, -r], [W, -H + r * 0.6], [W - r * 0.6, -H], [-W + r * 0.6, -H], [-W, -H + r * 0.6], [-W, -r]], P = [], N = [], C = [], T = [], I = [], zs = [-L, -L + 0.006, -L / 3, L / 3, L - 0.006, L];
  const norm = [[-0.4, 0.9], [0.4, 0.9], [0.9, 0.4], [0.95, -0.3], [0.4, -0.9], [-0.4, -0.9], [-0.95, -0.3], [-0.9, 0.4]]; for (const z of zs) { const s = Math.abs(z) > L - 0.003 ? 0.93 : 1; ring.forEach(([x, y], i) => { P.push(x * s, -H / 2 + (y + H / 2) * s, z); N.push(norm[i][0], norm[i][1], 0); const e = Math.abs(z) > L - 0.003 ? 0.8 : 1; C.push(e, e, e); T.push(...onSheet('wood', (0.02 + 0.21 * ((x + W) / (2 * W) + (y < -r ? 0.05 : 0))), (z + L) / (2 * L))); }); }
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < 8; i += 1) { const a = j * 8 + i, b = j * 8 + (i + 1) % 8; I.push(a, a + 8, b, b, a + 8, b + 8); }
  // The sawn ends, darker.
  for (const [z, s] of [[L, 1], [-L, -1]]) { const at = P.length / 3; ring.forEach(([x, y]) => { P.push(x * 0.93, -H / 2 + (y + H / 2) * 0.93, z); N.push(0, 0, s); C.push(0.62, 0.55, 0.48); T.push(...onSheet('wood', 0.1 + x * 0.6, 0.5 + y)); }); for (let i = 1; i < 7; i += 1) I.push(...(s > 0 ? [at, at + i + 1, at + i] : [at, at + i, at + i + 1])); }
  return shape(P, N, I, { color: [C, 3], uv: [T, 2] });
}
/** Round wood or rope through points: `rs` radii along it. `twist`: how often a rope is laid round. */
export function tube(points, rs, sides, name, tone, { twist = 0, dents = 0, ends = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points), n = points.length > 2 ? Math.max(points.length * 2, Array.isArray(rs) ? rs.length : 0) : 4, steps = twist ? Math.round(curve.getLength() * 30) : n, P = [], N = [], C = [], T = [], I = [], q = V(), t = V(), a1 = V(), b1 = V(), long = curve.getLength(), c = rgb(tone);
  for (let i = 0; i <= steps; i += 1) { const k = i / steps; curve.getPointAt(k, q); curve.getTangentAt(k, t); a1.set(0.13, Math.abs(t.y) > 0.9 ? 0 : 1, Math.abs(t.y) > 0.9 ? 1 : 0.1).cross(t).normalize(); b1.crossVectors(t, a1); const r0 = Array.isArray(rs) ? rs[Math.min(rs.length - 1, Math.floor(k * (rs.length - 1)))] + (rs[Math.min(rs.length - 1, Math.floor(k * (rs.length - 1)) + 1)] - rs[Math.min(rs.length - 1, Math.floor(k * (rs.length - 1)))]) * ((k * (rs.length - 1)) % 1) : rs; for (let j = 0; j <= sides; j += 1) { const a = (j / sides) * TAU, lay = twist ? Math.cos(2 * (a - k * long * twist)) : 0, r = r0 * (1 + 0.2 * lay + dents * (0.5 * Math.sin(a * 3 + i * 1.3) + 0.5 * Math.sin(a * 2 - i * 0.7))), x = Math.cos(a), y = Math.sin(a); P.push(q.x + (a1.x * x + b1.x * y) * r, q.y + (a1.y * x + b1.y * y) * r, q.z + (a1.z * x + b1.z * y) * r); N.push(a1.x * x + b1.x * y, a1.y * x + b1.y * y, a1.z * x + b1.z * y); const s = twist ? 0.72 + 0.28 * lay : 1; C.push(c[0] * s, c[1] * s, c[2] * s); T.push(...onSheet(name, 0.02 + 0.2 * Math.abs((j / sides) * 2 - 1), (k * long * 1.6) % 1 > 0.999 ? 0.99 : Math.abs(((k * long * 0.9) % 2) - 1))); } }
  for (let i = 0; i < steps; i += 1) for (let j = 0; j < sides; j += 1) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  if (ends) for (const [k, s] of [[0, -1], [1, 1]]) { curve.getPointAt(k, q); curve.getTangentAt(k, t); const at = P.length / 3, from = k ? steps * (sides + 1) : 0; P.push(q.x, q.y, q.z); N.push(t.x * s, t.y * s, t.z * s); C.push(c[0] * 1.05, c[1] * 0.95, c[2] * 0.8); T.push(...onSheet('wood', 0.3, 0.3)); for (let j = 0; j <= sides; j += 1) { const o = from + j; P.push(P[o * 3], P[o * 3 + 1], P[o * 3 + 2]); N.push(t.x * s, t.y * s, t.z * s); C.push(c[0] * 0.8, c[1] * 0.72, c[2] * 0.6); T.push(...onSheet('wood', 0.3 + 0.1 * Math.cos((j / sides) * TAU), 0.3 + 0.05 * Math.sin((j / sides) * TAU))); if (j < sides) I.push(...(s > 0 ? [at, at + 1 + j, at + 2 + j] : [at, at + 2 + j, at + 1 + j])); } }
  return shape(P, N, I, { color: [C, 3], uv: [T, 2] });
}
/** Some shapes of the same kind as one. */
export function one(list) {
  const out = new THREE.BufferGeometry(), names = Object.keys(list[0].attributes); let n = 0; const I = []; for (const g of list) { for (const i of g.index.array) I.push(i + n); n += g.attributes.position.count; } for (const k of names) { const s = list[0].attributes[k].itemSize, a = new Float32Array(n * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); } out.setIndex(I); list.forEach((g) => g.dispose()); return out;
}
/** The tops of the posts the bird likes: at home, in the middle, at the lane. */
export const PERCH = { middle: [0.488, 0.52, -0.25], home: [1.4, 0.49, -0.25], lane: [-1.42, 0.5, -0.25], gate: [1.46, 0.4, 0.25], stone: [1.1, -0.1, 0.62] };
/** In a headset the bridge is short: where its planks end, and where each post stands. */
const SHORT = [-0.7, 0.8], STAND = [-0.78, -0.4, 0.5, 0.88, -0.72, 0.64], BEAM = [[-LONG - 0.12, -0.8], [-1.4, -0.78], [-0.48, -0.4], [0.5, 0.5], [1.4, 0.88], [LONG + 0.12, 0.91]];
const along = (x) => { let i = 0; while (i < BEAM.length - 2 && x > BEAM[i + 1][0]) i += 1; const [[a, p], [b, q]] = [BEAM[i], BEAM[i + 1]]; return p + ((x - a) / (b - a)) * (q - p); };
class Bridge {
  constructor(set) {
    const n = this.n = 21, step = (LONG * 2) / n; this.step = step; this.planks = solid(new THREE.InstancedMesh(plank(), sheetStuff({ key: 'plank' }), n)); this.planks.frustumCulled = false; const hue = new THREE.Color(); for (let i = 0; i < n; i += 1) { const k = 0.82 + 0.34 * some(i, 5); hue.setRGB(1.16 * k, 1.05 * k * (0.97 + 0.05 * some(i, 6)), 0.93 * k); this.planks.setColorAt(i, hue); } this.o = new THREE.Object3D(); set.add(this.planks);
    // Each plank shows another strip of the picture.
    { const strip = new Float32Array(n * 2); for (let i = 0; i < n; i += 1) { strip[i * 2] = 0.125 * Math.floor(some(i, 7) * 4); strip[i * 2 + 1] = some(i, 8) > 0.5 ? 1 : 0; } this.planks.geometry.setAttribute('strip', new THREE.InstancedBufferAttribute(strip, 2)); const own = (m) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 strip;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv.x += strip.x; if (strip.y > 0.5) vMapUv.y = 1.5 - vMapUv.y;'); }; return m; }; own(this.planks.material); this.pmir = own(sheetStuff({ wet: false, key: 'plank' })); }
    const list = []; for (const z of [-0.15, 0.15]) list.push(tube(Array.from({ length: 9 }, (_, i) => { const x = mix(-LONG - 0.12, LONG + 0.12, i / 8); return V(x, deck(x) - 0.028 - 0.033, z + 0.008 * Math.sin(i * 2.1 + z * 9)); }), 0.034, 9, 'wood', '#a89679', { dents: 0.05, ends: true }));
    const post = (x, z, h, lean) => tube([V(x, -0.34, z), V(x + lean * 0.4, h * 0.45, z), V(x + lean, h, z)], [0.036, 0.034, 0.031], 9, 'wood', '#cdbb9c', { dents: 0.07, ends: true });
    this.posts = [[-1.4, -0.25, 0.5, -0.02], [-0.48, -0.25, 0.53, 0.012], [0.5, -0.25, 0.52, -0.012], [1.4, -0.25, 0.49, 0.0], [-1.43, 0.25, 0.42, -0.03], [1.43, 0.25, 0.4, 0.03]]; const whole = new Map() /* post or tie: moved as a whole, by which post */; this.posts.forEach((p, i) => { const g = post(...p); whole.set(g, i); list.push(g); });
    // Two ropes along the far side, tied round every post, and hanging a little.
    const rope = (a, b, y, sag, plain) => { const pts = []; for (let i = 0; i <= 6; i += 1) { const k = i / 6; pts.push(V(mix(a[0], b[0], k), mix(y + (a[2] - 0.5), y + (b[2] - 0.5), k) - sag * 4 * k * (1 - k), a[1] + 0.03)); } return tube(pts, 0.0095, 4, 'thatch', '#c9a871', { twist: plain ? 0 : 85 }); }, tie = ([x, z, h, lean], y) => tube(Array.from({ length: 6 }, (_, i) => { const a = (i / 5) * TAU; return V(x + lean * y / h + Math.cos(a) * 0.041, y + 0.006 * Math.sin(a * 2), z + Math.sin(a) * 0.041); }), 0.0105, 4, 'thatch', '#b8945c');
    // In the mirror picture and as a shadow the ropes are plain.
    const light = [...list]; for (let i = 0; i < 3; i += 1) light.push(rope(this.posts[i], this.posts[i + 1], 0.42, 0.075, true), rope(this.posts[i], this.posts[i + 1], 0.24, 0.05, true));
    for (let i = 0; i < 3; i += 1) list.push(rope(this.posts[i], this.posts[i + 1], 0.42, 0.075), rope(this.posts[i], this.posts[i + 1], 0.24, 0.05)); this.posts.forEach((p, i) => { for (const g of [tie(p, p[2] - 0.08), ...(p[1] < 0 ? [tie(p, 0.24)] : [])]) { whole.set(g, i); list.push(g); } });
    const parts = (l) => l.flatMap((g) => new Array(g.getAttribute('position').count).fill(whole.has(g) ? STAND[whole.get(g)] - this.posts[whole.get(g)][0] : null)), ways = [parts(light), parts(list)], plain = one(light); this.wood = quiet(new THREE.Mesh(one(list), sheetStuff({ key: 'wood' })), true, false); this.wood.frustumCulled = false; set.add(this.wood); this.woodTwin = twin(this.wood, sheetStuff({ wet: false, key: 'wood' }), { strong: 0.72, lift: 0.3, geometry: plain }); quiet(this.woodTwin, true, true); /* the plain form also casts the shadow */ this.corners = [[plain, ways[0]], [this.wood.geometry, ways[1]]].map(([g, w]) => new Corners(g, (x, y, z, i) => (w[i] === null ? along(x) : x + w[i])));
    this.show(() => 0); this.plankTwin = twin(this.planks, this.pmir, { strong: 0.7, lift: 0.36 });
  }
  /** `down(i, x)`: how far a plank gives, in metres. */
  show(down) {
    const { n, o } = this, [a, b] = NEAR.on ? SHORT : [-LONG, LONG], many = NEAR.on ? Math.round((b - a) / (LONG * 2 / n)) : n, step = this.step = (b - a) / many; for (let i = 0; i < n; i += 1) { if (i >= many) { o.position.set(0, -3, 0); o.scale.setScalar(0); o.updateMatrix(); this.planks.setMatrixAt(i, o.matrix); continue; } const x = a + step * (i + 0.5), x1 = NEAR.on ? back(x, 0) : x, [d, tip] = [].concat(down(i, x)), y = deck(x); o.position.set(x, y - (d ?? 0) + 0.002 * (some(i, 1) - 0.5), 0.012 * (some(i, 2) - 0.5)); o.rotation.set(0.6 * (tip ?? 0) + 0.008 * (some(i, 3) - 0.5), 0.05 * (some(i, 4) - 0.5), Math.atan(-0.09 * x1 / LONG / LONG)); o.scale.set(1, 1, 0.94 + 0.12 * some(i, 9)); o.updateMatrix(); this.planks.setMatrixAt(i, o.matrix); } this.planks.instanceMatrix.needsUpdate = true;
  }
}

/* --------------------------------------------------------- stones and green -- */

function pebble(seed, flat, detail) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position'), n = p.count, seen = new Map(), P = [], I = []; for (let i = 0; i < n; i += 1) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join(); if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(p.getX(i), p.getY(i), p.getZ(i)); } I.push(seen.get(k)); } g.dispose();
  const m = P.length / 3, C = [], T = []; for (let i = 0; i < m; i += 1) { const [x, y, z] = P.slice(i * 3, i * 3 + 3), r = 1 + 0.13 * Math.sin(x * 2.3 + seed) + 0.1 * Math.sin(y * 3.1 + z * 2.0 + seed * 2) + 0.06 * Math.sin(z * 4.7 + x * 3 + seed * 3), q = 1 - 0.16 * smooth((Math.abs(y) - 0.45) / 0.4); P[i * 3] = x * r; P[i * 3 + 1] = y * r * flat * q; P[i * 3 + 2] = z * r * 0.86; const k = 0.62 + 0.38 * smooth((y + 0.7) / 1.1); C.push(k, k, k); const a = Math.atan2(z, x) / TAU + 0.5; T.push(...onSheet('stone', Math.abs(a * 2 - 1), clamp01(y * 0.45 + 0.5))); }
  return shape(P, null, I, { color: [C, 3], uv: [T, 2] });
}
/** Where stones lie: [across, ahead, size, sunk 0 to 1, turn, tone]; along both edges by the bridge, some in the water, small ones on the bed. */
const STONES = (() => { const l = [[-1.02, 0.52, 0.15, 0.5, 0.4, 1], [-0.86, 0.86, 0.11, 0.5, 2, 0.9], [1.1, 0.62, 0.17, 0.5, 1.2, 1.04], [0.9, 0.98, 0.1, 0.45, 3, 0.95], [1.28, 0.3, 0.12, 0.45, 5, 0.86], [-1.2, 0.27, 0.1, 0.4, 4, 1.05], [-1.0, -0.62, 0.16, 0.5, 0.9, 0.92], [0.98, -0.72, 0.2, 0.5, 2.6, 1], [0.62, -1.35, 0.13, 0.62, 1.7, 0.95], [-0.52, -1.75, 0.17, 0.6, 0.2, 1.05], [-1.36, -1.3, 0.2, 0.45, 3.3, 0.95], [1.12, -2.0, 0.18, 0.5, 4.4, 0.9], [-0.1, -2.7, 0.15, 0.6, 5.2, 1]]; for (let i = 0; i < 17; i += 1) { const z = 1.5 - 3.4 * some(i, 21), x = middle(z) + (some(i, 22) * 2 - 1) * (half(z) - 0.12), away = Math.hypot(x, z - 0.55); l.push([x, z, (0.022 + 0.05 * some(i, 23) ** 2) * (away < 0.5 ? 0.5 : 1), -1, some(i, 24) * 6, 0.75 + 0.5 * some(i, 25)]); } return l; })();
/** The large stones, for a touch: each can rock where it lies, or hop. */
export const ROCKS = [];
const RM = new THREE.Matrix4(), RT = new THREE.Matrix4();
export function rock(n, tilt, lift) { const { m, i, base, at, r } = ROCKS[n]; RM.makeTranslation(at.x, at.y - r * 0.5 + lift, at.z).multiply(RT.makeRotationZ(tilt)).multiply(RT.makeTranslation(-at.x, -(at.y - r * 0.5), -at.z)).multiply(base); m.setMatrixAt(i, RM); m.instanceMatrix.needsUpdate = true; }
function stones(set) {
  ROCKS.length = 0;
  const kinds = [pebble(1, 0.58, 2), pebble(4.2, 0.72, 2)], small = pebble(2.6, 0.55, 1), stuff = sheetStuff({ rough: 0.7, key: 'stone' }), o = new THREE.Object3D(), hue = new THREE.Color(), out = [], lay = (g, list) => { const m = solid(new THREE.InstancedMesh(g, stuff, list.length)); list.forEach(([x, z, s, sunk, turn, tone], i) => { const y = ground(x, z); o.position.set(x, sunk < 0 ? y + s * 0.2 : Math.max(y, LEVEL - 0.05) + s * 0.58 * (1 - sunk * 1.6), z); o.rotation.set(0.2 * Math.sin(turn * 3), turn, 0.15 * Math.cos(turn * 5)); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const w = 0.5 + 0.5 * Math.sin(turn * 7.7); m.setColorAt(i, hue.setRGB(tone * mix(0.98, 1.16, w), tone, tone * mix(1.04, 0.86, w))); }); m.frustumCulled = false; set.add(m); out.push(m); return m; };
  const big = STONES.filter((s) => s[3] >= 0), odd = big.filter((_, i) => i % 2), even = big.filter((_, i) => !(i % 2)); for (const [g, list] of [[kinds[0], odd], [kinds[1], even]]) { const m = lay(g, list); list.forEach(([x, z, s], i) => { const base = new THREE.Matrix4(); m.getMatrixAt(i, base); const at = V().setFromMatrixPosition(base); ROCKS.push({ m, i, base, at, r: s * 0.95, x, z }); }); } quiet(lay(small, STONES.filter((s) => s[3] < 0)), true, false); return out;
}

/** A card that stands, bent a little, with its foot at 0; two of them crossed make a tuft. */
function tuft(name) { const P = [], N = [], C = [], T = [], B = [], I = []; for (const a of [0.3, 1.9]) { const at = P.length / 3; for (let j = 0; j <= 2; j += 1) for (const s of [-1, 1]) { const k = j / 2; P.push(Math.cos(a) * s * 0.5, k, Math.sin(a) * s * 0.5 + 0.1 * k * k); N.push(0.1 * s, 0.95, 0.35); const v = mix(0.5, 1.12, k); C.push(v, v, v); T.push(...onSheet(name, (s + 1) / 2, k)); B.push(k * k); } I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4, at + 3, at + 5, at + 4); } return shape(P, N, I, { color: [C, 3], uv: [T, 2], bend: [B, 1] }); }
/** Nine single short blades of grass, each bent its own way. */
function blades() { const P = [], N = [], C = [], T = [], B = [], I = [], lo = rgb('#6f8a34'), hi = rgb('#c3cd6c'); for (let l = 0; l < 9; l += 1) { const a = some(l, 81) * TAU, r = 0.75 * Math.sqrt(some(l, 82)), h = 0.55 + 0.6 * some(l, 83), lean = 0.15 + 0.5 * some(l, 84), f = some(l, 85) * TAU, w = 0.05, x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, at = P.length / 3; for (const [k, s] of [[0, -1], [0, 1], [0.6, -0.8], [0.6, 0.8], [1, 0]]) { P.push(x0 + Math.cos(f) * w * s + Math.cos(a) * lean * k * k, h * k, z0 + Math.sin(f) * w * s + Math.sin(a) * lean * k * k); N.push(0, 0.95, 0.3); C.push(...mix3(lo, hi, k)); T.push(...onSheet('bone', 0.5, 0.5)); B.push(k * k); } I.push(at, at + 1, at + 2, at + 1, at + 3, at + 2, at + 2, at + 3, at + 4); } return shape(P, N, I, { color: [C, 3], uv: [T, 2], bend: [B, 1] }); }
/** Two small field flowers on their stalks: five petals and a yellow heart. */
function flowers() { const P = [], N = [], C = [], T = [], B = [], I = [], put = (x, y, z, c, b) => { P.push(x, y, z); N.push(0, 0.8, 0.6); C.push(...c); T.push(...onSheet('bone', 0.5, 0.5)); B.push(b); return P.length / 3 - 1; }; for (const [x, z, h, lean] of [[0, 0, 1, 0.12], [0.55, 0.2, 0.72, -0.1]]) { const g = rgb('#6f8f3a'), a = put(x - 0.02, 0, z, g, 0), b = put(x + 0.02, 0, z, g, 0), c = put(x + lean, h, z, g, 1); I.push(a, b, c); const cx = x + lean, tip = 0.55, at = (r, q, up) => [cx + Math.cos(q) * r, h + Math.sin(q) * r * tip + up, z + Math.sin(q) * -r * 0.8 + 0.01]; for (let p = 0; p < 5; p += 1) { const q = (p / 5) * TAU + 0.3, w = 0.44, i0 = put(cx, h, z + 0.01, [0.8, 0.76, 0.6], 1), i1 = put(...at(0.19, q - w, 0.02), [1, 0.98, 0.92], 1), i2 = put(...at(0.26, q, 0.0), [1, 0.98, 0.92], 1), i3 = put(...at(0.19, q + w, 0.02), [1, 0.98, 0.92], 1); I.push(i0, i1, i2, i0, i2, i3); } const m = [0, 1, 2, 3].map((p) => put(...at(0.075, p * TAU / 4, 0.025), [0.95, 0.5, 0.05], 1)); I.push(m[0], m[1], m[2], m[0], m[2], m[3]); } return shape(P, N, I, { color: [C, 3], uv: [T, 2], bend: [B, 1] }); }
/** A fern: leaves that arch out from one heart. */
function fern() { const P = [], N = [], C = [], T = [], B = [], I = []; for (let l = 0; l < 9; l += 1) { const a = (l / 9) * TAU + 0.3 * some(l, 31), long = 0.8 + 0.35 * some(l, 32), rise = 0.75 + 0.35 * some(l, 33), at = P.length / 3, n = 6; for (let i = 0; i <= n; i += 1) { const k = i / n, r = long * (0.1 + 0.9 * k), y = rise * Math.sin(k * 2.2) * 0.62 - 0.1 * k * k; for (const s of [-1, 0, 1]) { const w = 0.17 * s; P.push(Math.cos(a) * r - Math.sin(a) * w, y - 0.035 * Math.abs(s), Math.sin(a) * r + Math.cos(a) * w); N.push(Math.cos(a) * 0.25, 0.9, Math.sin(a) * 0.25 + 0.2); const v = mix(0.5, 1.15, k); C.push(v, v, v); T.push(...onSheet('fern', k, 0.5 + 0.44 * s)); B.push(k * k * 0.6); } if (i < n) { const q = at + i * 3; I.push(q, q + 3, q + 1, q + 1, q + 3, q + 4, q + 1, q + 4, q + 2, q + 2, q + 4, q + 5); } } } return shape(P, N, I, { color: [C, 3], uv: [T, 2], bend: [B, 1] }); }
/** Reeds: slender blades that rise from the edge of the water, and a few brown heads. */
function reeds() { const P = [], N = [], C = [], T = [], B = [], I = [], lo = rgb('#27432d'), hi = rgb('#71905a'), brown = rgb('#6b4423'); for (let l = 0; l < 22; l += 1) { const a = some(l, 41) * TAU, r = 0.13 * Math.sqrt(some(l, 42)), head = l % 7 === 3, h = (head ? 0.88 : 0.55 + 0.45 * some(l, 43)), lean = (head ? 0.05 : 0.12 + 0.24 * some(l, 44)), x0 = Math.cos(a) * r, z0 = Math.sin(a) * r, at = P.length / 3, n = 4, face = some(l, 45) * 1.2 - 0.6; for (let i = 0; i <= n; i += 1) { const k = i / n, w = (head ? 0.0035 : 0.011 * Math.sin(Math.PI * (0.12 + 0.86 * k)) ** 0.7), x = x0 + Math.cos(a) * lean * k * k, z = z0 + Math.sin(a) * lean * k * k, y = h * k * (1 - 0.12 * lean * k); for (const s of [-1, 1]) { P.push(x + Math.cos(face) * w * s, y, z + Math.sin(face) * w * s); N.push(s * 0.35, 0.55, 0.75); C.push(...mix3(lo, hi, clamp01(k * 1.1 + 0.2 * (some(l, 46) - 0.5)))); T.push(...onSheet('bone', 0.5, 0.5)); B.push(k * k); } if (i < n) { const q = at + i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } if (head) { const at2 = P.length / 3, m = 6; for (const [y, w] of [[h * 0.86, 0.004], [h * 0.88, 0.0115], [h * 0.99, 0.0115], [h * 1.01, 0.004]]) for (let j = 0; j <= m; j += 1) { const q = (j / m) * TAU, k = y / h; P.push(x0 + Math.cos(a) * lean * k * k + Math.cos(q) * w, y, z0 + Math.sin(a) * lean * k * k + Math.sin(q) * w); N.push(Math.cos(q), 0.2, Math.sin(q)); C.push(...brown); T.push(...onSheet('bone', 0.5, 0.5)); B.push(k * k); } for (let j = 0; j < 3; j += 1) for (let i = 0; i < m; i += 1) { const q = at2 + j * (m + 1) + i; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); } } } return shape(P, N, I, { color: [C, 3], uv: [T, 2], bend: [B, 1] }); }

/** Where reeds stand: also what a touch finds. [across, ahead, size] */
export const REEDS = [[-1.3, -0.85, 1.0], [-2.1, -1.5, 0.92], [2.25, -1.3, 1.05], [-1.55, -2.0, 1.1], [1.5, -2.5, 1.1]];
function green(set) {
  const o = new THREE.Object3D(), hue = new THREE.Color(), out = [], plant = (g, stuff, list) => { const m = quiet(new THREE.InstancedMesh(g, stuff, list.length), true, false); list.forEach(([x, z, w, h, turn, r, gr, b], i) => { o.position.set(x, Math.max(ground(x, z), LEVEL - 0.1) - 0.01, z); o.rotation.set(0, turn, 0); o.scale.set(w, h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, hue.setRGB(r, gr, b)); }); m.frustumCulled = false; set.add(m); out.push(m); return m; };
  // Tufts stand in groups, with free ground between them: `crowd` says where there is a group.
  const crowd = (x, z) => 0.5 + 0.5 * Math.sin(x * 1.9 + 1.3 * Math.sin(z * 1.7 + 0.6)) * Math.cos(z * 2.3 + 1.1 * Math.sin(x * 1.3)), leaf = sheetStuff({ wet: false, wind: 0.05, cut: true, two: true, rough: 1, key: 'leaf' }), A = [], B = []; for (let i = 0; i < 1500 && A.length + B.length < 204; i += 1) {
    const near = i % 5 < 2, x = (some(i, 51) * 2 - 1) * (near ? 3.6 : 6.6), z = near ? 0.9 - 2.6 * some(i, 52) : -0.8 - 5.0 * some(i, 52), d = inside(x, z), t = trodden(x, z), shore = Math.exp(-(((d + 0.22) / 0.16) ** 2)), g = crowd(x, z); if (d > -0.1 || t > 0.25 || some(i, 50) > smooth((g - 0.42) / 0.3) + 0.5 * shore * smooth((g - 0.2) / 0.3)) continue;
    // Before the dog the ground stays free; and he is not to stand in a thicket.
    if (z > -0.42 && Math.abs(z) < 1.2 && Math.abs(x) > 1.6 && Math.abs(x) < 3.9 && (z > -0.1 || some(i, 53) > 0.3)) continue; if (z > 0.1 && x < -0.9 && x > -2) continue; if (z > 0.1 && some(i, 54) > 0.5 && shore < 0.4) continue;
    const s = (0.09 + 0.15 * some(i, 55) ** 1.5) * (1 + 0.6 * shore) * (near ? 0.9 : 1.2) * (0.7 + 0.6 * g), k = 0.86 + 0.32 * some(i, 56), dry = some(i, 57); (some(i, 58) < 0.8 ? A : B).push([x, z, s * 1.25, s * (0.75 + 0.6 * some(i, 59)), some(i, 60) * 6.28, k * mix(0.72, 1.15, dry), k * mix(0.92, 1.0, dry), k * mix(0.8, 0.55, dry)]);
  }
  // Near the way single short blades, and here and there a few small flowers.
  const lawn = [], bloom = []; for (let i = 0; i < 900 && lawn.length < 136; i += 1) { const left = i % 3 < 2, x = left ? -1.35 - 2.4 * some(i, 71) : 1.55 + 2.2 * some(i, 71), z = i % 2 ? 0.3 + 0.34 * some(i, 72) : -0.26 - 0.7 * some(i, 72), t = trodden(x, z); if (inside(x, z) > -0.06 || t > 0.5 || some(i, 73) > 0.25 + 0.75 * smooth((crowd(x * 2.1, z * 2.3 + 1) - 0.3) / 0.35)) continue; const s = (0.045 + 0.05 * some(i, 74)) * (1 - 0.45 * t), dry = some(i, 75), k = 0.8 + 0.4 * some(i, 76); lawn.push([x, z, s, s * (0.8 + 0.5 * some(i, 77)), some(i, 78) * 6.28, k * mix(0.8, 1.35, dry), k, k * mix(0.9, 0.7, dry)]); if (bloom.length < 17 && lawn.length % 9 === 4) { const h = bloom.length % 3; bloom.push([x + 0.05, z, 0.075, 0.075 + 0.03 * some(i, 79), some(i, 80) * 6.28, ...[[1, 1, 1], [1.05, 0.82, 0.3], [0.86, 0.66, 1.1]][h]]); } }
  const single = sheetStuff({ wet: false, wind: 0.012, two: true, rough: 1, key: 'blade' }); plant(blades(), single, lawn); plant(flowers(), single, bloom);
  plant(tuft('tuft'), leaf, A); plant(tuft('tuftB'), leaf, B); plant(fern(), leaf, [[-1.62, -0.72, 0.34, 0.36, 1, 0.66, 0.78, 0.8], [1.72, -0.6, 0.38, 0.38, 2.4, 0.78, 0.86, 0.82], [-1.24, 1.0, 0.24, 0.25, 0.2, 0.86, 0.9, 0.8], [2.95, -0.62, 0.3, 0.32, 4, 0.84, 0.9, 0.8], [-2.35, -1.15, 0.42, 0.44, 5, 0.72, 0.8, 0.78], [2.3, -1.5, 0.44, 0.46, 3, 0.72, 0.8, 0.78]]);
  this_.reeds = plant(reeds(), sheetStuff({ wet: true, wind: 0.09, two: true, rough: 0.9, key: 'reed' }), REEDS.map(([x, z, s], i) => [x, z, s, s, i * 1.3, 1, 1, 1])); return out;
}
const this_ = {};

/* ----------------------------------------------------------------- the sky -- */

export function dome(root) {
  U.far.value = picture('puliya_far.webp'); const m = quiet(new THREE.Mesh(new THREE.SphereGeometry(46, 28, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: { farView: U.far, dusk: U.dusk }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `${FARVIEW}\nvarying vec3 vD; void main() { vec3 c = farAt(normalize(vD)); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n gl_FragColor.rgb += n / 220.0; }` }))); m.position.y = 1.26; m.renderOrder = -9; m.frustumCulled = false; root.add(m); return m;
}

/** The posts and the stone the bird sits on, and the reeds, in a headset. */
const LAID = [[PERCH.home, [0.88, 0.49, -0.25]], [PERCH.lane, [-0.8, 0.5, -0.25]], [PERCH.gate, [0.67, 0.4, 0.25]], [PERCH.stone, [1.2, 0.0, -0.32]] /* on the path before him */, ...REEDS.map((l, i) => [l, i === 2 ? [2.2, -1.3, 1.05] : null, 1])];
/** Large stones (and one tuft) that would be in the way in a headset go aside: [across, ahead, across then]. */
const ASIDE = [[-0.86, 0.86, -1.4], [0.9, 0.98, 1.55], [1.1, 0.62, 1.6], [1.47, 0.367, 1.95] /* a tuft, where the bird comes down */], stoneAt = (x, z) => ASIDE.find((s) => Math.hypot(s[0] - x, s[1] - z) < 0.004)?.[2] ?? moved(x, z);
export class Place {
  constructor(root, set) { NEAR.on = false; relay(LAID, false); this.sky = dome(root); this.land = land(set); this.bridge = new Bridge(set); this.stones = stones(set); this.green = green(set); this.reeds = this_.reeds; this.ways = [new Corners(this.land.geometry, undefined, true), ...this.bridge.corners, ...this.stones.map((m) => new Many(m, stoneAt)), ...this.green.map((m) => new Many(m, stoneAt))]; }
  /** Over to the place of the headset, or back to that of the screen. */
  lay(on) { NEAR.on = on; relay(LAID, on); for (const w of this.ways) w.lay(on); for (const e of ROCKS) { e.m.getMatrixAt(e.i, e.base); e.at.setFromMatrixPosition(e.base); e.x = e.at.x; } }
}
export { mirrored };
