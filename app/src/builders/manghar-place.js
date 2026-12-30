/**
 * The girl's home (Feelings): the open veranda the child and she are on, the
 * paved yard behind her, the other wing of the house across it, the hills.
 *
 * WATER. The yard's floor is one sheet. `wet` darkens it and makes it shine,
 * a little at a time and most where it lies low; `level` is how high the
 * water stands, and where the floor is lower than that there is a puddle. The
 * low places come from the same rain-cut numbers as the hills (`worn`).
 * A puddle is dark wet stone with a mirror over it, weak where one looks down
 * and strong far away. What stands in it is the yard itself, drawn into a small
 * cube of pictures when the hour changes (manghar-probe.js) and read along the
 * look that bounces off the small waves. The girl alone is hung upside down
 * under the floor, and seen through the water where she stands.
 *
 * LOW SUN. The wall and the trees at the left throw long shadows over the yard
 * and up the right wall (`SHADE`): sums along the sun's own slope, no triangles.
 *
 * Occlusion is in the colours of the corners (`ao` in `built`): dark where
 * wall meets floor, and under the eaves.
 */

import { as, finished as made, picture, softBox, softDot, sprites, turned } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { net } from './jadu-face.js';
import { seeded } from './random.js';
import { place, rod } from './terrain.js';
import { fallen } from './manghar-things.js';
import { DRAWN, Probe } from './manghar-probe.js';
import { grove } from './manghar-trees.js';
import { billow, cloudNoise, dome, forgetNoise, hills, worn } from './manghar-sky.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const some = (i, k) => { const n = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return n - Math.floor(n); };

/** The veranda's floor, the yard's a small step lower, the edge between them. */
export const F = 0.3, Y = 0.23, EDGE = -2.78;
const YARD = { x: 6, back: -10.8 };
/** The two lamps: by the left post close to her, and at the door across the yard. */
export const LAMP = [-1.62, 2.28, -2.6], FAR_LAMP = [-2.9, 2.2, -9.35];
/** The post the balloons are tied to. */
export const POST = [1.98, 1.5, -2.72];

/** How the sun stands (tools/build/feelings.js, `sun`): so much to the left, up and to the child's side. */
const LOW = [4.8, 2.9, 4.8];
/** How much of the sun a place of the yard gets: the left wall's long shadow, and leaves that move. */
const SHADE = `uniform sampler2D spots; uniform float beat; uniform float sunny;
float sunlit(vec3 p) {
  float s = max(0.0, p.x + 6.0) / ${LOW[0].toFixed(1)}, h = p.y + ${LOW[1].toFixed(1)} * s, z = p.z + ${LOW[2].toFixed(1)} * s;
  float wall = mix(1.0, smoothstep(1.86 - 0.12 * s, 1.98 + 0.12 * s, h), smoothstep(-2.6, -2.95, z));
  vec2 q = vec2(p.z + p.x, p.y + ${(LOW[1] / LOW[0]).toFixed(3)} * p.x); q += 0.05 * sin(beat * 0.9 + q.yx * 2.3) + 0.02 * sin(beat * 2.1 + q * 7.0);
  float crown = smoothstep(0.47, 0.6, texture2D(spots, q * 0.043 + 0.31).r), leaf = smoothstep(0.36, 0.56, texture2D(spots, q * vec2(0.42, 0.5)).g);
  return mix(1.0, wall * (1.0 - 0.8 * crown * leaf), sunny);
}`;
const capped = { value: 1 }, shadeUniforms = { spots: { value: null }, beat: { value: 0 }, sunny: { value: 0 } };

const quiet = (mesh, takes = true) => { mesh.userData.castShadow = false; mesh.userData.receiveShadow = takes; return mesh; };

/** The same stuff with no shine at all: old wood and clay in the shade of a roof. (The light from behind would draw a thin broken white line along every edge.) */
let dullStuff = null;
function dull(mesh) {
  if (!dullStuff) {
    const kit = mesh.material; dullStuff = kit.clone();
    dullStuff.onBeforeCompile = (s, r) => { kit.onBeforeCompile(s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;'); };
    dullStuff.customProgramCacheKey = () => 'manghar-dull';
  }
  mesh.material = dullStuff; return mesh;
}
const NO_SHINE = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;'); };

/** Boxes of one stuff as one mesh: [w, h, d, x, y, z, colour, { ry, ao }]; the picture lies on each in metres. */
function built(list, file, { tile = 1.6, rough = 0.95, bump = 1 } = {}) {
  const at = [], uv = [], normal = [], paint = [], index = [], P = new THREE.Vector3(), N = new THREE.Vector3(), c = new THREE.Color();
  for (const [w, h, d, x, y, z, color, { ry = 0, ao = null } = {}] of list) {
    const g = new THREE.BoxGeometry(w, h, d, Math.min(6, Math.ceil(w / 1.6)), Math.max(1, Math.ceil(h / 0.42)), 1), m = place(x, y, z, { ry }), p = g.getAttribute('position'), n = g.getAttribute('normal'), b = at.length / 3, off = some(list.length + x, y + z) * 5;
    for (let i = 0; i < p.count; i += 1) {
      N.fromBufferAttribute(n, i); P.fromBufferAttribute(p, i);
      uv.push(...(Math.abs(N.y) > 0.5 ? [P.x, P.z] : Math.abs(N.x) > 0.5 ? [P.z, P.y] : [P.x, P.y]).map((v) => v / tile + off));
      P.applyMatrix4(m); N.transformDirection(m);
      const up = P.y - (y - h / 2), dark = ao ? ao(P.x, P.y, P.z, up, N) : mix(0.8, 1, smooth(up / 0.5));
      c.set(color).multiplyScalar(dark); at.push(P.x, P.y, P.z); normal.push(N.x, N.y, N.z); paint.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < g.index.count; i += 1) index.push(b + g.index.getX(i));
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  for (const [k, l, n] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n));
  g.setIndex(index);
  return quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap(`${file}_color.jpg`, 1, THREE.SRGBColorSpace), normalMap: groundMap(`${file}_normal.jpg`, 1), normalScale: new THREE.Vector2(bump, bump), roughnessMap: groundMap(`${file}_rough.jpg`, 1), roughness: rough })));
}

/** A slope of half-round clay tiles: `wide` along x, from `low` [y, z] up to `high` [y, z]; every tile its own tone. */
function tiles(wide, low, high, { x = 0, across = 0.28, rows = 9, steps = 3 } = {}) {
  const cols = Math.round(wide / across), at = [], paint = [], uv = [], index = [], c = new THREE.Color(), n = cols * steps + 1, dy = high[0] - low[0], dz = high[1] - low[1], l = Math.hypot(dy, dz), ny = Math.abs(dz) / l, nz = (dy / l) * Math.sign(-dz) * -1;
  for (let r = 0; r < rows; r += 1) for (const e of [0, 1]) for (let i = 0; i < n; i += 1) {
    const k = (r + e * 1.12) / rows, u = i / steps, col = Math.floor(u), f = u - col, up = 0.075 * Math.abs(Math.sin(Math.PI * f)) + (e ? 0.0 : 0.045), t = some(col, r);
    at.push(x - wide / 2 + u * across, low[0] + dy * k + ny * up, low[1] + dz * k + nz * up);
    c.set(['#b4583a', '#a24b32', '#c06a48', '#8f4530', '#b9674a'][Math.floor(t * 5)]).multiplyScalar((0.82 + 0.26 * some(col, r + 40)) * (e ? 0.62 : 1) * (f < 0.01 ? 0.55 : 1)); paint.push(c.r, c.g, c.b); uv.push(u * 0.3, k * 2.2 + r * 0.17);
  }
  for (let r = 0; r < rows * 2 - 1; r += 1) for (let i = 0; i < n - 1; i += 1) { const a = r * n + i, b = a + n; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); for (const [k, list, s] of [['position', at, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, s)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, normalMap: groundMap('plaster_normal.jpg', 1), roughness: 0.9, side: THREE.DoubleSide }); m.onBeforeCompile = NO_SHINE; m.customProgramCacheKey = () => 'manghar-tiles'; return quiet(new THREE.Mesh(g, m));
}

const WOOD = '#7a4a2c', BLUE = '#9cc6cd', BAND = '#a9573a';

/** The wing across the yard: a plinth, a pale blue wall with its red band, a door under marigolds, two windows, posts, and the tiled roof. */
function farWing() {
  const g = new THREE.Group(), z = -11.3;
  const ao = (x, y, zz, up, n) => mix(0.72, 1, smooth((y - 0.6) / 0.5)) * (y > 1.8 && n.z > 0.5 ? mix(1, 0.62, smooth((y - 1.8) / 1.1)) : 1);
  g.add(built([
    [12.6, 0.38, 2.0, 0, Y + 0.19, z + 1.0, '#c7b59f'], [12.2, 2.5, 0.3, 0, Y + 1.6, z, BLUE, { ao }], [12.24, 0.62, 0.34, 0, Y + 0.68, z, BAND, { ao }],
  ], 'plaster'));
  const parts = [], box = (w, h, d, x, y, zz, c, soft = 0.02) => ({ geometry: softBox(w, h, d, soft, 1), matrix: place(x, y, zz), color: c, shade: [0.86, 1.02] });
  // Coping on the side walls.
  for (const s of [-1, 1]) parts.push(...as('clay', box(0.42, 0.1, 8.3, s * (YARD.x + 0.15), 1.92, -6.85, '#a8593d')));
  // Door, windows, posts, beam.
  parts.push(...as('wood', box(1.3, 2.0, 0.1, 1.35, Y + 1.38, z + 0.17, '#5b3320'), box(0.52, 1.8, 0.06, 1.08, Y + 1.3, z + 0.24, '#2f7d78'), box(0.52, 1.8, 0.06, 1.62, Y + 1.3, z + 0.24, '#2f7d78')));
  for (const x of [-3.6, 4.3]) { parts.push(...as('wood', box(1.05, 1.0, 0.1, x, Y + 1.65, z + 0.17, '#5b3320'), box(0.42, 0.82, 0.05, x - 0.23, Y + 1.65, z + 0.23, '#2f7d78'), box(0.42, 0.82, 0.05, x + 0.23, Y + 1.65, z + 0.23, '#2f7d78'))); }
  for (const x of [-5.6, -4.6, -1.7, 2.9, 5.7]) parts.push(...as('wood', rod([x, Y + 0.4, z + 1.85], [x, 2.62, z + 1.85], 0.075, WOOD, 8)), ...as('clay', box(0.26, 0.2, 0.26, x, Y + 0.46, z + 1.85, '#bda78c')));
  parts.push(...as('wood', { geometry: softBox(0.16, 12.3, 0.16, 0.02), matrix: place(0, 2.66, z + 1.85, { rz: Math.PI / 2 }), color: WOOD, shade: [0.86, 1.02] }));
  // Marigolds over the door.
  for (let i = 0; i < 17; i += 1) { const k = i / 16, x = 0.72 + k * 1.26, y = Y + 2.36 - 0.26 * Math.abs(Math.sin(k * Math.PI * 2)) ** 0.7; parts.push(...as('fine', { geometry: new THREE.SphereGeometry(0.05, 6, 4), matrix: place(x, y, z + 0.3), color: i % 2 ? '#ff9d1e' : '#ffc23a' })); }
  g.add(dull(made(parts, { casts: false })), tiles(13, [2.62, z + 2.3], [4.25, z - 1.2], { rows: 8, steps: 2 }));
  return g;
}

/** The two walls of the yard: old lime plaster, stained under the coping and damp at the foot, cracked, the brick showing where it fell; a painted foot and a folk border, both worn; and the shadows of leaves. */
function sideWalls() {
  const mesh = built([-1, 1].map((s) => [0.3, 1.75, 8.2, s * (YARD.x + 0.15), 1.0, -6.85, '#e6cda4', { ao: () => 1 }]), 'plaster', { bump: 1.4 }), m = mesh.material;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shadeUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float; varying vec3 vOn; ${SHADE}
float bricks = 0.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec2 w = vec2(vOn.z + (vOn.x > 0.0 ? 0.0 : 17.3), vOn.y);
  vec3 n1 = texture2D(spots, w * vec2(0.11, 0.17)).rgb, n2 = texture2D(spots, w * vec2(0.45, 0.5) + 0.4).rgb; float drip = texture2D(spots, vec2(w.x * 0.9, w.y * 0.06)).g, fine = n2.b;
  float ragged = (n1.r - 0.5) * 0.5 + (n2.g - 0.5) * 0.22;
  diffuseColor.rgb *= mix(vec3(0.8, 0.74, 0.68), vec3(1.06, 1.03, 0.98), smoothstep(0.3, 0.7, n1.r * 0.6 + n2.r * 0.4));
  // The painted foot, a line, and a row of peaks with a dot over each; the years have rubbed them.
  float worn = smoothstep(0.24, 0.36, n2.g * 0.6 + fine * 0.4), u = fract(w.x / 0.3), peak = abs(u - 0.5) * 2.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.1, 0.045) * (0.8 + 0.5 * n2.r), smoothstep(0.012, -0.004, w.y - 0.66) * mix(0.35, 1.0, worn));
  float row = smoothstep(0.015, 0.0, abs(w.y - 0.7) - 0.012) + smoothstep(0.03, 0.0, w.y - 0.88 + 0.15 * peak) * step(0.735, w.y);
  float dots = smoothstep(0.03, 0.02, length(vec2((fract(w.x / 0.3 + 0.5) - 0.5) * 0.3, w.y - 0.86))), line = smoothstep(0.012, 0.004, abs(w.y - 0.93) - 0.006);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.42, 0.1, 0.045), clamp(row + line, 0.0, 1.0) * worn * 0.92);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.02, 0.2, 0.19), dots * worn);
  // Rain has run down from the coping; the foot has drunk from the ground.
  float run = smoothstep(0.35, 0.75, drip) * smoothstep(0.95 + 0.5 * n1.g, 1.9, w.y);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.46, 0.4), 0.85 * run + 0.35 * smoothstep(1.72, 1.88, w.y));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.5, 0.5, 0.42), smoothstep(0.62, 0.2, w.y - ragged * 0.8));
  // Where the plaster fell: bricks, with a pale broken edge.
  float hole = max(max(1.0 - length((w - vec2(-5.2, 1.36)) / vec2(0.75, 0.36)), 1.0 - length((w - vec2(11.7, 1.42)) / vec2(0.62, 0.3))), max(1.0 - length((w - vec2(-8.6, 0.55)) / vec2(0.7, 0.45)), 1.0 - length((w - vec2(8.6, 0.6)) / vec2(0.8, 0.42)))) + ragged * 1.5;
  bricks = smoothstep(0.1, 0.13, hole); float rim = smoothstep(0.02, 0.1, hole) * (1.0 - bricks);
  vec2 b = vec2(w.x / 0.235, w.y / 0.082); b.x += 0.5 * mod(floor(b.y), 2.0); vec2 f = fract(b); float joint = min(min(f.x, 1.0 - f.x) * 2.8, min(f.y, 1.0 - f.y)), tone = fract(sin(dot(floor(b), vec2(12.99, 78.2))) * 43758.5);
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.0), vec3(1.22, 1.2, 1.16), rim), mix(vec3(0.32, 0.25, 0.18), mix(vec3(0.36, 0.1, 0.05), vec3(0.52, 0.19, 0.1), tone) * (0.75 + 0.5 * fine), smoothstep(0.06, 0.16, joint)) * mix(0.6, 1.0, smoothstep(0.12, 0.3, hole)), bricks);
  // Cracks: where one soft field passes its middle, in some places only.
  float split = abs(texture2D(spots, w * vec2(0.16, 0.2) + 0.13).r - 0.5 + (n2.b - 0.5) * 0.07), deep = smoothstep(0.011, 0.003, split) * smoothstep(0.44, 0.56, n1.g) * (1.0 - bricks);
  diffuseColor.rgb *= 1.0 - 0.62 * deep;`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  float light = sunlit(vOn); reflectedLight.directDiffuse *= light; reflectedLight.directSpecular *= light * 0.3;');
  };
  m.customProgramCacheKey = () => 'manghar-walls';
  return mesh;
}

const POSTS = [-2.12, POST[0], -4.4, 4.4];
/**
 * The floor she stands on: square clay tiles laid by hand, none quite straight
 * and no two of one tone, with dusty joints; paler where people walk, dark at
 * the foot of the posts and further in under the roof; near the edge it shines
 * a little, and the posts lay their long soft shadows over it. In the rain the
 * edge is wet, with drops on it. All of it is worked out in the surface: it is
 * twelve triangles.
 */
function floorOf(u) {
  const floor = built([[9.2, 0.3, 6.0, 0, F - 0.15, EDGE + 3.0, '#ffffff', { ao: () => 1 }]], 'paving', { tile: 1.35, rough: 0.9, bump: 0.35 }), m = floor.material;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { cap: capped, spots: shadeUniforms.spots, sunny: shadeUniforms.sunny, beat: u.beat, wetEdge: u.rain, wet: u.wet, airLow: u.low, airHigh: u.high });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vOn; uniform float cap; uniform sampler2D spots; uniform float sunny; uniform float beat; uniform float wetEdge; uniform float wet; uniform vec3 airLow; uniform vec3 airHigh;
float rnd(vec2 c, float k) { return fract(sin(dot(c, vec2(12.99, 78.23)) + k * 3.17) * 43758.55); }
vec2 leanOf = vec2(0.0); float damp = 0.0, polish = 0.0, tileOn = 1.0;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec2 at = vOn.xz; vec3 big = texture2D(spots, at * 0.21).rgb, mid = texture2D(spots, at * 0.8 + 0.3).rgb, fine = texture2D(spots, at * 3.1).rgb;
    float dirt = dot(diffuseColor.rgb, vec3(0.4, 0.4, 0.2)) / 0.3;
    vec2 g = at / 0.345 + vec2(0.17, 0.06) + (mid.rg - 0.5) * 0.1, c = floor(g), f = g - c - 0.5; float h = rnd(c, 1.0), h2 = rnd(c, 2.0);
    // Each tile is a little turned and a little smaller than its place.
    float turn = (h2 - 0.5) * 0.045; f = vec2(f.x - f.y * turn, f.y + f.x * turn); vec2 q = abs(f) - vec2(0.405 + 0.018 * h, 0.405 + 0.018 * h2); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.05, w = max(0.006, fwidth(g.x) + fwidth(g.y)) * 0.75;
    tileOn = 1.0 - smoothstep(-w, w, d); float bevel = smoothstep(-0.05, 0.0, d) * tileOn;
    vec3 clay = mix(vec3(0.335, 0.125, 0.058), vec3(0.5, 0.215, 0.105), h); clay = mix(clay, vec3(0.42, 0.21, 0.12), step(0.82, h2) * 0.8); clay = mix(clay, vec3(0.235, 0.085, 0.045), step(h2, 0.1) * 0.75);
    clay *= 0.86 + 0.2 * mid.b + 0.22 * (fine.r - 0.5) + 0.16 * (clamp(dirt, 0.4, 1.6) - 1.0);
    // Where people walk: along the edge and in to where the child sits, rubbed pale.
    float path = max(exp(-pow((at.y + 2.05) / 0.42, 2.0)) * smoothstep(3.4, 1.6, abs(at.x)), 0.8 * exp(-pow((at.x - 0.25) / 0.7, 2.0)) * smoothstep(-2.3, -1.6, at.y)) * smoothstep(0.25, 0.62, big.r * 0.6 + mid.g * 0.4);
    clay = mix(clay, clay * 1.18 + vec3(0.07, 0.045, 0.028), path * (1.0 - bevel) * 0.8);
    vec3 joint = mix(vec3(0.2, 0.115, 0.065), vec3(0.33, 0.22, 0.135), mid.r) * (0.75 + 0.5 * fine.g);
    diffuseColor.rgb = mix(joint, clay * (1.0 - 0.18 * bevel), tileOn);
    // Corners that have broken off, long ago.
    float chip = smoothstep(0.62, 0.7, fine.b * 0.5 + mid.g * 0.5) * smoothstep(-0.07, -0.01, d) * tileOn; diffuseColor.rgb = mix(diffuseColor.rgb, joint * 1.1, chip * 0.7);
    // Dark at the foot of the posts and further in; their shadows lie across the floor.
    float shade = 1.0, lie = 0.0, z = at.y + 2.72;
    ${POSTS.map((x) => `{ vec2 o = at - vec2(${x.toFixed(2)}, -2.72); shade *= 1.0 - 0.42 * exp(-dot(o, o) / 0.07); float wide = 0.075 + 0.07 * z; lie = max(lie, smoothstep(wide * 1.5, wide * 0.35, abs(o.x + 0.78 * o.y)) * exp(-0.55 * max(0.0, z)) * smoothstep(0.0, 0.12, z)); }`).join('\n    ')}
    shade *= mix(1.0, 0.6, smoothstep(0.55, 2.5, z)) * (1.0 + 0.1 * smoothstep(0.8, 0.0, z)); shade *= 1.0 - (0.12 + 0.34 * sunny) * lie;
    // Rain comes in under the eave a little way.
    damp = wet * smoothstep(0.78 + 0.6 * (big.g - 0.5), 0.36 + 0.5 * (mid.r - 0.5), z); shade *= mix(1.0, 0.56, damp);
    diffuseColor.rgb *= shade;
    leanOf = sign(f) * smoothstep(vec2(0.33), vec2(0.45), abs(f)) * step(abs(f.yx), abs(f)) * 0.42 * tileOn + (vec2(h, h2) - 0.5) * 0.07 + (fine.rg - 0.5) * 0.1;
    polish = tileOn * (1.0 - 0.7 * chip) * smoothstep(1.5, 0.1, z) * (0.35 + 0.65 * path) + 1.6 * damp;
  }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normal + (viewMatrix * vec4(leanOf.x, 0.0, leanOf.y, 0.0)).xyz);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.25;')
      .replace('#include <opaque_fragment>', `{
    // The sky, low over the yard, in worn clay: only where one looks along the floor.
    float flat1 = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0); outgoingLight += mix(airHigh, airLow, 0.6) * polish * flat1 * 0.3;
    // Drops lying on the wet edge: a dark foot, a bright point.
    if (damp > 0.02) { vec2 g = vOn.xz * 11.0, c = floor(g), f = g - c - 0.5 - 0.5 * (vec2(rnd(c, 5.0), rnd(c, 6.0)) - 0.5); float r = 0.07 + 0.12 * rnd(c, 7.0), on = step(0.55, rnd(c, 8.0)) * smoothstep(0.15, 0.6, damp), l = length(f * vec2(1.0, 0.9));
      outgoingLight *= 1.0 - 0.3 * on * smoothstep(r, r * 0.6, l); outgoingLight += airHigh * on * (0.9 * smoothstep(r * 0.42, 0.0, length(f + r * vec2(0.3, 0.35))) + 0.2 * smoothstep(r * 0.3, 0.0, abs(l - r * 0.75))); }
  }
#include <opaque_fragment>
  float over = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), most = cap * 0.55; if (over > most) gl_FragColor.rgb *= (most + cap * 0.45 * (1.0 - exp((most - over) / (cap * 0.9)))) / over;`);
  };
  m.customProgramCacheKey = () => 'manghar-floor-3'; return floor;
}

/** The eave's low edge [y, z], how steep the roof is, how wide one tile is and how much of it is seen of each row. */
const EAVE = [3.12, -3.45], SLOPE = 0.186, ACROSS = 0.2, ROW = 0.44;
/** The roof from below: hollow tiles side by side, their edges down, every row tucked over the next; dark in the depth of each hollow. The waves are real, the rows and the shade are in the surface. */
function hollows() {
  const cols = 49, steps = 8, long = 6.85, rows = 1, at = [], uv = [], index = [], n = cols * steps + 1;
  for (let r = 0; r <= rows; r += 1) for (let i = 0; i < n; i += 1) { const u = i / steps, k = (r / rows) ** 1.5 * long; at.push((u - cols / 2) * ACROSS, EAVE[0] + SLOPE * k + 0.078 * Math.sin(Math.PI * (u % 1)) ** 0.72, EAVE[1] + k); uv.push(u, k); }
  for (let r = 0; r < rows; r += 1) for (let i = 0; i < n - 1; i += 1) { const a = r * n + i, b = a + n; index.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.spots = shadeUniforms.spots;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vTile;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTile = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vTile; uniform sampler2D spots;\nfloat rnd(vec2 c, float k) { return fract(sin(dot(c, vec2(12.99, 78.23)) + k * 3.17) * 43758.55); }')
      .replace('#include <color_fragment>', `
  float u = fract(vTile.x), row = vTile.y / ${ROW.toFixed(2)} + 0.06 * (rnd(vec2(floor(vTile.x), 3.0), 1.0) - 0.5), r = fract(row), hollow = sin(3.14159 * u); vec2 c = vec2(floor(vTile.x), floor(row)); float h = rnd(c, 2.0), wr = fwidth(row);
  vec3 dust = texture2D(spots, vTile * vec2(0.35, 0.7)).rgb;
  vec3 clay = mix(vec3(0.43, 0.145, 0.07), vec3(0.62, 0.25, 0.13), h) * (0.82 + 0.36 * dust.g);
  // Soft shade up in the hollow, a lit rim where two tiles meet, a shadow under each row's lip.
  float deep = mix(1.0, 0.24, pow(hollow, 1.3)), lip = smoothstep(1.0 - 0.05 - wr, 1.0 - 0.05, r) * (1.0 - smoothstep(1.0 - wr, 1.0, r)), under = 1.0 - 0.55 * exp(-r * 7.0);
  clay = mix(clay, vec3(0.2, 0.13, 0.09), 0.5 * smoothstep(0.35, 0.75, dust.r) * hollow);
  diffuseColor.rgb = clay * deep * under * (1.0 + 0.3 * lip) * mix(1.0, 0.42, smoothstep(0.4, 4.0, vTile.y)) * mix(1.15, 1.0, smoothstep(0.0, 0.05, vTile.y));`)
      // It never sees the sun itself, only what the floor and the sky send up.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0; reflectedLight.directDiffuse *= 0.0; reflectedLight.indirectDiffuse *= 1.25;')
      .replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(0.34, 0.15, 0.1));\n  #include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'manghar-hollows'; return quiet(new THREE.Mesh(g, m), false);
}

/** The veranda she stands on: floor of clay tiles with a stone edge, two posts, the beam, and the roof over the child's head. */
function veranda(u) {
  const g = new THREE.Group(), floor = floorOf(u);
  const walls = built([[9.4, 3.9, 0.3, 0, F + 1.95, 3.35, BLUE], [9.44, 0.7, 0.34, 0, F + 0.35, 3.35, BAND]], 'plaster');
  const parts = [], stand = [], box = (w, h, d, x, y, z, c, soft = 0.02, turn = {}) => ({ geometry: softBox(w, h, d, soft), matrix: place(x, y, z, turn), color: c, shade: [0.86, 1.03] });
  parts.push(...as('clay', box(9.3, 0.13, 0.26, 0, F - 0.055, EDGE - 0.02, '#cbb79c', 0.03)));
  for (const x of POSTS) stand.push(
    ...as('clay', box(0.27, 0.26, 0.27, x, F + 0.13, -2.72, '#c9b295', 0.03)),
    ...as('wood', { geometry: turned([[0.001, 2.68], [0.078, 2.68], [0.085, 2.62], [0.066, 2.5], [0.07, 1.9], [0.085, 1.82], [0.07, 1.74], [0.074, 0.7], [0.09, 0.62], [0.074, 0.54], [0.09, 0.3], [0.1, 0.24]], { across: 10, rows: 14 }), matrix: place(x, F, -2.72), color: '#8a5432', shade: [0.86, 1.05] }, { geometry: softBox(0.34, 0.055, 0.17, 0.015, 1), matrix: place(x, F + 2.69, -2.72), color: '#6f4226', shade: [0.86, 1.05] }));
  parts.push(...as('wood', box(0.17, 9.4, 0.17, 0, F + 2.8, -2.72, '#80502f', 0.02, { rz: Math.PI / 2 })));
  // Rafters, going up from the beam to the wall behind the child, and the laths across them that carry the tiles.
  for (let i = 0; i < 9; i += 1) { const x = -4.4 + i * 1.1; parts.push(...as('wood', rod([x, 3.03, -3.36], [x, 4.27, 3.3], 0.05, '#7a4a2c', 8), rod([x, 3.03, -3.36], [x, 3.031, -3.366], 0.05, '#a87248', 8))); }
  for (let i = 0; i < 12; i += 1) { const k = 0.1 + i * ROW, lath = new THREE.BoxGeometry(9.7, 0.026, 0.05); parts.push(...as('wood', { geometry: lath, matrix: place(0, EAVE[0] + SLOPE * k - 0.014, EAVE[1] + k, { rx: -0.184 }), color: '#6b432a', shade: [0.8, 1], cross: true })); }
  // The board's two ropes and the lamp's go round the beam and are tied there.
  for (const x of [-1.0, 0.6, LAMP[0]]) for (const o of [-0.013, 0.013]) parts.push(...as('clay', { geometry: new THREE.BoxGeometry(0.018, 0.184, 0.184), matrix: place(x + o, F + 2.8, -2.72, { rz: o * 4 }), color: x === LAMP[0] ? '#8a6a45' : '#d9bd8a', shade: [0.8, 1.05] }));
  g.add(floor, walls, dull(made(parts, { casts: false })), dull(made(stand))); // only the posts throw a shadow: a roof that did would leave no sun under it
  g.children[3].userData.receiveShadow = false; g.add(hollows());
  // A few leaves the wind has brought in.
  g.add(fallen([[-0.98, F, -2.52, 0.7], [1.42, F, -2.58, 2.4], [1.6, F, -2.42, 0.2], [2.5, F, -1.9, 1.3], [-2.45, F, -2.35, 2.9], [0.95, F, -1.42, 1.9], [-0.75, F, -1.22, 0.4], [-2.9, F, -2.5, 1.1], [3.2, F, -2.55, 0.9]]));
  // A clay floor pattern (rangoli) by the edge.
  return g;
}

/** A rangoli laid with white and red powder: petals round a middle. As numbers. */
function rangoli() {
  const map = picture(256, (x, y) => {
    const r = Math.hypot(x, y), a = Math.atan2(y, x), line = (d, w) => 1 - smooth((Math.abs(d) - w) / 0.02);
    const petal = 0.62 + 0.24 * Math.abs(Math.cos(a * 4)), small = 0.3 + 0.13 * Math.abs(Math.cos(a * 4 + Math.PI / 2)); let k = Math.max(line(r - petal, 0.018), line(r - small, 0.018), line(r - 0.12, 0.02)), c = [1, 0.98, 0.93];
    const fill = (1 - smooth((r - small + 0.03) / 0.03)) * smooth((r - 0.15) / 0.03); if (fill > k) { k = fill * 0.9; c = [0.86, 0.24, 0.2]; }
    const dot = Math.hypot(r - 0.94, (((a / TAU) * 16 + 100) % 1 - 0.5) * 0.36); k = Math.max(k, 1 - smooth((dot - 0.03) / 0.02));
    return [...c, k * 0.85];
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set(-1.28, F + 0.004, -2.3); m.renderOrder = -4; return quiet(m);
}

/** The tulsi in its little painted tower, and pots by the walls. */
function tulsi() {
  const parts = [], box = (w, h, d, y, c, soft = 0.03) => ({ geometry: softBox(w, h, d, soft), matrix: place(0, y, 0), color: c, shade: [0.84, 1.03] });
  parts.push(...as('clay', box(0.86, 0.16, 0.86, 0.08, '#cdb79a'), box(0.56, 0.5, 0.56, 0.41, '#c85f3c'), box(0.7, 0.09, 0.7, 0.7, '#e9d3b0'), box(0.5, 0.1, 0.5, 0.79, '#c85f3c')));
  for (const [x, z, ry] of [[0, 0.285, 0], [-0.285, 0, Math.PI / 2], [0.285, 0, Math.PI / 2]]) parts.push(...as('plain', { geometry: new THREE.CircleGeometry(0.12, 16), matrix: place(x, 0.42, z, { ry: x < 0 ? -Math.PI / 2 : ry }), color: '#f6e6cf' }));
  const random = seeded(8);
  for (let i = 0; i < 5; i += 1) { const a = i * 2.4; parts.push(...as('wood', rod([0, 0.8, 0], [Math.cos(a) * 0.13, 1.2, Math.sin(a) * 0.13], 0.012, '#6d5a35', 5))); }
  for (let i = 0; i < 76; i += 1) { const a = i * 2.399, r = 0.26 * Math.sqrt(random()), y = 1.0 + 0.42 * random(); parts.push(...as('fine', { geometry: net(2, 4, (p, q) => { const k = q / 4, v = p - 1; return [v * 0.036 * Math.sin(Math.PI * k ** 0.75) ** 0.8, 0.014 * Math.abs(v) - 0.03 * k * k, k * 0.105 - 0.02]; }), matrix: place(Math.cos(a) * r * 0.8, y, Math.sin(a) * r * 0.8, { ry: Math.PI / 2 - a + random() - 0.5, rx: 0.5 * random() - 0.35 }), color: ['#4d8a3c', '#63a04a', '#3f7434', '#7a9a50'][i % 4], shade: [0.75, 1.1] })); }
  const m = made(parts); m.position.set(2.3, Y, -6.6); return m;
}

/** A sari hung on a line to dry: thin cloth. The light that falls on its other side comes through it. */
function sari() {
  const W = 1.75, H = 1.42, g = new THREE.PlaneGeometry(W, H, 26, 14), p = g.getAttribute('position'), paint = [], body = new THREE.Color('#e8531f'), gold = new THREE.Color('#ffc24a'), c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i) / W + 0.5, y = p.getY(i) / H + 0.5; c.copy(y < 0.12 || x > 0.93 || (y > 0.16 && y < 0.2) ? gold : body); paint.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  const u = { wind: { value: 0.3 }, beat: { value: 0 }, through: { value: new THREE.Color() } };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide, normalMap: groundMap('plaster_normal.jpg', 1), normalScale: new THREE.Vector2(0.3, 0.3) });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wind; uniform float beat; varying float vThin;')
      .replace('#include <beginnormal_vertex>', `float low = 0.5 - position.y / ${H.toFixed(2)};
  float a1 = position.x * 13.0, a2 = position.x * 4.2 - beat * 2.3 + low * 1.6, a3 = position.x * 7.0 - beat * 3.7;
  float sway = 0.035 * sin(a1) + low * wind * (0.24 * sin(a2) + 0.08 * sin(a3)) + low * low * wind * 0.22;
  float lean = 0.455 * cos(a1) + low * wind * (1.0 * cos(a2) + 0.56 * cos(a3));
  vec3 objectNormal = normalize(vec3(-lean, 0.12, 1.0)); vThin = 0.5 + 0.5 * cos(a1 + 0.6);`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position + vec3(0.0, 0.03 * wind * low * sin(a2), sway);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 through; varying float vThin;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * through * (0.35 + 0.65 * vThin);');
  };
  m.customProgramCacheKey = () => 'manghar-sari';
  const cloth = quiet(new THREE.Mesh(g, m)); cloth.userData.castShadow = true; cloth.position.set(-3.05, 1.72, -5.0); cloth.rotation.y = 1.02;
  const hold = new THREE.Group(), a = [-2.35, 2.45, -6.35], b = [-3.8, 2.45, -3.6];
  hold.add(cloth, quiet(dull(made([...as('wood', rod([a[0], Y, a[2]], a, 0.035, WOOD, 7), rod([b[0], Y, b[2]], b, 0.035, WOOD, 7)), ...as('plain', rod(a, b, 0.008, '#e9dcc4', 4))], { casts: false }))));
  return { mesh: hold, u };
}

/** A hanging lantern of brass and glass, its flame at the origin. */
function lantern() {
  const parts = [...as('brass', { geometry: turned([[0.001, 0.19], [0.03, 0.18], [0.085, 0.12], [0.1, 0.1], [0.1, 0.085], [0.001, 0.085]], { across: 14, rows: 8 }), color: '#c99a4a' }, { geometry: turned([[0.001, -0.09], [0.095, -0.09], [0.1, -0.11], [0.07, -0.15], [0.001, -0.15]], { across: 14, rows: 6 }), color: '#c99a4a' }), ...as('brass', ...[0, 1, 2, 3].map((i) => rod([0.088 * Math.cos(i * TAU / 4), -0.1, 0.088 * Math.sin(i * TAU / 4)], [0.088 * Math.cos(i * TAU / 4), 0.1, 0.088 * Math.sin(i * TAU / 4)], 0.007, '#a87a34', 5))), ...as('plain', rod([0, 0.18, 0], [0, 0.75, 0], 0.006, '#4a3527', 4))];
  const g = new THREE.Group(), glass = quiet(new THREE.Mesh(turned([[0.06, 0.085], [0.078, 0.03], [0.078, -0.04], [0.06, -0.09]], { across: 12, rows: 5 }), new THREE.MeshBasicMaterial({ color: '#fff', fog: false, toneMapped: false })), false);
  g.add(made(parts, { casts: false }), glass); g.userData.glass = glass; return g;
}

/** A drop's crown when it strikes: a low thin wall of water, clear in the middle, with a wavy rim that catches the light. As numbers. */
const crown = () => picture(96, (x, y) => {
  const h = (y + 1) / 2, wide = 0.62 + 0.26 * h, e = Math.abs(x) / wide, rim = 0.44 + 0.13 * Math.sin(x * 11 + 1) * Math.sin(x * 5.3) + 0.12 * e * e, inside = 1 - smooth((e - 0.9) / 0.1);
  const film = 0.2 * smooth((h - 0.05) / 0.1) * (1 - smooth((h - rim) / 0.05)), edge = 0.75 * Math.exp(-(((h - rim) / 0.035) ** 2)) * (0.6 + 0.4 * Math.sin(x * 9)), side = 0.5 * Math.exp(-(((e - 0.93) / 0.07) ** 2)) * (1 - smooth((h - rim) / 0.06)) * smooth(h / 0.1);
  return [1, 1, 1, clamp01((film + edge) * inside + side)];
});
/** One thin ring on the water, and a fainter one inside it. */
const ringlet = () => picture(64, (x, y) => { const r = Math.hypot(x, y), line = (at, w) => 1 - smooth(Math.abs(r - at) / w); return [1, 1, 1, clamp01(line(0.86, 0.12) + 0.45 * line(0.5, 0.12))]; });

/* ------------------------------------------------------------- the yard -- */

/** How the yard lies: small unevenness, a few hollows, and what the rain has cut. Numbers from 0 (low) to 1. */
function lie() {
  const N = 160, f = new Float32Array(N * N), rough = billow(41, 5, 5), HOLLOWS = [[-0.7, -3.75, 1.35, 0.62], [1.15, -3.45, 0.95, 0.5], [-1.5, -4.75, 1.0, 0.6], [1.35, -4.75, 1.1, 0.75], [-2.7, -7.2, 1.7, 0.9], [2.6, -8.2, 1.9, 0.8], [0.35, -6.6, 0.9, 0.55], [-4.4, -4.4, 1.0, 0.6]];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const x = mix(-YARD.x, YARD.x, i / (N - 1)), z = mix(YARD.back, EDGE, j / (N - 1)); let h = 0.4 + 0.75 * rough(i / N, j / N);
    for (const [hx, hz, wide, deep] of HOLLOWS) { const d = Math.hypot((x - hx) / wide, (z - hz) / (deep * wide)); h -= 0.36 * Math.exp(-d * d * 1.2); }
    f[j * N + i] = h;
  }
  worn(f, N, N, { drops: 4000, seed: 5, cut: 0.2, lay: 0.5 });
  let lo = 9, hi = -9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const data = new Uint8Array(N * N * 4), at = (i, j) => f[Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))];
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const s = (at(i, j) * 2 + at(i + 1, j) + at(i - 1, j) + at(i, j + 1) + at(i, j - 1)) / 6, k = (j * N + i) * 4; data[k] = 255 * clamp01((s - lo) / (hi - lo)); data[k + 1] = 255 * rough(i / N + 0.3, j / N); data[k + 3] = 255; }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  return map;
}
function yard(extra) {
  const w = YARD.x * 2, d = EDGE - YARD.back, g = new THREE.PlaneGeometry(w, d, 12, 8); g.rotateX(-Math.PI / 2); g.translate(0, Y, (EDGE + YARD.back) / 2);
  const p = g.getAttribute('position'), uv = g.getAttribute('uv'), paint = [];
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i), dark = mix(0.55, 1, smooth((YARD.x - Math.abs(x)) / 1.1)) * mix(0.6, 1, smooth((z - YARD.back) / 1.6)); uv.setXY(i, x / 1.9, z / 1.9); paint.push(dark, dark, dark); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3));
  const u = { lie: { value: lie() }, wet: { value: 0 }, level: { value: 0 }, rain: { value: 0 }, beat: { value: 0 }, high: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glint: { value: new THREE.Color() }, warm: { value: new THREE.Color() }, cool: { value: new THREE.Color() }, lamp: { value: 0 }, cap: capped, girl: { value: new THREE.Vector3(0, 0, 0) }, ...shadeUniforms };
  const m = new THREE.MeshStandardMaterial({ color: '#d9bd9b', vertexColors: true, map: groundMap('paving_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('paving_normal.jpg', 1), roughnessMap: groundMap('paving_rough.jpg', 1), roughness: 1, transparent: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, extra);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; varying vec3 vRoom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position.xz; vRoom = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float;
varying vec3 vRoom; uniform vec3 warm; uniform vec3 cool; uniform float lamp; uniform float cap; uniform vec3 girl; uniform samplerCube mirror0; uniform samplerCube mirror1; uniform float turnedTo;
${SHADE}
varying vec2 vOn; uniform sampler2D lie; uniform float wet; uniform float level; uniform float rain; uniform vec3 high; uniform vec3 low; uniform vec3 glint;
float pick(vec2 c, float k) { return fract(sin(dot(c, vec2(127.1, 311.7)) + k * 74.7) * 43758.5453); }
/** The leaning of the water where a drop's ring passes. */
vec2 rings(vec2 at, float size, float speed, float k) {
  vec2 c = floor(at / size), f = at / size - c; float n = floor(beat * speed + pick(c, k)), t = fract(beat * speed + pick(c, k));
  vec2 d = f - 0.25 - 0.5 * vec2(pick(c + n, k + 1.0), pick(c + n, k + 2.0)); float r = length(d), w = (r - t * 0.42) * 34.0;
  return step(pick(c, k + 3.0 + n), rain) * d / max(r, 0.01) * sin(w) * exp(-w * w * 0.12) * (1.0 - t) * smoothstep(0.0, 0.05, t);
}
/** What stands in the water for a look that leaves p along d: the cube of the yard, met at the walls (so that things stand where they are), \`soft\` steps blurred. */
vec3 glass(vec3 p, vec3 d, float soft) {
  vec3 room = vec3(d.x > 0.0 ? 6.0 : -6.0, 60.0, d.z > 0.0 ? 4.0 : -10.6), k = (room - p) / (sign(d + 1e-6) * max(abs(d), vec3(1e-4)));
  vec3 to = p + d * min(k.x, min(k.y, k.z)) - vec3(0.0, 0.75, -6.0);
  vec3 c = turnedTo <= 0.0 ? textureLod(mirror0, to, soft).rgb : turnedTo >= 1.0 ? textureLod(mirror1, to, soft).rgb : mix(textureLod(mirror0, to, soft).rgb, textureLod(mirror1, to, soft).rgb, turnedTo);
  return min(c, vec3(6.0));
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec4 ly = texture2D(lie, vec2(vOn.x / ${w.toFixed(2)} + 0.5, (vOn.y - ${YARD.back.toFixed(2)}) / ${d.toFixed(2)}));
  float crack = dot(sampledDiffuseColor.rgb, vec3(0.33));
  float depth = level * 0.62 - ly.r - (crack - 0.3) * 0.22 - (ly.g - 0.5) * 0.05, pool = smoothstep(0.0, 0.085, depth);
  float damp = clamp(wet * 1.5 - 0.5 * ly.g - 0.3 * ly.r + 0.6 * smoothstep(-0.2, 0.0, depth), 0.0, 1.0);
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.47, 0.44, 0.45), damp);
  // Small waves: two soft fields that pass over each other; and the rings of the drops.
  vec3 w0 = texture2D(spots, vOn * vec2(0.5, 1.05) + beat * vec2(0.019, 0.012)).rgb, w1 = texture2D(spots, vOn * vec2(1.15, 2.3) + beat * vec2(-0.016, 0.027)).rgb;
  vec2 lean = (vec2(w0.r + 0.5 * w1.g, w0.g + 0.5 * w1.r) - 0.75) * (0.034 + 0.03 * rain), ring = vec2(0.0);
  if (rain > 0.01) { ring = rings(vOn, 0.5, 1.0, 0.0) + rings(vOn + 3.7, 0.34, 1.3, 5.0); lean += 0.11 * ring; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(mix(roughnessFactor, 0.3 + 0.2 * roughnessFactor, damp), 0.06, pool);')
      .replace('#include <normal_fragment_maps>', `vec3 flatly = normal;
#include <normal_fragment_maps>
  normal = normalize(mix(mix(normal, flatly, damp * 0.45), normalize(flatly + (viewMatrix * vec4(lean.x, 0.0, lean.y, 0.0)).xyz * 0.8), pool));`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  float light = sunlit(vec3(vOn.x, ' + Y.toFixed(2) + ', vOn.y)); reflectedLight.directDiffuse *= light; reflectedLight.directSpecular *= light * mix(0.03, 0.14, damp); reflectedLight.indirectSpecular *= mix(0.3, 0.55, damp);')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
  // Under a dark sky nothing on the ground is white.
  float over = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)), most = cap * 0.55; if (over > most) gl_FragColor.rgb *= (most + cap * 0.45 * (1.0 - exp((most - over) / (cap * 0.9)))) / over;
  // The puddle: water over dark wet paving. Looking down one sees the stones; the flatter the look, the more it is a mirror.
  if (pool > 0.0) {
    vec3 look = normalize(vRoom - cameraPosition), tip = normalize(vec3(lean.x, 1.0, lean.y)), at = vec3(vOn.x, ${Y.toFixed(2)}, vOn.y), go = reflect(look, tip);
    float away = 1.0 + dot(look, tip), mirror = 0.05 + 0.9 * smoothstep(0.3, 0.86, away), soft = 0.4 + 1.0 * rain;
    go.y = max(0.02, go.y) * 2.1;
    // Four looks one over the other: what stands in water is drawn out downwards.
    vec3 seen = glass(at, vec3(go.x, go.y * 0.76, go.z), soft) * 0.22 + glass(at, vec3(go.x, go.y * 0.94, go.z), soft) * 0.32 + glass(at, vec3(go.x, go.y * 1.14, go.z), soft) * 0.28 + glass(at, vec3(go.x, go.y * 1.42, go.z), soft) * 0.18;
    // The lamp at the door across the yard: a long warm trail.
    float s = (-9.35 - vOn.y) / min(go.z, -0.03); vec2 q = vec2(vOn.x + go.x * s + 2.9, at.y + go.y * s - 2.2);
    seen = mix(seen, vec3(1.5, 0.62, 0.1), lamp * min(0.92, 1.1 * exp(-q.x * q.x * 9.0 - q.y * q.y * 0.045) + 0.3 * exp(-q.x * q.x * 1.4 - q.y * q.y * 0.18)));
    // The rings of the drops catch the sky on one side.
    seen += high * 1.5 * clamp(ring.y, 0.0, 1.0);
    vec3 under = gl_FragColor.rgb * mix(vec3(0.7), vec3(0.24, 0.27, 0.29), smoothstep(0.0, 0.3, depth));
    vec3 water = mix(under, seen, mirror);
    // The sun's path: a warm sheen, and small sharp points that come and go in it.
    vec2 off = vRoom.xz - cameraPosition.xz; float side = (atan(off.x, -off.y) - 0.27) / 0.19, path = exp(-side * side), slope = clamp(0.5 + lean.y * 11.0 + lean.x * 5.0, 0.0, 1.0);
    water += glint * path * 1.1 * slope * slope;
    for (int i = 0; i < 2; i += 1) {
      vec2 g = (vOn + lean * 0.5) * (i == 0 ? vec2(10.0, 4.6) : vec2(16.0, 7.4)) + float(i) * 5.3, c = floor(g), f = g - c - 0.5; float h = pick(c, 2.0), on = pow(max(0.0, sin(beat * (1.1 + 1.7 * h) + h * 61.0)), 26.0);
      f -= 0.28 * (vec2(pick(c, 4.0), pick(c, 6.0)) - 0.5); water += glint * on * step(0.5, h) * path * path * 8.0 * smoothstep(0.2, 0.03, length(f * vec2(1.0, 1.25)));
    }
    // Where she stands in the picture of the water, one looks through to her other self.
    float n = (girl.y - vOn.y) / min(go.z, -0.03); vec2 e = vec2(vOn.x + go.x * n - girl.x, go.y / 2.1 * n);
    float her = girl.z * step(0.0, n) * smoothstep(0.5, 0.26, abs(e.x)) * smoothstep(1.6, 1.2, e.y);
    gl_FragColor = mix(gl_FragColor, vec4(water, 1.0 - her * (0.8 - clamp(abs(lean.y) * 6.0, 0.0, 0.35))), pool);
  }
  // A dark damp line where the water ends.
  gl_FragColor.rgb *= 1.0 - 0.35 * smoothstep(-0.07, 0.0, depth) * (1.0 - pool);`);
  };
  m.customProgramCacheKey = () => 'manghar-yard-3';
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = -6;
  return { mesh, u };
}

/** The bare earth and grass outside, with a hole where the yard is (one looks through the yard's puddles). */
function land() {
  const at = [], uv = [], index = [], x0 = -YARD.x, x1 = YARD.x, z0 = YARD.back, z1 = EDGE, R = 40, N = 10;
  for (const [a, b, c, d] of [[-R, x0, -R, R], [x1, R, -R, R], [x0, x1, -R, z0], [x0, x1, z1, R]]) {
    const n = at.length / 3; for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) { const x = mix(a, b, i / N), z = mix(c, d, j / N); at.push(x, 0, z); uv.push(x / 2.6, z / 2.6); }
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = n + j * (N + 1) + i; index.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  return quiet(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#c9b283', map: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('grass_normal.jpg', 1), roughness: 1 })));
}

const HOT = new THREE.Color('#ffdf9a'), COLD = new THREE.Color('#e9e2d4'), GLOW = new THREE.Color(), SUN = new THREE.Vector3();

export class Home {
  /** `root` holds still (the sky); `set` is what comes nearer in a close moment. */
  constructor(root, set) {
    this.root = root; this.set = set;
    this.sky = dome(); this.hills = hills(); root.add(this.sky.mesh, this.hills.mesh);
    this.probe = new Probe(new THREE.Vector3(0, 0.75, -6), [this.sky.uniforms.probe, this.hills.uniforms.probe]); this.yard = yard(this.probe.uniforms); this.wing = farWing(); this.dimmed = [this.wing.children[0], this.wing.children[2]]; this.sari = sari();
    this.lamp = lantern(); this.lamp.position.set(...LAMP); this.lamp2 = lantern(); this.lamp2.position.set(...FAR_LAMP);
    this.tulsi = tulsi(); this.sides = sideWalls(); this.grove = grove(); shadeUniforms.spots.value = cloudNoise();
    set.add(this.grove.root, this.sides, this.yard.mesh, this.wing, this.sari.mesh, veranda(this.yard.u), land(), rangoli(), this.tulsi, this.lamp, this.lamp2);
    // The mirror: she alone, once more, hanging under the floor. Shown only while there is water.
    this.mirror = new THREE.Group(); this.mirror.scale.y = -1; this.mirror.position.y = 2 * Y; set.add(this.mirror);
    this.haze = sprites(26, softDot(), { order: -3 }); this.glow = sprites(20, softDot(), { order: 3, glow: 0.7 }); this.shafts = sprites(5, softDot(), { order: 2, glow: 0.9 });
    this.rain = sprites(470, softDot(), { order: 2 }); this.crowns = sprites(44, crown(), { order: 2 }); this.ringlets = sprites(70, ringlet(), { flat: true, order: -5 });
    set.add(this.haze.mesh, this.glow.mesh, this.shafts.mesh, this.rain.mesh, this.crowns.mesh, this.ringlets.mesh);
    for (const o of [this.sky.mesh, this.hills.mesh, this.grove.root, this.wing, this.sides, this.sari.mesh, this.tulsi, this.lamp2]) o.traverse((m) => m.layers.enable(DRAWN));
    this.seen = [this.sky.mesh, this.hills.mesh, this.haze.mesh, this.shafts.mesh];
  }

  /** Hang somebody in the mirror: the same skin on the same joints, once more. */
  reflect(who) {
    this.twins = who.skinOf.meshes.map((m) => {
      const t = new THREE.SkinnedMesh(m.geometry, m.material); t.bindMode = 'detached'; t.bind(m.skeleton, m.bindMatrix); t.frustumCulled = false; quiet(t, false); this.mirror.add(t); return t;
    });
    this.twin = who;
  }

  /**
   * The home at this hour. `h` is the hour (manghar-sky.js), `beat` the clock,
   * and `w` the water: { wet, level, rain, flash }.
   */
  show(h, beat, w, blackout, lights) {
    for (const m of this.seen) m.visible = !blackout;
    const e = h.high * Math.PI / 2, s = SUN.set(Math.sin(h.round) * Math.cos(e), Math.sin(e), -Math.cos(h.round) * Math.cos(e)), k = this.sky.uniforms;
    k.sun.value.copy(s).setY(h.high); k.cover.value = h.cover; k.dark.value = h.dark; k.flash.value = w.flash; k.flow.value = beat; k.air.value.copy(h.air);
    const H = this.hills.uniforms; H.light.value.copy(h.sun).multiplyScalar(0.3 * h.power); H.shade.value.copy(h.sky).multiplyScalar(0.5 * h.fill); k.glow.value = clamp01((h.high + 0.05) * 8) * (1 - smooth((h.dark - 0.25) / 0.6)); H.air.value.copy(h.air); H.thick.value = 0.3 * h.mist;
    // The lights that everything shares.
    const { sun, fill, rim, scene } = lights;
    if (sun) { sun.color.copy(h.sun); sun.intensity = h.power; }
    if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill + 0.2 * w.flash; }
    rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env;
    if (scene.fog) { scene.fog.color.copy(h.air); if (scene.fog.isFogExp2) scene.fog.density = h.thick; }
    const y = this.yard.u; y.wet.value = w.wet; y.level.value = w.level; y.rain.value = w.rain; y.beat.value = beat % 1000;
    const day = clamp01(h.high * 8 + 0.3); y.high.value.copy(h.sky).multiplyScalar(0.12 + (0.95 - 0.3 * h.dark) * day); y.low.value.copy(h.air).multiplyScalar(0.12 + (0.95 - 0.2 * h.dark) * day); y.glint.value.copy(h.sun).multiplyScalar(0.5 * h.power * (1 - h.dark) * clamp01(h.high * 9));
    y.warm.value.copy(h.sun).multiplyScalar(0.27 * h.power); y.cool.value.copy(h.sky).multiplyScalar(0.3 * h.fill + 0.35 * h.env); y.cap.value = mix(1.4, 0.24, smooth((h.dark - 0.2) / 0.6)); y.sunny.value = clamp01(h.high * 12) * (1 - smooth((h.dark - 0.25) / 0.6));
    this.grove.u.beat.value = beat % 1000; this.grove.u.wind.value = 0.25 + 0.75 * w.wind; this.sari.u.beat.value = beat % 1000; this.sari.u.wind.value = 0.22 + 0.75 * w.wind; this.sari.u.through.value.copy(h.sun).multiplyScalar(0.36 * h.power * (1 - 0.92 * h.dark) * clamp01(h.high * 6));
    // Behind the rain the house is dark, so that the rain is seen.
    for (const m of [...this.dimmed, this.sides]) m.material.color.setScalar(mix(1, m === this.sides ? 0.62 : 0.5, smooth((h.dark - 0.5) / 0.4)));
    // Lamps.
    const flick = 1 + 0.03 * Math.sin(beat * 7.1) + 0.02 * Math.sin(beat * 11.3), lamp = h.lamp * flick;
    for (const l of [this.lamp, this.lamp2]) { l.userData.glass.material.color.copy(COLD).multiplyScalar(0.55).lerp(HOT, clamp01(h.lamp * 1.4)); l.rotation.z = (0.02 + 0.1 * w.wind) * Math.sin(beat * 1.9); }
    this.glow.begin();
    if (lamp > 0.02) for (const [x, yy, z, size] of [[...LAMP, 1], [...FAR_LAMP, 2.1]]) { this.glow.add(x, yy, z + 0.12, 1.5 * size, 1.5 * size, '#ff9a3c', 0.5 * lamp); this.glow.add(x, yy, z + 0.13, 0.5 * size, 0.5 * size, '#ffe0a0', 0.8 * lamp); }
    // Glints that come and go on the wet floor when the sun is on it.
    const spark = Math.min(1, w.wet * (1 - w.rain) * clamp01(h.high * 9) * h.power * 0.42);
    for (let i = 0; i < 4 && spark > 0.05; i += 1) { const a = Math.max(0, Math.sin(beat * (0.7 + 0.3 * some(i, 3)) + i * 2.1)) ** 6; this.glow.add(mix(-2.6, 2.8, some(i, 1)), Y + 0.03, mix(-3.4, -6.6, some(i, 2)), 0.26 * a, 0.09 * a, '#ffe6b0', spark * a); }
    this.glow.end();
    const water = w.level > 0.04; this.mirror.visible = water; y.lamp.value = lamp; y.girl.value.z = 0;
    this.probe.tick([h.high * 1.6, h.power * 0.25, h.dark, h.lamp * 0.6, h.fill * 0.5, h.cover * 0.6, blackout ? 1 : 0], w.level, Math.min(0.1, lights.seconds), this.set, scene, lights.renderer, lights.lit);
    if (water) {
      const near = this.twin?.group.visible && this.twin.group.position.z < EDGE; // on the veranda no puddle can show her
      if (this.twins) { this.set.updateWorldMatrix(true, false); this.twins.forEach((t) => { t.visible = near; t.bindMatrixInverse.copy(this.set.matrixWorld).invert(); }); }
      this.mirror.visible = Boolean(near); if (near) y.girl.value.set(this.twin.group.position.x, this.twin.group.position.z, smooth((EDGE - 0.15 - this.twin.group.position.z) / 0.5));
    }
    this.haze.begin();
    for (let i = 0; i < 9; i += 1) this.haze.add(mix(-5, 5, some(i, 1)) + 0.4 * Math.sin(beat * 0.11 + i), Y + 0.42, mix(-5.2, -10, i / 8), 5.2, 1.0 + 0.5 * some(i, 4), h.air, 0.2 * h.mist);
    // Deep haze between the yard and the hills.
    for (let i = 0; i < 6; i += 1) this.haze.add(-25 + i * 10, 2.6, -26, 22, 8, h.air, 0.3);
    this.haze.end();
    this.shafts.begin(); if (h.shaft > 0.02) for (let i = 0; i < 4; i += 1) this.shafts.add(-3.5 + i * 1.5, 2.3, -6.6 - i * 0.7, 0.75 + 0.3 * some(i, 2), 6.4, h.sun, h.shaft * (0.085 + 0.025 * Math.sin(beat * 0.3 + i * 2)), -0.62); this.shafts.end();
    this.pour(beat, w, h);
  }

  /** Rain over the yard, drops from the eave, and where they land small crowns and rings. None is ever nearer than the edge of the roof. */
  pour(beat, w, h) {
    const r = this.rain, crowns = this.crowns, rings = this.ringlets; r.begin(); crowns.begin(); rings.begin();
    if (w.rain > 0.01) for (let i = 0; i < 270; i += 1) {
      if (some(i, 9) > w.rain) continue;
      const fast = 1 / (0.6 + 0.12 * some(i, 1)), k = (beat * fast + some(i, 2)) % 1, n = Math.floor(beat * fast + some(i, 2)), z = mix(-3.75, -9.5, some(i + n * 0.37, 3) ** 1.5), x = mix(-1, 1, some(i + n * 0.71, 4)) * (2.4 - z * 0.55), yy = mix(5.4, Y, k);
      // Long and thin: it is a streak because it is fast.
      r.add(x + (1 - k) * 0.35, yy, z, 0.026 - z * 0.0044, 0.85, '#f2f7ff', 0.85, 0.065);
    }
    // Each place in turn is struck: a crown of drops stands up and falls, a ring runs out.
    if (w.rain > 0.05) for (let i = 0; i < 42; i += 1) {
      if (some(i, 21) > w.rain) continue;
      const own = 0.65 + 0.35 * some(i, 22), g = beat / own + some(i, 23), n = Math.floor(g), k = g - n, z = mix(-3.55, -7.2, some(i + n * 0.31, 24) ** 1.4), x = mix(-1, 1, some(i + n * 0.57, 25)) * (1.6 - z * 0.42), c = clamp01(k / 0.42), big = 0.75 + 0.5 * some(i, 26);
      if (k < 0.17) { const e = k / 0.17; crowns.add(x, Y + 0.035 * big * Math.sin(Math.PI * (0.2 + 0.75 * e)), z, (0.07 + 0.09 * e) * big, 0.075 * big * Math.sin(Math.PI * (0.2 + 0.75 * e)), '#dfe8f6', 0.62 * (1 - e ** 3)); }
      // Two or three beads fly up from it and fall.
      if (k < 0.42) for (let q = 0; q < 2 + (i % 2); q += 1) { const way = some(i + n, 30 + q) * TAU, far = (0.045 + 0.05 * some(i, 33 + q)) * big * c, s = 0.013 * (1 - 0.4 * c); r.add(x + Math.cos(way) * far, Y + 0.012 + (0.24 + 0.16 * some(i, 36 + q)) * big * c * (1 - c), z + 0.02 + Math.sin(way) * far, s, s * 1.25, '#eef4ff', 0.75); }
      rings.add(x, Y + 0.006, z, (0.08 + 0.5 * k) * big, (0.08 + 0.5 * k) * big, '#eaf2ff', 0.5 * (1 - k) ** 1.3);
    }
    const drip = clamp01(w.rain * 1.2 + (w.wet > 0.8 ? 0.55 : 0) * (w.wet - 0.8) * 5);
    if (drip > 0.02) for (let i = 0; i < 25; i += 1) {
      const x = -3.84 + i * 0.32, own = 0.6 + 0.4 * some(i, 5) + (1 - drip) * 2.6, g = beat / own + some(i, 6), k = ((g % 1) * own) / 0.6, high = 3.08 - 2.85 * Math.min(1, k) ** 2;
      if (k < 1) { r.add(x, high, -3.47, 0.022, 0.06 + 0.24 * k, '#f2f7ff', 0.9); r.add(x, 3.08, -3.47, 0.03 * k, 0.045 * k, '#f2f7ff', 0.8); }
      else if (k < 1.7) { const c = (k - 1) / 0.7; if (c < 0.45) crowns.add(x, Y + 0.03 * Math.sin(Math.PI * c / 0.45), -3.46, 0.06 + 0.16 * c, 0.07 * Math.sin(Math.PI * (0.2 + 0.75 * c / 0.45)), '#dfe8f6', 0.6 * (1 - c / 0.45)); for (const q of [-1, 1]) r.add(x + q * 0.06 * c, Y + 0.02 + 0.3 * c * (1 - c), -3.45, 0.013, 0.016, '#eef4ff', 0.7 * (1 - c)); rings.add(x, Y + 0.007, -3.47, 0.06 + 0.3 * c, 0.06 + 0.3 * c, '#eaf2ff', 0.7 * (1 - c)); }
    }
    r.end(); crowns.end(); rings.end();
  }

  remove() {
    this.probe.remove(); dullStuff?.dispose(); dullStuff = null;
    for (const s of [this.haze, this.glow, this.shafts, this.rain, this.crowns, this.ringlets]) { s.mesh.removeFromParent(); s.dispose(); }
    for (const m of this.grove.root.children) { m.material.map?.dispose(); m.material.normalMap?.dispose(); m.dispose(); }
    this.yard.u.lie.value.dispose(); this.hills.uniforms.map.value.dispose(); this.hills.uniforms.woods.value.dispose(); shadeUniforms.spots.value = null; forgetNoise();
  }
}
