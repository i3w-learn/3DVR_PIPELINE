/**
 * The five wooden blocks of "3D shapes" (thos.js): cube, cuboid, ball, cylinder and cone, cut from real wood, stained in one clear colour each and polished.
 *
 * THE GRAIN RUNS THROUGH THE BLOCK. Nothing is glued on: every spot of a block asks where it lies in the tree, how far from the heart (the year rings) and along
 * which fibre. So the long lines of a side go over the edge and end as rings on the face that was sawn across.
 *
 * EXACT: the cube has six equal squares; the cuboid is two cubes long, one high, one deep; both ends of the cylinder are one circle; the cone has one round foot
 * and one point. Edges are a little broken, as on a good toy.
 *
 * `lit[6]`: the light of each face (box: +x -x +y -y +z -z; cylinder: side, top, foot; cone: side, foot, point). `num`, `seen`, `spin`: the small number on a
 * face, how far it has come, and its quarter turns. `cut`: where the soft change into the real thing stands. Registers nothing.
 */
import { TAU, U, V, softWhite, clamp, mix, smooth, soften, solid, some } from './thos-stuff.js';

/** The edge of the cube in metres of the set, and everything measured by it. */
export const E = 0.26;
export const FORM = { cube: [E, E, E], cuboid: [2 * E, E, E], sphere: 0.145, cylinder: [0.115, 0.27], cone: [0.14, 0.29] };
export const HUES = { cube: '#b81d1c', cuboid: '#1d62b8', sphere: '#eda312', cylinder: '#4f9a2c', cone: '#7b3fa6' };
export const KINDS = ['cube', 'cuboid', 'sphere', 'cylinder', 'cone'];
/** Half the height of each as it stands: its middle lies so far over the table. */
export const HALF = { cube: E / 2, cuboid: E / 2, sphere: FORM.sphere, cylinder: FORM.cylinder[1] / 2, cone: FORM.cone[1] / 2 };

/** Right and up on each face of a box, seen from outside. */
export const FACES = [[[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
const net = (P, N, F, W, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('face', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('spotAt', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I); return g; };
/** A box with round edges: each face a net of its own, so that it can light by itself. `spotAt`: metres from the middle of the face. */
export function block(w, h, d, r = 0.012, n = 4) {
  const H = [w / 2, h / 2, d / 2], P = [], N = [], F = [], W = [], I = []; FACES.forEach(([a, b, c], f) => {
    const size = (v) => Math.abs(v[0] * H[0] + v[1] * H[1] + v[2] * H[2]), A = size(a), B = size(b), C = size(c), line = (L) => { const out = []; for (let i = 0; i <= n; i += 1) out.push(-L + r - r * Math.tan((1 - i / n) * Math.PI / 4)); for (let i = 0; i <= n; i += 1) out.push(L - r + r * Math.tan((i / n) * Math.PI / 4)); return out; }, X = line(A), Y = line(B), o = P.length / 3, m = X.length;
    for (const y of Y) for (const x of X) { const p = [0, 1, 2].map((k) => a[k] * x + b[k] * y + c[k] * C), q = p.map((v, k) => clamp(v, -H[k] + r, H[k] - r)), u = V(...p.map((v, k) => v - q[k])).normalize(); P.push(q[0] + u.x * r, q[1] + u.y * r, q[2] + u.z * r); N.push(u.x, u.y, u.z); F.push(f); W.push(x, y); }
    for (let j = 0; j < m - 1; j += 1) for (let i = 0; i < m - 1; i += 1) { const k = o + j * m + i; I.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); }
  }); return net(P, N, F, W, I);
}
/** Turned on a lathe: rows of [radius, height, outwards, upwards, face]. */
export function turnedNet(rows, across = 72) {
  const P = [], N = [], F = [], W = [], I = []; rows.forEach(([r, y, nr, ny, f]) => { const l = Math.hypot(nr, ny); for (let i = 0; i <= across; i += 1) { const a = (i / across) * TAU, s = Math.sin(a), c = Math.cos(a); P.push(r * s, y, r * c); N.push((nr / l) * s, ny / l, (nr / l) * c); F.push(f); W.push(r * s, r * c); } });
  for (let j = 0; j < rows.length - 1; j += 1) { if (rows[j][4] !== rows[j + 1][4]) continue; for (let i = 0; i < across; i += 1) { const k = j * (across + 1) + i, l = k + across + 1; I.push(k, k + 1, l, k + 1, l + 1, l); } } return net(P, N, F, W, I);
}
const bend = (cx, cy, r, a0, a1, n, f) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a), Math.cos(a), Math.sin(a), f]; });
export function cylinderNet(R, L, r = 0.010, across = 72) { const h = L / 2, q = Math.PI / 2; return turnedNet([[0.0001, -h, 0, -1, 2], [R * 0.5, -h, 0, -1, 2], ...bend(R - r, -h + r, r, -q, -q / 2, 3, 2), ...bend(R - r, -h + r, r, -q / 2, 0, 3, 0), ...bend(R - r, h - r, r, 0, q / 2, 3, 0), ...bend(R - r, h - r, r, q / 2, q, 3, 1), [R * 0.5, h, 0, 1, 1], [0.0001, h, 0, 1, 1]], across); }
export function coneNet(R, L, r = 0.008, tip = 0.0035, across = 52) {
  const q = Math.PI / 2, t = Math.atan2(R, L), y0 = -L / 2; /* `t`: how steep the side leans */ const foot = bend(R - r * 1.6, y0 + r, r, -q, t, 7, 0).map((v, i) => [v[0], v[1], v[2], v[3], i < 4 ? 1 : 0]), [bx, by] = foot.at(-1), top = L / 2 - tip, side = [];
  foot.splice(4, 0, [...foot[4].slice(0, 4), 1]); const tx = tip * Math.cos(t), ty = top + tip * Math.sin(t) - tip * 0.2; for (let i = 1; i <= 12; i += 1) { const k = i / 12; side.push([mix(bx, tx, k), mix(by, ty, k), Math.cos(t), Math.sin(t), 0]); }
  return turnedNet([[0.0001, y0, 0, -1, 1], [R * 0.5, y0, 0, -1, 1], ...foot, ...side, ...bend(0, top - tip * 0.2, tip, t, q - 0.02, 4, 0)], across);
}
export function sphereNet(R, across = 56, rows = 32) { return turnedNet(Array.from({ length: rows + 1 }, (_, i) => { const a = -Math.PI / 2 + (i / rows) * Math.PI; return [Math.max(0.00001, R * Math.cos(a)), R * Math.sin(a), Math.cos(a), Math.sin(a), 0]; }), across); }

let noise = null;
/** Soft noise in a cube of 32 steps, which repeats: red broad, green its own. */
export function woodNoise(n = 32) {
  if (noise) return noise; const d = new Uint8Array(n * n * n * 2); for (let i = 0; i < d.length; i += 1) d[i] = 255 * some(i, 3.7 + (i % 2)); noise = new THREE.Data3DTexture(d, n, n, n); noise.format = THREE.RGFormat; noise.type = THREE.UnsignedByteType; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.magFilter = THREE.LinearFilter; noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping; noise.generateMipmaps = true; noise.unpackAlignment = 1; noise.needsUpdate = true; return noise;
}
let digits = null;
/** The numbers 1 to 6, each on a disc: red where the disc is, green where the number is. Two plain colours. */
function numbersMap() {
  if (digits) return digits; const S = 128, c = document.createElement('canvas'); c.width = S * 6; c.height = S; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, S); for (let i = 0; i < 6; i += 1) { x.fillStyle = '#f00'; x.beginPath(); x.arc((i + 0.5) * S, S / 2, S * 0.47, 0, TAU); x.fill(); x.fillStyle = '#ff0'; x.font = `800 ${S * 0.74}px "Avenir Next", "Trebuchet MS", Roboto, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText(String(i + 1), (i + 0.5) * S, S * 0.765); }
  digits = new THREE.CanvasTexture(c); digits.colorSpace = THREE.NoColorSpace; digits.anisotropy = 8; return digits;
}
export const letWoodGo = () => { noise?.dispose(); digits?.dispose(); noise = digits = null; };

/** The grain, for any material: `grain(p)` gives x: how dark the year ring, y: the fibre, z: a pore. `p` with the trunk along x. */
export const GRAIN = `
uniform mediump sampler3D wood3;
vec2 w3(vec3 p) { return texture(wood3, p).rg; }
vec3 grainAt(vec3 p, vec2 heart, float fine) {
  vec2 q = p.yz - heart; float wob = (w3(vec3(p.x * 0.10, p.yz * 0.16)).r - 0.5) * 0.050 + (w3(vec3(p.x * 0.22 + 0.3, p.yz * 0.5)).g - 0.5) * 0.014; float t = (length(q) + wob) * fine, f = fract(t), w = fwidth(t) + 0.02;
  float own = fract(sin(floor(t) * 12.9898) * 43758.5453), late = smoothstep(0.15, 0.88, f) * (1.0 - smoothstep(1.0 - w, 1.0, f)) * (0.62 + 0.55 * own); late = mix(late, 0.40, smoothstep(0.30, 0.9, w));
  float fibre = w3(vec3(p.x * 0.35, p.yz * 4.5)).r * 0.55 + w3(vec3(p.x * 0.9 + 0.5, p.yz * 11.0)).g * 0.45, pore = smoothstep(0.70, 0.86, w3(vec3(p.x * 0.75, p.yz * 15.0)).r) * (0.35 + 0.65 * (1.0 - late)); return vec3(late, fibre, pore); }`;
/** Where the soft change stands: `cut` x the height in the block's own metres, y which side stays (+1 above, -1 below), z how strong the gold of its rim. */
export const CUT = { vary: 'uniform vec3 cut; uniform mat3 cutTurn;', test: 'float cut_ = 1.0; if (cut.y != 0.0) { cut_ = cut.y * ((cutTurn * vOwn).y - cut.x + 0.010 * sin(vOwn.x * 31.0 + 1.0) * cos(vOwn.z * 27.0)); if (cut_ < 0.0) discard; }', glow: 'if (cut.y != 0.0) outgoingLight += vec3(1.0, 0.56, 0.16) * cut.z * (1.0 - smoothstep(0.0, 0.055, cut_)) * 0.9;' };
export const cutIs = () => ({ cut: { value: V(0, 0, 0) }, cutTurn: { value: new THREE.Matrix3() } });

export function woodStuff(kind) {
  const hue = new THREE.Color(HUES[kind] ?? '#8a5a33'), m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0, envMapIntensity: kind === 'board' ? 0.35 : 0.6 }), upright = kind === 'cylinder' || kind === 'cone';
  const u = m.userData.u = { wood3: { value: woodNoise() }, hue: { value: hue }, heart: { value: { cube: new THREE.Vector2(-0.19, -0.10), cuboid: new THREE.Vector2(-0.16, -0.20), sphere: new THREE.Vector2(-0.05, -0.17), cylinder: new THREE.Vector2(0.035, 0.022), cone: new THREE.Vector2(-0.10, 0.06), board: new THREE.Vector2(-0.34, 0.12) }[kind] }, fine: { value: { cube: 52, cuboid: 46, sphere: 58, cylinder: 66, cone: 54, board: 40 }[kind] }, upright: { value: upright ? 1 : 0 }, rough: { value: kind === 'board' ? 0.58 : 0.28 }, half_: { value: new THREE.Vector3(...({ cube: [E / 2, E / 2, E / 2], cuboid: [E, E / 2, E / 2], sphere: [1, 1, 1], cylinder: [FORM.cylinder[0], FORM.cylinder[1] / 2, FORM.cylinder[0]], cone: [FORM.cone[0], FORM.cone[1] / 2, FORM.cone[0]], board: [9, 9, 9] })[kind]) }, round_: { value: { cube: 0, cuboid: 0, sphere: 1, cylinder: 2, cone: 3, board: 0 }[kind] }, lit: { value: [0, 0, 0, 0, 0, 0] }, whole: { value: 0 }, digits: { value: numbersMap() }, num: { value: [1, 2, 3, 4, 5, 6] }, seen: { value: [0, 0, 0, 0, 0, 0] }, spin: { value: [0, 0, 0, 0, 0, 0] }, ...cutIs() };
  m.onBeforeCompile = (s) => { softWhite(s);
    Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float face; attribute vec2 spotAt; varying vec3 vOwn; varying vec3 vOut; varying vec2 vSpot; flat varying int vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vOwn = position; vOut = normal; vSpot = spotAt; vFace = int(face + 0.5);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GRAIN}\n${CUT.vary}\nuniform vec3 hue; uniform vec2 heart; uniform float fine; uniform float upright; uniform float rough; uniform vec3 half_; uniform float round_; uniform float lit[6]; uniform float whole; uniform sampler2D digits; uniform float num[6]; uniform float seen[6]; uniform float spin[6]; varying vec3 vOwn; varying vec3 vOut; varying vec2 vSpot; flat varying int vFace; float gGrain; float gLit; float gDisc;`)
      .replace('#include <color_fragment>', `{ ${CUT.test}
  vec3 p = upright > 0.5 ? vOwn.yxz : vOwn, g = grainAt(p, heart, fine); float broad = w3(p * vec3(0.06, 0.14, 0.14)).g;
  vec3 pale = hue * 0.94 + vec3(0.016, 0.010, 0.004), deep = hue * vec3(0.46, 0.40, 0.42), c = mix(pale, deep, clamp(0.66 * g.x + 0.34 * (g.y - 0.5), 0.0, 1.0)); c *= mix(0.84, 1.14, broad); c *= 1.0 - 0.42 * g.z; gGrain = g.x * 0.5 + g.y * 0.5;
  gLit = clamp(lit[vFace] + whole, 0.0, 1.0); c *= 1.0 + 0.05 * gLit; gDisc = 0.0;
  if (seen[vFace] > 0.01) { float a = spin[vFace] * 1.5707963, n = num[vFace]; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * vSpot / (0.056 * seen[vFace]); if (max(abs(q.x), abs(q.y)) < 1.0) { vec2 t = textureLod(digits, vec2((n - 0.5 + q.x * 0.5) / 6.0, 0.5 + q.y * 0.5), 0.0).rg; gDisc = t.r; c = mix(c, vec3(0.76, 0.66, 0.46), t.r); c = mix(c, vec3(0.085, 0.030, 0.020), t.g); } }
  diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(rough + 0.16 * gGrain, 0.5, gDisc);')
      .replace('#include <normal_fragment_maps>', '{ float h = gGrain * 0.00022 * (1.0 - gDisc); vec3 a_ = dFdx(-vViewPosition), b_ = dFdy(-vViewPosition), r1 = cross(b_, normal), r2 = cross(normal, a_); float det = dot(a_, r1); vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); normal = normalize(abs(det) * normal - grad); }')
      .replace('#include <opaque_fragment>', `{ // What is lit gets a warm golden rim; its colour stays its own.
    vec3 q_ = abs(vOwn) / half_; float mid_ = round_ < 0.5 ? max(min(q_.x, q_.y), min(max(q_.x, q_.y), q_.z)) : round_ < 1.5 ? 0.0 : round_ < 2.5 ? min(length(q_.xz), q_.y) : min(1.0 - abs(vOwn.y + half_.y) / (2.0 * half_.y), 1.0) * step(0.5, 1.0 - float(vFace == 1)) + length(q_.xz) * float(vFace == 1);
    float away_ = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), rim_ = clamp(smoothstep(0.86, 0.99, mid_) + (round_ > 0.5 && vFace != 1 ? pow(away_, 3.2) : 0.0), 0.0, 1.0); outgoingLight = mix(outgoingLight, vec3(1.0, 0.44, 0.035), min(1.0, gLit * 1.7) * rim_ * 0.95); } { float cut_ = cut.y * ((cutTurn * vOwn).y - cut.x); ${CUT.glow} } outgoingLight = outgoingLight / (1.0 + max(vec3(0.0), outgoingLight - 0.62) * 0.55);\n#include <opaque_fragment>`); soften(s);
  }; m.customProgramCacheKey = () => 'thos-wood'; return m;
}

const nets = {}; const netOf = (kind) => (nets[kind] ??= { cube: () => block(...FORM.cube, 0.013), cuboid: () => block(...FORM.cuboid, 0.013), sphere: () => sphereNet(FORM.sphere), cylinder: () => cylinderNet(...FORM.cylinder), cone: () => coneNet(...FORM.cone) }[kind]());
export const letNetsGo = () => { for (const k of Object.keys(nets)) { nets[k].dispose(); delete nets[k]; } };
/** One block: a mesh whose middle is its own 0. */
export function thos(kind) { const m = solid(new THREE.Mesh(netOf(kind), woodStuff(kind))); m.name = `thos-${kind}`; m.userData.kind = kind; m.userData.u = m.material.userData.u; return m; }
/** The board of the table: a thick plank of light brown wood. */
export const thosBoard = (w, h, d) => solid(new THREE.Mesh(block(w, h, d, 0.012, 3), woodStuff('board')));
/** All lights and numbers of a block away. */
export function calm(m) { const { u } = m.userData; u.lit.value.fill(0); u.seen.value.fill(0); u.whole.value = 0; u.cut.value.set(0, 0, 0); }
void U; void smooth;
