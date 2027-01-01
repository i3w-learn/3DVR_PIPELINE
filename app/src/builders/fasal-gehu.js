/**
 * What grows in the farm yard of "The Little Red Hen": her wheat, the great field behind, grass.
 *
 * All of it is one kind of thing (`Cards`): upright pictures of plants, some hundreds in one draw
 * call, each standing at its own place, each with its own height, tone and way of bowing in the wind.
 *
 * HER WHEAT is the same plants through all their ages. A few numbers say how old they are: how far
 * along each row the shoots have come up (`pop`), how tall they stand (`tall`), how far the gold has
 * gone over them from left to right (`gold`), how far they are cut (`cut`). In the picture of a plant
 * the green one and the ripe one lie side by side, stalk upon stalk, so one really ripens. It is one
 * picture for one plant: so her field is of single plants, with air between them.
 * The pictures: textures/fasal_gehu.webp, drawn by tools/build/fasal-pictures.js.
 *
 * Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { BED, DECK, SEAT, SOLID, TAU, U, V, bed, clamp01, land, mix, quiet, some } from './fasal-stuff.js';

/** The pictures of the wheat: [left, foot, wide, tall] as parts of the sheet. */
const WHEAT = [0, 1, 2, 3].map((i) => [i * 0.25, 1 / 3, 0.125, 2 / 3]);
/** The four pictures of the grass sheet. */
const THICK = [0, 0.5, 0.5, 0.5], LOOSE = [0.5, 0.5, 0.5, 0.5], FERN = [0, 0, 0.5, 0.5], BLOOMS = [[0.5, 0.25, 0.25, 0.25], [0.75, 0.25, 0.25, 0.25], [0.5, 0, 0.25, 0.25]];

/** `list`: { x, y, z, turn, wide, tall, tile, tint, own, row, u, kind }. kind 0: grass; 1: her wheat, sown in a row; 2: her wheat, that fills the field when it is tall; 3: the great field. */
function cards(list, map, own, rows = 2) {
  const at = [], uv = [], index = []; for (let i = 0; i <= rows; i += 1) for (const x of [-0.5, 0.5]) { at.push(x, i / rows, 0); uv.push(x + 0.5, i / rows); } for (let i = 0; i < rows; i += 1) { const a = i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.instanceCount = list.length;
  const c = new THREE.Color(), put = (name, n, of) => { const a = new Float32Array(list.length * n); list.forEach((s, i) => a.set(of(s), i * n)); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, n)); }; put('spot', 4, (s) => [s.x, s.y, s.z, s.turn]); put('size', 4, (s) => [s.wide, s.tall, s.own, s.kind]); put('tile', 4, (s) => s.tile); put('hue', 3, (s) => { c.set(s.tint ?? '#ffffff'); return [c.r * (s.light ?? 1), c.g * (s.light ?? 1), c.b * (s.light ?? 1)]; }); put('grown', 2, (s) => [s.row ?? 0, s.u ?? 0]);
  const m = new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.4, alphaToCoverage: true, ...SOLID }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, own);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 spot; attribute vec4 size; attribute vec4 tile; attribute vec3 hue; attribute vec2 grown; uniform float beat; uniform float wind; uniform vec3 pop; uniform float tall; uniform float gold; uniform float cut; uniform float laid; uniform float great; uniform vec4 bow[4]; varying vec4 vGrow; varying vec3 vHue; varying vec2 vPic; float high0; float fall0; vec4 tile0;
float jump(float k) { k = clamp(k, 0.0, 1.0); return k <= 0.0 ? 0.0 : 1.0 + 2.4 * pow(k - 1.0, 3.0) + 1.4 * (k - 1.0) * (k - 1.0); }`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
  fall0 = 0.0; float kind = size.w, ripe = 0.0, flip = step(0.5, fract(size.z * 7.0)); high0 = size.y; tile0 = tile; float wide0 = size.x;
  if (kind > 0.5 && kind < 2.5) { float r = grown.x, p = r < 0.5 ? pop.x : r < 1.5 ? pop.y : pop.z, late = 0.16 * size.z, up = clamp((tall - late * 0.5) / (1.0 - 0.08), 0.0, 1.0); up = up * up * (3.0 - 2.0 * up); float young = kind < 1.5 ? jump((p - grown.y) * 7.0) * (0.17 + 0.05 * size.z) : 0.0; ripe = clamp((gold - grown.y) * 4.0 - size.z * 0.4 + 0.2, 0.0, 1.0);
    if (up > 0.16) { high0 = size.y * up; wide0 = size.x * mix(0.2, 1.0, up); } else { high0 = young * (1.0 + up * 3.4); wide0 = high0 * 1.05; tile0 = vec4(size.z < 0.5 ? 0.0 : 0.25, 0.0, 0.25, 0.3333); }
    fall0 = clamp((cut - grown.y - 0.03 * size.z) * 7.0, 0.0, 1.0); fall0 *= fall0;
    if (laid > grown.y + 0.03 * size.z) { fall0 = 0.0; high0 = kind < 1.5 ? 0.2 : 0.0; wide0 = 0.2; tile0 = vec4(0.5, 0.0, 0.25, 0.3333); ripe = 0.0; } }
  if (kind > 2.5) ripe = clamp(great * 1.5 - size.z * 0.5, 0.0, 1.0);
  vMapUv = tile0.xy + vec2(mix(uv.x, 1.0 - uv.x, flip), uv.y) * tile0.zw; vPic = vMapUv; vGrow = vec4(uv.y, ripe, kind, step(0.33, tile0.y)); vHue = hue;`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(0.0, 0.82, 0.55));')
      .replace('#include <begin_vertex>', `vec3 transformed = vec3(position.x * wide0 * cos(spot.w), position.y * high0, position.x * wide0 * sin(spot.w) * -1.0);
  { float h = uv.y * uv.y, gust = 0.5 + 0.5 * sin(spot.x * 0.7 - beat * 0.95 + spot.z * 0.4), way = wind * (0.05 + 0.3 * gust * gust + 0.09 * sin(beat * 2.2 + spot.x * 3.1 + size.z * 6.0)); transformed.x += h * (0.5 + 0.5 * uv.y) * high0 * way; transformed.z += h * high0 * wind * 0.12 * sin(beat * 1.6 + spot.z * 2.3 + size.z * 9.0); transformed.y -= h * high0 * way * way * 0.5;
    for (int i = 0; i < 4; i += 1) { vec2 o = spot.xz - bow[i].xz; float k = bow[i].w * smoothstep(bow[i].y, bow[i].y * 0.25, length(o)); transformed.xz += normalize(o + 1e-4) * k * h * high0 * 0.55; transformed.y -= k * uv.y * high0 * 0.3; } }
  // Cut, it sinks over to the right and lies on the stubble.
  if (fall0 > 0.0) { float a = fall0 * 1.42, y0 = transformed.y; transformed.y = y0 * cos(a) + 0.05 * fall0 * size.z; transformed.x += y0 * sin(a) * 0.75; transformed.z += y0 * sin(a) * 0.4 * (size.z - 0.2); }
  transformed += spot.xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vGrow; varying vec3 vHue; varying vec2 vPic; uniform vec3 air;')
      .replace('#include <map_fragment>', `float far0 = vGrow.z > 2.5 ? 1.6 : 0.0; vec4 leaf = texture2D(map, vMapUv, far0); if (vGrow.w > 0.5 && vGrow.z > 0.5) { vec4 old = texture2D(map, vMapUv + vec2(0.125, 0.0), far0); leaf = mix(leaf, old, vGrow.y); } diffuseColor *= leaf;`)
      .replace('#include <alphatest_fragment>', '{ vec2 dx = dFdx(vPic * 1500.0), dy = dFdy(vPic * 1500.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.4 * lod)); }\n#include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vHue * mix(0.34, 1.08, smoothstep(0.0, 0.62, vGrow.x)) * (vGrow.z < 0.5 ? vec3(0.62, 0.66, 0.5) : vec3(0.84));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
      .replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { vec3 lit = reflectedLight.directDiffuse / max(vec3(0.02), diffuseColor.rgb); float to = max(0.0, dot(normalize(vViewPosition), -directionalLights[0].direction)); outgoingLight += diffuseColor.rgb * mix(vec3(0.9, 1.0, 0.3), vec3(1.0, 0.8, 0.4), vGrow.y) * lit * smoothstep(0.3, 1.0, vGrow.x) * (0.16 + 0.8 * to * to); }
#endif
#include <opaque_fragment>
  // The great field is far: it lies in the air, soft and pale.
  if (vGrow.z > 2.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, air * mix(vec3(0.4, 0.5, 0.36), vec3(0.72, 0.55, 0.3), vGrow.y), mix(0.42, 0.72, smoothstep(9.0, 17.0, vViewPosition.z)));`);
  };
  m.customProgramCacheKey = () => 'fasal-cards'; const mesh = quiet(new THREE.Mesh(g, m), true); mesh.frustumCulled = false; return mesh;
}
const still = (own) => ({ pop: { value: V(-1, -1, -1) }, tall: { value: 0 }, gold: { value: -1 }, cut: { value: -1 }, laid: { value: -1 }, bow: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0.4, -99, 0)) }, ...own });

/** Where her plants stand: `u` along the row, `v` from front to back. */
export const PLANTS = 13;
export const plant = (r, i, out) => bed(0.085 + (i / (PLANTS - 1)) * 0.86, BED.rows[r], out);

export class Growth {
  constructor(set) {
    // Her field.
    const mine = this.mine = still(), sheet = groundMap('fasal_gehu.webp', 1, THREE.SRGBColorSpace); sheet.wrapS = sheet.wrapT = THREE.ClampToEdgeWrapping; this.sheet = sheet; const list = [], p = [0, 0, 0], tints = ['#ffffff', '#f4f6dc', '#fff2d6', '#e6efcf']; let n = 0;
    // Each sown grain becomes a tuft of single stalks; between the rows a few that sowed themselves. At the edges of the plot it stands thin.
    const sow = (u, v, row, kind, spread, k) => { for (let q = 0; q < k; q += 1) { const a = some(n, 41) * TAU, d = spread * Math.sqrt(some(n, 42)); bed(u, v, p); const x = p[0] + Math.cos(a) * d, z = p[2] + Math.sin(a) * d * 0.9, rim = Math.min(u, 1 - u), high = 1.62 * mix(0.74, 1, clamp01(rim / 0.2)) * mix(0.7, 1.04, some(n, 44)) * (0.93 + 0.07 * Math.sin(x * 3.1 + z * 2.2)); list.push({ x, y: land(x, z) - BED.deep - 0.02, z, turn: 0.7 * (some(n, 43) - 0.5), wide: high * 0.26, tall: high, tile: WHEAT[Math.floor(some(n, 48) * 4)], tint: tints[n % 4], own: some(n, 49), row, u, kind: q ? 2 : kind }); n += 1; } };
    BED.rows.forEach((v, r) => { for (let i = 0; i < PLANTS; i += 1) sow(0.085 + (i / (PLANTS - 1)) * 0.86, v, r, 1, 0.075, some(i, r + 90) < 0.16 ? 2 : 5); });
    for (const v of [0.33, 0.67]) for (let i = 0; i < PLANTS; i += 1) sow(0.11 + ((i + 0.5) / PLANTS) * 0.8, v + 0.05 * (some(n, 45) - 0.5), v < 0.5 ? 0 : 1, 2, 0.08, some(i, 97) < 0.4 ? 0 : 1);
    this.wheat = cards(list, sheet, mine, 4); this.count = list.length;
    // The great field: thick at its front, thinner behind, where the ground itself carries its colour.
    const wide = []; for (const [z, half, gap, tall] of [[-7.7, 8.5, 0.17, 0.62], [-8.0, 9, 0.19, 0.7], [-8.5, 10, 0.24, 0.74], [-9.3, 11.5, 0.32, 0.78]]) for (let x = -half; x < half; x += gap) { const a = x + gap * (some(n, 51) - 0.5), b = z + 0.35 * (some(n, 52) - 0.5); if (a > -8.4 && a < -1.3 && b > -9.0) { n += 1; continue; } wide.push({ x: a, y: land(a, b) - 0.05, z: b, turn: 0.5 * (some(n, 53) - 0.5), wide: tall * 0.4, tall: tall * (0.86 + 0.28 * some(n, 54)), tile: WHEAT[Math.floor(some(n, 55) * 4)], tint: tints[n % 4], light: 0.92, own: some(n, 56), kind: 3 }); n += 1; } this.broad = still(); this.great = cards(wide, sheet, this.broad, 1);
    // Grass, where nobody walks: at the edges of the yard, round the feet of things, by the water; with small flowers in it.
    const grass = [], put = (x, z, tall, tile = THICK, light = 1) => { const g = ['#dfe8b4', '#c4d894', '#f0e2a4', '#aecb84'][Math.floor(some(n, 61) * 4)]; grass.push({ x, y: land(x, z) - 0.015, z, turn: 1.3 * (some(n, 62) - 0.5), wide: tall * (tile === THICK ? 1.25 : 1.0), tall, tile, tint: g, light, own: some(n, 63), kind: 0 }); n += 1; }, some3 = (i) => [some(i, 64), some(i, 65), some(i, 66)], /* nothing grows on the terrace, nor where one of the three lies */ off = (x, z) => (x > DECK.x0 - 0.12 && x < DECK.x1 + 0.1 && z < DECK.z0 + 0.1 && z > DECK.z1 - 0.1) || Math.hypot((x - SEAT.dog[0]) / 1.5, z - SEAT.dog[1]) < 0.62 || Math.hypot(x - SEAT.tub[0], z - SEAT.tub[1]) < 0.6;
    for (let i = 0; i < 230; i += 1) { const [a, b, c] = some3(i), left = i % 2, x = left ? -3.7 - 4.3 * a : 2.95 + 5.0 * a, z = mix(-7.2, -1.2, b); if (left && x < -2.2 && z < -5.0) continue; if (Math.hypot(x - SEAT.tree[0], z - SEAT.tree[1]) < 0.3 || Math.hypot(x - SEAT.oven[0], z - SEAT.oven[1]) < 0.7 || off(x, z)) continue; put(x, z, 0.13 + 0.13 * c, c > 0.9 ? LOOSE : c < 0.08 ? FERN : THICK, 0.95); }
    for (let i = 0; i < 80; i += 1) { const [a, b, c] = some3(i + 300), x = mix(-1.0, 8, a), z = mix(-7.65, -6.5, b); if (off(x, z)) continue; put(x, z, 0.16 + 0.14 * c, c > 0.86 ? LOOSE : THICK, 0.9); }
    for (const [cx, cz, r, m, t] of [[-1.72, -3.95, 0.14, 7, 0.13], [-1.76, -4.5, 0.2, 6, 0.15], [-0.86, -5.3, 0.2, 5, 0.15], [1.66, -4.0, 0.2, 7, 0.15], [-4.3, -4.6, 0.3, 7, 0.2]]) for (let i = 0; i < m; i += 1) { const a = (i / m) * 6.283 + some(n, 67), q = r * (0.8 + 0.5 * some(n, 68)); put(cx + Math.cos(a) * q, cz + Math.sin(a) * q, t * (0.7 + 0.6 * some(n, 69)), THICK, 0.9); }
    // On the banks of her plot, and along its foot: short tufts, thick here and thin there.
    for (let i = 0; i < 74; i += 1) { const a = some(i, 71), e = i % 4, w = 0.075 + 0.07 * some(i, 72), [u, v] = e === 0 ? [a, -w / 1.48] : e === 1 ? [a, 1 + w / 1.48] : e === 2 ? [-w / 1.67, a] : [1 + w / 1.67, a]; if ((e === 2 && Math.abs(v - 0.142) < 0.1) || some(i, 73) < 0.25) continue; bed(u, v, p); const t = 0.06 + 0.085 * some(i, 74) ** 2; grass.push({ x: p[0], y: land(p[0], p[2]) + 0.03, z: p[2], turn: 1.2 * (some(i, 75) - 0.5), wide: t * 1.5, tall: t, tile: THICK, tint: ['#dfe8b4', '#c4d894', '#f0e2a4'][i % 3], light: 0.95, own: some(i, 76), kind: 0 }); }
    // Close to us, left and right: high tufts with flowers, the nearest of all.
    for (const [x, z, t, tile] of [[-2.86, -1.52, 0.26, THICK], [-2.8, -1.3, 0.2, THICK], [-2.96, -1.7, 0.3, LOOSE], [-2.9, -1.4, 0.26, BLOOMS[0]], [2.02, -1.3, 0.3, THICK], [2.24, -1.42, 0.34, LOOSE], [1.84, -1.18, 0.22, THICK], [2.1, -1.38, 0.3, BLOOMS[1]], [3.1, -2.5, 0.24, BLOOMS[2]], [3.5, -3.2, 0.24, BLOOMS[0]], [-4.4, -2.7, 0.26, BLOOMS[1]], [-2.1, -4.7, 0.2, BLOOMS[2]], [1.62, -5.6, 0.22, BLOOMS[1]], [-0.05, -5.5, 0.2, BLOOMS[0]]]) put(x, z, t, tile, 1.1);
    const green = this.green = groundMap('panghat_grass.webp', 1, THREE.SRGBColorSpace); green.wrapS = green.wrapT = THREE.ClampToEdgeWrapping; this.lawn = still(); this.grass = cards(grass, green, this.lawn, 1); set.add(this.great, this.grass, this.wheat); this.triangles = [this.wheat, this.great, this.grass].map((m) => m.geometry.index.count / 3 * m.geometry.instanceCount);
  }
  show({ pop, tall, gold, cut, laid = cut }) { this.mine.laid.value = laid; this.mine.pop.value.set(...pop); this.mine.tall.value = tall; this.mine.gold.value = gold; this.mine.cut.value = cut; }
  /** The wheat gives way: spot `i`, at (x, z), how wide, how much. */
  bow(i, x, z, r, k) { this.mine.bow.value[i].set(x, r, z, k); }
  /** A gust goes over the great field: `k` how strong, where across. */
  wide(k, x = 0) { this.broad.bow.value[0].set(x, 3.4, -10, k); }
  remove() { this.sheet.dispose(); this.green.dispose(); }
}
