/**
 * The ground of the hill of "Jack and Jill": pasture, the trodden path, the
 * stone steps in it, the brook at its foot, and everything made of stone.
 *
 * GROUND. One sheet over `land` (panghat-stuff.js). A picture of numbers (`lie`)
 * says for each spot how bare it is trodden, how much light gets there, how wet
 * it is; earth and grass are photographs, each read at two sizes, so that no
 * tile is seen to repeat. Blades of grass stand on it (panghat-green.js).
 *
 * STONE. Every stone is a block of its own with worn edges, no two alike, that
 * wears a photograph of old rock (textures/panghat_stone.webp) from the side it
 * is turned to; moss grows where it is flat, damp and seldom trodden.
 *
 * WATER (`watered`). What it reflects is the place itself, drawn once into a small
 * cube of pictures (manghar-probe.js); the more slanting the look, the more of it. On moving
 * ripples the low sun breaks into points of light.
 */
import { groundMap } from '../scene/ground-material.js';
import { billow, cloudNoise, lumps } from './manghar-sky.js';
import { seeded } from './random.js';
import { BANK, BROOK, HAY, M, PATH, STEPS, TAU, TOP, TREE, U, V, WATER, WELL, clamp01, land, lean, mix, quiet, smooth, some, toBrook, toPath, upHill } from './panghat-stuff.js';

const worn = lumps(61, 34), patch = lumps(67, 13);
/** How trodden a spot is, 0 grass to 1 bare earth. */
export function bare(x, z) {
  let k = 0; const n = worn(x / 14 + 0.5, z / 14 + 0.5) - 0.5, m = patch(x / 14 + 0.5, z / 14 + 0.5) - 0.5;
  if (x > -4 && x < 3.4 && z > -7 && z < 2) k = 1 - smooth((toPath(x, z)[0] - 0.19 + 0.2 * n + 0.1 * m) / 0.2);
  const w = Math.hypot(x - WELL.x, (z - WELL.z) * 1.06); k = Math.max(k, 1 - smooth((w - 1.18 + 0.5 * n + 0.5 * m) / 0.5)); return k;
}
/** How wet: at the brook, and where the buckets drip at the well. */
const damp = (x, z) => Math.max(1 - smooth((toBrook(x, z) - 0.3) / 0.3), 0.75 * (1 - smooth((Math.hypot(x - WELL.x - 0.15, z - WELL.z - 1.05) - 0.18) / 0.45)));
const LIE = { x: -6, z: -11, size: 15 };
function lie(N = 448) {
  const data = new Uint8Array(N * N * 4), blots = [[WELL.x, WELL.z, WELL.outer + 0.12, 0.62, 0.3], [TREE.x, TREE.z, 0.34, 0.55, 0.7], [HAY.x, HAY.z, 0.7, 0.55, 0.5], ...STEPS.map((s) => [s.x, s.z, 0.2, 0.3, 0.26])];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const x = LIE.x + ((i + 0.5) / N) * LIE.size, z = LIE.z + ((j + 0.5) / N) * LIE.size, k = (j * N + i) * 4; let light = 1; for (const [a, b, r, much, soft] of blots) { const d = Math.hypot(x - a, z - b); if (d < r + soft) light *= 1 - much * (1 - smooth((d - r) / soft)); }
    data[k] = 255 * bare(x, z); data[k + 1] = 255 * light; data[k + 2] = 255 * (x > -1.5 ? damp(x, z) : 0); data[k + 3] = 255 * upHill(x, z);
  }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

/** Turns the normal by what a picture says: `lean` is a vec2, over the picture place `at`. */
export const LEAN = (at, how) => `{ vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 s0 = dFdx(${at}), s1 = dFdy(${at}); vec3 a1 = cross(q1, normal), a0 = cross(normal, q0), T = a1 * s0.x + a0 * s1.x, B = a1 * s0.y + a0 * s1.y;
  float big = max(dot(T, T), dot(B, B)), k = big == 0.0 ? 0.0 : inversesqrt(big); vec2 l = ${how}; normal = normalize(normal + (T * k * l.x + B * k * l.y) * faceDirection); }`;
export const DULL = (k = 0.05) => `#include <lights_fragment_end>\n  reflectedLight.directSpecular *= ${k.toFixed(3)}; reflectedLight.indirectSpecular *= ${k.toFixed(3)};`;

const line = (from, to, inner0, inner1, fine, coarse) => { const l = [inner0]; for (let v = inner0; v < inner1; v += fine) l.push(v + fine); let s = fine; for (let v = l.at(-1); v < to;) { s *= coarse; v += s; l.push(Math.min(v, to)); } s = fine; for (let v = inner0; v > from;) { s *= coarse; v -= s; l.unshift(Math.max(v, from)); } return l; };
/** The lines of the net the ground is made of. */
const xs = line(-14, 15, -3.9, 4.6, 0.215, 1.5), zs = line(-13.5, 13, -7.9, -0.6, 0.21, 1.5), knots = new Map();
/** How high the ground lies as it is DRAWN: between the knots of its net it is flat, and may lie above the true land. Grass stands on this. */
export function drawn(x, z) {
  const cell = (l, v) => { let i = 0; while (i < l.length - 2 && l[i + 1] < v) i += 1; return [i, clamp01((v - l[i]) / (l[i + 1] - l[i]))]; }, high = (i, j) => { const k = j * 999 + i; if (!knots.has(k)) knots.set(k, land(xs[i], zs[j])); return knots.get(k); }, [i, u] = cell(xs, x), [j, v] = cell(zs, z), a = high(i, j), b = high(i, j + 1), c = high(i + 1, j), d = high(i + 1, j + 1);
  return u + v < 1 ? a + (c - a) * u + (b - a) * v : d + (b - d) * (1 - u) + (c - d) * (1 - v);
}
function ground(map) {
  const at = [], uv = [], normal = [], index = [], C = xs.length;
  for (const z of zs) for (const x of xs) { const n = lean(x, z); at.push(x, land(x, z), z); uv.push(x, z); normal.push(n.x, n.y, n.z); }
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < C - 1; i += 1) { const a = j * C + i, b = a + C; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const m = new THREE.MeshStandardMaterial({ map: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace), roughness: 1, metalness: 0 });
  const u = { ...U, lie: { value: map }, soil: { value: groundMap('drymud_color.jpg', 1, THREE.SRGBColorSpace) }, moss: { value: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace) }, soilLean: { value: groundMap('earth_normal.jpg', 1) }, sand: { value: groundMap('sand_color.jpg', 1, THREE.SRGBColorSpace) }, spots: { value: cloudNoise() } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lie; uniform sampler2D soil; uniform sampler2D moss; uniform sampler2D soilLean; uniform sampler2D sand; uniform sampler2D spots; float gBare = 0.0, gWet = 0.0, gBits = 0.5;')
      .replace('#include <map_fragment>', `vec2 p = vMapUv; vec2 q = (p - vec2(${LIE.x.toFixed(1)}, ${LIE.z.toFixed(1)})) / ${LIE.size.toFixed(1)}; vec4 ly = texture2D(lie, q); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ly = vec4(0.0, 1.0, 0.0, 0.0);
  vec4 s1 = texture2D(spots, p * 0.071), s2 = texture2D(spots, p.yx * 0.31 + 0.4); vec3 g1 = texture2D(map, p * 0.62).rgb, g2 = texture2D(map, p.yx * 0.23 + 0.3).rgb, e1 = texture2D(moss, p * 0.5).rgb, e2 = texture2D(moss, p.yx * 1.27 + 0.6).rgb, a1 = texture2D(sand, p * 0.7).rgb, c1 = texture2D(soil, p * 0.35).rgb;
  float bits = dot(e1, vec3(0.33)), bits2 = dot(e2, vec3(0.33)), grain = dot(a1, vec3(0.33)) * 1.6; gBits = bits * 0.6 + bits2 * 0.4;
  // Pasture: lush here, thin and yellow there, old stalks between.
  vec3 green = mix(g1, g2, 0.4) * mix(vec3(1.15, 1.2, 0.5), vec3(1.55, 1.3, 0.55), smoothstep(0.35, 0.75, s1.g)) * mix(0.75, 1.15, s2.r); green = mix(green, e1 * vec3(0.9, 0.95, 0.5), 0.4 * smoothstep(0.4, 0.8, s2.g)); green *= vec3(0.33, 0.43, 0.3);
  // The path: earth trodden hard, paler in the middle, with small stones in it.
  vec3 trod = vec3(0.42, 0.285, 0.175) * (0.5 + 0.95 * bits) * (0.62 + 0.72 * bits2) * (0.65 + 0.8 * grain) * mix(0.86, 1.16, s2.r); trod = mix(trod, c1 * vec3(0.78, 0.7, 0.62), 0.28); float peb = smoothstep(0.62, 0.72, bits2 * 1.15 + 0.12 * s2.b); trod = mix(trod, vec3(0.42, 0.36, 0.3) * (0.7 + 0.6 * grain), peb * 0.55);
  gBare = smoothstep(0.25, 0.75, ly.r + (bits - 0.42) * 0.7 + (s2.g - 0.5) * 0.25); vec3 c = mix(green, trod, gBare);
  // The bed of the brook: washed gravel. And wet earth is dark.
  float bed = smoothstep(0.8, 1.0, ly.b); c = mix(c, vec3(0.36, 0.3, 0.22) * (0.35 + 1.3 * bits2) * (0.6 + 0.8 * grain), bed); gWet = ly.b; c *= mix(1.0, 0.52, smoothstep(0.1, 0.8, ly.b) * (1.0 - 0.45 * bed));
  diffuseColor.rgb *= c * mix(1.0, ly.g, 0.92);`)
      .replace('#include <normal_fragment_maps>', LEAN('p', '(texture2D(soilLean, p * 0.5).rg * 2.0 - 1.0) * 0.7 + (texture2D(soilLean, p.yx * 1.27 + 0.6).gr * 2.0 - 1.0) * 0.5'))
      .replace('#include <lights_fragment_end>', DULL(0.04))
      .replace('#include <opaque_fragment>', 'outgoingLight += vec3(0.5, 0.56, 0.62) * smoothstep(0.35, 0.8, gWet) * 0.16 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'panghat-ground'; const mesh = quiet(new THREE.Mesh(g, m), true); mesh.frustumCulled = false; return mesh;
}

/* ------------------------------------------------------------- the stones -- */

/**
 * One stone: a block w, h, d whose edges are worn round (`soft`: 3 round as a pebble, 9 sharp), dented all over; `open` leaves
 * out sides nobody sees ('b' the back, 'd' the bottom). Its photograph lies on each side in metres.
 */
export function stone(w, h, d, seed, { soft = 6, rough = 0.09, cuts = [4, 3, 3], open = '' } = {}) {
  const at = [], uv = [], index = [], n1 = (x, y, z) => { const s = (a, b, c, k) => Math.sin(a * x * k + seed * 1.7) * Math.cos(b * y * k + seed * 2.3 + x) * Math.sin(c * z * k + seed * 0.9 + y * 0.7); return 0.55 * s(2.1, 1.7, 2.6, 1) + 0.3 * s(1.9, 2.4, 2.2, 2.3) + 0.2 * s(2.3, 2.1, 1.8, 4.6); };
  const side = (axis, sign, a, b, na, nb) => { const base = at.length / 3; for (let j = 0; j <= nb; j += 1) for (let i = 0; i <= na; i += 1) {
    const p = [0, 0, 0]; p[axis] = sign; p[a] = Math.tan(((i / na) * 2 - 1) * 0.86) / Math.tan(0.86); p[b] = Math.tan(((j / nb) * 2 - 1) * 0.86) / Math.tan(0.86); const r = (Math.abs(p[0]) ** soft + Math.abs(p[1]) ** soft + Math.abs(p[2]) ** soft) ** (1 / soft), q = 1 + rough * n1(...p) * 1.6; p.forEach((v, k) => { p[k] = (v / r) * q; });
    const P = [p[0] * w / 2, p[1] * h / 2, p[2] * d / 2]; at.push(...P); /* On a round stone the picture goes along its skin, or it would be drawn out where the side turns away. */ const D = [w, h, d], skin = (c, e) => mix(P[c], e * 0.86 * D[c] * 0.6, clamp01((5 - soft) / 2)); uv.push(skin(a, (i / na) * 2 - 1) / 0.62 + some(seed, 1) * 5, skin(b, (j / nb) * 2 - 1) / 0.62 + some(seed, 2) * 5); }
    const flip = (axis === 1 ? -sign : sign) < 0; for (let j = 0; j < nb; j += 1) for (let i = 0; i < na; i += 1) { const k = base + j * (na + 1) + i, l = k + na + 1; index.push(...(flip ? [k, l, k + 1, l, l + 1, k + 1] : [k, k + 1, l, l, k + 1, l + 1])); } };
  const [x, y, z] = cuts; side(2, 1, 0, 1, x, y); if (!open.includes('b')) side(2, -1, 0, 1, x, y); side(1, 1, 0, 2, x, z); if (!open.includes('d')) side(1, -1, 0, 2, x, z); side(0, 1, 2, 1, z, y); side(0, -1, 2, 1, z, y);
  // `side(0, …)` runs along z: its turn is the other way round.
  const half = (z * y) * 6; for (let k = index.length - 2 * half; k < index.length; k += 3) [index[k + 1], index[k + 2]] = [index[k + 2], index[k + 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); return g;
}
/** Corners that lie together share their light, or every block would have ruled edges. */
function smoothed(g) {
  g.computeVertexNormals(); const p = g.getAttribute('position'), n = g.getAttribute('normal'), same = new Map();
  for (let i = 0; i < p.count; i += 1) { const k = `${Math.round(p.getX(i) * 2e3)},${Math.round(p.getY(i) * 2e3)},${Math.round(p.getZ(i) * 2e3)}`; if (!same.has(k)) same.set(k, []); same.get(k).push(i); }
  for (const l of same.values()) { if (l.length < 2) continue; let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const s = 1 / (Math.hypot(x, y, z) || 1); for (const i of l) n.setXYZ(i, x * s, y * s, z * s); } return g;
}
const TONES = ['#9d9a95', '#86847f', '#aaa59c', '#928c85', '#7d7b79', '#a39b8e', '#96938f'].map((c) => new THREE.Color(c));
/**
 * Many stones as one mesh. Each: { geometry, put(v) puts a corner in its place, moss 0 to 1, wet, tone, ao(v, n) }.
 * On every corner: its tone and shade; how mossy and how wet (`own`).
 */
export function masonry(list) {
  const at = [], normal = [], uv = [], paint = [], own = [], index = [], v = V(0, 0, 0), n = V(0, 0, 0), c = new THREE.Color();
  for (const { geometry: g, put, moss = 0.3, wet = 0, tone = 0, ao = null, light = 1 } of list) {
    const p = g.getAttribute('position'), b = at.length / 3; for (let i = 0; i < p.count; i += 1) { put(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } smoothed(g); const m = g.getAttribute('normal'), t = g.getAttribute('uv');
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(m, i); at.push(v.x, v.y, v.z); normal.push(n.x, n.y, n.z); uv.push(t.getX(i), t.getY(i)); c.copy(TONES[tone % TONES.length]).multiplyScalar(light * (ao ? ao(v, n) : 1)); paint.push(c.r, c.g, c.b); own.push(moss, wet); }
    for (let i = 0; i < g.index.count; i += 1) index.push(b + g.index.getX(i)); g.dispose();
  }
  const g = new THREE.BufferGeometry(); for (const [k, l, s] of [['position', at, 3], ['normal', normal, 3], ['uv', uv, 2], ['color', paint, 3], ['own', own, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, s)); g.setIndex(index); return g;
}
let rock = null;
export function rockStuff() {
  if (rock) return rock; const m = rock = new THREE.MeshStandardMaterial({ map: groundMap('panghat_stone.webp', 1, THREE.SRGBColorSpace), vertexColors: true, roughness: 0.86, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { spots: { value: cloudNoise() }, leaf: { value: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 own; varying vec2 vOwn; varying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = own; vOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vOwn; varying vec3 vOn; varying vec3 vUp; uniform sampler2D spots; uniform sampler2D leaf; float gMoss = 0.0;').replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nfloat tall(vec2 p) { return texture2D(map, p).a + 0.55 * texture2D(map, p * 3.1 + 0.37).a; }')
      .replace('#include <map_fragment>', `vec4 a = texture2D(map, vMapUv), b = texture2D(map, vMapUv * 3.1 + 0.37), w = texture2D(spots, vOn.xz * 0.9 + vOn.y * 0.7), w2 = texture2D(spots, vOn.xy * 2.7 + vOn.z); float fine = dot(b.rgb, vec3(0.333));
  vec3 c = a.rgb * 2.1 * (0.42 + 1.7 * fine) * mix(0.8, 1.16, w.r); c = mix(c, vec3(dot(c, vec3(0.333))) * vec3(0.98, 1.0, 1.0), 0.62) * 0.92;
  // Lichen, pale and round; then moss where rain stays.
  c = mix(c, vec3(0.62, 0.63, 0.5) * (0.6 + 0.8 * fine), 0.5 * smoothstep(0.68, 0.76, w2.g) * smoothstep(-0.2, 0.5, vUp.y)); vec3 lf = texture2D(leaf, vMapUv * 1.7).rgb;
  gMoss = smoothstep(0.62, 0.92, vOwn.x * 0.8 + 0.42 * w.g + 0.3 * w2.r + 0.16 * clamp(vUp.y, -0.4, 1.0) - 0.22 * (a.a - 0.5)); c = mix(c, vec3(0.13, 0.19, 0.035) * (0.4 + 2.6 * dot(lf, vec3(0.333)) * (0.5 + fine)), gMoss * 0.92);
  c *= mix(1.0, 0.5, vOwn.y); diffuseColor.rgb *= c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.9, 0.34, vOwn.y), 1.0, gMoss);')
      .replace('#include <normal_fragment_maps>', LEAN('vMapUv', 'vec2(tall(vMapUv - vec2(0.004, 0.0)) - tall(vMapUv + vec2(0.004, 0.0)), tall(vMapUv - vec2(0.0, 0.004)) - tall(vMapUv + vec2(0.0, 0.004))) * mix(2.6, 1.3, gMoss)')).replace('#include <lights_fragment_end>', DULL(0.4));
  };
  m.customProgramCacheKey = () => 'panghat-rock'; return m;
}
export const forgetRock = () => { rock = null; };

/** Boulders: x, z, how wide, how high, how deep they lie in the slope. Grass stands round their feet. */
export const BOULDERS = [[-3.45, -2.42, 0.34, 0.2, 0.02], [2.75, -2.75, 0.4, 0.22, 0.02], [2.62, -4.1, 0.46, 0.3, 0.06], [2.42, -4.5, 0.26, 0.16, 0.04], [0.22, -3.62, 0.28, 0.16, 0.05], [0.62, -4.36, 0.36, 0.24, 0.12], [-0.44, -5.3, 0.36, 0.13, 0.055], [2.35, -5.7, 0.3, 0.17, 0.04], [-2.6, -1.5, 0.36, 0.2, 0.02], [-1.5, -1.28, 0.2, 0.1, 0]];
/** The steps in the path, worn hollow in the middle; and boulders and pebbles that lie about. */
function stones() {
  const list = [], random = seeded(12);
  STEPS.forEach((o, i) => { const c = Math.cos(o.turn), s = Math.sin(o.turn), high = 0.2, g = stone(o.wide, high, o.deep, i + 3, { soft: 7, rough: 0.07, cuts: [6, 2, 4], open: 'd' }), tilt = 0.03 * (some(i, 5) - 0.5); list.push({ geometry: g, tone: Math.floor(some(i, 7) * 7), light: 1.12, moss: 0.24 + 0.2 * some(i, 8), put: (v) => { const top = v.y > 0 ? 1 : 0, y = o.y + v.y - high / 2 + tilt * v.x - top * 0.016 * (1 - (v.x / (o.wide / 2)) ** 2), a = v.x, b = v.z; v.set(o.x + a * c + b * s, y, o.z - a * s + b * c); }, ao: (v) => mix(0.45, 1, smooth((v.y - o.y + 0.12) / 0.11)) }); });
  // Beside the path and in the slope; then round the brook.
  const spots = BOULDERS;
  spots.forEach(([x, z, w, h, sunk = 0], i) => { const a = some(i, 21) * TAU, c = Math.cos(a), s = Math.sin(a), y0 = land(x, z) - sunk; list.push({ geometry: stone(w * 1.45, h * 1.5, w * 1.05, i + 31, { soft: 3.1, rough: 0.26, cuts: [6, 4, 5], open: 'd' }), tone: i, moss: 0.42 + 0.2 * some(i, 22), put: (v) => v.set(x + v.x * c + v.z * s, y0 + v.y * (0.85 + 0.35 * v.x / w) + h * 0.02, z - v.x * s + v.z * c), ao: (v) => mix(0.42, 1, smooth((v.y - y0 - sunk) / (h * 0.6))) }); });
  const line = new THREE.CatmullRomCurve3(BROOK.map(([x, z]) => V(x, 0, z))); for (let i = 0; i < 40; i += 1) { const k = 0.12 + 0.72 * random(), p = line.getPointAt(k), t = line.getTangentAt(k), e = (random() < 0.5 ? -1 : 1) * BANK * (0.62 + 0.85 * random()), x = p.x + t.z * e, z = p.z - t.x * e, w = 0.07 + 0.17 * random() ** 1.8, a = random() * TAU, c = Math.cos(a), s = Math.sin(a), y0 = Math.max(land(x, z), WATER - 0.05), small = w < 0.14; list.push({ geometry: stone(w * 1.25, w * 0.7, w, i + 71, { soft: 2.7, rough: 0.12, cuts: small ? [3, 1, 2] : [4, 2, 3], open: 'd' }), tone: i, light: 1.08, moss: 0.12 + 0.28 * random(), wet: y0 < M - 0.05 ? 0.75 : 0.1, put: (v) => v.set(x + v.x * c + v.z * s, y0 + v.y + w * 0.14, z - v.x * s + v.z * c), ao: (v) => mix(0.55, 1, smooth((v.y - y0) / (w * 0.35))) }); }
  const m = quiet(new THREE.Mesh(masonry(list), rockStuff()), true); m.frustumCulled = false; return m;
}

/* -------------------------------------------------------------- the water -- */

/** Ripples as numbers: how the water leans two ways (red, green), two finer ones (blue, alpha). They repeat without a seam. */
let small = null;
export function ripples(N = 256) {
  if (small) return small; const data = new Uint8Array(N * N * 4), a = billow(301, 5, 4), b = billow(317, 13, 3), h = new Float32Array(N * N), f = new Float32Array(N * N); for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { h[j * N + i] = 1 - Math.abs(2 * a(i / N, j / N) - 1); f[j * N + i] = b(i / N, j / N); }
  const d = (l, i, j) => l[((j + N) % N) * N + ((i + N) % N)]; for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const k = (j * N + i) * 4, w = (l, s) => [clamp01(0.5 + s * (d(l, i + 1, j) - d(l, i - 1, j))), clamp01(0.5 + s * (d(l, i, j + 1) - d(l, i, j - 1)))]; const [x, y] = w(h, 7), [p, q] = w(f, 6); data.set([255 * x, 255 * y, 255 * p, 255 * q], k); }
  small = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); small.wrapS = small.wrapT = THREE.RepeatWrapping; small.magFilter = THREE.LinearFilter; small.minFilter = THREE.LinearMipmapLinearFilter; small.generateMipmaps = true; small.anisotropy = 8; small.needsUpdate = true; return small;
}
export const forgetRipples = () => { small?.dispose(); small = null; };
/** Where a drop has just fallen into water: x, z (in the water's own numbers), when, how hard. */
export const DROPS = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) };
/**
 * Water. `mirror`: the cube of pictures; `ripple` how lively; `tile` how many metres its ripples repeat in; `flow` which way it runs;
 * `murk` its own colour and how soon it hides the bottom; `glow` what the sky's light does in it; `spark` how much sun breaks on it. Attribute `deep`: how deep at that corner, metres.
 */
export function watered(mirror, { ripple = 0.1, tile = 1.1, flow = [0, 0.06], murk = [0.05, 0.075, 0.05], thick = 7, spark = 1, rings = false, banks = 0, cool = false } = {}) {
  const u = { ...U, ...mirror, waves: { value: ripples() }, ripple: { value: ripple }, murk: { value: new THREE.Color(...murk) }, spark: { value: spark }, shade: { value: 1 }, drops: DROPS };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute float deep; varying float vDeep; varying vec3 vRoom; varying vec2 vOn; varying vec3 vEye;\nvoid main() { vDeep = deep; vRoom = position; vOn = uv; vec4 w = modelMatrix * vec4(position, 1.0); vEye = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `precision highp float; varying float vDeep; varying vec3 vRoom; varying vec2 vOn; varying vec3 vEye; uniform samplerCube mirror0; uniform samplerCube mirror1; uniform float turnedTo; uniform sampler2D waves; uniform float beat; uniform float ripple; uniform vec3 murk; uniform float spark; uniform float shade; uniform vec3 sunHue; uniform vec3 skyHue; uniform vec4 drops[6];
vec3 seen(vec3 d, float soft) { vec3 a = textureLod(mirror0, d, soft).rgb, b = textureLod(mirror1, d, soft).rgb; return min(mix(a, b, turnedTo), vec3(4.0)); }
void main() {
  if (vDeep < 0.0) discard; vec2 p = vOn / ${tile.toFixed(2)}, go = vec2(${flow[0].toFixed(3)}, ${flow[1].toFixed(3)}) * beat; vec4 a = texture2D(waves, p - go), b = texture2D(waves, p.yx * 1.63 + 0.31 - go.yx * 1.4 + beat * 0.013), c = texture2D(waves, p * 3.7 - go * 2.6);
  vec2 l = (a.rg - 0.5) * 1.5 + (b.gr - 0.5) + (c.ba - 0.5) * 0.3; float ring = 0.0;
${rings ? '  for (int i = 0; i < 6; i += 1) { vec2 o = vRoom.xz - drops[i].xy; float t = beat - drops[i].z, r = length(o); if (t < 0.0 || t > 3.2) continue; float w = (r - t * 0.42) * 26.0, k = drops[i].w * exp(-t * 1.25) * exp(-w * w * 0.045) * smoothstep(0.0, 0.05, r); l += normalize(o + 1e-5) * cos(w) * k * 7.0; ring += k * max(0.0, sin(w)); }' : ''}
  vec3 n = normalize(vec3(-l.x * ripple, 1.0, -l.y * ripple)), e = normalize(vEye); float up = max(0.02, dot(e, n)), F = 0.03 + 0.97 * pow(1.0 - up, 5.0); F = mix(F, 1.0, 0.06);
  vec3 r = reflect(-e, n); r.y = abs(r.y); vec3 sky = seen(r, 0.6 + 2.0 * ripple);${banks ? ` { float low = smoothstep(${(banks + 0.12).toFixed(2)}, ${(banks - 0.12).toFixed(2)}, r.y + 0.5 * (a.r - 0.5)); sky = mix(sky, vec3(0.055, 0.085, 0.018) * (sunHue * 1.5 + skyHue) * (0.7 + 0.9 * b.r), low * 0.9); }` : ''}${cool ? ' sky /= 0.75 + 0.6 * dot(sky, vec3(0.333)); sky = sky * mix(vec3(0.86, 0.95, 0.92), vec3(0.42, 0.7, 1.0), ' + Number(cool).toFixed(2) + ') * (0.4 + 1.1 * b.r); sky += vec3(0.0, 0.035, 0.05) * skyHue;' : ''}
  float hide = 1.0 - exp(-vDeep * ${thick.toFixed(1)}); vec3 own = murk * (sunHue * 0.7 + skyHue * 0.9) * shade;
  // The sun breaks on the ripples: a broad warm sheen, and in it single points that come and go.
  vec3 s = normalize(vec3(-0.34, 0.42, -0.84)); float h = max(0.0, dot(r, s)); vec2 q = vOn * 21.0 + l * 2.0; vec2 cell = floor(q); float who = fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5), blink = pow(0.5 + 0.5 * sin(beat * (2.0 + 5.0 * who) + who * 60.0), 9.0); vec2 o = fract(q) - 0.5 - 0.5 * (vec2(who, fract(who * 7.3)) - 0.5); float dot0 = exp(-dot(o, o) * 60.0) + 0.6 * exp(-abs(o.x) * 9.0 - abs(o.y) * 60.0) + 0.6 * exp(-abs(o.y) * 9.0 - abs(o.x) * 60.0);
  float grow = clamp(2.2 - fwidth(q.x) * 1.2, 0.0, 1.0); vec3 light = sunHue * spark * (${cool ? '0.06' : '0.5'} * pow(h, 14.0) + 7.0 * pow(h, 9.0) * step(0.62, who) * blink * dot0 * grow + 2.4 * pow(h, 90.0));
  float edge = smoothstep(0.0, 0.018, vDeep); float alpha = mix(hide, 1.0, F) * edge; vec3 col = (own * hide * (1.0 - F) + sky * F + light + skyHue * ring * 0.12) * edge;
  gl_FragColor = vec4(col, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
  }); return m;
}

/** The brook: a sheet of water that lies in its bed; where the bed is higher it is not seen. */
function water(mirror) {
  const line = new THREE.CatmullRomCurve3(BROOK.map(([x, z]) => V(x, 0, z))), at = [], uv = [], deep = [], index = [], N = 70, W = 6, long = line.getLength();
  for (let i = 0; i <= N; i += 1) { const k = i / N, p = line.getPointAt(k), t = line.getTangentAt(k); for (let j = 0; j <= W; j += 1) { const e = ((j / W) * 2 - 1) * 0.6, x = p.x + t.z * e, z = p.z - t.x * e; at.push(x, WATER, z); uv.push(e, k * long); deep.push(WATER - land(x, z)); } }
  for (let i = 0; i < N; i += 1) for (let j = 0; j < W; j += 1) { const a = i * (W + 1) + j, b = a + W + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['uv', uv, 2], ['deep', deep, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); const m = watered(mirror, { ripple: 0.075, tile: 0.85, flow: [0, 0.14], murk: [0.03, 0.045, 0.025], thick: 5, spark: 1, banks: 0.3 }); m.side = THREE.DoubleSide; const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = 1; return mesh;
}

export class Land {
  constructor(set, mirror) { this.lie = lie(); this.ground = ground(this.lie); this.stones = stones(); this.brook = water(mirror); set.add(this.ground, this.stones, this.brook); this.drawn = [this.ground, this.stones]; }
  remove() { this.lie.dispose(); forgetRock(); forgetRipples(); }
}
