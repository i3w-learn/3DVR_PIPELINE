/**
 * The ground of "The Hare and the Tortoise" (pagdandi.js): the sandy path across
 * the picture, from the ribbon on the left to the garland on the right, the meadow on both sides,
 * the brook under the small bridge, the bed between the roots of the old tree, stones.
 *
 * `land(x, z)` is how high the ground is anywhere, `rise(x)` how high a foot stands on the path
 * (on the planks of the bridge where they are). One sheet of ground reaches to the hills; earth, sand and
 * grass are photographs, each read at two sizes, so that no tile is seen to repeat; far off it goes into the same haze as the sky (`FAR`).
 *
 * Stone, moss and water are made as in "Jack and Jill" (panghat-land.js).
 */
import { groundMap } from '../scene/ground-material.js';
import { cloudNoise, lumps } from './manghar-sky.js';
import { DULL, LEAN, masonry, rockStuff, stone, watered } from './panghat-land.js';
import { HAZE, U } from './panghat-stuff.js';
import { TAU, V, clamp01, dots, mix, quiet, smooth, some } from './pagdandi-stuff.js';

/** The level of the path; where things stand along it. */
export const G = 0.36, START = -3, TREE = { x: 0.9, z: -5.15 }, BED = { x: 0.82, z: -4.32, high: 0.56 }, BRIDGE = { x: 3.95, half: 0.72, z: -3.02, wide: 0.82 }, FINISH = 5.9, LANE = { hare: -3.36, tort: -2.74 };
const wave = lumps(7, 11), small = lumps(23, 31), worn = lumps(61, 34), patch = lumps(67, 13);
/** The middle of the path, and the brook. */
export const pathZ = (x) => -3.03 + 0.07 * Math.sin(x * 0.62 + 0.8) + 0.03 * Math.sin(x * 1.7);
const brookX = (z) => BRIDGE.x + 0.55 * Math.sin((z + 3) * 0.42) + 0.12 * Math.sin((z + 3) * 1.3), half = (z) => 0.4 + 0.06 * Math.sin(z * 2.3) + 0.05 * Math.sin(z * 5.1);
export const toBrook = (x, z) => Math.abs(x - brookX(z)) / half(z), WATER = G - 0.17;
/** How high the ground is. */
export function land(x, z) {
  const w = wave(x / 19 + 0.5, z / 19 + 0.5) - 0.5, s = small(x / 13 + 0.5, z / 13 + 0.5) - 0.5, d = Math.abs(z - pathZ(x)), on = 1 - smooth((d - 0.5) / 0.35), far = Math.hypot(x - 1, z + 3), back = smooth((-z - 4.4) / 6);
  let y = G + (0.05 * w + 0.045 * s) * (1 - on) + 0.035 * (1 - on) - 0.012 * on + 0.34 * back * (0.6 + w);
  y -= 0.6 * smooth((far - 13) / 20); // the far wood is painted: no hill may look over the hedge
  // The mound before the old tree is the hare's bed.
  y = mix(y, G + BED.high - 0.05 * Math.hypot((x - BED.x) / 0.8, (z - BED.z + 0.1) / 0.6), 1 - smooth((Math.hypot((x - BED.x) / 1.16, (z - BED.z + 0.16) / 0.8) - 0.56) / 0.48));
  if (far < 30) { const b = toBrook(x, z); if (b < 2) y -= 0.32 * smooth((1.55 - b) / 0.85); } return y;
}
const arch = (x) => G + 0.045 + 0.085 * Math.sqrt(Math.max(0, 1 - ((x - BRIDGE.x) / (BRIDGE.half * 1.12)) ** 2));
/** How high a foot stands on the path. */
export const rise = (x, z = LANE.tort) => (Math.abs(x - BRIDGE.x) < BRIDGE.half ? arch(x) : land(x, z));
/** The same for a foot or a body that comes on to the bridge or off it: the step up is gone over `soft` metres. */
export const tread = (x, z = LANE.tort, soft = 0.24) => { const k = smooth((BRIDGE.half + soft / 2 - Math.abs(x - BRIDGE.x)) / soft); return k <= 0 ? land(x, z) : mix(Math.max(land(x, z), G - 0.03), arch(x), k); };
export const lean = (x, z, e = 0.12) => V(land(x - e, z) - land(x + e, z), 2 * e, land(x, z - e) - land(x, z + e)).normalize();
/** How trodden a spot is, 0 grass to 1 bare. */
export function bare(x, z) { const n = worn(x / 14 + 0.5, z / 14 + 0.5) - 0.5, m = patch(x / 14 + 0.5, z / 14 + 0.5) - 0.5; return Math.max(x > -13 && x < 15 ? 1 - smooth((Math.abs(z - pathZ(x)) - 0.6 + 0.26 * n + 0.12 * m) / 0.2) : 0, 0.7 * (1 - smooth((Math.hypot((x - BED.x) / 0.98, (z - BED.z + 0.06) / 0.34) - 0.72 + 0.3 * n) / 0.3))); }

/** Haze over all that is far, put on after the curve of the screen, as the sky is given in its colours. */
export const FAR = (s, dist = 'length(vViewPosition)') => { s.uniforms.beat ??= U.beat; Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 wq = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wq = instanceMatrix * wq;\n#endif\n vHigh = wq.y; }'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vHigh;\n${HAZE}`).replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>\n gl_FragColor.rgb = hazed(gl_FragColor.rgb, ${dist}, vHigh);`); };

const LIE = { x: -14, z: -15, wide: 30, deep: 19 };
/** For each spot near us: how bare it is, how much light gets there, how wet it is. `blots`: [x, z, radius, how much, how soft]. */
function lie(blots, W = 720, H = 456) {
  const data = new Uint8Array(W * H * 4); for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const x = LIE.x + ((i + 0.5) / W) * LIE.wide, z = LIE.z + ((j + 0.5) / H) * LIE.deep, k = (j * W + i) * 4; let light = 1; for (const [a, b, r, much, soft] of blots) { const dx = x - a, dz = z - b, q = r + soft; if (dx > q || dx < -q || dz > q || dz < -q) continue; const d = Math.hypot(dx, dz); if (d < q) light *= 1 - much * (1 - smooth((d - r) / soft)); }
    const b = x > 0.8 && x < 7.8 ? toBrook(x, z) : 9; data[k] = 255 * bare(x, z); data[k + 1] = 255 * light; data[k + 2] = 255 * (1 - smooth((b - 1.05) / 0.75)); data[k + 3] = 255 * clamp01(0.5 + (patch(x / 9 + 0.2, z / 9 + 0.7) - 0.5) * 1.6); }
  return dots(data, W, H);
}
const steps = (from, to, a, b, fine, coarse) => { const l = [a]; for (let v = a; v < b; v += fine) l.push(v + fine); let s = fine; for (let v = l.at(-1); v < to;) { s *= coarse; v += s; l.push(Math.min(v, to)); } s = fine; for (let v = a; v > from;) { s *= coarse; v -= s; l.unshift(Math.max(v, from)); } return l; };
const xs = steps(-95, 95, 2.4, 5.4, 0.19, 1.42), zs = steps(-95, 60, -5.2, -1.9, 0.19, 1.62);
/** The net is finer at brook, mound and path; between its knots the ground is flat. Grass stands on this. */
const knots = new Map();
export function drawn(x, z) {
  const cell = (l, v) => { let i = 0; while (i < l.length - 2 && l[i + 1] < v) i += 1; return [i, clamp01((v - l[i]) / (l[i + 1] - l[i]))]; }, high = (i, j) => { const k = j * 999 + i; if (!knots.has(k)) knots.set(k, land(LX[i], zs[j])); return knots.get(k); }, [i, u] = cell(LX, x), [j, v] = cell(zs, z), a = high(i, j), b = high(i, j + 1), c = high(i + 1, j), d = high(i + 1, j + 1);
  return u + v < 1 ? a + (c - a) * u + (b - a) * v : d + (b - d) * (1 - u) + (c - d) * (1 - v);
}
const LX = (() => { const l = xs.filter((v) => v <= -9 || v >= 2.4); for (let v = -8.7; v < 2.3; v += v > -0.8 && v < 2.2 ? 0.19 : 0.42) l.push(v); return l.sort((a, b) => a - b); })();
function ground(map) {
  const at = [], uv = [], normal = [], index = [], C = LX.length; for (const z of zs) for (const x of LX) { const n = lean(x, z, Math.hypot(x, z) > 16 ? 1.2 : 0.12); at.push(x, land(x, z), z); uv.push(x, z); normal.push(n.x, n.y, n.z); }
  for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < C - 1; i += 1) { const a = j * C + i, b = a + C; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const m = new THREE.MeshStandardMaterial({ map: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace), roughness: 1, metalness: 0 }), srgb = THREE.SRGBColorSpace, u = { lie: { value: map }, soil: { value: groundMap('earth_color.jpg', 1, srgb) }, soilLean: { value: groundMap('earth_normal.jpg', 1) }, sand: { value: groundMap('sand_color.jpg', 1, srgb) }, sandLean: { value: groundMap('sand_normal.jpg', 1) }, spots: { value: cloudNoise() } };
  m.onBeforeCompile = (s) => {
    FAR(s); Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D lie; uniform sampler2D soil; uniform sampler2D soilLean; uniform sampler2D sand; uniform sampler2D sandLean; uniform sampler2D spots; uniform float beat; float gBare = 0.0, gWet = 0.0;')
      .replace('#include <map_fragment>', `vec2 p = vMapUv; vec2 q = (p - vec2(${LIE.x.toFixed(1)}, ${LIE.z.toFixed(1)})) / vec2(${LIE.wide.toFixed(1)}, ${LIE.deep.toFixed(1)}); vec4 ly = texture2D(lie, q); if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) ly = vec4(0.0, 1.0, 0.0, 0.5);
  float off = smoothstep(9.0, 26.0, length(vViewPosition)); vec4 s1 = texture2D(spots, p * 0.071), s2 = texture2D(spots, p.yx * 0.31 + 0.4), s3 = texture2D(spots, p * 0.017 + 0.2); vec3 g1 = texture2D(map, p * 0.62).rgb, g2 = texture2D(map, p.yx * 0.23 + 0.3).rgb, e1 = texture2D(soil, p * 0.5).rgb, e2 = texture2D(soil, p.yx * 1.27 + 0.6).rgb, a1 = texture2D(sand, p * 0.55).rgb, a2 = texture2D(sand, p.yx * 1.9 + 0.3).rgb;
  float bits = dot(e1, vec3(0.33)), bits2 = dot(e2, vec3(0.33)), grain = dot(a1, vec3(0.33)), grain2 = dot(a2, vec3(0.33));
  // The meadow: lush here, thin and yellow there; far off broad swathes of light and dark green.
  vec3 green = mix(g1, g2, 0.4) * mix(vec3(1.1, 1.22, 0.5), vec3(1.5, 1.32, 0.52), smoothstep(0.35, 0.75, s1.g)) * mix(0.75, 1.15, s2.r); green = mix(green, e1 * vec3(0.9, 0.95, 0.5), 0.35 * smoothstep(0.4, 0.8, s2.g) * (1.0 - off)); green *= vec3(0.31, 0.43, 0.27); green *= mix(vec3(1.0), mix(vec3(0.8, 0.95, 0.8), vec3(1.5, 1.3, 0.85), smoothstep(0.35, 0.7, s3.r)), off);
  // The path: fine pale sand, darker where rain has stood, trodden earth and a few small stones at its edges.
  vec3 pale = vec3(0.455, 0.315, 0.175) * (0.55 + 0.62 * grain) * (0.62 + 0.56 * grain2) * mix(0.84, 1.14, s2.r); vec3 earth = vec3(0.34, 0.22, 0.125) * (0.5 + 0.95 * bits) * (0.62 + 0.72 * bits2);
  gBare = smoothstep(0.25, 0.75, ly.r + (bits - 0.42) * 0.6 + (s2.g - 0.5) * 0.25); float mid = smoothstep(0.72, 1.0, ly.r + 0.35 * (s2.b - 0.5)); vec3 trod = mix(earth, pale, mid); float peb = smoothstep(0.6, 0.7, bits2 * 1.12 + 0.14 * s2.b); trod = mix(trod, vec3(0.44, 0.39, 0.33) * (0.6 + 0.7 * grain2), peb * 0.5 * (1.0 - 0.6 * mid)); float rain = smoothstep(0.6, 0.86, ly.a + 0.2 * (s2.g - 0.5)) * (1.0 - low) * gBare; trod *= mix(1.0, 0.66, rain);
  vec3 c = mix(green, trod, gBare); float bed = smoothstep(0.8, 1.0, ly.b); c = mix(c, vec3(0.36, 0.3, 0.22) * (0.35 + 1.3 * bits2) * (0.6 + 0.6 * grain), bed); gWet = max(ly.b, 0.45 * rain); c *= mix(1.0, 0.55, smoothstep(0.1, 0.8, ly.b) * (1.0 - 0.45 * bed));
  // The shades of small clouds go over the far meadow.
  c *= mix(1.0, 0.66, off * smoothstep(0.5, 0.68, texture2D(spots, p * 0.0085 + vec2(beat * 0.0016, 0.2)).r)); diffuseColor.rgb *= c * mix(1.0, ly.g, 0.94);`)
      .replace('uniform float beat; float gBare', 'uniform float beat; uniform float low; float gBare')
      .replace('#include <normal_fragment_maps>', LEAN('p', 'mix((texture2D(soilLean, p * 0.5).rg * 2.0 - 1.0) * 0.7 + (texture2D(soilLean, p.yx * 1.27 + 0.6).gr * 2.0 - 1.0) * 0.5, (texture2D(sandLean, p * 0.55).rg * 2.0 - 1.0) * 0.75 + (texture2D(sandLean, p.yx * 1.9 + 0.3).gr * 2.0 - 1.0) * 0.5, gBare * 0.8) * (1.0 - off)'))
      .replace('#include <lights_fragment_end>', DULL(0.04)).replace('#include <opaque_fragment>', 'outgoingLight += vec3(0.5, 0.56, 0.62) * smoothstep(0.2, 0.8, gWet) * 0.16 * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.0);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'pagdandi-ground'; const mesh = quiet(new THREE.Mesh(g, m), true); mesh.frustumCulled = false; return mesh;
}

/** Stones: x, z, how wide, how high. The snail stands on the first. */
export const PERCH = { x: START + 0.38, z: -3.9, high: 0.74 };
export const BOULDERS = [[PERCH.x, PERCH.z, 0.42, 0.76], [-5.9, -4.5, 0.4, 0.26], [-6.3, -4.35, 0.22, 0.14], [-1.1, -4.6, 0.3, 0.18], [2.62, -4.5, 0.36, 0.24], [2.95, -4.85, 0.24, 0.17], [9.3, -4.6, 0.36, 0.22], [-7.6, -2.05, 0.2, 0.1], [0.2, -2.05, 0.17, 0.09], [7.6, -2.02, 0.2, 0.1], [10.2, -4.4, 0.4, 0.26], [-3.75, -1.95, 0.14, 0.07], [1.75, -1.98, 0.12, 0.06], [2.25, -2.98, 0.115, 0.1]];
function stones() {
  const list = []; BOULDERS.forEach(([x, z, w, h], i) => { const a = i ? some(i, 21) * TAU : 0.3, c = Math.cos(a), s = Math.sin(a), y0 = land(x, z) - 0.03; list.push({ geometry: stone(w * 1.45, h * (i ? 1.5 : 1.9), w * (i ? 1.05 : 1.15), i + 31, { soft: i ? 3.1 : 4.2, rough: i ? 0.24 : 0.12, cuts: w > 0.25 ? [6, 4, 5] : [4, 2, 3], open: 'd' }), tone: i, moss: i === BOULDERS.length - 1 ? 0 : 0.3 + 0.24 * some(i, 22), put: (v) => v.set(x + v.x * c + v.z * s, y0 + v.y * (i ? 0.85 + 0.35 * v.x / w : 1) + (i ? 0.02 * h : 0), z - v.x * s + v.z * c), ao: (v) => mix(0.42, 1, smooth((v.y - y0) / (h * 0.6))) }); });
  // Pebbles in and beside the brook; a few in the sand.
  for (let i = 0; i < 38; i += 1) { const z = -8 + 10 * some(i, 1), e = (some(i, 2) < 0.5 ? -1 : 1) * (0.55 + 0.95 * some(i, 3)), x = brookX(z) + e * half(z), w = 0.07 + 0.16 * some(i, 4) ** 1.8; if (Math.abs(z - BRIDGE.z) < 0.72 && w > 0.12) continue; const a = some(i, 5) * TAU, c = Math.cos(a), s = Math.sin(a), y0 = Math.max(land(x, z), WATER - 0.04); list.push({ geometry: stone(w * 1.25, w * 0.75, w, i + 71, { soft: 2.7, rough: 0.12, cuts: w < 0.14 ? [2, 1, 2] : [3, 2, 3], open: 'd' }), tone: i, light: 1.08, moss: 0.12 + 0.28 * some(i, 6), wet: y0 < WATER + 0.02 ? 0.75 : 0.1, put: (v) => v.set(x + v.x * c + v.z * s, y0 + v.y + w * 0.14, z - v.x * s + v.z * c), ao: (v) => mix(0.55, 1, smooth((v.y - y0) / (w * 0.35))) }); }
  for (let i = 0; i < 30; i += 1) { const x = -9 + 19 * some(i, 11), z = pathZ(x) + (some(i, 12) < 0.5 ? -1 : 1) * (0.44 + 0.24 * some(i, 13)), w = 0.022 + 0.03 * some(i, 14); if (Math.abs(x - BRIDGE.x) < 1.2) continue; list.push({ geometry: stone(w * 1.3, w * 0.8, w, i + 171, { soft: 2.6, rough: 0.14, cuts: [2, 1, 2], open: 'd' }), tone: i, light: 1.1, moss: 0, put: (v) => v.set(x + v.x, land(x, z) + v.y + w * 0.12, z + v.z) }); }
  const make = (part, casts) => { const m = quiet(new THREE.Mesh(masonry(part), rockStuff()), !casts, casts); m.frustumCulled = false; return m; }, big = BOULDERS.length; return [make(list.slice(0, big), true), make(list.slice(big), false)]; // pebbles throw no shadow of their own
}
function water(mirror) {
  const at = [], uv = [], deep = [], index = [], N = 60, W = 6; for (let i = 0; i <= N; i += 1) { const z = -15 + (i / N) * 18.5; for (let j = 0; j <= W; j += 1) { const x = brookX(z) + ((j / W) * 2 - 1) * half(z) * 1.6; at.push(x, WATER, z); uv.push(x - brookX(z), z); deep.push(WATER - land(x, z)); } }
  for (let i = 0; i < N; i += 1) for (let j = 0; j < W; j += 1) { const a = i * (W + 1) + j, b = a + W + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['uv', uv, 2], ['deep', deep, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); const m = watered(mirror, { ripple: 0.085, tile: 0.85, flow: [0, 0.16], murk: [0.03, 0.05, 0.035], thick: 5, spark: 0.28, rings: true, banks: 0.3, cool: 0.5 }); // Clear and shallow: one sees the bed through it, and the sky only softly on it.
  m.fragmentShader = m.fragmentShader.replace('vec3 sky = seen(r, 0.6 + 2.0 * ripple);', 'vec3 sky = min(seen(r, 0.6 + 2.0 * ripple), vec3(0.85));').replace('F = mix(F, 1.0, 0.06);', 'F = 0.34 * mix(F, 1.0, 0.06);').replace('vec3 own = murk * (sunHue * 0.7 + skyHue * 0.9) * shade;', 'vec3 own = vec3(0.05, 0.2, 0.26) * (mix(skyHue, vec3(dot(skyHue, vec3(0.3, 0.5, 0.2))), 0.7) * 1.25 + 0.35) * (0.7 + 0.7 * a.r) * shade; hide = min(1.0, 0.5 * smoothstep(0.0, 0.05, vDeep) + 0.62 * hide);'); m.side = THREE.DoubleSide; const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 1; return mesh;
}
export class Land {
  constructor(set, mirror, blots) { this.lie = lie([...BOULDERS.map(([x, z, w]) => [x + 0.06, z, w * 0.7, 0.5, 0.26]), ...blots]); this.ground = ground(this.lie); this.stones = stones(); this.brook = water(mirror); set.add(this.ground, ...this.stones, this.brook); this.drawn = [this.ground, ...this.stones]; }
  remove() { this.lie.dispose(); }
}
