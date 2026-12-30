/**
 * What grows in and round the pond (jalrani.js): the lotus with its high leaves,
 * its pink flowers and the stems that go down to the sand; reeds and water weed;
 * the grass of the bank; the trees.
 *
 * Leaves, petals and blades are photographs (textures/jalrani_lotus.webp, put
 * together by tools/build/jalrani-pictures.js); the trees are the mango trees of
 * the other lessons (manghar-trees.js), the grass is that of the hill (panghat_grass.webp).
 */
import { groundMap } from '../scene/ground-material.js';
import { grove } from './manghar-trees.js';
import { hazed } from './jalrani-ghat.js';
import { FRONT, GHAT, LEVEL, TAU, U, V, bed, clamp01, during, mix, quiet, smooth, some, waved, wetted } from './jalrani-stuff.js';

const photo = () => { const map = groundMap('jalrani_lotus.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; return map; };
/** Light that comes through a thin leaf from behind. */
const THIN = (much) => `
#if NUM_DIR_LIGHTS > 0
  { float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * directionalLights[0].color * (${much.toFixed(3)} + ${(much * 2.2).toFixed(3)} * to * to); }
#endif
#include <opaque_fragment>`;

/* ---------------------------------------------------------------- the lotus -- */

/** The flowers: where each stands, how high over the water, how big, and how far open it is by itself. The five of the game are the first ones. */
export const FLOWERS = [
  { x: -1.98, z: -1.86, up: 0.3, big: 0.92, turn: 0.4 }, { x: -1.42, z: -2.5, up: 0.36, big: 0.95, turn: 1.7 }, { x: -2.62, z: -2.35, up: 0.42, big: 1.05, turn: 2.2 }, { x: -0.62, z: -3.05, up: 0.3, big: 0.95, turn: 0.9 }, { x: -2.1, z: -3.1, up: 0.5, big: 1.05, turn: 3.0 },
  { x: -3.3, z: -3.3, up: 0.44, big: 1.05, turn: 1.0, open: 0.9 }, { x: -1.15, z: -4.4, up: 0.36, big: 1.0, turn: 2.0, open: 0.8 }, { x: -4.0, z: -4.4, up: 0.5, big: 1.1, turn: 0.2, open: 1 }, { x: 0.05, z: -5.2, up: 0.34, big: 1.0, turn: 2.7, open: 0.7 }, { x: -3.0, z: -5.4, up: 0.4, big: 1.0, turn: 1.3, open: 1 },
];
/** Small ones that lie on the water: they come up and open only when she is at home (step 6). */
export const YOUNG = [{ x: -0.16, z: -2.42, up: 0.0, big: 0.66, turn: 0.6 }, { x: -1.4, z: -1.72, up: 0.0, big: 0.62, turn: 2.4 }, { x: -0.72, z: -1.98, up: 0.0, big: 0.58, turn: 1.3 }, { x: -2.72, z: -1.72, up: 0.0, big: 0.7, turn: 0.2 }];
/** The leaves: x, z, how high (0: it floats), how wide, how it leans. */
const PADS = [
  [-1.02, -2.22, 0.012, 0.29, 0], [-2.28, -1.72, 0.02, 0.27, 0.05], [-1.72, -2.02, 0.17, 0.3, 0.26], [-2.42, -2.1, 0.27, 0.36, -0.3], [-1.12, -2.32, 0.0, 0.25, 0], [-1.62, -2.75, 0.24, 0.36, 0.2], [-2.95, -2.05, 0.22, 0.36, 0.3], [-0.86, -2.78, 0.12, 0.3, -0.22], [-2.5, -2.75, 0.34, 0.42, 0.18], [-0.32, -2.9, 0.0, 0.27, 0], [-3.05, -2.85, 0.3, 0.42, -0.2], [-1.3, -3.3, 0.2, 0.38, 0.24], [-0.2, -3.5, 0.14, 0.32, 0.2], [-1.98, -3.6, 0.3, 0.42, -0.24], [-3.7, -3.7, 0.36, 0.46, 0.22], [-2.9, -4.1, 0.3, 0.44, 0.2], [-0.75, -4.0, 0.0, 0.34, 0], [-1.6, -4.7, 0.22, 0.42, -0.2], [-4.4, -4.0, 0.42, 0.48, 0.2], [-0.35, -4.9, 0.12, 0.36, 0.2], [-3.6, -5.1, 0.3, 0.46, 0.2], [-2.3, -5.3, 0.0, 0.4, 0], [-1.0, -5.9, 0.16, 0.42, 0.2], [0.4, -5.8, 0.0, 0.38, 0], [-3.0, -6.4, 0.24, 0.48, 0.2], [-4.6, -5.6, 0.34, 0.5, 0.2], [-1.9, -7.0, 0.0, 0.46, 0],
];
/** Where the frog sits: [x, z, how high over the water, how he is turned]. */
export const FROG_LEAF = [-1.02, -2.2, 0.012, 0.85];
/** Leaves that only float, near the child. */
export const RAFTS = [[-2.12, -1.5, 0.2], [-1.86, -1.38, 0.14]];

function pads() {
  const rings = [0, 0.22, 0.6, 1], n = 18, at = [], uv = [], index = [], all = [...PADS, ...RAFTS.map(([x, z, w]) => [x, z, 0, w, 0])];
  rings.forEach((r) => { for (let j = 0; j <= n; j += 1) { const a = (j / n) * TAU; at.push(Math.cos(a) * r, 0.05 * r + 0.075 * r ** 2.5 * Math.cos(a * 5 + 1) + 0.04 * r ** 3 * Math.cos(a * 11) - 0.05 * Math.exp(-r * r * 40), Math.sin(a) * r); uv.push(0.25 + 0.248 * Math.cos(a) * r, 0.75 + 0.248 * Math.sin(a) * r); } });
  for (let i = 0; i < rings.length - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = i * (n + 1) + j, b = a + n + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ map: photo(), side: THREE.DoubleSide, alphaTest: 0.5, roughness: 0.62 }); m.userData.leafFinished = true; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= vec3(0.5, 0.62, 0.5); if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.25, 0.07), 0.6);').replace('#include <opaque_fragment>', THIN(0.04)); }; m.customProgramCacheKey = () => 'jalrani-pad';
  const mesh = new THREE.InstancedMesh(g, hazed(wetted(m, 'pad'), 'pad', 0.5), all.length), o = new THREE.Object3D(), c = new THREE.Color(); mesh.userData.all = all; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  all.forEach((p, i) => mesh.setColorAt(i, c.setHSL(0.24 + 0.05 * some(i, 5), 0.35, 0.78 + 0.16 * some(i, 6)))); mesh.frustumCulled = false; mesh.userData.o = o; return quiet(mesh, true, true);
}

/** Petals in four rings: each is turned out from its foot by how far the flower is open (`bloom`, one number for each flower). */
function flowers(many0, plain = false) {
  const at = [], uv = [], foot = [], index = [], ROW = plain ? 2 : 4, COL = 2, rings = plain ? [[8, 0.27, 0.125, 1.32, 0.05, 0], [7, 0.275, 0.13, 0.92, 0.042, 0.4], [5, 0.24, 0.12, 0.45, 0.03, 0.1]] : [[8, 0.27, 0.115, 1.32, 0.05, 0], [8, 0.275, 0.12, 1.0, 0.042, 0.4], [7, 0.25, 0.105, 0.66, 0.034, 0.1], [4, 0.2, 0.1, 0.36, 0.026, 0.7]];
  for (const [many, long, wide, out, r, off] of rings) for (let k = 0; k < many; k += 1) {
    const a = ((k + off) / many) * TAU, b = at.length / 3, second = k % 2;
    for (let j = 0; j <= ROW; j += 1) for (let i = 0; i <= COL; i += 1) { const v = j / ROW, u = (i / COL) * 2 - 1; at.push(u * wide, v * long * (0.94 + 0.12 * some(k, many)), -u * u * wide * 0.42 * (1 - 0.4 * v)); uv.push(0.625 + 0.25 * second + 0.121 * u, 0.503 + 0.494 * v); foot.push(a, out, r, v); }
    for (let j = 0; j < ROW; j += 1) for (let i = 0; i < COL; i += 1) { const p = b + j * (COL + 1) + i, q = p + COL + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  // The heart: a small green cup, and gold threads round it.
  { const b = at.length / 3, n = plain ? 7 : 14; at.push(0, 0.092, 0); uv.push(0.625, 0.375); foot.push(0, 0, 0, -1); for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU; at.push(Math.cos(a) * 0.05, 0.09, Math.sin(a) * 0.05); uv.push(0.625 + 0.07 * Math.cos(a), 0.375 + 0.07 * Math.sin(a)); foot.push(0, 0, 0, -1); at.push(Math.cos(a) * 0.088, 0.105, Math.sin(a) * 0.088); uv.push(0.625 + 0.118 * Math.cos(a), 0.375 + 0.118 * Math.sin(a)); foot.push(0, 0, 0, -1); at.push(Math.cos(a) * 0.022, 0.0, Math.sin(a) * 0.022); uv.push(0.625 + 0.1 * Math.cos(a), 0.375 + 0.1 * Math.sin(a)); foot.push(0, 0, 0, -1); }
    for (let i = 0; i < n; i += 1) { const p = b + 1 + i * 3; index.push(b, p + 3, p, p, p + 3, p + 1, p + 1, p + 3, p + 4, p + 2, p, p + 5, p + 5, p, p + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('foot', new THREE.Float32BufferAttribute(foot, 4)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); g.setIndex(index);
  const bloom = new THREE.InstancedBufferAttribute(new Float32Array(many0), 1); bloom.setUsage(THREE.DynamicDrawUsage); g.setAttribute('bloom', bloom);
  const m = new THREE.MeshStandardMaterial({ map: photo(), side: THREE.DoubleSide, alphaTest: 0.45, roughness: 0.7 }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.glow = U.glow; const turn = `float open = bloom * foot.y + (1.0 - bloom) * (0.05 + 0.1 * foot.y), v = foot.w, lean = open * (0.55 + 0.6 * v) , c1 = cos(lean), s1 = sin(lean), c2 = cos(foot.x), s2 = sin(foot.x);`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 foot; attribute float bloom; varying vec2 vPart;').replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(0.0, 1.0, 0.0); ${turn} if (foot.w >= 0.0) { vec3 q = normalize(vec3(position.x * 7.0, 0.0, 1.0)); q = vec3(q.x, -q.z * s1, q.z * c1); objectNormal = vec3(q.x * c2 + q.z * s2, q.y, -q.x * s2 + q.z * c2); }`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vPart = vec2(foot.w, bloom); if (foot.w >= 0.0) { vec3 q = vec3(position.x * mix(0.8, 1.0, bloom), position.y * c1 - position.z * s1, position.y * s1 + position.z * c1 + foot.z); q.y += 0.02; transformed = vec3(q.x * c2 + q.z * s2, q.y, -q.x * s2 + q.z * c2); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPart; uniform float glow;').replace('#include <map_fragment>', '#include <map_fragment>\n  if (vPart.x >= 0.0) { diffuseColor.rgb = pow(diffuseColor.rgb, vec3(1.25)) * vec3(1.06, 0.96, 1.0); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.0, 0.5, vPart.x)); }').replace('#include <opaque_fragment>', `  outgoingLight += glow * vPart.y * vec3(1.0, 0.62, 0.34) * (vPart.x < 0.0 ? 1.3 : 0.55 * (1.0 - vPart.x) + 0.12);${THIN(0.09)}`);
  };
  m.customProgramCacheKey = () => 'jalrani-flower'; const mesh = new THREE.InstancedMesh(g, hazed(wetted(m, 'flower'), 'flower', 0.4), many0); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.userData.bloom = bloom; return quiet(mesh, true);
}

/** The stems of flowers and leaves, from the sand up. `sway` in the shader is the same sum as `lean` below. */
const leanAt = (x, z, t) => 0.012 * Math.sin(t * 0.8 + x * 2.1 + z) + 0.006 * Math.sin(t * 1.7 + x * 5);
function stems() {
  const at = [], normal = [], tone = [], index = [], root = [], n = 3, rows = 6, put = (x, z, top, r, k) => {
    const x0 = x + 0.16 * (some(k, 21) - 0.5), z0 = z + 0.12 * (some(k, 22) - 0.5), y0 = bed(x0, z0) - 0.02, b = at.length / 3;
    for (let j = 0; j <= rows; j += 1) { const v = j / rows, bow = Math.sin(v * Math.PI) * 0.05 * (some(k, 23) - 0.5), px = mix(x0, x, smooth(v)) + bow, pz = mix(z0, z, smooth(v)), py = mix(y0, top, v), q = r * (1.1 - 0.35 * v); for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU; at.push(px + Math.cos(a) * q, py, pz + Math.sin(a) * q); normal.push(Math.cos(a), 0, Math.sin(a)); tone.push(mix(0.32, 0.5, v), mix(0.36, 0.55, v), 0.16); root.push(x, z, v); } }
    for (let j = 0; j < rows; j += 1) for (let i = 0; i < n; i += 1) { const p = b + j * (n + 1) + i, q = p + n + 1; index.push(p, q, p + 1, p + 1, q, q + 1); }
  };
  FLOWERS.forEach((f, i) => put(f.x, f.z, LEVEL + f.up + 0.012, 0.0125, i)); PADS.forEach(([x, z, up], i) => put(x, z, LEVEL + up - 0.005, 0.0105, i + 40)); RAFTS.forEach(([x, z], i) => put(x, z, LEVEL - 0.004, 0.006, i + 90));
  // A few old stems without leaf stand where she hides.
  for (let i = 0; i < 9; i += 1) put(mix(-2.75, -1.35, some(i, 31)), mix(-1.62, -2.3, some(i, 32)), LEVEL - 0.03 - 0.25 * some(i, 33), 0.011, i + 120);
  const g = new THREE.BufferGeometry(); for (const [k, l] of [['position', at], ['normal', normal], ['color', tone], ['root', root]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); g.setIndex(index);
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = (s) => { s.uniforms.beat = U.beat; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 root; uniform float beat;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.x += root.z * root.z * (0.012 * sin(beat * 0.8 + root.x * 2.1 + root.y) + 0.006 * sin(beat * 1.7 + root.x * 5.0));'); }; m.customProgramCacheKey = () => 'jalrani-stem';
  const mesh = quiet(new THREE.Mesh(g, wetted(m, 'stem')), true, true); mesh.frustumCulled = false; return mesh;
}

/* ------------------------------------------------------- blades: reed, weed -- */

function blades() {
  const ROW = 3, at = [], uv = [], index = []; for (let j = 0; j <= ROW; j += 1) for (const x of [-0.5, 0, 0.5]) { at.push(x, j / ROW, x ? -0.12 : 0); uv.push(x + 0.5, j / ROW); } for (let j = 0; j < ROW; j += 1) for (let i = 0; i < 2; i += 1) { const a = j * 3 + i, b = a + 3; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const list = [], add = (x, z, tall, wide, kind, limp, hue) => list.push({ x, z, y: bed(x, z) - 0.02, tall, wide, kind, limp, hue }), G = ['#c9e08a', '#a6cf7a', '#dfe59a', '#8fbf74'];
  // Reeds at the water's edge: left, and along the far bank.
  const clump = (x, z, many, far, tall) => { for (let i = 0; i < many; i += 1) { const k = list.length, a = some(k, 1) * TAU, r = far * Math.sqrt(some(k, 2)); add(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.7, tall * (0.6 + 0.6 * some(k, 3)), 0.052 + 0.03 * some(k, 4), some(k, 5) < 0.86 ? Math.floor(some(k, 6) * 3) : 3 + (k % 2), 0.12 + 0.1 * some(k, 7), G[k % 4]); } };
  clump(-3.75, -2.55, 38, 0.5, 1.75); clump(-4.7, -3.6, 28, 0.6, 1.8); clump(-3.35, -1.75, 16, 0.3, 1.45); clump(-5.0, -7.2, 14, 0.7, 1.7); clump(-0.4, -8.8, 28, 0.9, 1.4); clump(1.7, -7.2, 10, 0.6, 1.5); clump(-6.2, -5.6, 12, 0.7, 1.9); clump(-4.2, -8.6, 10, 0.8, 1.5); clump(0.1, -4.7, 12, 0.22, 1.3);
  // Weed that stands in the water like green ribbons.
  const weed = (x, z, many, far, tall) => { for (let i = 0; i < many; i += 1) { const k = list.length, a = some(k, 1) * TAU, r = far * Math.sqrt(some(k, 2)); add(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.6, tall * (0.5 + 0.7 * some(k, 3)), 0.03 + 0.022 * some(k, 4), Math.floor(some(k, 6) * 3), 1, G[k % 4]); } };
  weed(-2.62, -1.5, 22, 0.2, 0.5); weed(-1.62, -1.95, 20, 0.2, 0.44); weed(-3.05, -2.0, 18, 0.3, 0.6); weed(-0.75, -2.3, 16, 0.18, 0.36); weed(-1.05, -3.2, 16, 0.4, 0.5); weed(-2.2, -2.9, 14, 0.4, 0.55); weed(0.02, -2.5, 14, 0.18, 0.4); weed(-0.1, -1.44, 8, 0.1, 0.2); weed(2.85, -1.4, 18, 0.2, 0.34); weed(-0.2, -3.8, 12, 0.4, 0.45);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 0.7 : i % 3 === 2 ? 0.7 : 0)), 3)); g.setIndex(index);
  const how = new Float32Array(list.length * 4); list.forEach((b, i) => how.set([b.kind, b.limp, some(i, 41) * TAU, some(i, 42)], i * 4)); g.setAttribute('how', new THREE.InstancedBufferAttribute(how, 4));
  const m = new THREE.MeshLambertMaterial({ map: photo(), side: THREE.DoubleSide, alphaTest: 0.42 }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.beat = U.beat; s.uniforms.wind = U.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 how; uniform float beat; uniform float wind; varying float vTall;')
      // The five blades of the picture, each with its own middle; the thick end is the foot.
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n  { float k = how.x; vec2 mid = k < 0.5 ? vec2(0.0465, 0.031) : k < 1.5 ? vec2(0.147, 0.034) : k < 2.5 ? vec2(0.259, 0.03) : k < 3.5 ? vec2(0.367, 0.025) : vec2(0.457, 0.032); vMapUv = vec2(mid.x + (uv.x - 0.5) * 2.0 * mid.y, mix(0.485, 0.02, uv.y)); vTall = uv.y; }')
      .replace('#include <begin_vertex>', `vec3 transformed = position; float v = uv.y, limp = how.y, high = length(instanceMatrix[1].xyz), t = beat * mix(1.6, 0.95, limp) + how.z; vec2 way = vec2(cos(how.z), sin(how.z));
  transformed.x *= mix(1.0, 0.5, v * v);`)
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); { float bend = v * v; mvPosition.xz += way * bend * high * mix(0.2 + 0.25 * how.w, 0.16, limp); mvPosition.y -= bend * v * high * mix(0.07, 0.03, limp);
  mvPosition.x += limp > 0.5 ? high * 0.17 * v * sin(t - v * 3.2) : wind * high * 0.12 * bend * sin(t + mvPosition.x); mvPosition.z += limp > 0.5 ? high * 0.08 * v * cos(t * 0.8 - v * 2.6) : 0.0; transformed = mvPosition.xyz; }
  mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition; { vec3 wetAt = transformed; /*wet*/ } /*far*/`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.55, 1.25, smoothstep(0.0, 0.8, vTall)) * vec3(1.35, 1.3, 0.9);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <opaque_fragment>', THIN(0.05));
  };
  m.customProgramCacheKey = () => 'jalrani-blade'; const mesh = new THREE.InstancedMesh(g, hazed(wetted(m, 'blade', '0.5'), 'blade', 0.8), list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((b, i) => { o.position.set(b.x, b.y, b.z); o.rotation.set(0, (some(i, 43) - 0.5) * 2.2, 0); o.scale.set(b.wide, b.tall, b.wide); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.set(b.hue)); }); mesh.frustumCulled = false; return quiet(mesh, true);
}

/* ---------------------------------------------------------------- the grass -- */

function grass() {
  const spots = [], TILES = [[0, 0.5, 0.5], [0.5, 0.5, 0.5], [0, 0, 0.5], [0.5, 0.25, 0.25], [0.75, 0.25, 0.25], [0.5, 0, 0.25]], strew = (x0, x1, z0, z1, gap, size) => { for (let z = z0; z < z1; z += gap * 0.8) for (let x = x0; x < x1; x += gap) { const k = spots.length + Math.round(x * 91), a = x + (some(k, 1) - 0.5) * gap * 1.4, b = z + (some(k, 2) - 0.5) * gap * 1.4, y = bed(a, b); if (y < LEVEL + 0.035 || (a > GHAT.x0 - 0.12 && a < GHAT.x1 && b > GHAT.back + 0.1)) continue; const r = some(k, 3); spots.push([a, y, b, size * (0.65 + 0.7 * some(k, 4)) * (r > 0.95 ? 0.8 : 1), r > 0.95 ? 3 + (k % 3) : r > 0.86 ? 2 : r > 0.62 ? 1 : 0, k]); } };
  strew(-7.5, 4.6, -11.6, -7.4, 0.28, 0.33); strew(-9, -5, -7.4, -2, 0.3, 0.34); strew(-0.6, 6.4, -7.4, -4.1, 0.26, 0.3); strew(-12, 9, -16, -11.6, 0.6, 0.4); strew(5.2, 8, -4.2, -1, 0.3, 0.3);
  const at = [], uv = [], index = []; for (const turn of [0]) { const cx = Math.cos(turn), sz = Math.sin(turn), b = at.length / 3; for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { at.push(x * cx, y, x * sz); uv.push(x + 0.5, y); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 0.85 : i % 3 === 2 ? 0.5 : 0)), 3)); g.setIndex(index);
  const tile = new Float32Array(spots.length * 4); spots.forEach((s, i) => tile.set([...TILES[s[4]], some(s[5], 7)], i * 4)); g.setAttribute('tile', new THREE.InstancedBufferAttribute(tile, 4));
  const map = groundMap('panghat_grass.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.36 }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.beat = U.beat; s.uniforms.wind = U.wind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tile; uniform float beat; uniform float wind; varying float vTall;').replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = tile.xy + vec2(mix(uv.x, 1.0 - uv.x, step(0.5, tile.w)), uv.y) * tile.z; vTall = uv.y;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.x += uv.y * uv.y * wind * (0.12 + 0.2 * sin(beat * 1.3 + instanceMatrix[3].x * 0.9 + tile.w * 4.0));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTall;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(0.4, 1.12, smoothstep(0.0, 0.6, vTall)) * vec3(0.42, 0.5, 0.24);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);').replace('#include <opaque_fragment>', THIN(0.05));
  };
  m.customProgramCacheKey = () => 'jalrani-grass'; const mesh = new THREE.InstancedMesh(g, hazed(m, 'grass', 0.4), spots.length), o = new THREE.Object3D(), c = new THREE.Color();
  spots.forEach(([x, y, z, tall, , k], i) => { o.position.set(x, y - 0.02, z); o.rotation.set(0, (some(k, 8) - 0.5) * 1.3, 0); o.scale.set(tall * 1.1, tall, tall); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(0.9 + 0.25 * some(k, 9), 0.95 + 0.15 * some(k, 10), 0.7 + 0.2 * some(k, 11))); }); mesh.frustumCulled = false; return quiet(mesh, true);
}

export class Green {
  constructor(set) {
    this.pads = pads(); this.flowers = flowers(5); this.others = flowers(FLOWERS.length - 5 + YOUNG.length, true); this.stems = stems(); this.blades = blades(); this.grass = grass();
    this.trees = grove({ near: [[-6.6, -13.2, 0.86, 0.5], [3.15, -6.6, 0.84, -0.4]], far: [[-12, -17, 1.0, 0.5], [-9.4, -19, 0.9, 1.4], [-4.6, -18, 0.86, 2.6], [-1.2, -19.5, 0.95, 2.1], [1.8, -17.5, 0.86, 0.9], [5.4, -18.5, 1.0, 0.9], [9.4, -16, 1.05, 1.2], [13.5, -14, 1.1, 2.9], [-15.5, -14, 1.1, 1.9], [17, -10, 1.2, 0.4], [-17.5, -9.5, 1.2, 1.7], [-7.4, -24, 1.3, 0.3], [1, -25, 1.35, 1.1], [8, -24, 1.3, 2.2], [-14, -24, 1.4, 2.8], [15, -22, 1.4, 1.8]], fruit: false });
    this.trees.root.position.y = LEVEL + 0.28; const seen = new Set(); this.trees.root.traverse((m) => { if (m.isMesh && !seen.has(m.material)) { seen.add(m.material); hazed(m.material, 'tree', 0.55); } });
    set.add(this.pads, this.flowers, this.others, this.stems, this.blades, this.grass, this.trees.root); this.drawn = [this.trees.root, this.grass, this.blades, this.pads, this.flowers, this.others]; this.o = new THREE.Object3D(); this.open = FLOWERS.map((f) => f.open ?? 0); this.dip = PADS.map(() => 0);
  }

  /** `open`: how far each of the five flowers is open. `weight`: how something sits on the leaves [x, z, how much]. */
  show(clock, open = [], weight = [], young = 0, touch = null) {
    const { o, pads } = this, t = U.beat.value; this.trees.u.beat.value = t; this.trees.u.wind.value = U.wind.value;
    pads.userData.all.forEach(([x, z, up, wide, lean], i) => { const s = leanAt(x, z, t); let low = 0; for (const [a, b, k] of weight) low = Math.max(low, k * clamp01(1 - Math.hypot(a - x, b - z) / 0.1)); o.position.set(x + s, LEVEL + (up ? up + 0.006 * Math.sin(t * 1.1 + i) : waved(x, z) - 0.008) - 0.02 * low, z); o.rotation.set(up ? 0.1 + 0.4 * Math.abs(lean) + 0.03 * Math.sin(t * 0.9 + i) : 0.015 * Math.sin(t + i), some(i, 44) * TAU, 0, 'YXZ'); o.rotation.set(up ? 0.22 + 0.03 * Math.sin(t * 0.9 + i) : 0.012 * Math.sin(t + i), 0, up ? lean + 0.03 * Math.sin(t * 0.7 + i * 2) : 0.012 * Math.cos(t * 0.9 + i)); o.scale.set(wide, wide, wide); o.updateMatrix(); pads.setMatrixAt(i, o.matrix); }); pads.instanceMatrix.needsUpdate = true;
    const all = young > 0 ? [...FLOWERS, ...YOUNG] : FLOWERS; this.others.count = all.length - 5; all.forEach((f, n) => { const flowers = n < 5 ? this.flowers : this.others, i = n < 5 ? n : n - 5, small = n >= FLOWERS.length, d = small ? Math.hypot(f.x - 0.34, f.z + 1.43) : 0, q = touch?.(n), nods = q?.kind === 'nods' ? Math.sin(q.s * 7.5) * Math.exp(-q.s * 1.5) * smooth(q.s / 0.12) : 0; let k = n < 5 ? open[n] ?? 0 : small ? smooth((young - 1 - d * 0.12) / 0.75) : f.open; /* touched, a bud opens and shuts again; one that is open folds a little and opens; or it nods */ if (q?.kind === 'opens') k = Math.max(k, 0.95 * during(q.s, 0, 3.3, 0.75)); if (q?.kind === 'folds') k *= 1 - 0.62 * during(q.s, 0, 2.6, 0.75); o.position.set(f.x + leanAt(f.x, f.z, t), LEVEL + f.up + (small ? waved(f.x, f.z) - 0.01 - 0.34 * (1 - smooth(young / 0.8)) : 0), f.z); o.rotation.set(0.1 + 0.03 * Math.sin(t * 0.8 + i) + 0.2 * nods, f.turn, 0.05 * Math.sin(t * 0.6 + i * 2) + 0.42 * nods); o.scale.setScalar(f.big * mix(0.74, 1, k)); o.updateMatrix(); flowers.setMatrixAt(i, o.matrix); flowers.userData.bloom.setX(i, k); }); for (const m of [this.flowers, this.others]) { m.instanceMatrix.needsUpdate = true; m.userData.bloom.needsUpdate = true; }
  }

  remove() { for (const m of [this.pads, this.flowers, this.others, this.blades, this.grass]) m.dispose(); }
}
export { FRONT, V };
