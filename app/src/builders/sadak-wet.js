/**
 * The wet ground of "Safe on the road": asphalt and footpath after a morning rain.
 *
 * WHAT IT MIRRORS. No second picture of the whole street is drawn for it. A ray from the eye
 * that comes down on the ground goes up again, and is asked where it meets
 *   - one of a few CARDS: upright pictures of what stands in the street (each vehicle, the
 *     traffic light, the people, the dog), taken from the front into one sheet, standing where the thing stands;
 *   - the LAMPS of the traffic lights and the brake lamps, as soft round lights;
 *   - else the houses, trees and sky: a small cube of pictures, taken once.
 * Smooth water in a puddle shows them sharply; rough wet asphalt draws them long and soft, the
 * longer the way was. So it is right for each eye of a headset too.
 *
 * A thing that never changes its shape is pictured once; people and dog a few times a second,
 * one of them in a frame.
 */
import { groundMap } from '../scene/ground-material.js';
import { FAR, KERB, LANE, LOW, NEAR, POST, STOP, U, V, ZEBRA, dots, lumps, mix, quiet, shape, smooth } from './sadak-stuff.js';

/** Layers: what the cube of pictures sees; what the sheet of cards sees at the moment. */
export const STANDS = 7, POSES = 8;
export const CARDS = 9, LAMPS = 6;
const SHEET = 1024, TILE = 256;

export const WET = {
  sheet: { value: null }, town: { value: null }, off: { value: V() }, on: { value: 1 },
  /** Each card: [middle x, foot y, z, there (0 or 1)] and [width, height, tile, 0]. */
  cardAt: { value: Array.from({ length: CARDS }, () => new THREE.Vector4(0, 0, 0, 0)) }, cardSize: { value: Array.from({ length: CARDS }, () => new THREE.Vector4(1, 1, 0, 0)) },
  /** Each lamp: [x, y, z, how wide], its light. */
  lampAt: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, 1, -5, 0.1)) }, lampHue: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) },
  /** The light that the near lamp throws round the foot of its pole. */
  shine: { value: new THREE.Vector3() },
  /** The dry dark under each vehicle: [x, z, half as long, half as wide]. */
  under: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 50, 1, 1)) },
  /** The stripes of the crossing shine one after the other: [how far the light has come, in stripes from the near kerb, how strong, how much all of them glow]. */
  walk: { value: new THREE.Vector3(-9, 0, 0) },
  /** The hopscotch: sun spots in the shade of the leaves [x, z, how wide, how bright it answers a foot]; and how much of it is there. */
  spots: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 50, 0.2, 0)) }, hop: { value: 0 },
  /** Rings in a puddle where it was touched: [x, z, age, how hard]. */
  rings: { value: Array.from({ length: 3 }, () => new THREE.Vector4(0, 0, 99, 0)) },
};

/* ------------------------------------------------------------ pictures -- */

export class Mirror {
  constructor() {
    this.sheet = new THREE.WebGLRenderTarget(SHEET, SHEET, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.LinearSRGBColorSpace }); this.sheet.texture.anisotropy = 2;
    this.cube = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.LinearSRGBColorSpace });
    this.eyes = new THREE.CubeCamera(0.3, 200, this.cube); this.eyes.traverse((o) => o.layers.set(STANDS)); this.lens = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20); this.lens.layers.set(POSES); this.list = []; this.turn = 0; this.took = false; WET.sheet.value = this.sheet.texture; WET.town.value = this.cube.texture;
  }
  /** `thing`: what is pictured; `box`: [width, height, how deep, foot y]; `lives`: pictured again and again. Its card stands at the thing's own place. */
  add(thing, box, lives = false) { const n = this.list.length; if (n >= CARDS) throw new Error('no more cards'); const card = { n, thing, box, lives, there: 1, taken: false, meshes: null }; this.list.push(card); WET.cardSize.value[n].set(box[0], box[1], n, 0); return card; }
  /** Each frame, before the picture itself. */
  tick(set, scene, renderer) {
    WET.off.value.copy(set.position); for (const c of this.list) { const p = c.thing.position; WET.cardAt.value[c.n].set(p.x + (c.box[4] ?? 0), p.y + (c.box[3] ?? 0), p.z + (c.box[5] ?? 0), c.taken && c.thing.visible && c.there ? 1 : 0); if (!Number.isFinite(p.x + p.y + p.z)) WET.cardAt.value[c.n].set(0, 50, 9, 0); /* one broken number would blacken the whole road before it */ }
    if (!renderer) return; if (!this.took) { this.took = true; this.town(set, scene, renderer); }
    const now = this.list.filter((c) => !c.taken && c.thing.visible); if (!now.length) { const live = this.list.filter((c) => c.lives && c.thing.visible); this.turn += 1; if (live.length && this.turn % 3 === 0) now.push(live[(this.turn / 3) % live.length]); } if (now.length) this.draw(now, scene, renderer);
  }
  /** Houses, trees and sky, once. */
  town(set, scene, renderer) { this.quietly(renderer, scene, true, () => { this.eyes.position.set(-0.3, 0.55, -4.6).add(set.position); this.eyes.updateMatrixWorld(true); if (this.eyes.coordinateSystem !== renderer.coordinateSystem) { this.eyes.coordinateSystem = renderer.coordinateSystem; this.eyes.updateCoordinateSystem(); } this.eyes.update(renderer, scene); }); }
  draw(cards, scene, renderer) {
    this.quietly(renderer, scene, false, () => { for (const c of cards) {
      const { thing, box: [w, h, d, y = 0, x = 0] } = c, l = this.lens, tx = (c.n % 4) * TILE, ty = Math.floor(c.n / 4) * TILE, seen = []; l.left = -w / 2; l.right = w / 2; l.bottom = 0; l.top = h; l.near = 0.01; l.far = d * 2 + 0.02; l.updateProjectionMatrix(); thing.getWorldPosition(l.position); l.position.x += x; l.position.y += y; l.position.z += d; l.quaternion.identity(); l.updateMatrixWorld(true);
      thing.traverseVisible((o) => { if (o.isMesh && !o.userData.noMirror) { o.layers.enable(POSES); seen.push(o); } }); renderer.setRenderTarget(this.sheet); this.sheet.viewport.set(tx, ty, TILE, TILE); this.sheet.scissor.set(tx, ty, TILE, TILE); this.sheet.scissorTest = true; renderer.setRenderTarget(this.sheet); renderer.clear(); renderer.render(scene, l); for (const o of seen) o.layers.disable(POSES); c.taken = true;
    } this.sheet.scissorTest = false; });
  }
  quietly(renderer, scene, sky, work) {
    const was = { target: renderer.getRenderTarget(), xr: renderer.xr.enabled, shadow: renderer.shadowMap.autoUpdate, back: scene.background, tone: renderer.toneMapping, clear: renderer.getClearAlpha(), hue: renderer.getClearColor(new THREE.Color()), auto: renderer.autoClear }; WET.on.value = 0; renderer.toneMapping = THREE.NoToneMapping; renderer.xr.enabled = false; renderer.shadowMap.autoUpdate = false; if (!sky) { scene.background = null; renderer.setClearColor('#000000', 0); renderer.autoClear = false; }
    scene.traverse((o) => { if (o.isLight) { o.layers.enable(STANDS); o.layers.enable(POSES); } }); try { work(); } finally { renderer.setRenderTarget(was.target); renderer.xr.enabled = was.xr; renderer.shadowMap.autoUpdate = was.shadow; scene.background = was.back; renderer.toneMapping = was.tone; renderer.setClearColor(was.hue, was.clear); renderer.autoClear = was.auto; WET.on.value = 1; }
  }
  remove() { this.sheet.dispose(); this.cube.dispose(); WET.sheet.value = WET.town.value = null; }
}

/* ------------------------------------------------------------- ground -- */

/** Where water stands: soft round pools [x, z, wide, deep], on the footpath, in the gutter and in the wheel tracks. */
export const POOLS = { path: [[1.12, -1.58, 0.74, 0.33], [-2.35, -1.25, 0.6, 0.24], [2.1, -2.35, 0.5, 0.18], [-0.15, -0.85, 0.3, 0.12]], road: [[1.75, -3.16, 1.7, 0.26], [-1.1, -3.1, 1.0, 0.16], [-3.4, -3.24, 1.5, 0.28], [0.75, -4.66, 1.5, 0.22], [3.6, -4.9, 1.6, 0.26], [-2.9, -5.15, 1.2, 0.2], [0.9, -6.72, 1.6, 0.17], [-4.6, -6.6, 1.6, 0.22], [4.4, -6.5, 1.4, 0.2]] };
let noise = null;
/** Four soft noises in one picture, for stains, water and grit. */
export function gritty() {
  if (noise) return noise; const n = 256, data = new Uint8Array(n * n * 4), a = lumps(3, 6), b = lumps(5, 13), c = lumps(8, 29), d = lumps(13, 61); for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) { const u = i / n, v = j / n, k = (j * n + i) * 4; data[k] = 255 * (0.55 * a(u, v) + 0.3 * b(u, v) + 0.15 * c(u, v)); data[k + 1] = 255 * (0.6 * b(u, v) + 0.4 * c(u, v)); data[k + 2] = 255 * (0.5 * c(u, v) + 0.5 * d(u, v)); data[k + 3] = 255 * d(u, v); } noise = dots(data, n, n, { repeat: true }); return noise;
}
export const letWetGo = () => { noise?.dispose(); noise = null; };

const MIRRORS = `
uniform sampler2D sheet; uniform samplerCube town; uniform vec3 off; uniform float on; uniform vec4 cardAt[${CARDS}]; uniform vec4 cardSize[${CARDS}]; uniform vec4 lampAt[${LAMPS}]; uniform vec3 lampHue[${LAMPS}]; uniform vec4 rings[3]; uniform vec4 drips[5]; uniform vec4 under[3]; uniform vec3 shine; uniform sampler2D grit; uniform float beat; varying vec3 vHere;
/** What a ray sees that leaves the ground at p towards r; rough: how much it spreads on its way; back: how much of the sky and of the houses comes back (the road drinks most of it, so that it stays dark), while what stands near and the lamps come back whole. */
vec3 mirrored(vec3 p, vec3 r, float rough, vec2 back) {
  float wall = r.z < -0.05 ? min((-8.7 - p.z) / r.z, 16.0) : 16.0; vec3 to = p + vec3(r.x, max(r.y, 0.02), r.z) * max(wall, 0.1) - vec3(-0.3, 0.55, -4.6), far = textureLod(town, to, 1.0 + rough * 11.0).rgb * mix(back.x, back.y, smoothstep(3.8, 2.2, r.y * wall) * smoothstep(12.0, 8.5, abs(p.x + r.x * wall))); /* where the ray meets the houses, seen from where their picture was taken */ vec4 got = vec4(0.0); float nearest = 1e3; if (on < 0.5) return far;
  for (int i = 0; i < ${CARDS}; i += 1) { vec4 a = cardAt[i], s = cardSize[i]; if (a.w < 0.5) continue; float k = (a.z - p.z) / min(r.z, -1e-3); if (k <= 0.0 || k > 9.0) continue; vec3 h = p + r * k; vec2 q = vec2((h.x - a.x) / s.x + 0.5, (h.y - a.y) / s.y); float blur = rough * k; vec2 soft = vec2(blur * 0.5 / s.x, blur * 1.6 / s.y) + 0.004;
    if (q.x < -soft.x || q.x > 1.0 + soft.x || q.y < -soft.y || q.y > 1.0 + soft.y) continue; vec2 tile = vec2(mod(s.z, 4.0), floor(s.z / 4.0)); float lod = clamp(log2(1.0 + blur * 150.0 / max(s.x, s.y)), 0.0, 5.0), rim = exp2(lod) * 0.75 / ${TILE}.0; vec2 w = clamp(q, rim, 1.0 - rim);
    vec4 c = textureLod(sheet, (tile + w) / 4.0, lod); vec2 e = smoothstep(vec2(0.0), soft, q + soft * 0.5) * smoothstep(vec2(0.0), soft, 1.0 + soft * 0.5 - q); c *= e.x * e.y; if (k < nearest) { got = c + got * (1.0 - c.a); nearest = k; } else got += c * (1.0 - got.a); }
  vec3 sum = far * (1.0 - got.a) + got.rgb;
  for (int i = 0; i < ${LAMPS}; i += 1) { vec4 a = lampAt[i]; float k = (a.z - p.z) / min(r.z, -1e-3); if (k <= 0.0) continue; vec2 h = (p + r * k).xy - a.xy; float wide = a.w * 1.15 + rough * k * 0.2, tall = a.w + rough * k * 3.4; vec2 d = h / vec2(wide, tall); float hard = smoothstep(1.35, 0.75, length(h) / a.w), soft = exp(-dot(d, d)) * 1.5; sum += lampHue[i] * mix(hard, soft, smoothstep(0.0, 0.05, rough)); }
  return sum;
}
/** The rings of a drop or a touch: how the water leans. */
vec2 rippled(vec2 p) { vec2 n = vec2(0.0); for (int i = 0; i < 3; i += 1) { vec4 g = rings[i]; if (g.w <= 0.0 || g.z > 4.0 || g.z < 0.0) continue; vec2 d = p - g.xy; float r = length(d), front = g.z * 0.42, w = exp(-pow((r - front * 0.55) / (0.05 + front * 0.42), 2.0)) * exp(-g.z * 1.1) * g.w; n += normalize(d + 1e-4) * sin((r - front) * 62.0) * w * 0.16; }
  for (int i = 0; i < 5; i += 1) { vec4 g = drips[i]; if (g.z < 0.0 || g.z > 2.6) continue; vec2 d = p - g.xy; float r = length(d), front = g.z * 0.24; if (r > front + 0.14) continue; float w = exp(-pow((r - front * 0.6) / (0.03 + front * 0.36), 2.0)) * exp(-g.z * 1.5); n += normalize(d + 1e-4) * sin((r - front) * 95.0) * w * 0.12; } return n; }
`;

/** Wet ground. `kind` 'road' or 'path'. */
function ground(kind) {
  const road = kind === 'road', map = groundMap(road ? 'asphalt_color.jpg' : 'paving_color.jpg', 1, THREE.SRGBColorSpace), bump = groundMap(road ? 'asphalt_normal.jpg' : 'paving_normal.jpg', 1, THREE.NoColorSpace), pools = POOLS[kind];
  for (const m of [map, bump]) { m.wrapS = m.wrapT = THREE.RepeatWrapping; m.anisotropy = 8; }
  const m = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0, envMapIntensity: 0.35 }); m.userData.bump = bump; m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, WET, { grit: { value: gritty() }, bump: { value: bump }, beat: U.beat, drips: U.drips }, { pools: { value: pools.map((p) => new THREE.Vector4(...p)) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHere;').replace('#include <uv_vertex>', `#include <uv_vertex>\n  vMapUv = position.xz * ${road ? '0.42' : '0.55'};`).replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHere = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
#define POOLS ${pools.length}
#define POSTX ${(POST.x + 0.12).toFixed(2)}
#define POSTZ ${POST.z.toFixed(2)}
uniform sampler2D bump; uniform vec4 pools[POOLS]; uniform vec3 walk; uniform vec4 spots[6]; uniform float hop; float gWater = 0.0, gDamp = 0.0, gPaint = 0.0, gGlow = 0.0, gSpot = 0.0; vec2 gGrain = vec2(0.0);
${MIRRORS}
float bars(float a, float b, float x, float per) { float w = max(fwidth(x) / per, 0.0015), f = fract(x / per); return smoothstep(a - w, a + w, f) * (1.0 - smoothstep(b - w, b + w, f)); }
float box(float a, float b, float x) { float w = max(fwidth(x), 0.0015); return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }`)
      .replace('#include <map_fragment>', `
  vec2 at = vHere.xz; vec4 g0 = texture2D(grit, at * 0.11), g1 = texture2D(grit, at * 0.47 + 0.3), g2 = texture2D(grit, at * 2.3); vec3 base = texture2D(map, vMapUv).rgb, fine = texture2D(map, vMapUv * 2.7 + 0.37).rgb;
  { float deep = -1.0; for (int i = 0; i < POOLS; i += 1) { vec2 d = (at - pools[i].xy) / pools[i].zw; deep = max(deep, 1.0 - length(d)); } deep += (g1.r - 0.5) * 0.9 + (g1.g - 0.5) * 0.35; gWater = smoothstep(0.16, 0.24, deep); float shore = smoothstep(-0.22, 0.17, deep); gDamp = clamp(shore + smoothstep(${road ? '0.40, 0.50' : '0.56, 0.68'}, g0.r + 0.22 * (g1.g - 0.5) + 0.1 * (g2.r - 0.5)) * ${road ? '0.92' : '0.7'}, 0.0, 1.0); }
  gGrain = (texture2D(bump, vMapUv).rg - 0.5) * 2.0;
${road ? `
  // Dark grey asphalt: small stones in black tar, here and there a paler and a darker patch.
  float stone = mix(dot(base, vec3(0.333)), dot(fine, vec3(0.333)), 0.55); vec3 hue = vec3(0.84, 0.98, 1.20) * stone * 1.12 * (0.78 + 0.5 * g0.g) * (0.8 + 0.42 * g2.a);
  // Where wheels go the road is polished darker; along the kerb lies a little pale dust.
  { float lane = min(abs(at.y - ${LANE.near.toFixed(2)}), abs(at.y - ${LANE.far.toFixed(2)})), track = exp(-pow((lane - 0.48) / 0.2, 2.0)); hue *= 1.0 - 0.18 * track; float edge = min(${NEAR.toFixed(2)} - at.y, at.y - ${FAR.toFixed(2)}); hue = mix(hue, vec3(0.19, 0.17, 0.15), 0.4 * smoothstep(0.3, 0.02, edge) * (0.3 + 0.9 * g1.r)); }
  // White paint, fresh but not flat: the stones of the road come through a little.
  { float mid = 0.5 * (${NEAR.toFixed(2)} + ${FAR.toFixed(2)}), worn = smoothstep(0.93, 0.62, g2.b * 0.6 + g1.b * 0.4 + 0.12 * length(gGrain)), z = at.y, x = at.x, zebra = box(${ZEBRA.from.toFixed(2)}, ${ZEBRA.to.toFixed(2)}, x) * step(${(FAR + 0.12).toFixed(2)}, z) * step(z, ${(NEAR - 0.1).toFixed(2)}); zebra *= bars(0.04, 0.6, z - ${(FAR + 0.17).toFixed(3)}, 0.565);
    float line = box(mid - 0.045, mid + 0.045, z) * step(0.0, abs(x + 1.1) - 1.6) * bars(0.04, 0.64, x + 0.56, 1.5); float halt = box(${STOP.near.toFixed(2)}, ${(STOP.near + 0.2).toFixed(2)}, x) * step(mid + 0.06, z) * step(z, ${(NEAR - 0.1).toFixed(2)}) + box(${(STOP.far - 0.2).toFixed(2)}, ${STOP.far.toFixed(2)}, x) * step(z, mid - 0.06) * step(${(FAR + 0.1).toFixed(2)}, z);
    { float n = floor((z - ${(FAR + 0.17).toFixed(3)}) / 0.565), from = 6.0 - n, o = from - walk.x; gGlow = zebra * (walk.z + walk.y * exp(-o * o * 1.1)); }
    gPaint = clamp(max(zebra, max(line, halt)), 0.0, 1.0) * worn; hue = mix(hue, vec3(0.86, 0.85, 0.80) * (0.86 + 0.2 * g1.g), gPaint * 0.94); }` : `
  // Slabs of cast stone, laid in courses, every one of its own tone, a dark joint with a little moss.
  vec2 slab = vec2(0.62, 0.42), q = at / slab; q.x += 0.5 * mod(floor(q.y), 2.0); vec2 cell = floor(q), f = fract(q); float own = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453), own2 = fract(sin(dot(cell, vec2(39.346, 11.135))) * 24634.6345); vec2 e = min(f, 1.0 - f) * slab; float gap = min(e.x, e.y), w = max(fwidth(gap), 0.001), joint = 1.0 - smoothstep(0.005 - w, 0.009 + w, gap + 0.004 * (g2.r - 0.5));
  vec3 warm = mix(vec3(0.70, 0.62, 0.53), vec3(0.62, 0.59, 0.56), own2), rose = vec3(0.68, 0.53, 0.46); vec3 hue = mix(warm, rose, step(0.78, own) * 0.65) * 0.63 * (0.84 + 0.26 * own) * (0.5 + 0.72 * mix(base.r, fine.r, 0.35)) * (0.9 + 0.2 * g2.a) * (0.84 + 0.3 * g0.g);
  hue *= mix(1.0, 0.86, smoothstep(0.03, 0.0, gap)); hue = mix(hue, mix(vec3(0.16, 0.13, 0.10), vec3(0.14, 0.19, 0.07), smoothstep(0.5, 0.7, g1.r)), joint * 0.85); gDamp = max(gDamp, joint * 0.4);`}
  // Wet stone is darker and deeper in colour; under standing water darker still, with a wet rim.
  hue *= mix(vec3(1.0), ${road ? 'vec3(0.55, 0.57, 0.62)' : 'vec3(0.60, 0.55, 0.52)'}, gDamp * (1.0 - 0.7 * gPaint)); hue *= mix(1.0, ${road ? '0.5' : '0.24'}, gWater * (1.0 - 0.6 * gPaint)); for (int i = 0; i < 3; i += 1) { vec2 d = abs(at - under[i].xy) - under[i].zw; hue *= 1.0 - 0.72 * smoothstep(0.16, -0.2, length(max(d + 0.12, 0.0)) + min(max(d.x, d.y) + 0.12, 0.0)); } { vec2 q = at + 0.025 * sin(beat * 0.6 + at.yx * 3.0); float near = max(1.0 - length((q - vec2(2.6, -2.3)) / vec2(2.1, 1.5)), max(1.0 - length((q - vec2(-3.4, -2.2)) / vec2(1.7, 1.6)), 0.8 - length((q - vec2(4.6, -5.4)) / vec2(3.0, 1.6)))); // Long soft shadows of the low sun: two trunks and a lamp post that stand out of the picture on the left; the further from its foot, the softer.
    float bar = 0.0; for (int i = 0; i < 3; i += 1) { vec4 t = i == 0 ? vec4(-5.6, -0.5, 0.15, 7.6) : i == 1 ? vec4(-3.3, 0.55, 0.045, 5.6) : vec4(-7.4, -2.6, 0.17, 6.4); vec2 to = at - t.xy, way = vec2(0.851, -0.525); float s = dot(to, way), o = abs(dot(to, vec2(way.y, -way.x))) + 0.03 * (g1.g - 0.5), soft = 0.015 + 0.022 * s; bar = max(bar, smoothstep(t.z + soft, t.z - soft, o) * step(0.0, s) * smoothstep(t.w, t.w - 2.2, s)); }
    float leaf = max(bar, smoothstep(0.02, 0.26, near + (texture2D(grit, q * 0.37 + 0.2).r - 0.5) * 1.5 + (texture2D(grit, q * 1.05).g - 0.5) * 0.9)); ${road ? '' : `if (hop > 0.01) { vec2 h = (at - vec2(-0.08, -1.72)) / vec2(2.15, 0.62); float shade = smoothstep(1.0, 0.55, length(h) + 0.5 * (texture2D(grit, at * 0.55).r - 0.5) + 0.3 * (texture2D(grit, at * 1.6).g - 0.5)); leaf = max(leaf, 0.95 * shade * hop); for (int i = 0; i < 6; i += 1) { vec4 q4 = spots[i]; float d = length((at - q4.xy) * vec2(1.0, 1.35)) / q4.z + 0.22 * (g1.g - 0.5) + 0.12 * (g2.r - 0.5); float in_ = smoothstep(1.06, 0.84, d) * hop; leaf *= 1.0 - in_; gSpot = max(gSpot, in_ * (0.16 + q4.w)); } }`} hue *= mix(vec3(1.0), vec3(0.42, 0.47, 0.60), leaf * (1.0 - 0.6 * gWater)); } diffuseColor.rgb = hue;`)
      // The low sun behind the houses would lie as one white glare on the left of the wet road: only a soft gleam of it stays.
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  reflectedLight.directSpecular *= ${road ? '0.10' : '0.45'};`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(0.92, 0.5, gDamp), 0.12, gWater);')
      .replace('#include <normal_fragment_maps>', `{ vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), ax = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz), az = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz); normal = normalize(up + (ax * gGrain.x + az * gGrain.y) * mix(${road ? '0.5' : '0.42'}, 0.0, gWater)); }`)
      .replace('#include <opaque_fragment>', `{ vec3 here = vHere, eye = cameraPosition - off, look = normalize(here - eye); vec2 lean = rippled(here.xz) * gWater + gGrain * mix(${road ? '0.035' : '0.02'}, 0.0, gWater) + (texture2D(grit, here.xz * 1.7 + beat * vec2(0.013, 0.009), 4.0).ra - 0.5) * 0.012 * gWater /* only the broad waves: fine ones would crumble the edges of what the water shows */; vec3 n = normalize(vec3(lean.x, 1.0, lean.y)), r = reflect(look, n); r.y = abs(r.y);
    float flat_ = 1.0 - clamp(dot(-look, n), 0.0, 1.0), sharp = 0.03 + 0.97 * pow(flat_, 4.2), rough = mix(mix(0.3, ${road ? '0.055' : '0.10'}, gDamp), 0.003, gWater); float much = mix(mix(${road ? '0.08, 0.80' : '0.02, 0.26'}, gDamp) * (0.16 + 0.84 * pow(flat_, 1.7)), clamp(sharp * 1.1 + ${road ? '0.38' : '0.66'}, 0.0, 0.92), gWater) * (1.0 - 0.5 * gPaint * (1.0 - gWater));
    vec3 seen = mirrored(here, r, rough, ${road ? 'mix(vec2(0.10, 0.34), vec2(0.42, 0.85), gWater)' : 'vec2(1.0)'}); outgoingLight = outgoingLight * (1.0 - much * 0.72) + seen * much; outgoingLight += shine * exp(-length((here.xz - vec2(POSTX, POSTZ)) * vec2(0.9, 1.0)) * 1.35) * (${road ? '0.08 + 0.22 * gDamp + 0.1 * gWater' : '0.035 + 0.12 * gDamp * (1.0 - gWater)'}); outgoingLight += vec3(1.0, 0.80, 0.42) * (gGlow * 0.75 + gSpot * 0.42); }
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sadak-wet-${kind}-17`; return m;
}

/** Road and footpaths, as nets of a few quads (so that the shadow of the sun falls on them all). */
export function grounds() {
  const plane = (x0, x1, z0, z1, y, nx = 6, nz = 3) => { const P = [], N = [], I = []; for (let j = 0; j <= nz; j += 1) for (let i = 0; i <= nx; i += 1) { P.push(mix(x0, x1, i / nx), y, mix(z0, z1, j / nz)); N.push(0, 1, 0); } for (let j = 0; j < nz; j += 1) for (let i = 0; i < nx; i += 1) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } return shape(P, N, I); };
  const road = quiet(new THREE.Mesh(plane(-16, 16, FAR, NEAR, LOW), ground('road')), true), stone = ground('path'), near = quiet(new THREE.Mesh(plane(-16, 16, NEAR + KERB - 0.01, 7, 0), stone), true), far = quiet(new THREE.Mesh(plane(-16, 16, -13, FAR - KERB + 0.01, 0), stone), true);
  for (const m of [road, near, far]) m.frustumCulled = false; return { road, near, far, stone };
}
export { smooth };
