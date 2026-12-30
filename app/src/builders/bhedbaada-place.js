/**
 * The sheep yard of a small farm in an Indian village (Baa Baa Black Sheep):
 * trodden earth with worn grass and straw; at the back the sheep's own house of
 * mud with a roof of clay tiles, a warm dark inside and a door of old boards; on
 * the left the family's veranda; on the right the gate in a low mud wall, and
 * beyond it the lane, a sandy path between low walls that winds up to a small
 * white house with a blue door. Fields, mango trees and hills behind, a wide sky.
 *
 * GROUND. One sheet. What it is made of at each spot (trodden earth, sand of the lane,
 * grass) is worked out from the place itself, out of photographs read at two sizes,
 * so no tile is seen to repeat. `rise` is how high the land lies: the yard is flat, the lane climbs.
 *
 * MUD. Walls of clay and chopped straw, smoothed by hand, redder at the foot
 * where they are washed with red earth every year. Their lean comes from numbers of our own (`handSheet`).
 *
 * HOUR. Mist in the morning, a clear day, a golden evening (`HOURS`): `show` is given how far
 * the day has gone, 0 to 2, and turns sky, sun, haze and hills together, slowly.
 */
import { as, finished as made, picture, softBox, softDot, softShadow, sprites, turned } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { place, rod } from './terrain.js';
import { shadowOf, thin } from './bhedbaada-light.js';
import { grove } from './manghar-trees.js';
import { dome, forgetNoise, hills, lumps } from './manghar-sky.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };
const quiet = (mesh, takes = false) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** A plain board: from five metres on nobody sees a rounded edge. */
const board = (w, h, d) => new THREE.BoxGeometry(w, h, d);

/** How high the yard's floor is. */
export const F = 0.3;
/** The shed: the middle of its door, half its width, its front wall, how high the wall is; the gate's middle; the house down the lane. */
export const SHED = { x: 0.05, half: 1.75, from: -1.55, to: 1.35, z: -6.5, back: -9.0, wall: 1.62, door: 0.62, tall: 1.38 }, GATE = { x: 3.9, z: -5.7, half: 0.78 }, HOME = { x: 8.0, z: -13.2 };
/** The middle of the lane at depth z. */
export const laneX = (z) => { const k = Math.max(0, -z - 5.4); return 3.9 + 0.6 * k + 0.42 * Math.sin(k * 0.62); };
/** How high the land is. */
const low = lumps(5, 9), hump = (x, z) => low(x / 40 + 0.5, z / 40 + 0.5);
const level = (x, z) => 1 - smooth((2.5 - Math.abs(x + 0.1)) / 0.5) * smooth((z + 10.2) / 1.0);
export const rise = (x, z) => F + 2.05 * smooth((-z - 6.4) / 10.5) * level(x, z) + level(x, z) * smooth((-z - 7.5) / 4) * (0.5 * (hump(x, z) - 0.5) * smooth((Math.abs(x - laneX(z)) - 0.9) / 2));

/** Plaster smoothed by hand, as numbers: how it leans (red, green), where it is stained (blue), bits of straw in it (alpha). */
function handSheet(N = 512) {
  const h = new Float32Array(N * N), stain = new Float32Array(N * N), straw = new Float32Array(N * N), n1 = lumps(4, 5), n2 = lumps(9, 14), n3 = lumps(22, 46), n4 = lumps(34, 118), hand = lumps(62, 10);
  for (let i = 0; i < 1500; i += 1) { const x0 = some(i, 1) * N, y0 = some(i, 2) * N, a = some(i, 3) * TAU, l = 4 + 9 * some(i, 4), s = some(i, 5) > 0.35 ? 1 : -0.7; for (let k = 0; k < l; k += 0.5) { const x = Math.round(x0 + Math.cos(a) * k + N) % N, y = Math.round(y0 + Math.sin(a) * k + N) % N; straw[y * N + x] = s; } }
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const u = i / N, v = j / N, k = j * N + i; h[k] = 0.85 * n1(u, v) + 0.32 * n2(u, v) + 0.13 * n3(u, v) + 0.06 * n4(u, v) + 0.16 * hand(u, (v * 4) % 1) + 0.1 * hand((u * 3) % 1, v) + 0.02 * straw[k]; stain[k] = clamp01(0.5 * n1(v, u) + 0.35 * n2(v, u) + 0.25 * n3(u, v)); }
  const data = new Uint8Array(N * N * 4), at = (i, j) => h[((j + N) % N) * N + ((i + N) % N)];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const x = (at(i - 1, j) - at(i + 1, j)) * 11, y = (at(i, j - 1) - at(i, j + 1)) * 11, s = 1 / Math.hypot(x, y, 1), k = j * N + i; data[k * 4] = 255 * (x * s * 0.5 + 0.5); data[k * 4 + 1] = 255 * (y * s * 0.5 + 0.5); data[k * 4 + 2] = 255 * stain[k]; data[k * 4 + 3] = 255 * clamp01(0.5 + 0.5 * straw[k]); }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}
const LEAN = (at, one, two, much) => `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(${at}), s1 = dFdy(${at}); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y;
  float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big); vec2 lean = (${one}.rg * 2.0 - 1.0) * ${much[0]} + (${two}.gr * 2.0 - 1.0) * ${much[1]}; normal = normalize(normal + (T * k * lean.x + B * k * lean.y) * faceDirection); }`;
const DULL = '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.05; reflectedLight.indirectSpecular *= 0.05;';

/** Mud plaster. A corner carries its colour, and its place on the wall in metres. */
function mudStuff(hand) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), roughness: 1, metalness: 0, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.hand = { value: hand };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hand;').replace('#include <map_fragment>', `vec2 at = vMapUv; vec4 one = texture2D(hand, at * 0.43), two = texture2D(hand, at.yx * 1.03 + 0.37);
  vec3 lime = texture2D(map, at * 0.5).rgb * 1.25; float dirt = smoothstep(0.35, 0.85, one.b * 0.7 + two.b * 0.36);
  diffuseColor.rgb *= lime * mix(vec3(1.1, 1.08, 1.04), vec3(0.72, 0.68, 0.64), dirt) * (0.86 + 0.28 * texture2D(hand, at * 1.7).a);`)
      .replace('#include <normal_fragment_maps>', LEAN('at', 'one', 'two', ['0.55', '0.32'])).replace('#include <lights_fragment_end>', DULL);
  };
  m.customProgramCacheKey = () => 'bhedbaada-mud'; return m;
}

/** A pile of corners that becomes one mesh. */
class Pile {
  constructor() { this.at = []; this.uv = []; this.paint = []; this.index = []; this.c = new THREE.Color(); }
  get n() { return this.at.length / 3; }
  corner(v, u, w, color, dark = 1) { this.c.set(color); this.at.push(v.x, v.y, v.z); this.uv.push(u, w); this.paint.push(this.c.r * dark, this.c.g * dark, this.c.b * dark); }
  /** Four corners round; `dark` for the two low ones. */
  quad(p, color, dark = 0.7, tile = 1.6) { const b = this.n, w = p[0].distanceTo(p[1]), h = p[1].distanceTo(p[2]), o = p[0].x + p[0].z; p.forEach((v, i) => this.corner(v, (o + (i === 0 || i === 3 ? 0 : w)) / tile, (i < 2 ? 0 : h) / tile, color, i < 2 ? dark : 1)); this.index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  /** A wall of mud, `high` metres, along these points: thick, its top round, no line of it straight; its foot washed red. `ground` how high it stands at a place. */
  wall(points, high, { thick = 0.13, color = '#c49a6c', foot = '#8d4a30', band = 0.2, ground = () => F, seed = 1, step = 0.42 } = {}) {
    const across = [[1, -0.05], [1, band], [0.98, band + 0.01], [0.96, high * 0.72]]; for (let i = 0; i <= 7; i += 1) { const a = (i / 7) * Math.PI; across.push([0.98 * Math.cos(a), high - 0.09 + 0.09 * Math.sin(a) ** 0.8]); } across.push([-1, high * 0.6], [-1, -0.05]);
    const wave = lumps(90 + seed, 24, 3), small = lumps(40 + seed, 90, 4), curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => V(x, 0, z)), false, 'catmullrom', 0.1), L = curve.getLength(), N = Math.max(2, Math.round(L / step)), first = this.n, W = across.length;
    for (let i = 0; i <= N; i += 1) { const k = i / N, p = curve.getPointAt(k), t = curve.getTangentAt(k), u = (seed * 3 + k * L) / 22, y0 = ground(p.x, p.z); let round = 0; across.forEach(([o, y], j) => { const up = smooth((y - high * 0.4) / (high * 0.4)), off = o * thick * (1 + 0.16 * (wave(u, 0.2) - 0.5) + 0.08 * (small(u, 0.3) - 0.5)), h = y - up * (0.07 * wave(u, 0.7) + 0.03 * small(u, 0.8)); if (j) round += Math.hypot((o - across[j - 1][0]) * thick, y - across[j - 1][1]); this.corner(V(p.x - t.z * off, y0 + h, p.z + t.x * off), (k * L + seed) / 1.6, round / 1.6, y <= band ? foot : color, mix(0.6, 1, smooth((y + 0.05) / 0.35)) * (j < 2 || o > -0.99 ? 1 : 0.75)); }); }
    for (let i = 0; i < N; i += 1) for (let j = 0; j < W - 1; j += 1) { const a = first + i * W + j, b = a + W; this.index.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  mesh(stuff, takes = true) { const g = new THREE.BufferGeometry(); for (const [k, list, n] of [['position', this.at, 3], ['uv', this.uv, 2], ['color', this.paint, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, n)); g.setIndex(this.index); g.computeVertexNormals(); return quiet(new THREE.Mesh(g, stuff), takes); }
}

/**
 * A slope of half-round clay tiles, row over row. `P(x, y, z)` puts a place of the house in the room, `wide` is half the
 * roof, `down` and `up` are [y, z] of its two edges. Each tile has its own tone; a few have slipped or lie askew.
 */
function tiles(to, P, wide, down, up, { across, rows, steps, tones = ['#a8573a', '#9a4a32', '#b56a48', '#85402d', '#a45f45'] }) {
  const cols = Math.round((2 * wide) / across), n = cols * steps + 1, dy = up[0] - down[0], dz = up[1] - down[1], l = Math.hypot(dy, dz), s = Math.sign(-dz) || 1, ny = Math.abs(dz) / l, nz = (dy / l) * s, first = to.n;
  for (let r = 0; r < rows; r += 1) for (const e of [0, 1]) for (let i = 0; i < n; i += 1) {
    const u = i / steps, col = Math.min(cols - 1, Math.floor(u)), f = u - col, own = some(col + 3, r + wide), slip = own > 0.94 ? 0.3 : own < 0.05 ? -0.2 : 0, k = (r + e * 1.15 - slip * (1 - e)) / rows, h = across * 0.36 * Math.abs(Math.sin(Math.PI * f)) + (e ? 0 : 0.035) + (own > 0.86 ? 0.014 : 0);
    to.corner(P(-wide + (2 * wide * u) / cols, down[0] + dy * k + ny * h, down[1] + dz * k + nz * h), u * 0.2, k * l, tones[Math.floor(some(col, r) * 5)], (0.72 + 0.38 * own) * (e ? 0.55 : 1) * mix(0.45, 1, Math.sin(Math.PI * clamp01(f)) ** 0.6));
  }
  for (let r = 0; r < rows * 2 - 1; r += 1) for (let i = 0; i < n - 1; i += 1) { const a = first + r * n + i, b = a + n; to.index.push(a, a + 1, b, b, a + 1, b + 1); }
}

/* -------------------------------------------------------------- the ground -- */

function ground(hand) {
  const xs = [], zs = []; for (let i = 0; i <= 28; i += 1) { const s = (i / 28) * 2 - 1; xs.push(1 + s * 9 + 19 * s ** 5); } for (let j = 0; j <= 27; j += 1) { const k = j / 27; zs.push(2.5 - 20 * k - 16 * k ** 3); } zs.unshift(24, 12, 6);
  const at = [], paint = [], index = [], C = xs.length;
  for (const z of zs) for (const x of xs) { at.push(x, rise(x, z), z); const shed = z < SHED.z + 0.6 && z > SHED.z - 0.4 && x > SHED.from - 0.3 && x < SHED.to + 0.3 ? 0.72 : 1; paint.push(shed, shed, shed); }
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < C - 1; i += 1) { const a = j * C + i, b = a + C; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(at.filter((_, i) => i % 3 !== 1), 2)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace), roughness: 1, metalness: 0 }), u = { hand: { value: hand }, sand: { value: groundMap('sand_color.jpg', 1, THREE.SRGBColorSpace) }, grass: { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) }, sandLean: { value: groundMap('sand_normal.jpg', 1) }, earthLean: { value: groundMap('earth_normal.jpg', 1) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D hand; uniform sampler2D sand; uniform sampler2D grass; uniform sampler2D sandLean; uniform sampler2D earthLean; float gBare = 0.0;')
      .replace('#include <map_fragment>', `vec2 p = vMapUv; vec4 wide = texture2D(hand, p * 0.045), mid = texture2D(hand, p.yx * 0.17 + 0.4); float k = max(0.0, -p.y - 5.4), lx = 3.9 + 0.6 * k + 0.42 * sin(k * 0.62);
  vec3 e1 = texture2D(map, p * 0.42).rgb, e2 = texture2D(map, p.yx * 0.93 + 0.3).rgb, s1 = texture2D(sand, p * 0.5).rgb, s2 = texture2D(sand, p.yx * 0.23 + 0.2).rgb, g1 = texture2D(grass, p * 0.55).rgb, g2 = texture2D(grass, p.yx * 0.21).rgb;
  float bits = dot(e1, vec3(0.33)), bits2 = dot(e2, vec3(0.33)), grain = dot(s1, vec3(0.33)) * 1.6;
  // Trodden earth, paler where most feet go; the lane is sand.
  vec3 trod = vec3(0.47, 0.315, 0.19) * (0.58 + 0.95 * bits) * (0.7 + 0.6 * bits2) * (0.65 + 0.8 * grain) * mix(0.82, 1.2, smoothstep(0.3, 0.75, mid.b)); trod = mix(trod, trod * vec3(0.8, 0.72, 0.66), smoothstep(0.55, 0.8, wide.b) * 0.7);
  vec3 lane = vec3(0.66, 0.47, 0.29) * (0.6 + 0.9 * grain) * (0.8 + 0.5 * bits);
  vec3 green = mix(g1, g2, 0.35) * mix(vec3(1.25, 1.12, 0.5), vec3(0.95, 1.12, 0.62), mid.b) * 1.25 * mix(0.8, 1.15, wide.b); green = mix(green, e1 * vec3(1.05, 1.0, 0.6), 0.35);
  float path = 1.0 - smoothstep(0.5, 0.86, abs(p.x - lx) + (mid.b - 0.5) * 0.5 + (one0(bits) - 0.5) * 0.12), back = smoothstep(-5.6, -6.5, p.y), side = smoothstep(4.4, 6.0, abs(p.x)), tuft = smoothstep(0.56, 0.72, mid.b * 0.6 + wide.b * 0.55 + 0.16 * side - 0.1 * smoothstep(3.0, 0.5, length(p - vec2(0.1, -2.6))) + 0.1 * (bits - 0.4));
  float pen = smoothstep(2.5, 1.7, abs(p.x + 0.1)) * smoothstep(-9.6, -9.0, p.y); gBare = max(max(path * (1.0 - smoothstep(-6.2, -4.4, p.y)), pen * back * (1.0 - 0.7 * tuft)), (1.0 - back) * (1.0 - 0.85 * tuft)); vec3 bare = mix(trod, lane, path * (1.0 - smoothstep(-6.4, -4.2, p.y + (mid.b - 0.5) * 1.2)));
  // Two ruts in the lane, where carts go.
  bare *= 1.0 - 0.16 * path * back * (smoothstep(0.12, 0.0, abs(abs(p.x - lx) - 0.27)));
  diffuseColor.rgb *= mix(green, bare, gBare);`).replace('float gBare = 0.0;', 'float gBare = 0.0; float one0(float x) { return clamp(x * 1.2, 0.0, 1.0); }')
      .replace('#include <normal_fragment_maps>', LEAN('p', 'texture2D(earthLean, p * 0.42)', 'texture2D(sandLean, p * 0.5)', ['0.55', '0.3'])).replace('#include <lights_fragment_end>', DULL);
  };
  m.customProgramCacheKey = () => 'bhedbaada-ground'; return quiet(new THREE.Mesh(g, m), true);
}

/** Loose straw on the ground: each a thin bent blade of its own. `spots`: [x, z, how far, how many, how high the heap]. */
function straw(spots) {
  const total = spots.reduce((n, s) => n + s[3], 0), g = new THREE.PlaneGeometry(1, 1, 1, 1), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) p.setZ(i, i % 2 ? 0.05 : -0.05); g.rotateX(-Math.PI / 2); g.computeVertexNormals();
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), total), o = new THREE.Object3D(), c = new THREE.Color(); let i = 0;
  for (const [x, z, far, many, high = 0] of spots) for (let n = 0; n < many; n += 1, i += 1) { const a = some(i, 1) * TAU, r = Math.sqrt(some(i, 2)), y = high * (1 - r * r) ** 0.8; o.position.set(x + Math.cos(a) * r * far, F + 0.006 + y + 0.012 * some(i, 3), z + Math.sin(a) * r * far * 0.8); o.rotation.set((some(i, 4) - 0.5) * (high ? 1.1 : 0.16), some(i, 5) * TAU, (some(i, 6) - 0.5) * (high ? 1.0 : 0.12), 'YXZ'); o.scale.set(0.09 + 0.15 * some(i, 7), 0.1, 0.008 + 0.005 * some(i, 8)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(['#d9b35e', '#c89a45', '#e6c987', '#b3843a'][Math.floor(some(i, 9) * 4)]).multiplyScalar(0.55 + 0.45 * some(i, 10))); }
  m.frustumCulled = false; return quiet(m, true);
}
/** Grass that grew where nobody treads: tufts of bent blades. */
function tufts(places) {
  const at = [], paint = [], index = [], c = new THREE.Color(), BL = 4; for (let b = 0; b < BL; b += 1) { const a = (b / BL) * TAU + some(b, 1), lean = 0.25 + 0.6 * some(b, 2), h = 0.6 + 0.4 * some(b, 3), w = 0.035, dx = Math.cos(a), dz = Math.sin(a), n = at.length / 3; for (let k = 0; k <= 2; k += 1) { const s = k / 2, r = 0.06 + lean * s * s * 0.55, y = h * (s - 0.18 * lean * s * s), ww = w * (1 - s) ** 0.7; for (const e of [-1, 1]) { at.push(dx * r - dz * ww * e, y, dz * r + dx * ww * e); c.set('#4b6a20').lerp(new THREE.Color('#b9c25c'), s * (0.6 + 0.4 * some(b, 5))); paint.push(c.r * mix(0.35, 1, s), c.g * mix(0.35, 1, s), c.b * mix(0.35, 1, s)); } } for (let k = 0; k < 2; k += 1) index.push(n + k * 2, n + k * 2 + 1, n + k * 2 + 2, n + k * 2 + 2, n + k * 2 + 1, n + k * 2 + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(index);
  const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), places.length), o = new THREE.Object3D(); m.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  places.forEach(([x, z, h], i) => { o.position.set(x, rise(x, z) - 0.01, z); o.rotation.y = some(i, 1) * TAU; o.scale.set(h * 1.1, h, h * 1.1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(['#ffffff', '#e8e0a0', '#d8f0b0'][i % 3])); }); m.frustumCulled = false; return quiet(m, true);
}

/* ---------------------------------------------------------- what stands there -- */

/** The colours of the hours: `sun` and how strong, the light from above and below, the haze, the clouds, the mist. */
const HOURS = [
  { high: 0.05, round: -2.0, from: [-6.4, 2.5, 3.0], sun: '#ffb978', power: 3.3, sky: '#b3bfe6', ground: '#c99a74', fill: 0.78, env: 0.34, air: '#ffdcae', cover: 0.62, dark: 0.03, rim: '#ffd6a0', edge: 1.9, mist: 1, glow: 1.0, gold: 0, lamp: 0.35 },
  { high: 0.42, round: -2.3, from: [-4.0, 5.2, 4.2], sun: '#fff0d6', power: 3.2, sky: '#bcd2f6', ground: '#d2b184', fill: 0.85, env: 0.45, air: '#dfe8ee', cover: 0.5, dark: 0.05, rim: '#fff2dc', edge: 1.3, mist: 0.12, glow: 0, gold: 0, lamp: 0 },
  { high: 0.05, round: -2.35, from: [-4.6, 2.0, 4.6], sun: '#ff9d4a', power: 3.5, gold: 1, sky: '#b4a8d8', ground: '#cf9a6c', fill: 0.72, env: 0.36, air: '#ffc78c', cover: 0.8, dark: 0.04, rim: '#ffb868', edge: 2.7, mist: 0.3, glow: 0.9, lamp: 1 },
].map((h) => ({ ...h, ...Object.fromEntries(['sun', 'sky', 'ground', 'air', 'rim'].map((k) => [k, new THREE.Color(h[k])])) }));
const NOW = Object.fromEntries(Object.entries(HOURS[0]).map(([k, v]) => [k, v.isColor ? v.clone() : Array.isArray(v) ? [...v] : v])), DAY = V(0, 0, 0);

export class Yard {
  constructor(el, root, set) {
    this.el = el; this.set = set; this.gone = false; this.models = []; const far = this.far = new THREE.Group(); set.add(far);
    this.sky = dome(); { // In the evening the gold climbs high up the sky, and lavender is over it.
      const m = this.sky.mesh.material, old = 'sky = mix(sky, band, glow * 0.9 * smoothstep(0.42, 0.1, d.y));', now = `${old} { vec3 high = mix(vec3(0.96, 0.62, 0.42), vec3(0.5, 0.42, 0.66), smoothstep(0.24, 0.62, d.y)); sky = mix(sky, mix(high, band, smoothstep(0.3, 0.12, d.y)), gold * 0.82); }
  // The low sun behind the trees: a round of light, and all the air about it glows.
  float low = max(0.0, dot(d, normalize(vec3(-0.17, 0.2, -1.0)))); sky = mix(sky, vec3(1.0, 0.56, 0.24), gold * 0.9 * pow(low, 6.0));`, lit0 = 'vec3 cloud = mix(shade, top, lit);', lit1 = `shade = mix(shade, vec3(0.8, 0.42, 0.44), gold * 0.8); top = mix(top, mix(vec3(1.12, 0.78, 0.6), vec3(1.35, 0.98, 0.5), pow(low, 3.0)), gold); ${lit0}`, air0 = 'sky = mix(sky, air, 0.8 * pow(1.0 - d.y, 6.5));', air1 = `${air0} sky = mix(sky, vec3(1.15, 0.74, 0.28), gold * 0.75 * pow(low, 16.0)); sky = mix(sky, vec3(1.45, 1.12, 0.6), gold * 0.9 * pow(low, 110.0));`; m.uniforms.gold = { value: 0 }; m.fragmentShader = m.fragmentShader.replace('uniform float glow;', 'uniform float glow; uniform float gold;').replace(old, now).replace(lit0, lit1).replace(air0, air1);
    } this.hills = hills(); { /* Seen from so far, half the corners are enough: their shading lies in a picture. */ const C = 119, index = [], rows = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 19]; for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < C - 1; i += 2) { const a = rows[j] * C + i, b = rows[j + 1] * C + i; index.push(a, a + 2, b, b, a + 2, b + 2); } this.hills.mesh.geometry.setIndex(index); } this.hills.mesh.position.y = 0.5; this.hills.mesh.scale.set(1, 0.8, 1); root.add(this.sky.mesh); far.add(this.hills.mesh);
    this.hand = handSheet(); this.mud = mudStuff(this.hand); set.add(ground(this.hand));
    this.trees = grove({ near: [[-7.4, -11.5, 0.92, 0.68], [12.4, -13.6, 0.95, -0.72]], far: [[-13, -19, 1.0, 0.5], [-4.6, -20.5, 0.86, 1.4], [5.4, -20.5, 0.8, 2.6], [-10, -27, 1.05, 2.1], [12.6, -18.5, 0.98, 0.9], [18.5, -23, 1.1, 1.2], [-19, -23, 1.1, 0.4], [-1.2, -26, 0.9, 1.7], [9.5, -28, 1.0, 0.9]] }); this.trees.root.children.forEach((m) => { m.position.y = 0.2; }); this.trees.root.children.at(-1).position.y = this.trees.root.children.at(-2).position.y = 1.9; far.add(this.trees.root);
    this.build();
    this.under = sprites(90, softShadow(), { flat: true, order: 1 }); set.add(this.under.mesh);
    this.mist = sprites(30, picture(128, (x, y) => [1, 1, 1, (1 - smooth(Math.hypot(x, y) / 0.98)) ** 1.4]), { order: 2 }); far.add(this.mist.mesh); this.motes = sprites(130, softDot(), { order: 4, glow: 1 }); set.add(this.motes.mesh);
    this.pot = quiet(made(as('clay', { geometry: turned([[0.001, 0.0], [0.09, 0.004], [0.19, 0.07], [0.225, 0.17], [0.19, 0.27], [0.1, 0.33], [0.092, 0.36], [0.128, 0.395], [0.12, 0.4], [0.08, 0.365], [0.07, 0.3]], { across: 26, rows: 14, folds: 1 }), color: '#a4583a', shade: [0.62, 1.05] })), true); this.pot.userData.castShadow = true; this.pot.position.set(-2.5, F, -4.5); this.pot.scale.setScalar(0.95); set.add(this.pot);
    this.fetch('realfence', [[-2.42, -3.2, 0.78, Math.PI / 2 + 0.04, [1, 1, 1]]]);
    this.hens = [[-0.5, -4.35, -2.2, 0.62, 0]].map((h) => this.hen(h));
  }

  /** The houses, walls, gate, trough: a few meshes in all. */
  build() {
    const { set } = this, mud = new Pile(), clay = new Pile(), dark = new Pile(), S = SHED, high = [], wood = [], W = '#7b5233', OLD = '#8f6d4c', I = (x, y, z) => V(x, y, z);
    // The sheep's house: front wall with its door, sides, gables, roof.
    const yB = F - 0.05, top = F + S.wall, ridge = [F + 2.75, (S.z + S.back) / 2], dl = S.x - S.door, dr = S.x + S.door, dt = F + S.tall, ochre = '#c99f72', red = '#8f4b31';
    for (const [a, b] of [[S.from, dl], [dr, S.to]]) { mud.quad([I(a, yB, S.z), I(b, yB, S.z), I(b, F + 0.42, S.z), I(a, F + 0.42, S.z)], red, 0.62); mud.quad([I(a, F + 0.42, S.z), I(b, F + 0.42, S.z), I(b, top, S.z), I(a, top, S.z)], ochre, 1); }
    mud.quad([I(dl, dt, S.z), I(dr, dt, S.z), I(dr, top, S.z), I(dl, top, S.z)], ochre, 0.9);
    // How thick the wall is, seen in the doorway.
    for (const [x, s] of [[dl, 1], [dr, -1]]) mud.quad([I(x, yB, S.z), I(x, yB, S.z - 0.22), I(x, dt, S.z - 0.22), I(x, dt, S.z)], '#a87c54', 0.55); mud.quad([I(dl, dt, S.z), I(dr, dt, S.z), I(dr, dt, S.z - 0.22), I(dl, dt, S.z - 0.22)], '#6a4a32', 1);
    for (const x of [S.from, S.to]) { mud.quad([I(x, yB, S.back), I(x, yB, S.z), I(x, top, S.z), I(x, top, S.back)], ochre, 0.6); const b = mud.n; mud.corner(I(x, top, S.back), 0, 0, ochre); mud.corner(I(x, top, S.z), 1.5, 0, ochre); mud.corner(I(x, ridge[0], ridge[1]), 0.8, 0.8, ochre); mud.index.push(b, b + 1, b + 2); }
    tiles(clay, (x, y, z) => I((S.from + S.to) / 2 + x, y, z), (S.to - S.from) / 2 + 0.32, [top - 0.16, S.z + 0.42], ridge, { across: 0.19, rows: 8, steps: 2 });
    // Inside: dark and warm, straw on the floor, light from the door dying away.
    const deep = S.z - 1.9; for (const [p, c, k] of [[[I(dl - 0.8, F, deep), I(dr + 0.8, F, deep), I(dr + 0.8, dt + 0.2, deep), I(dl - 0.8, dt + 0.2, deep)], '#3a2114', 1.6], [[I(dl - 0.8, F, S.z - 0.2), I(dl - 0.8, F, deep), I(dl - 0.8, dt + 0.2, deep), I(dl - 0.8, dt + 0.2, S.z - 0.2)], '#4a2b19', 1.4], [[I(dr + 0.8, F, deep), I(dr + 0.8, F, S.z - 0.2), I(dr + 0.8, dt + 0.2, S.z - 0.2), I(dr + 0.8, dt + 0.2, deep)], '#4a2b19', 1.4]]) dark.quad(p, c, k); dark.quad([I(dl - 0.8, F + 0.012, S.z - 0.1), I(dr + 0.8, F + 0.012, S.z - 0.1), I(dr + 0.8, F + 0.012, deep), I(dl - 0.8, F + 0.012, deep)], '#5a3b20', 1.7);
    // The family's veranda, on the left: a plinth, its wall, posts, the eave.
    const vx = -2.75, v0 = -3.35, v1 = -6.3, up = F + 0.26, wallX = -4.3; mud.quad([I(vx, yB, v1), I(vx, yB, v0), I(vx, up, v0), I(vx, up, v1)], red, 0.6); mud.quad([I(vx, up, v1), I(vx, up, v0), I(wallX - 3, up, v0), I(wallX - 3, up, v1)], '#a9774e', 1); mud.quad([I(wallX - 3, yB, v0), I(vx, yB, v0), I(vx, up, v0), I(wallX - 3, up, v0)], red, 0.6);
    const P = (x, y, z) => I(x, y, z); mud.quad([P(wallX, up, v1), P(wallX, up, v0 - 0.15), P(wallX, up + 0.42, v0 - 0.15), P(wallX, up + 0.42, v1)], red, 0.7); mud.quad([P(wallX, up + 0.42, v1), P(wallX, up + 0.42, v0 - 0.15), P(wallX, F + 2.6, v0 - 0.15), P(wallX, F + 2.6, v1)], ochre, 1); mud.quad([P(wallX - 3, up, v0 - 0.15), P(wallX, up, v0 - 0.15), P(wallX, F + 2.6, v0 - 0.15), P(wallX - 3, F + 2.6, v0 - 0.15)], ochre, 0.7); mud.quad([P(wallX, up, v1 + 0.02), P(vx + 0.02, up, v1 + 0.02), P(vx + 0.02, F + 2.1, v1 + 0.02), P(wallX, F + 2.5, v1 + 0.02)], ochre, 0.7);
    tiles(clay, (x, y, z) => I(vx + 0.42 - z, y, (v0 + v1) / 2 + x), (v0 - v1) / 2 + 0.25, [F + 1.86, 0], [F + 2.95, -2.4].map((v, i) => (i ? 2.4 : v)), { across: 0.21, rows: 5, steps: 2 });
    for (const z of [v0 - 0.12, (v0 + v1) / 2, v1 + 0.15]) wood.push(...as('wood', rod([vx - 0.12, up - 0.02, z], [vx - 0.1, F + 1.95, z], 0.05, W, 10), { geometry: softBox(0.2, 0.1, 0.2, 0.03), matrix: place(vx - 0.12, up + 0.04, z), color: '#6a4529' })); wood.push(...as('wood', rod([vx - 0.1, F + 1.93, v0 + 0.15], [vx - 0.1, F + 1.95, v1 - 0.1], 0.055, W, 10))); /* its shadow would lie like a strap on a sheep */ high.push(wood.pop());
    // The low walls of the yard, and those of the lane.
    mud.wall([[S.to - 0.1, -6.75], [1.7, -6.3], [GATE.x - GATE.half - 0.12, GATE.z]], 0.7, { seed: 1 }); mud.wall([[GATE.x + GATE.half + 0.12, GATE.z], [6.2, -5.3], [7.6, -3.4], [8.0, 0.5]], 0.72, { seed: 5 }); mud.wall([[S.from + 0.1, -6.8], [vx - 0.05, -6.4]], 0.7, { seed: 9, band: 0.18 });
    const along = (side) => Array.from({ length: 6 }, (_, i) => { const z = -6.6 - i * 1.05; return [laneX(z) + side * 1.0, z]; }); for (const s of [-1, 1]) mud.wall(along(s), 0.36, { thick: 0.11, seed: 12 + s, band: 0.08, foot: '#a5744c', color: '#c8a57c', ground: rise, step: 0.5 });
    // Down the lane: a small white house with a blue door, two steps, a blue window.
    { const h = HOME, g0 = rise(h.x, h.z) - 0.1, w = 1.5, z = h.z, tall = 1.75, white = '#ece2d0', Q = (x, y, d) => { const a = 0.12, c = Math.cos(a), s = Math.sin(a); return I(h.x + x * c + d * s, g0 + y, z - x * s + d * c); };
      mud.quad([Q(-w, -0.2, 0), Q(w, -0.2, 0), Q(w, 0.35, 0), Q(-w, 0.35, 0)], '#a9583a', 0.7); mud.quad([Q(-w, 0.35, 0), Q(w, 0.35, 0), Q(w, tall, 0), Q(-w, tall, 0)], white, 0.95); for (const s of [-1, 1]) { mud.quad([Q(s * w, -0.2, 0), Q(s * w, -0.2, -2.4), Q(s * w, tall, -2.4), Q(s * w, tall, 0)], white, 0.7); const b = mud.n; mud.corner(Q(s * w, tall, 0), 0, 0, white); mud.corner(Q(s * w, tall, -2.4), 1.5, 0, white); mud.corner(Q(s * w, tall + 0.95, -1.2), 0.8, 0.8, white); mud.index.push(b, b + 1, b + 2); }
      tiles(clay, Q, w + 0.28, [tall - 0.12, 0.34], [tall + 0.98, -1.2], { across: 0.3, rows: 5, steps: 2 });
      const door = this.door = new THREE.Group(), p0 = Q(-0.28, 0, 0.015); door.position.copy(p0); door.rotation.y = 0.12; door.add(quiet(made(as('painted', ...Array.from({ length: 4 }, (_, i) => ({ geometry: board(0.15, 1.2, 0.05, 0.012, 1), matrix: place(0.085 + i * 0.153, 0.68, 0), color: i % 2 ? '#2574b8' : '#2b80c6' })), { geometry: board(0.6, 0.07, 0.05, 0.01, 1), matrix: place(0.31, 0.35, 0.03), color: '#1c5c96' }, { geometry: board(0.6, 0.07, 0.05, 0.01, 1), matrix: place(0.31, 1.0, 0.03), color: '#1c5c96' }, { geometry: new THREE.SphereGeometry(0.03, 8, 6), matrix: place(0.55, 0.66, 0.05), color: '#e0b04a' })))); set.add(door);
      dark.quad([Q(-0.28, 0.06, 0.006), Q(0.36, 0.06, 0.006), Q(0.36, 1.3, 0.006), Q(-0.28, 1.3, 0.006)], '#2a1a12', 1);
      const trim = []; for (const [x, y, a, b] of [[0.04, 1.34, 0.84, 0.09], [-0.36, 0.68, 0.08, 1.3], [0.43, 0.68, 0.08, 1.3]]) trim.push({ geometry: board(a, b, 0.07, 0.015, 1), matrix: new THREE.Matrix4().makeRotationY(0.12).setPosition(Q(x, y, 0.03)), color: '#1c5c96' }); for (const x of [-0.98, 0.98]) trim.push({ geometry: board(0.46, 0.5, 0.06, 0.012, 1), matrix: new THREE.Matrix4().makeRotationY(0.12).setPosition(Q(x, 0.98, 0.01)), color: '#2b80c6' }, { geometry: board(0.05, 0.42, 0.07, 0.01, 1), matrix: new THREE.Matrix4().makeRotationY(0.12).setPosition(Q(x, 0.98, 0.015)), color: '#143f68' }); set.add(quiet(made(as('painted', ...trim))));
      for (const [d, y] of [[0.3, 0.02], [0.55, -0.09]]) mud.quad([Q(-0.5, y, d), Q(0.58, y, d), Q(0.58, y + 0.01, d - 0.3), Q(-0.5, y + 0.01, d - 0.3)], '#c9a37c', 1), mud.quad([Q(-0.5, y - 0.12, d), Q(0.58, y - 0.12, d), Q(0.58, y, d), Q(-0.5, y, d)], '#a87650', 0.8); this.homeAt = Q; }
    this.dress({ wallX, up, v0, v1, dr, S }, mud);
    { // A cane basket hangs from the beam of the veranda, with the wool that was combed yesterday.
      const x = vx - 0.1, z = -5.45, y = F + 1.24, cane = [{ geometry: turned([[0.001, 0], [0.13, 0.01], [0.19, 0.08], [0.215, 0.17], [0.2, 0.175], [0.17, 0.09]], { across: 18, rows: 7, folds: 1 }), matrix: place(x, y, z), color: '#b98a4c', shade: [0.7, 1.1] }, { geometry: new THREE.TorusGeometry(0.21, 0.017, 5, 20), matrix: place(x, y + 0.17, z, { rx: Math.PI / 2 }), color: '#8f6434' }, { geometry: new THREE.TorusGeometry(0.198, 0.011, 4, 20), matrix: place(x, y + 0.09, z, { rx: Math.PI / 2 }), color: '#9c6f3b' }];
      for (let i = 0; i < 3; i += 1) { const a = (i / 3) * TAU + 0.5; cane.push(rod([x + Math.cos(a) * 0.2, y + 0.17, z + Math.sin(a) * 0.2], [x, F + 1.92, z], 0.009, '#7a5a34', 5)); } for (const [a, b, c, r] of [[0, 0.16, 0, 0.13], [0.09, 0.15, 0.05, 0.09], [-0.09, 0.15, 0.03, 0.09]]) cane.push({ geometry: new THREE.SphereGeometry(r, 9, 6), matrix: place(x + a, y + b, z + c, { sy: 0.75 }), color: '#efe2c8' });
      set.add(quiet(made(as('cloth', ...cane)), true));
    }
    // The gate: two old posts, and its leaf of boards, open against the wall.
    for (const s of [-1, 1]) wood.push(...as('wood', rod([GATE.x + s * GATE.half, F - 0.05, GATE.z], [GATE.x + s * GATE.half * 1.01, F + 1.16, GATE.z + 0.01], 0.075, OLD, 12), { geometry: new THREE.SphereGeometry(0.082, 12, 7), matrix: place(GATE.x + s * GATE.half * 1.01, F + 1.17, GATE.z + 0.01, { sy: 0.5 }), color: OLD }));
    const boards = (w, h, n, tone) => { const l = []; for (let i = 0; i < n; i += 1) l.push({ geometry: board(w / n - 0.012, h - 0.03 * some(i, 3), 0.032, 0.008, 1), matrix: place(((i + 0.5) / n) * w, h / 2, 0, { rz: 0.012 * (some(i, 1) - 0.5) }), color: new THREE.Color(tone).multiplyScalar(0.8 + 0.35 * some(i, 2)) }); for (const y of [0.2, 0.8]) l.push({ geometry: board(w * 0.97, 0.085, 0.03, 0.008, 1), matrix: place(w / 2, h * y, 0.03), color: new THREE.Color(tone).multiplyScalar(0.75) }); l.push({ geometry: board(Math.hypot(w * 0.9, h * 0.55), 0.07, 0.026, 0.008, 1), matrix: place(w / 2, h * 0.5, 0.028, { rz: Math.atan2(h * 0.55, w * 0.9) }), color: new THREE.Color(tone).multiplyScalar(0.7) }); return as('wood', ...l); };
    const leaf = made(boards(1.45, 0.92, 9, '#8a6848')); leaf.position.set(GATE.x + GATE.half + 0.06, F + 0.12, GATE.z + 0.1); leaf.rotation.y = -0.42; set.add(leaf);
    // The door of the shed: two leaves of old boards, painted once.
    this.leaves = [-1, 1].map((s) => { const g = new THREE.Group(), m = made(boards(S.door, S.tall - 0.02, 5, '#6f7f6a'), { casts: false }); if (s > 0) m.rotation.y = Math.PI; g.add(m); g.position.set(S.x + s * S.door, F + 0.01, S.z + 0.03); set.add(g); return g; });
    for (const [a, b] of [[[dl - 0.05, F, S.z + 0.02], [dl - 0.05, dt + 0.04, S.z + 0.02]], [[dr + 0.05, F, S.z + 0.02], [dr + 0.05, dt + 0.04, S.z + 0.02]], [[dl - 0.16, dt + 0.05, S.z + 0.03], [dr + 0.16, dt + 0.05, S.z + 0.03]]]) wood.push(...as('wood', rod(a, b, 0.052, '#6b4a30', 9)));
    // A trough of one stone, and the water in it.
    const tx = 2.35, tz = -4.9; { const g = new THREE.Group(), n = lumps(77, 9), rough = (geometry, [ax, ay, az]) => { const p = geometry.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) + ax, y = p.getY(i) + ay, z = p.getZ(i) + az; p.setXYZ(i, x * (1 + 0.05 * (n(z + 0.5, y + 0.5) - 0.5)), y + 0.022 * (n(x * 0.7 + 0.5, z + 0.5) - 0.5), z * (1 + 0.09 * (n(x * 0.7 + 0.5, y + 0.5) - 0.5))); } geometry.computeVertexNormals(); return geometry; };
      g.add(made(as('clay', ...[[[1.3, 0.33, 0.06], [0, 0.165, 0.37]], [[1.3, 0.33, 0.06], [0, 0.165, -0.37]], [[0.065, 0.33, 0.7], [0.62, 0.165, 0]], [[0.065, 0.33, 0.7], [-0.62, 0.165, 0]]].map(([size, at]) => ({ geometry: rough(softBox(...size, 0.035, 1), at), color: '#82786a', shade: [0.55, 1.05] })), { geometry: softBox(1.2, 0.05, 0.7, 0.01), matrix: place(0, 0.12, 0), color: '#2f3322' })));
      const u = this.water = { clock: { value: 0 }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() } }, w = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, toneMapped: false, vertexShader: 'varying vec3 vP;\nvoid main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }', fragmentShader: `varying vec3 vP; uniform float clock; uniform vec3 high; uniform vec3 low;
void main() { vec3 e = normalize(vP - cameraPosition), n = normalize(vec3(0.02 * sin(vP.x * 40.0 + clock * 1.6) + 0.014 * sin(vP.z * 66.0 - clock * 1.2), 1.0, 0.02 * cos(vP.z * 47.0 + clock * 1.3))), b = reflect(e, n); float f = 0.12 + 0.88 * pow(1.0 - clamp(-e.y, 0.0, 1.0), 3.0);
  vec3 c = mix(vec3(0.07, 0.08, 0.05), mix(low, high, smoothstep(0.05, 0.6, b.y + 0.06 * sin(b.x * 9.0))), clamp(f * 1.5, 0.0, 1.0)); gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` }))); w.position.y = 0.3; g.add(w); g.position.set(tx, F, tz); g.rotation.y = -0.35; set.add(g); this.troughAt = [tx, tz]; }
    const heap = turned([[0.001, 0.5], [0.24, 0.47], [0.48, 0.34], [0.66, 0.14], [0.76, 0]], { across: 26, rows: 10, folds: 5 }); { const p = heap.getAttribute('position'), n = lumps(12, 14); for (let i = 0; i < p.count; i += 1) { const k = 1 + 0.18 * (n(p.getX(i) + 1, p.getZ(i) + p.getY(i) + 1) - 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k * 0.8); } heap.computeVertexNormals(); }
    const hay = made(as('cloth', { geometry: heap, matrix: place(-2.0, F, -5.75, { s: 0.92 }), color: '#8f6d30', shade: [0.4, 1] })); set.add(hay);
    const woods = shadowOf(made(wood), 0.09); set.add(mud.mesh(this.mud), woods, made(high, { casts: false })); const roof = clay.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); set.add(roof); set.add(dark.mesh(this.inside = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), false));
    // The shadows of the big things: plain boxes that are never seen.
    const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (const [w, h, d, x, y, z] of [[(S.to - S.from) + 0.6, 0.1, 0.6, (S.to + S.from) / 2, top - 0.1, S.z + 0.12]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), none); m.position.set(x, y, z); m.userData.castShadow = true; m.userData.receiveShadow = false; set.add(m); }
    this.straws = straw([[-2.0, -5.75, 0.72, 240, 0.46], [-1.9, -5.5, 1.0, 55], [S.x, S.z + 0.5, 0.9, 80], [-0.2, -3.6, 2.6, 95], [2.4, -3.4, 1.6, 40], [S.x, S.z - 0.9, 0.9, 45]]); set.add(this.straws);
    const green = []; for (let i = 0; i < 18; i += 1) green.push([mix(1.5, 2.95, some(i, 1)), -6.3 + 0.45 * some(i, 1) + 0.12 * some(i, 2), 0.1 + 0.12 * some(i, 3)]); for (let i = 0; i < 26; i += 1) { const k = some(i, 4); green.push([mix(4.95, 6.9, k), -5.45 + 1.0 * k ** 2 + 0.3 * some(i, 5) + 0.05, 0.1 + 0.15 * some(i, 6)]); } for (let i = 0; i < 34; i += 1) { const z = -6.6 - 5.4 * some(i, 7), s = i % 2 ? 1 : -1; green.push([laneX(z) + s * (0.78 + 0.1 * some(i, 8)), z, 0.12 + 0.1 * some(i, 9)]); } for (let i = 0; i < 60; i += 1) { const z = -7.6 - 9 * some(i, 10), x = -7 + 16 * some(i, 11); if (Math.abs(x - laneX(z)) > 1.3 && !(x > S.from - 0.4 && x < S.to + 0.4 && z > S.back - 0.3)) green.push([x, z, 0.16 + 0.16 * some(i, 12)]); } for (let i = 0; i < 14; i += 1) green.push([mix(S.from - 0.9, S.from, some(i, 13)), -6.35 - 0.2 * some(i, 14), 0.1 + 0.12 * some(i, 15)]); set.add(tufts(green));
  }

  /** What makes the house one that people live in: a door, a window with bars, both with a white painted border, a basket of the sheep's combs; and the lantern by the shed's door. */
  dress({ wallX, up, v0, dr, S }, mud) {
    const x = wallX + 0.012, W = '#f4ead6', at = (y, z, more) => place(x, up + y, z, more), parts = [], bar = (y, z, h, w, color = W, off = 0.012) => ({ geometry: board(0.03, h, w, 0.01, 1), matrix: place(x + off, up + y, z), color });
    // The white border is painted: broad bands, a little uneven, flat on the wall.
    const band = (a, b, c, d) => mud.quad([V(x, up + a, c), V(x, up + a, d), V(x, up + b, d), V(x, up + b, c)], '#fff8ea', 1); band(0.42, 0.52, v0 - 0.18, -4.74); band(0.42, 0.52, -5.86, -6.28); band(0, 1.72, -4.76, -4.86); band(0, 1.72, -5.76, -5.86); band(1.66, 1.78, -4.76, -5.86); band(0.66, 0.76, -3.74, -4.5); band(1.42, 1.52, -3.74, -4.5); band(0.66, 1.52, -3.72, -3.82); band(0.66, 1.52, -4.42, -4.52);
    for (let i = 0; i < 5; i += 1) parts.push(...as('wood', { geometry: board(0.05, 1.64, 0.176, 0.01, 1), matrix: at(0.83, -4.95 - i * 0.18), color: ['#2f6f78', '#2a6670', '#357a82', '#2b6871', '#30727b'][i] })); for (const y of [0.35, 1.3]) parts.push(...as('wood', bar(y, -5.31, 0.1, 0.88, '#23565e', 0.03)));
    parts.push(...as('brass', { geometry: new THREE.TorusGeometry(0.045, 0.009, 6, 16), matrix: place(x + 0.05, up + 0.86, -5.0, { ry: Math.PI / 2 }), color: '#c99a3c' }), ...as('plain', { geometry: board(0.02, 0.64, 0.6, 0.005, 1), matrix: at(1.09, -4.12), color: '#2c1a10' }));
    for (let i = 0; i < 5; i += 1) parts.push(...as('wood', rod([x + 0.03, up + 0.76, -3.88 - i * 0.12], [x + 0.03, up + 1.42, -3.88 - i * 0.12], 0.014, '#5a3c26', 7))); parts.push(...as('wood', bar(1.09, -4.12, 0.035, 0.62, '#5a3c26', 0.03)));
    this.set.add(quiet(made(parts), true));
    // The lantern: a tin roof and foot, a glass with the flame.
    const l = this.lantern = [dr + 0.3, F + 1.16, S.z + 0.16], tin = '#5a5048', L = (y, more) => place(l[0], l[1] + y, l[2], more);
    this.set.add(quiet(made([...as('wood', rod([l[0], l[1] + 0.27, S.z], [l[0], l[1] + 0.27, l[2] + 0.03], 0.014, '#4a3423', 7)), ...as('steel', { geometry: turned([[0.001, 0.075], [0.03, 0.06], [0.062, 0.018], [0.064, 0.0], [0.04, 0]], { across: 14, rows: 6, folds: 1 }), matrix: L(0.1), color: tin }, { geometry: turned([[0.04, 0.05], [0.058, 0.04], [0.06, 0], [0.001, 0]], { across: 14, rows: 5, folds: 1 }), matrix: L(-0.1), color: tin }, { geometry: new THREE.TorusGeometry(0.05, 0.005, 5, 16), matrix: L(0.21), color: tin }, ...[0, 1, 2, 3].map((i) => rod([l[0] + Math.cos(i * 1.57 + 0.8) * 0.05, l[1] - 0.06, l[2] + Math.sin(i * 1.57 + 0.8) * 0.05], [l[0] + Math.cos(i * 1.57 + 0.8) * 0.05, l[1] + 0.11, l[2] + Math.sin(i * 1.57 + 0.8) * 0.05], 0.005, tin, 5)))]), true));
    this.glass = quiet(new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.15, 14), new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false, fog: false }))); this.glass.position.set(l[0], l[1] + 0.02, l[2]); this.set.add(this.glass); this.shine = sprites(3, softDot(), { order: 5, glow: 0.9 }); this.set.add(this.shine.mesh);
  }

  /** A model of a real thing in one or more places [x, z, height, turn, stretch]. */
  fetch(id, places) {
    const loader = new THREE.GLTFLoader(), draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load(`assets/models/${id}.glb`, ({ scene }) => {
      if (this.gone) return; this.models.push(scene); const box = new THREE.Box3().setFromObject(scene), size = box.getSize(V(0, 0, 0)), mid = box.getCenter(V(0, 0, 0));
      scene.traverse((o) => { if (o.isMesh) { o.userData.castShadow = o.userData.receiveShadow = o.castShadow = o.receiveShadow = true; for (const m of [o.material].flat()) { m.envMapIntensity = 0.4; if (!m.metalnessMap) m.metalness = 0; m.roughness = Math.max(m.roughness ?? 1, 0.9); } } });
      for (const [x, z, tall, turn, stretch = [1, 1, 1]] of places) { const g = new THREE.Group(), one = scene.clone(); one.position.set(-mid.x, -box.min.y, -mid.z); g.add(one); g.position.set(x, F, z); g.rotation.y = turn; g.scale.set(...stretch.map((s) => (s * tall) / size.y)); this.set.add(g); }
    }, undefined, (e) => console.error('[bhedbaada] could not load', id, e));
  }

  /** A hen: it pecks, by its own clock. */
  hen([x, z, turn, tall, late]) {
    const hen = { late }, loader = new THREE.GLTFLoader(), draco = this.el.sceneEl.systems['gltf-model']?.getDRACOLoader?.(); if (draco) loader.setDRACOLoader(draco);
    loader.load('assets/models/realhen.glb', ({ scene, animations }) => {
      if (this.gone) return; scene.updateMatrixWorld(true); const box = new THREE.Box3().setFromObject(scene), g = new THREE.Group(); scene.traverse((o) => { if (o.isMesh) { thin(o, 0.04); o.userData.castShadow = o.castShadow = false; o.userData.receiveShadow = o.receiveShadow = true; o.frustumCulled = false; for (const m of [o.material].flat()) { m.roughness = 0.9; m.envMapIntensity = 0.4; } } });
      const clip = animations.find((a) => /peck/i.test(a.name)) ?? animations[0]; hen.mixer = new THREE.AnimationMixer(scene); hen.mixer.clipAction(clip).play(); hen.long = clip.duration; g.add(scene); g.position.set(x, F, z); g.rotation.y = turn; g.scale.setScalar(tall / (box.max.y - box.min.y)); this.set.add(g); hen.group = g;
    }, undefined, (e) => console.error('[bhedbaada] could not load the hen', e)); return hen;
  }

  /** `day`: 0 morning, 1 day, 2 evening. `lights`: { sun, fill, rim, scene }. `open`: how far the shed's door is open. */
  show(clock, day, lights, { open = 1, crowd = false } = {}) {
    const i = day < 1 ? 0 : 1, k = clamp01(day - i), a = HOURS[i], b = HOURS[i + 1]; for (const key of Object.keys(a)) if (a[key].isColor) NOW[key].copy(a[key]).lerp(b[key], k); else if (key === 'from') NOW.from = a.from.map((v, q) => mix(v, b.from[q], k)); else NOW[key] = mix(a[key], b[key], k); const h = this.now = NOW;
    const e = h.high * Math.PI / 2, s = DAY.set(Math.sin(h.round) * Math.cos(e), Math.sin(e), -Math.cos(h.round) * Math.cos(e)), u = this.sky.uniforms; u.sun.value.copy(s).setY(h.high); u.cover.value = h.cover; u.dark.value = h.dark; u.flow.value = clock; u.air.value.copy(h.air); u.glow.value = h.glow; this.sky.mesh.material.uniforms.gold.value = h.gold;
    const H = this.hills.uniforms; H.light.value.copy(h.sun).multiplyScalar(0.3 * h.power); H.shade.value.copy(h.sky).multiplyScalar(0.5 * h.fill); H.air.value.copy(h.air); H.thick.value = 0.45 * h.mist;
    const { sun, fill, rim, scene } = lights; if (sun) { sun.parent.position.set(...h.from); sun.color.copy(h.sun); sun.intensity = h.power; } if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill; } rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env;
    if (scene.fog) { scene.fog.color.copy(h.air); if (scene.fog.isFogExp2) scene.fog.density = 0.02; else { scene.fog.near = mix(12, 3.6, h.mist); scene.fog.far = mix(90, 32, h.mist); } }
    this.glass.material.color.set('#8d8470').lerp(new THREE.Color('#ffd98a'), h.lamp); const [lx, ly, lz] = this.lantern, beat = 0.94 + 0.06 * Math.sin(clock * 9) * Math.sin(clock * 5.3); this.shine.begin(); this.shine.add(lx, ly + 0.02, lz + 0.06, 1.5, 1.5, '#ff9a3c', 0.6 * h.lamp * beat); this.shine.add(lx, ly + 0.01, lz + 0.07, 0.34, 0.34, '#ffd27a', 0.95 * h.lamp * beat); this.shine.end();
    for (const q of this.hens) if (q.group) q.group.visible = !crowd; for (const q of this.hens) q.mixer?.setTime((clock + q.late) % q.long);
    this.water.clock.value = clock; this.water.high.value.copy(h.sky).multiplyScalar(0.8); this.water.low.value.copy(h.air).multiplyScalar(0.95); this.trees.u.beat.value = clock; this.trees.u.wind.value = 0.2; this.leaves.forEach((g, n) => { g.rotation.y = (n ? 1 : -1) * 1.9 * open; }); this.inside.color.setRGB(1, 1, 1).lerp(new THREE.Color('#ffb070'), 0.3).multiplyScalar(0.55 + 0.5 * h.lamp);
    this.mist.begin(); if (h.mist > 0.05) { for (let n = 0; n < 14; n += 1) { const z = -8.5 - 9 * some(n, 1), x = ((some(n, 2) * 30 + clock * 0.1 * (0.5 + some(n, 3))) % 30) - 15; this.mist.add(x, rise(x, z) + 0.35 + 0.5 * some(n, 4), z, 9 + 6 * some(n, 5), 1.3 + 0.9 * some(n, 6), h.air, 0.6 * h.mist); } for (let n = 0; n < 9; n += 1) { const z = -5.2 - 3.4 * some(n, 11), x = ((some(n, 12) * 16 + clock * 0.07) % 16) - 8; this.mist.add(x, F + 0.3 + 0.3 * some(n, 13), z, 5 + 3 * some(n, 14), 0.9 + 0.6 * some(n, 15), h.rim, 0.34 * h.mist); } } this.mist.end();
    this.motes.begin(); for (let n = 0; n < 34; n += 1) { const x = -3 + 6 * some(n, 1) + 0.2 * Math.sin(clock * 0.3 + n), y = F + 0.2 + ((some(n, 2) * 2 + clock * 0.02 * (0.5 + some(n, 3))) % 2), z = -1.6 - 3.6 * some(n, 4); this.motes.add(x, y, z, 0.014, 0.014, '#ffe2a8', 0.35 * (0.5 + 0.5 * Math.sin(clock * 0.9 + n * 2)) * (0.4 + 0.6 * h.glow)); } if (h.gold > 0.02) for (let n = 0; n < 90; n += 1) { const x = -3.2 + 6.4 * some(n, 21) + 0.25 * Math.sin(clock * 0.25 + n * 1.7), y = F + 0.15 + ((some(n, 22) * 2.4 + clock * 0.045 * (0.5 + some(n, 23))) % 2.4), z = -1.5 - 4.2 * some(n, 24), s = 0.02 + 0.03 * some(n, 25) ** 2, g = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(clock * (1.1 + some(n, 26)) + n * 2.3)) ** 3; this.motes.add(x, y, z, s, s, n % 3 ? '#ffb52e' : '#ffd877', h.gold * g * 0.9); } this.motes.end();
  }

  remove() {
    this.gone = true; for (const m of [this.mist, this.motes, this.under, this.shine]) { m.mesh.removeFromParent(); m.dispose(); } this.hand.dispose(); for (const k of ['map', 'woods']) this.hills.uniforms[k].value.dispose(); forgetNoise();
  }
}
