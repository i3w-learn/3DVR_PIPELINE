/**
 * Wood, for everything of wood in the hall of Hickory Dickory Dock: the clock, the door, the seat, the window.
 *
 * Many boards become one mesh (`Boards`). Each board carries a small piece of tree of its own: where a corner lies in the
 * trunk (`tree`: z runs along the grain), so that the grain runs along each board and no two are the same. The rings, the pores and
 * the old lacquer are worked out from that in the material. The dark in a groove is painted on the corners (`shade`).
 */
import { softBox, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { shadowOf } from './bhedbaada-light.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k), mix = (a, b, k) => a + (b - a) * k, some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

let cloud = null;
/** Four soft noises in one block of numbers that repeats on every side. */
export function clouds(N = 32) {
  if (cloud) return cloud; const data = new Uint8Array(N ** 3 * 4), layers = [4, 8, 8, 16].map((n, q) => { const g = Float32Array.from({ length: n ** 3 }, (_, i) => some(i + q * 911, q + 1)), at = (x, y, z) => g[(((z % n) + n) % n) * n * n + (((y % n) + n) % n) * n + (((x % n) + n) % n)]; return (u, v, w) => { const x = u * n, y = v * n, z = w * n, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = (t) => t * t * (3 - 2 * t), a = s(x - i), b = s(y - j), c = s(z - k), line = (J, K) => mix(at(i, J, K), at(i + 1, J, K), a); return mix(mix(line(j, k), line(j + 1, k), b), mix(line(j, k + 1), line(j + 1, k + 1), b), c); }; });
  for (let k = 0, o = 0; k < N; k += 1) for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) for (const f of layers) data[o++] = 255 * f(i / N, j / N, k / N);
  cloud = new THREE.Data3DTexture(data, N, N, N); cloud.format = THREE.RGBAFormat; cloud.type = THREE.UnsignedByteType; cloud.wrapS = cloud.wrapT = cloud.wrapR = THREE.RepeatWrapping; cloud.magFilter = THREE.LinearFilter; cloud.minFilter = THREE.LinearMipmapLinearFilter; cloud.generateMipmaps = true; cloud.needsUpdate = true; return cloud;
}
export function forgetClouds() { cloud?.dispose(); cloud = null; stuff?.dispose(); stuff = null; metal?.dispose(); metal = null; }

let metal = null;
/** Polished brass, for what `finished` has made: it mirrors the room (`envMap`, set by the play) and is never black underneath. */
export function brassed(mesh) { if (!metal) {
    metal = new THREE.MeshStandardMaterial({ vertexColors: true, color: '#ffd08a', metalness: 1, roughness: 0.2, envMapIntensity: 1.1 });
    // What a room mirrors: the bright window at the left, a second one behind the child, pale walls, a dark red floor.
    metal.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ vec3 r = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix); vec3 room = mix(vec3(0.16, 0.05, 0.03), vec3(0.62, 0.5, 0.33), smoothstep(-0.25, 0.12, r.y)); room = mix(room, vec3(0.3, 0.23, 0.15), smoothstep(0.45, 0.95, r.y));
  vec2 w = vec2(atan(r.x, r.z), r.y); vec2 a = smoothstep(vec2(0.0), vec2(0.09), vec2(0.4, 0.32) - abs(w - vec2(-1.05, 0.34))), b = smoothstep(vec2(0.0), vec2(0.09), vec2(0.2, 0.3) - abs(w - vec2(0.55, 0.2))); room += vec3(2.4, 2.0, 1.45) * a.x * a.y + vec3(1.0, 0.95, 0.85) * b.x * b.y; outgoingLight = outgoingLight * 0.55 + room * diffuseColor.rgb * 0.95; }
#include <opaque_fragment>`); }; metal.customProgramCacheKey = () => 'ghadighar-brass'; } mesh.material = metal; return mesh; }
/** The room as it is mirrored. */
export function mirror(map) { if (metal && map && metal.envMap !== map) { metal.envMap = map; metal.needsUpdate = true; } }

let stuff = null;
/** The one wood. The corner's colour says which: dark walnut, red teak, old grey. */
export function woodStuff() {
  if (stuff) return stuff; stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 1.1 });
  stuff.onBeforeCompile = (s) => {
    s.uniforms.clouds = { value: clouds() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tree; varying vec4 vTree;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTree = tree;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler3D; uniform sampler3D clouds; varying vec4 vTree; float gPore = 0.0; float gRing = 0.0;')
      .replace('#include <color_fragment>', `vec3 q = vTree.xyz; vec4 big = texture(clouds, q * vec3(1.6, 1.6, 0.34)), mid = texture(clouds, q * vec3(7.0, 7.0, 0.9) + 0.3);
  // Rings of the years, pulled long and a little crooked; between them the soft figure of the wood.
  float r = length(q.xy + (big.rg - 0.5) * 0.16) * 84.0 + mid.g * 2.2, ring = fract(r); gRing = smoothstep(0.0, 0.75, ring) * (1.0 - smoothstep(0.86, 1.0, ring));
  float fine = texture(clouds, q * vec3(34.0, 34.0, 1.3)).a, pore = texture(clouds, q * vec3(70.0, 70.0, 3.2) + 0.2).a; gPore = smoothstep(0.58, 0.78, pore) * (0.4 + 0.6 * gRing);
  vec3 dark = vColor * vec3(0.6, 0.54, 0.49), pale = vColor * vec3(1.24, 1.16, 1.05); vec3 wood = mix(pale, dark, clamp(0.18 + 0.62 * gRing + 0.55 * (fine - 0.5) + 0.5 * (big.b - 0.5), 0.0, 1.0)); wood *= 1.0 - 0.45 * gPore; diffuseColor.rgb *= wood * vTree.w;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(roughness + 0.12 * (mid.b - 0.5) + 0.22 * gPore + 0.3 * (1.0 - clamp(vTree.w, 0.0, 1.0)), 0.08, 1.0);')
      .replace('#include <normal_fragment_maps>', '{ vec3 up = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(normal + (vec3(dFdx(gPore), dFdy(gPore), 0.0) + 0.5 * vec3(dFdx(gRing), dFdy(gRing), 0.0)) * 0.1); }');
  };
  stuff.customProgramCacheKey = () => 'ghadighar-wood'; return stuff;
}

/** Where the child's eyes can be, as the set sees them: it comes nearer and to the side, and heads move. */
const EYES = []; for (const x of [-0.45, 0.8]) for (const y of [0.85, 1.7]) for (const z of [-1.05, 0.5]) EYES.push(new THREE.Vector3(x, y, z));
/**
 * Leave out the triangles of a thing that stands still which can never be seen, because they look away from every place the
 * child's eyes can be. `both`: it is drawn from both sides, so its own normals tell which side is out (a number: how far round the edge more is kept, for fur). It casts its shadow from a plain copy (made first), so the shadow stays whole. `at`: where it stands in the set.
 */
export function onlySeen(mesh, at = new THREE.Matrix4(), shadow = 0.03, both = false) {
  if ((!both && [mesh.material].flat().some((m) => m.side !== THREE.FrontSide)) || mesh.isInstancedMesh || mesh.isSkinnedMesh) return mesh; const g = mesh.geometry, p = g.getAttribute('position'); if (!p || p.count < 60) return mesh; if (mesh.userData.castShadow !== false && !mesh.children.length) shadowOf(mesh, shadow);
  const list = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), N = both ? g.getAttribute('normal') : null, M = at.clone().multiply(mesh.matrix), out = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), d = new THREE.Vector3(); for (let i = 0; i < list.length; i += 3) { a.fromBufferAttribute(p, list[i]).applyMatrix4(M); b.fromBufferAttribute(p, list[i + 1]).applyMatrix4(M); c.fromBufferAttribute(p, list[i + 2]).applyMatrix4(M); if (N) { n.set(0, 0, 0); for (let k = 0; k < 3; k += 1) n.add(d.fromBufferAttribute(N, list[i + k])); n.transformDirection(M); } else n.crossVectors(b.sub(a), c.sub(a)); if (EYES.some((e) => n.dot(d.copy(e).sub(a).normalize()) > (both === true ? -0.03 : -both - 1e-9))) out.push(list[i], list[i + 1], list[i + 2]); }
  g.setIndex(out); return mesh;
}

/** Fewer triangles for a small still thing: corners closer than `size` metres that look the same way in the same paint (and hang on the same bone) become one. */
export function plainer(mesh, size) {
  const g = mesh.geometry, at = ['position', 'normal', 'color', 'made', 'skinIndex'].map((k) => g.getAttribute(k)), p = at[0]; if (!p || mesh.isInstancedMesh) return mesh; const list = g.index ? g.index.array : Array.from({ length: p.count }, (_, i) => i), by = [1 / size, 1.4, 3, 4, 1], seen = new Map(), to = new Map(), had = new Set(), out = [];
  for (const i of list) { if (to.has(i)) continue; const k = []; at.forEach((a, n) => { if (a) { k.push(Math.round(a.getX(i) * by[n]), n < 3 ? Math.round(a.getY(i) * by[n]) : 0, n < 3 ? Math.round(a.getZ(i) * by[n]) : 0); } }); const key = k.join(); if (!seen.has(key)) seen.set(key, i); to.set(i, seen.get(key)); }
  for (let t = 0; t < list.length; t += 3) { const a = to.get(list[t]), b = to.get(list[t + 1]), c = to.get(list[t + 2]); if (a === b || b === c || c === a) continue; const k = [a, b, c].sort((x, y) => x - y).join(); if (had.has(k)) continue; had.add(k); out.push(a, b, c); } g.setIndex(out); return mesh;
}

export class Boards {
  constructor() { this.position = []; this.normal = []; this.color = []; this.tree = []; this.index = []; this.n = 0; this.k = 0; }
  /** Any shape as wood: `along` the way its grain runs in the shape's own directions; `dark(x, y, z, nx, ny, nz)` (own directions) how much light reaches it, 0 to 1. */
  add(geometry, matrix, color, { along = 'y', dark = null } = {}) {
    const g = geometry, p = g.getAttribute('position'), c = new THREE.Color(color), base = this.n, id = (this.k += 1), off = [mix(0.05, 0.34, some(id, 1)), mix(-0.2, 0.2, some(id, 2)), some(id, 3) * 3], tone = 0.9 + 0.2 * some(id, 4), n = g.getAttribute('normal');
    const own = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)]); if (matrix) g.applyMatrix4(matrix);
    own.forEach(([x, y, z, a, b, d], i) => { this.position.push(p.getX(i), p.getY(i), p.getZ(i)); this.normal.push(n.getX(i), n.getY(i), n.getZ(i)); this.color.push(c.r * tone, c.g * tone, c.b * tone); const t = along === 'y' ? [x, z, y] : along === 'x' ? [y, z, x] : [x, y, z]; this.tree.push(t[0] + off[0], t[1] + off[1], t[2] + off[2], dark ? dark(x, y, z, a, b, d) : 1); });
    if (g.index) for (let i = 0; i < g.index.count; i += 1) this.index.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i += 1) this.index.push(base + i); this.n += p.count; g.dispose(); return this;
  }
  /** A board: how wide, high and deep, its middle, colour; the grain runs along its longest side. `r` how round its edges. */
  board(w, h, d, x, y, z, color, { r = 0.006, steps = 1, ...how } = {}) { const long = Math.max(w, h, d), along = h === long ? 'y' : w === long ? 'x' : 'z'; return this.add(softBox(w, h, d, r, steps), place(x, y, z, how), color, { along, ...how }); }
  /** Something turned on a lathe, standing at a place. Between its rings it is darker. */
  lathe(profile, x, y, z, color, { across = 14, rows = 24, ...how } = {}) { const widest = Math.max(...profile.map((q) => q[0])); return this.add(turned(profile, { across, rows }), place(x, y, z, how), color, { dark: (a, b, c) => mix(0.5, 1.05, clamp01(Math.hypot(a, c) / widest)) }); }
  /** A moulding: a line [out, y] drawn round three sides of a case `w` wide and `d` deep whose middle is at x, z (the back stays open). */
  moulding(line, w, d, x, y, z, color) {
    const pos = [], idx = [], X = w / 2, Z = d / 2, row = line.length, path = [[-X, -Z, -1, 0], [-X, Z, -1, 1], [X, Z, 1, 1], [X, -Z, 1, 0]], sides = [[0, 1], [1, 2], [2, 3]]; let base = 0;
    for (const [a, b] of sides) { for (const e of [a, b]) for (const [out, h] of line) pos.push(path[e][0] + path[e][2] * out, h, path[e][1] + path[e][3] * out); for (let i = 0; i < row - 1; i += 1) { const p = base + i, q = base + row + i; idx.push(p, q, p + 1, p + 1, q, q + 1); } base += row * 2; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const most = Math.max(...line.map((l) => l[0])), least = Math.min(...line.map((l) => l[0])); return this.add(g, place(x, y, z), color, { along: 'x', dark: (a, b, c) => mix(0.55, 1.05, clamp01((Math.max((Math.abs(a) - X), (c - Z)) - least) / Math.max(1e-4, most - least))) });
  }
  /** The whole of it as one mesh; its shadow is thrown by a plain copy (`shadow`: how fine, in metres). */
  mesh({ shadow = 0.055 } = {}) { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['tree', 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(this[k], n)); g.setIndex(this.index); g.computeBoundingSphere(); const m = new THREE.Mesh(g, woodStuff()); m.userData = { castShadow: false, receiveShadow: true }; return shadow ? shadowOf(m, shadow) : m; }
}
