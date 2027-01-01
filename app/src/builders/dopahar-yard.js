/**
 * The well yard itself: dusty ground with one dried-up hollow, a broken mud wall, a few flat stones, the
 * dry tap, the dry trough, the pot's flat stone, and behind it what is left of another wall (`ledge`). All that is solid is ONE mesh with one material
 * (`Heap`), which works out from what a part is made of (`KIND`) how it looks: where plaster
 * has fallen off the wall there are sun-dried bricks, on the tap's post an old coat of blue
 * lime flakes, dust lies on everything that looks up.
 *
 * Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { place } from './terrain.js';
import { Heap, SEAT, U, V, clamp01, mix, pipe, quiet, sheet, smooth, some, stone } from './dopahar-stuff.js';

export const KIND = { wall: 0, brick: 1, stone: 2, slab: 3, lime: 4, brass: 5, bark: 6, trough: 7, thatch: 8, dead: 9 };

const lump = (x, z) => 0.5 * Math.sin(x * 0.9 + 1.3) * Math.cos(z * 0.8 + 0.4) + 0.3 * Math.sin(x * 2.3 + z * 1.7) + 0.2 * Math.sin(x * 4.1 - z * 3.3 + 2);
/** How high the ground lies: nearly flat where they stand, rising a little against the wall. */
export function groundY(x, z) { const wall = Math.exp(-(((z + 1.36) / 0.2) ** 2)) * smooth((0.9 - x) / 0.5) * 0.05, far = clamp01((-z - 6) / 20); return lump(x, z) * mix(0.022, 0.16, far) + wall; }

/** What fades into the hot air with distance: put before the picture is toned. */
export const HAZE = `{ float far_ = length(vViewPosition), thick = 1.0 - exp(-max(0.0, far_ - 5.0) * 0.016); outgoingLight = mix(outgoingLight, air * (1.0 - 0.25 * hour), thick); }`;

/** The one place in the middle distance where water once stood: its floor has dried to broad plates. Middle, and half its width and depth. */
export const HOLLOW = [-3.2, -5.4, 2.0, 1.0];
/**
 * Dusty warm earth. Wind has drawn soft ripples in it, dust lies in patches, small grains catch the
 * light; no line runs over it anywhere, for a child (and a grown-up) sees thin lines as damage. Only in
 * the hollow lie the broad plates of dried mud, their edges soft and a little curled.
 */
export function ground() {
  const steps = [0.9, 0.2, -0.5, -1.1, -1.6, -2.1, -2.6, -3.1, -3.7, -4.4, -5.2, -6.2, -7.5, -9, -11, -14, -18, -24, -34, -60], wide = 34;
  const g = sheet(wide, steps.length - 1, (u, v) => { const z = steps[Math.round(v * (steps.length - 1))], half = 3.4 + (0.9 - z) * 1.5, x = 0.9 + (u - 0.5) * 2 * half; return [x, groundY(x, z), z]; });
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { spots: U.spots, air: U.air, hour: U.hour });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSet;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSet = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSet; uniform sampler2D spots; uniform vec3 air; uniform float hour; float bump_;
vec3 hex(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }
vec2 of(vec2 c) { return fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453); }`)
      .replace('#include <map_fragment>', `vec2 q = vSet.xz; float big = texture2D(spots, q * 0.075).r, mid = texture2D(spots, q * 0.31 + 0.3).g, small = texture2D(spots, q * 1.1 + 0.6).g, grain = texture2D(spots, q * 5.3).b; float near_ = 1.0 - smoothstep(2.5, 9.0, -vSet.z);
// Ripples of the wind: long soft waves that bend and die away.
vec2 bent = q + 0.55 * (texture2D(spots, q * 0.13).rg - 0.5); float wave_ = sin((bent.y * 1.0 + bent.x * 0.33) * 30.0 + 5.0 * mid), there = smoothstep(0.42, 0.66, texture2D(spots, q * 0.17 + 0.71).r) * near_;
float dust = smoothstep(0.40, 0.70, big * 0.6 + mid * 0.5); vec3 earth = mix(hex(190.0, 134.0, 84.0), hex(222.0, 174.0, 120.0), dust); earth *= 0.86 + 0.20 * small + 0.14 * (grain - 0.4) * near_; earth *= 1.0 + 0.055 * wave_ * there; earth = mix(earth, hex(168.0, 112.0, 68.0), 0.35 * smoothstep(0.60, 0.80, texture2D(spots, q * 0.23 + 0.1).g)); bump_ = (0.0055 * wave_ * there + 0.012 * small + 0.0035 * grain) * near_;
// The dried-up hollow.
vec2 in2 = (q - vec2(${HOLLOW[0].toFixed(2)}, ${HOLLOW[1].toFixed(2)})) / vec2(${HOLLOW[2].toFixed(2)}, ${HOLLOW[3].toFixed(2)}); float inside = smoothstep(1.12, 0.62, length(in2) + 0.5 * (mid - 0.5));
if (inside > 0.001) { vec2 p = q * vec2(1.25, 1.6) + 0.5 * (vec2(small, mid) - 0.5), cell = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; vec2 own = vec2(0.0); for (int i = -1; i <= 1; i += 1) for (int j = -1; j <= 1; j += 1) { vec2 c = vec2(float(i), float(j)), o = of(cell + c); float d = length(c + 0.15 + 0.7 * o - f); if (d < d1) { d2 = d1; d1 = d; own = o; } else if (d < d2) d2 = d; }
  float edge = d2 - d1, plate = smoothstep(0.0, 0.34, edge), curl = smoothstep(0.16, 0.34, edge) * smoothstep(0.6, 0.34, edge); vec3 silt = mix(hex(214.0, 176.0, 128.0), hex(232.0, 202.0, 158.0), own.x) * (0.88 + 0.2 * small); silt *= 1.0 + 0.10 * curl; silt = mix(hex(182.0, 132.0, 86.0), silt, plate); earth = mix(earth, silt, inside * 0.92); bump_ += inside * (0.022 * plate + 0.010 * curl); }
// Fields: old stubble in rows, some still a little green.
float field = smoothstep(9.0, 14.0, -vSet.z), plot = floor(vSet.x * 0.09 + 0.02 * vSet.z) + floor(-vSet.z * 0.07) * 3.0, tone = fract(sin(plot * 12.9) * 43.7), row = 0.5 + 0.5 * sin((vSet.x + vSet.z * 0.4 * tone) * 9.0); earth = mix(earth, mix(vec3(0.40, 0.27, 0.12), vec3(0.22, 0.23, 0.085), smoothstep(0.5, 0.95, tone)) * (0.8 + 0.25 * row * (1.0 - smoothstep(14.0, 26.0, -vSet.z)) + 0.2 * mid), field);
diffuseColor.rgb = earth * 0.74;`)
      .replace('#include <normal_fragment_maps>', `{ float soft_ = 1.0 / (1.0 + 90.0 * max(0.0, length(fwidth(vSet)) - 0.006)); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1), hx = dFdx(bump_), hy = dFdy(bump_); vec3 grad = sign(det) * (hx * r1 + hy * r2) * soft_; normal = normalize(abs(det) * normal - grad); }`)
      .replace('#include <opaque_fragment>', `${HAZE}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'dopahar-ground'; return { mesh: quiet(new THREE.Mesh(g, m), true), remove() {} };
}

/** How high the wall still stands at `x`. It is lower where the rain has washed it, and ends in steps of brick. */
export const wallTop = (x) => { const whole = 0.555 + 0.012 * Math.sin(x * 3.1 + 1) + 0.09 * smooth((-1.25 - x) / 0.7) + 0.03 * Math.sin(x * 1.3) * smooth((-0.7 - x) / 0.4), end = x < 0.36 ? whole : x < 0.5 ? 0.39 : x < 0.66 ? 0.27 : x < 0.8 ? 0.14 : 0; return end; };
const WALL = { from: -4.6, to: 0.36, z: -1.5, half: 0.15 };

function wall(heap) {
  const len = WALL.to - WALL.from, rows = [[0, 0.02], [0.2, 0], [0.42, 0], [0.62, 0], [0.8, 0.002], [0.93, 0.012], [1, 0.045], [1.018, 0.1], [1.02, 0.15], [1.018, 0.2], [1, 0.255], [0.93, 0.288], [0.6, 0.3], [0, 0.3]], n = rows.length - 1;
  heap.add(sheet(62, n, (u, v) => { const x = WALL.from + len * u, [h, d] = rows[Math.round(v * n)], top = wallTop(x), worn = 0.012 * Math.sin(x * 5.3 + h * 3) + 0.008 * Math.sin(x * 13 + h * 9) + 0.02 * Math.sin(x * 2.1 + 0.7), end = smooth((x - 0.2) / 0.16) * 0.05; return [x + (h > 0.5 ? -end * h : 0), h * top + (h > 0.9 ? 0.008 * Math.sin(x * 17) : 0) - 0.02 * (h === 0 ? 1 : 0), WALL.z + WALL.half - d + (d < 0.15 ? worn : -worn) + (h < 0.3 ? 0.03 * (1 - h / 0.3) * (d < 0.15 ? 1 : -1) : 0)]; }), KIND.wall);
  // Where it is broken the bricks lie bare, step by step; some have fallen.
  const brick = (x, y, z, ry, k, rx = 0, rz = 0) => { const g = new THREE.BoxGeometry(0.2, 0.078, 0.128, 3, 1, 2), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const e = some(k * 31 + Math.round(p.getX(i) * 90) + Math.round(p.getY(i) * 70) * 5 + Math.round(p.getZ(i) * 60) * 11, 3) - 0.5; p.setXYZ(i, p.getX(i) + e * 0.014, p.getY(i) + e * 0.01, p.getZ(i) + e * 0.014); } g.computeVertexNormals(); heap.add(g, KIND.brick, { m: place(x, y, z, { ry, rx, rz }), seed: some(k, 8) }); };
  let k = 0; for (let row = 0; row < 7; row += 1) for (let i = 0; i < 5; i += 1) for (const b of [0, 1]) { const x = 0.24 + i * 0.205 - (row % 2) * 0.1, y = 0.04 + row * 0.081; k += 1; if (y + 0.03 > wallTop(x + 0.05) + (x < 0.36 ? -0.02 : 0.02) || x + 0.1 < 0.26) continue; brick(x + 0.02 * (some(k, 1) - 0.5), y, WALL.z + 0.067 - b * 0.138, 0.06 * (some(k, 2) - 0.5), k); }
  for (const [x, z, ry, rx, rz, y] of [[1.0, -1.2, 0.7, 0, 0.1, 0.04], [0.92, -1.68, -0.4, 0.2, 0, 0.045], [0.78, -1.16, 1.5, 0, -0.22, 0.055], [-0.62, -1.17, 0.35, 0, 0.06, 0.055], [1.2, -1.95, 0.2, 0, 0, 0.035]]) { k += 1; brick(x, y + groundY(x, z), z, ry, k, rx, rz); }
}

/** What is left of the well house: a low broad wall behind the pot, on its right. Its top is worn flat; there he walks to and fro, there lie the pebbles. */
function ledge(heap) {
  const [, top, z] = SEAT.ledge, from = 2.79, to = 4.62, half = 0.25, rows = [[0, 1.04], [0.3, 1.01], [0.62, 1], [0.86, 1], [0.95, 0.97], [0.99, 0.88], [1, 0.72], [1.004, 0], [1, -0.72], [0.99, -0.88], [0.95, -0.97], [0.6, -1], [0, -1.04]], n = rows.length - 1, m = 26;
  heap.add(sheet(m, n, (u, v) => { const [h, d] = rows[Math.round(v * n)], i = Math.round(u * m), end = i === 0 || i === m ? 0 : i === 1 || i === m - 1 ? 0.93 : 1, k = clamp01((i - 1) / (m - 2)), fall = 0.2 * smooth((k - 0.86) / 0.14), x = mix(from, to, k) + (end < 1 ? 0 : 0.012 * Math.sin(h * 9 + k * 40)), y = mix(top * 0.45, h * (top - fall) + (h > 0.9 ? 0.005 * Math.sin(x * 9) : 0), end), w = 0.014 * Math.sin(x * 4.7 + h * 3) + 0.009 * Math.sin(x * 11 + h * 8); return [x, y, z + (d * half + (Math.abs(d) > 0.8 ? Math.sign(d) * w : 0)) * end]; }), KIND.wall);
}

function tap(heap) {
  const [x, y, z] = SEAT.tap, h = y - 0.03; heap.add(new THREE.BoxGeometry(0.22, h, 0.2, 2, 6, 2), KIND.lime, { m: place(x, h / 2, z), seed: 0.3 }); heap.add(new THREE.BoxGeometry(0.29, 0.05, 0.27, 2, 1, 2), KIND.lime, { m: place(x, y - 0.025, z), seed: 0.6 }); heap.add(new THREE.BoxGeometry(0.42, 0.1, 0.4, 2, 1, 2), KIND.lime, { m: place(x, 0.04, z), seed: 0.8 });
  // The basin stone below, and the tap: pipe, body, cross handle, spout.
  heap.add(stone(11, 0.2, { sx: 1.35, sy: 0.35, sz: 0.95, detail: 4 }), KIND.slab, { m: place(x - 0.02, 0.05, z + 0.37), seed: 0.4 });
  const o = [x, 0.74, z + 0.1], q = (dx, dy, dz, r) => [o[0] + dx, o[1] + dy, o[2] + dz, r]; heap.add(pipe([q(0, 0, -0.02, 0.034), q(0, 0, 0.012, 0.034), q(0, 0, 0.014, 0.019), q(0, 0, 0.06, 0.019), q(0, 0, 0.062, 0.027), q(0, 0, 0.115, 0.03), q(0, 0, 0.12, 0.021), q(0, -0.004, 0.15, 0.02), q(0, -0.024, 0.178, 0.019), q(0, -0.06, 0.188, 0.018), q(0, -0.085, 0.188, 0.019), q(0, -0.1, 0.188, 0.022), q(0, -0.104, 0.188, 0.012)], 12, true), KIND.brass);
  heap.add(pipe([q(0, 0.02, 0.09, 0.016), q(0, 0.055, 0.09, 0.013), q(0, 0.056, 0.09, 0.019), q(0, 0.072, 0.09, 0.016)], 10, true), KIND.brass); for (const a of [0.5, 0.5 + Math.PI / 2]) heap.add(pipe([q(-0.05 * Math.cos(a), 0.066, 0.09 - 0.05 * Math.sin(a), 0.009), q(0, 0.066, 0.09, 0.008), q(0.05 * Math.cos(a), 0.066, 0.09 + 0.05 * Math.sin(a), 0.009)], 7, true), KIND.brass);
}
/** Where the water of the tap comes out. */
export const SPOUT = [SEAT.tap[0], 0.635, SEAT.tap[2] + 0.288];

function trough(heap) {
  const [cx, h, cz] = SEAT.trough, W = 0.52, D = 0.235, t = 0.075, rows = [[1, 0, 0], [1, 0.8, 0], [1, 0.97, 0], [1, 1, 0.014], [1, 1.005, 0.035], [1, 1, 0.06], [1, 0.96, 0.075], [1, 0.42, 0.095], [1, 0.33, 0.13], [0, 0.32, 0]], n = rows.length - 1, m = 44;
  heap.add(sheet(n, m, (u, v) => { const [edge, y, inn] = rows[Math.round(u * n)], a = v * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.9 / (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** 0.02, wob = 0.006 * Math.sin(a * 5 + y * 4), w = edge ? W - inn + wob : 0, d = edge ? D - inn * (t / 0.075) * 0.9 + wob : 0; return [cx + Math.max(-1, Math.min(1, c * k)) * w, y * h + (y > 0.9 ? 0.006 * Math.sin(a * 7) : 0), cz + Math.max(-1, Math.min(1, s * k)) * d]; }, false), KIND.trough);
}

/** All that is solid. `more(heap)`: what others want to put in the same mesh (the trees' trunks). */
export function solids(more) {
  const heap = new Heap(); wall(heap); ledge(heap); tap(heap); trough(heap);
  const [sx, sy, sz] = SEAT.stone;
  // Knee-high, where he stands before the child: flat stones, one on the other, one leaning on them; one looks over them to tap, trough and pot.
  heap.add(stone(3, 0.52, { detail: 5, rough: 0.17, sx: 1, sy: 0.4, sz: 0.68, flat: 0.105 }), KIND.stone, { m: place(sx + 0.07, 0.05, sz + 0.02, { ry: 0.3 }), seed: 0.2 }); heap.add(stone(15, 0.36, { detail: 5, rough: 0.19, sx: 1.12, sy: 0.4, sz: 0.74, flat: 0.055 }), KIND.stone, { m: place(sx - 0.06, sy - 0.055, sz - 0.05, { ry: -0.5, rz: 0.03 }), seed: 0.75 }); heap.add(stone(31, 0.25, { detail: 4, rough: 0.2, sx: 1.1, sy: 0.34, sz: 0.8, flat: 0.045 }), KIND.stone, { m: place(sx - 0.52, 0.09, sz + 0.1, { ry: 0.8, rz: 0.42 }), seed: 0.45 });
  for (const [x, z, r, k] of [[1.99, -1.3, 0.1, 6], [1.9, -1.14, 0.055, 7], [4.75, -2.2, 0.16, 8], [4.6, -1.95, 0.08, 9], [-1.5, -1.12, 0.07, 10], [2.1, -3.4, 0.14, 12], [0.2, -2.5, 0.09, 13]]) heap.add(stone(k, r, { detail: r > 0.09 ? 3 : 2, sy: 0.7 }), KIND.stone, { m: place(x, groundY(x, z) + r * 0.22, z, { ry: k }), seed: some(k, 2) });
  // Small stones that lie about, more of them near by.
  for (let i = 0; i < 34; i += 1) { const x = mix(-2.3, 4.2, some(i, 1)), z = -0.75 - 3.4 * some(i, 2) ** 1.4, r = 0.012 + 0.026 * some(i, 3) ** 2; if (x < 0.9 && z < -1.28 && z > -1.75) continue; heap.add(stone(20 + i, r, { detail: 1, sy: 0.62 }), KIND.stone, { m: place(x, groundY(x, z) + r * 0.2, z, { ry: i }), seed: some(i, 4) }); }
  const [px, py, pz] = SEAT.pot; heap.add(sheet(6, 40, (u, v) => { const r = Math.round(u * 6), [k, y] = [[1.03, -0.06], [1.035, 0.55], [1.02, 0.86], [0.985, 0.98], [0.94, 1], [0.55, 1.01], [0, 1.015]][r], a = v * Math.PI * 2, edge = 1 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2) + 0.016 * Math.sin(a * 11) + 0.01 * Math.sin(a * 17 + y * 9); return [px + 0.02 + Math.cos(a) * 0.82 * k * edge, y * py, pz + 0.04 - Math.sin(a) * 0.56 * k * edge]; }), KIND.slab, { seed: 0.7 });
  more?.(heap); const material = solid(); return { mesh: heap.mesh(material), material, triangles: heap.triangles, low: heap.low };
}

/** The one material of all that is solid. */
export function solid() {
  const rock = groundMap('panghat_stone.webp', 1, THREE.SRGBColorSpace), m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.BackSide }); m.userData.rock = rock;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { rock: { value: rock }, spots: U.spots, air: U.air, hour: U.hour });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 own; varying vec4 vOwn; varying vec3 vSet; varying vec3 vOut;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vSet = position; vOut = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vOwn; varying vec3 vSet; varying vec3 vOut; uniform sampler2D rock; uniform sampler2D spots; uniform vec3 air; uniform float hour; float rough_; float metal_; float bump_;
vec4 three(sampler2D t, vec3 p, vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(t, p.zy) * w.x + texture2D(t, p.xz) * w.y + texture2D(t, p.xy) * w.z; }
vec3 hex(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`)
      .replace('#include <color_fragment>', `int kind = int(vOwn.x + 0.5); vec3 n_ = normalize(vOut), q = vSet; float seed = vOwn.y; vec4 big = three(spots, q * 0.33 + seed, n_), mid = three(spots, q * 1.25 + 0.3 + seed, n_), fine = three(spots, q * 5.2, n_); float up = smoothstep(0.45, 0.95, n_.y); rough_ = 0.92; metal_ = 0.0; bump_ = 0.0; vec3 c = vec3(0.5);
if (kind == 0 || kind == 1) {
  // Mud plaster with straw in it, over sun-dried bricks.
  float face = kind == 1 ? 1.0 : 0.0, shed = big.r * 0.75 + mid.g * 0.45 - 0.30 * smoothstep(0.25, 0.02, q.y) * 0.4 + 0.16 * smoothstep(-0.5, 0.3, q.x), bare = kind == 1 ? 1.0 : smoothstep(0.70, 0.735, shed) * (1.0 - up);
  vec2 b = vec2(q.x / 0.205, q.y / 0.081); float row = floor(b.y); b.x += 0.5 * mod(row, 2.0); vec2 f = fract(b), e = min(f, 1.0 - f) * vec2(0.205, 0.081); float mortar = kind == 1 ? 0.0 : 1.0 - smoothstep(0.004, 0.012, min(e.x, e.y)), own = kind == 1 ? seed : fract(sin(floor(b.x) * 12.7 + row * 41.3) * 4375.5);
  vec3 brick = mix(hex(178.0, 108.0, 62.0), hex(204.0, 140.0, 86.0), own) * (0.78 + 0.4 * fine.g); brick = mix(brick, hex(196.0, 158.0, 112.0), mortar * 0.8);
  float straw = smoothstep(0.80, 0.93, texture2D(spots, vec2(q.x * 3.0 + q.y * 1.4, q.y * 21.0)).b); vec3 mud = hex(212.0, 163.0, 106.0) * (0.72 + 0.32 * mid.r + 0.22 * fine.b) ; mud = mix(mud, hex(234.0, 200.0, 140.0), straw * 0.5); float run = texture2D(spots, vec2(q.x * 1.6, q.y * 0.18)).g; mud *= 1.0 - 0.32 * smoothstep(0.5, 0.8, run) * smoothstep(0.1, 0.5, q.y);
  float rim = smoothstep(0.64, 0.70, shed) * (1.0 - bare); mud *= 1.0 - 0.18 * rim; c = mix(mud, brick, bare); c = mix(c, hex(224.0, 184.0, 128.0), 0.55 * smoothstep(0.16, 0.0, q.y) * (0.5 + mid.g)); bump_ = (1.0 - bare) * 0.011 + 0.0035 * mid.g + 0.0018 * fine.b - bare * mortar * 0.005 + bare * own * 0.003;
} else if (kind == 2 || kind == 3) {
  vec3 r = three(rock, q * (kind == 3 ? 0.8 : 1.15) + seed, n_).rgb; float l = dot(r, vec3(0.333)); c = mix(vec3(l), r, 0.4) * mix(vec3(2.1, 1.66, 1.2), vec3(1.8, 1.5, 1.2), seed) * (0.72 + 0.5 * big.r); c = mix(c, hex(205.0, 196.0, 160.0), 0.5 * smoothstep(0.66, 0.78, mid.r * 0.7 + fine.g * 0.35)); c = mix(c, hex(222.0, 178.0, 120.0), up * smoothstep(0.35, 0.7, mid.g) * 0.55); c = mix(c, hex(206.0, 158.0, 104.0), 0.6 * smoothstep(0.12, 0.0, q.y)); bump_ = l * 0.045 + mid.g * 0.012 + fine.b * 0.003; if (kind == 3) { c = mix(c, hex(206.0, 172.0, 132.0) * (0.72 + 0.4 * mid.r + 0.2 * fine.g), 0.72); bump_ *= 0.4; }
} else if (kind == 4) {
  // Old blue lime over cement.
  float gone = smoothstep(0.5, 0.56, big.g * 0.35 + mid.r * 0.5 + fine.g * 0.24 + 0.16 * smoothstep(0.3, 0.0, q.y) - 0.04), edge = max(abs(vOwn.z - 0.5), abs(vOwn.w - 0.5)) * 2.0; vec3 lime = mix(hex(96.0, 160.0, 178.0), hex(142.0, 190.0, 196.0), mid.g) * (0.86 + 0.24 * fine.r), bare = hex(196.0, 176.0, 146.0) * (0.72 + 0.4 * fine.g); c = mix(lime, bare, max(gone, up * 0.45)); c = mix(c, hex(212.0, 166.0, 112.0), 0.7 * smoothstep(0.22, 0.0, q.y)); float drip = smoothstep(0.05, 0.0, abs(q.x - ${SEAT.tap[0].toFixed(2)})) * step(q.y, 0.62) * step(${(SEAT.tap[2] + 0.09).toFixed(2)}, q.z); c *= 1.0 - 0.28 * drip; bump_ = (1.0 - gone) * 0.003 + fine.b * 0.0015;
} else if (kind == 5) { c = mix(hex(226.0, 172.0, 88.0), hex(120.0, 84.0, 46.0), smoothstep(0.45, 0.8, mid.g)); c = mix(c, hex(92.0, 140.0, 120.0), 0.6 * smoothstep(0.7, 0.85, fine.g)); rough_ = 0.3 + 0.3 * mid.g; metal_ = 0.85; bump_ = fine.b * 0.0008;
} else if (kind == 6 || kind == 9) { float run = texture2D(spots, vec2(vOwn.w * 1.7 + seed, q.y * 0.42 + seed)).g, crackle = texture2D(spots, vec2(vOwn.w * 5.0, q.y * 1.4)).b; c = mix(hex(86.0, 66.0, 50.0), hex(164.0, 138.0, 110.0), run * 0.7 + crackle * 0.35) * (kind == 9 ? 0.72 : 0.95); bump_ = run * 0.02 + crackle * 0.012;
} else if (kind == 7) { float inside = step(0.62, vOwn.z); vec3 r = three(rock, q * 1.3 + 0.4, n_).rgb; float l = dot(r, vec3(0.333)); c = vec3(l) * vec3(2.3, 2.05, 1.75) * (0.75 + 0.45 * mid.r); float line = smoothstep(0.028, 0.0, abs(q.y - 0.30 - 0.02 * (mid.g - 0.5))) * inside; c = mix(c, hex(226.0, 220.0, 200.0), 0.75 * line); c = mix(c, hex(214.0, 168.0, 112.0), max(0.92 * inside * smoothstep(0.21, 0.15, q.y), 0.55 * smoothstep(0.14, 0.0, q.y))); c *= mix(1.0, 0.62, inside * smoothstep(0.42, 0.16, q.y)); bump_ = l * 0.03 + fine.b * 0.002;
} else { float run = sin(vOwn.w * 160.0 + 6.0 * mid.g) * 0.5 + 0.5; c = mix(hex(142.0, 108.0, 66.0), hex(206.0, 170.0, 110.0), run * 0.6 + mid.g * 0.4); }
// Dark where a thing stands on the ground.
c *= mix(0.55, 1.0, smoothstep(-0.01, 0.09, q.y)); diffuseColor.rgb = c * (kind == 5 ? 1.0 : kind == 4 ? 0.72 : 0.6);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rough_;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metal_;')
      .replace('#include <normal_fragment_maps>', `{ bump_ /= 1.0 + 160.0 * max(0.0, length(fwidth(vSet)) - 0.004); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1), hx = dFdx(bump_), hy = dFdy(bump_); vec3 grad = sign(det) * (hx * r1 + hy * r2); normal = normalize(abs(det) * normal - grad * 0.9); }`)
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0
if (kind == 6) outgoingLight -= reflectedLight.directSpecular + reflectedLight.directDiffuse * (1.0 - smoothstep(0.35, 0.95, dot(normalize(vNormal), directionalLights[0].direction))); // where the sun only grazes the bark its shadow would be drawn as stitches
#endif
${HAZE}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'dopahar-solid'; return m;
}
export { V };
