/**
 * The yard before the house of "Rain Rain Go Away": one sheet of red earth and
 * grass with water in its low places, the fields beyond it, a low wall of rough
 * stones, a clay pot that runs over, a red ball and a small wooden cart.
 *
 * WATER. The yard is a field of heights cut by rain (`worn`, from the feelings
 * lesson). Where it lies lower than the water stands there is a pool: brown
 * water with a mirror over it, weak where one looks down and strong far off.
 * What stands in it is the yard itself, drawn into a small cube of pictures
 * when the weather changes (manghar-probe.js) and met at the front of the house,
 * so that posts and roof stand where they are. The two children are not in that
 * cube: each is five soft round colours (`folk`) that the look meets on its way.
 */
import { as, finished, softBox, turned } from './finish-kit.js';
import { groundMap } from '../scene/ground-material.js';
import { place, rod } from './terrain.js';
import { DRAWN, Probe } from './manghar-probe.js';
import { billow, forgetNoise, worn } from './manghar-sky.js';
import { dome, hills, ridges, veils } from './sawan-sky.js';
import { Green, grassy } from './sawan-green.js';
import { House, LANTERN, NICHE, WALL } from './sawan-house.js';
import { BROOK, EAVE, F, G, HOUSE, POOLS, SEE, SEEN, U, clamp01, freshNoise, into, mix, outOf, photo, pile, quiet, smooth, some, wetted } from './sawan-stuff.js';

/** The yard's sheet: from where to where. */
const YARD = { x0: -4.5, x1: 9.5, z0: -9.0, z1: 1.8 };
/** The pot stands under the last hollow but one of the roof. */
export const POT = outOf(1.3, EAVE.z + 0.03), POT_HIGH = 0.4;

/** How the yard lies, how rough it is, how much grass there is: numbers from 0 to 1. */
function lie() {
  const W = 224, H = 176, f = new Float32Array(W * H), rough = billow(41, 5, 5), at = (i, j) => f[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = mix(YARD.x0, YARD.x1, i / (W - 1)), z = mix(YARD.z0, YARD.z1, j / (H - 1)), [hx, hz] = into(x, z); let h = 0.42 + 0.6 * rough(i / W, j / H) + 0.12 * grassy(x, z);
    for (const [a, b, wide, deep] of POOLS) { const d = Math.hypot((x - a) / wide, (z - b) / (deep * wide)); h -= 0.98 * Math.exp(-((d * d * 0.95) ** 1.5)); }
    // Where the roof's water falls it has cut a small bed, and runs along it to the first pool.
    const line = Math.hypot(Math.max(0, hx - 1.95, -2.6 - hx), hz - 0.7 - 0.05 * Math.sin(hx * 2.3)); h -= 0.36 * Math.exp(-((line / 0.18) ** 2));
    let brook = 9; for (let q = 0; q < BROOK.length - 1; q += 1) { const [ax, az] = BROOK[q], [bx, bz] = BROOK[q + 1], dx = bx - ax, dz = bz - az, k = clamp01(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); brook = Math.min(brook, Math.hypot(x - ax - dx * k, z - az - dz * k)); } h -= 0.4 * Math.exp(-(((brook + 0.05 * (rough(i / W * 3, j / H * 3) - 0.5)) / 0.15) ** 2)); if (hz < 0.5) h = mix(h, 1.0, smooth((0.5 - hz) / 0.12));
    f[j * W + i] = h;
  }
  worn(f, W, H, { drops: 6000, seed: 5, cut: 0.2, lay: 0.5 });
  let lo = 9, hi = -9; for (const v of f) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) { const s = (at(i, j) * 2 + at(i + 1, j) + at(i - 1, j) + at(i, j + 1) + at(i, j - 1)) / 6, k = (j * W + i) * 4; data[k] = 255 * clamp01((s - lo) / (hi - lo)); data[k + 1] = 255 * rough(i / W + 0.3, j / H); data[k + 2] = 255 * grassy(mix(YARD.x0, YARD.x1, i / (W - 1)), mix(YARD.z0, YARD.z1, j / (H - 1))); data[k + 3] = 255; }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearFilter; map.needsUpdate = true; return map;
}

/** How high the ground is: it rises from the child's feet to the yard. */
const rise = (z) => G * smooth((0.1 - z) / 1.5);

function yard(probe) {
  const w = YARD.x1 - YARD.x0, d = YARD.z1 - YARD.z0, g = new THREE.PlaneGeometry(w, d, 14, 22); g.rotateX(-Math.PI / 2); g.translate((YARD.x0 + YARD.x1) / 2, 0, (YARD.z0 + YARD.z1) / 2);
  const p = g.getAttribute('position'), uv = g.getAttribute('uv'), paint = [];
  for (let i = 0; i < p.count; i += 1) { p.setY(i, rise(p.getZ(i))); uv.setXY(i, p.getX(i) / 1.7, p.getZ(i) / 1.7); paint.push(1, 1, 1); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); g.computeVertexNormals();
  const [hx, hz] = [Math.sin(HOUSE.turn), Math.cos(HOUSE.turn)];
  const u = { ...U, lie: { value: lie() }, turf: { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) }, level: { value: 0.5 }, glint: { value: new THREE.Color(0, 0, 0) }, air: { value: new THREE.Color() }, ...SEE, ...probe };
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundMap('earth_color.jpg', 1, THREE.SRGBColorSpace), normalMap: groundMap('earth_normal.jpg', 1), roughness: 1 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vOn; varying vec3 vRoom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position.xz; vRoom = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float;
varying vec2 vOn; varying vec3 vRoom; uniform samplerCube mirror0; uniform samplerCube mirror1; uniform float turnedTo; uniform sampler2D lie; uniform sampler2D turf; uniform sampler2D spots; uniform float beat; uniform float wet; uniform float level; uniform float rain; uniform float sunny; uniform vec3 high; uniform vec3 low; uniform vec3 glint; uniform vec3 air; uniform float lamp;
${SEEN}
float pick(vec2 c, float k) { return fract(sin(dot(c, vec2(127.1, 311.7)) + k * 74.7) * 43758.5453); }
/** The leaning of the water where a drop's rings pass. */
vec2 rings(vec2 at, float size, float speed, float k) {
  vec2 c = floor(at / size), f = at / size - c; float n = floor(beat * speed + pick(c, k)), t = fract(beat * speed + pick(c, k));
  vec2 d = f - 0.25 - 0.5 * vec2(pick(c + n, k + 1.0), pick(c + n, k + 2.0)); float r = length(d), w = (r - t * 0.42) * 34.0;
  return step(pick(c, k + 3.0 + n), rain) * d / max(r, 0.01) * sin(w) * exp(-w * w * 0.12) * (1.0 - t) * smoothstep(0.0, 0.05, t);
}
/** What stands in the water for a look that leaves p along d: the front of the house, or what is far. */
vec3 glass(vec3 p, vec3 d, float soft) {
  float t = 13.0, down = dot(d.xz, vec2(${hx.toFixed(4)}, ${hz.toFixed(4)}));
  if (down < -0.01) { vec2 from = vec2(${HOUSE.x.toFixed(3)}, ${HOUSE.z.toFixed(3)}) - p.xz; float k = dot(from, vec2(${hx.toFixed(4)}, ${hz.toFixed(4)})) / down; if (k > 0.0) { float along = dot(p.xz + d.xz * k - vec2(${HOUSE.x.toFixed(3)}, ${HOUSE.z.toFixed(3)}), vec2(${hz.toFixed(4)}, ${(-hx).toFixed(4)})); t = mix(k, 13.0, smoothstep(1.5, 2.3, along)); } }
  vec3 to = p + d * t - vec3(1.1, 0.8, -3.4);
  vec3 c = turnedTo <= 0.0 ? textureLod(mirror0, to, soft).rgb : turnedTo >= 1.0 ? textureLod(mirror1, to, soft).rgb : mix(textureLod(mirror0, to, soft).rgb, textureLod(mirror1, to, soft).rgb, turnedTo);
  return min(c, vec3(6.0));
}
float depth = -1.0, pool = 0.0, damp = 0.0, lush = 0.0; vec2 leanTo = vec2(0.0), ring = vec2(0.0);`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  { vec4 ly = texture2D(lie, vec2((vOn.x - ${YARD.x0.toFixed(2)}) / ${w.toFixed(2)}, (vOn.y - ${YARD.z0.toFixed(2)}) / ${d.toFixed(2)}));
  vec3 n0 = texture2D(spots, vOn * 0.11).rgb, n1 = texture2D(spots, vOn * vec2(0.52, 0.47) + 0.3).rgb, n2 = texture2D(spots, vOn * 1.9).rgb, bits = texture2D(map, vMapUv * 1.0).rgb, near = texture2D(map, vMapUv * 0.37 + 0.2).rgb; float grain = dot(bits, vec3(0.45, 0.35, 0.2)), broad = dot(near, vec3(0.45, 0.35, 0.2));
  // Red earth: darker where it is trodden, with small stones and bits in it.
  vec3 earth = mix(vec3(0.24, 0.088, 0.042), vec3(0.42, 0.185, 0.092), smoothstep(0.25, 0.75, n0.r * 0.5 + n1.g * 0.5)); earth *= 0.42 + 2.3 * grain * mix(0.7, 1.3, broad * 2.2); earth = mix(earth, vec3(0.3, 0.26, 0.21) * (0.5 + n2.g), 0.75 * smoothstep(0.2, 0.34, grain) * smoothstep(0.55, 0.7, n2.b));
  // Grass comes in from the sides, in patches.
  vec3 blade = texture2D(turf, vOn * 0.83).rgb * 0.7 + texture2D(turf, vOn * 0.31 + 0.4).rgb * 0.5; lush = smoothstep(0.42, 0.62, ly.b * 0.95 + (n1.r - 0.5) * 0.55 + (n2.g - 0.5) * 0.3 + (grain - 0.2) * 0.5);
  diffuseColor.rgb = mix(earth, blade * vec3(0.98, 1.08, 0.66), lush);
  depth = level * 0.62 - ly.r - (grain - 0.18) * 0.16 - (n2.r - 0.5) * 0.045 - lush * 0.04; pool = smoothstep(0.0, 0.1, depth);
  damp = clamp(wet * 1.5 - 0.45 * ly.g - 0.2 * ly.r + 0.6 * smoothstep(-0.2, 0.0, depth), 0.0, 1.0);
  // Under the roof's edge the ground is dry, and dark by the stones.
  vec2 o = vOn - vec2(${HOUSE.x.toFixed(3)}, ${HOUSE.z.toFixed(3)}); vec2 h = vec2(o.x * ${hz.toFixed(4)} - o.y * ${hx.toFixed(4)}, o.x * ${hx.toFixed(4)} + o.y * ${hz.toFixed(4)}); float home = smoothstep(1.75, 1.45, h.x) * smoothstep(0.62, 0.36, h.y);
  diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.46, 0.4, 0.4), vec3(0.55, 0.62, 0.52), lush), damp * (1.0 - 0.5 * home)); diffuseColor.rgb *= 1.0 - 0.62 * home; damp *= 1.0 - home;
  // Small waves: two soft fields that pass over each other; and the rings of the drops.
  vec3 w0 = texture2D(spots, vOn * vec2(0.5, 1.05) + beat * vec2(0.019, 0.012)).rgb, w1 = texture2D(spots, vOn * vec2(1.15, 2.3) + beat * vec2(-0.016, 0.027)).rgb;
  leanTo = (vec2(w0.r + 0.5 * w1.g, w0.g + 0.5 * w1.r) - 0.75) * (0.03 + 0.03 * rain); if (rain > 0.01 && pool > 0.0) { ring = rings(vOn, 0.42, 1.1, 0.0) + rings(vOn + 3.7, 0.29, 1.35, 5.0) + 0.7 * rings(vOn + 7.1, 0.2, 1.6, 9.0); leanTo += 0.15 * ring; } }`)
      .replace('#include <normal_fragment_maps>', `vec3 flatly = normal;
#include <normal_fragment_maps>
  normal = normalize(mix(mix(normal, flatly, 0.25 + damp * 0.3), normalize(flatly + (viewMatrix * vec4(leanTo.x, 0.0, leanTo.y, 0.0)).xyz * 0.8), pool));`)
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n  reflectedLight.directSpecular *= 0.0; reflectedLight.indirectSpecular *= 0.0;')
      .replace('#include <opaque_fragment>', `
  vec3 look = normalize(vRoom - eye), tip = normalize(vec3(leanTo.x, 1.0, leanTo.y)), go = reflect(look, tip); float away = 1.0 + dot(look, tip);
  // Wet earth: a broken pale sheen, in the hollows between the grains.
  { float flat1 = pow(clamp(1.0 - dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5), patchy = texture2D(spots, vOn * 0.9).g * 0.6 + texture2D(spots, vOn * 3.3).b * 0.4; outgoingLight += mix(high, low, 0.4) * flat1 * damp * (1.0 - pool) * (0.35 + 0.65 * smoothstep(0.3, 0.75, patchy)) * mix(0.26, 0.05, lush);
    vec3 bump = normalize(vec3((patchy - 0.5) * 0.5, 1.0, (texture2D(spots, vOn * 2.7 + 0.3).r - 0.5) * 0.5)); outgoingLight += lampsOn(vRoom, reflect(look, bump), 0.13) * lamp * damp * (1.0 - pool) * 0.3 * (1.0 - lush); }
  if (pool > 0.0) {
    float mirror = 0.2 + 0.78 * smoothstep(0.3, 0.82, away), soft = 0.1 + 0.5 * rain; vec3 up = vec3(go.x, max(0.015, go.y) * 0.92, go.z);
    // Several looks one over the other: what stands in water is drawn out downwards.
    vec3 seen = glass(vRoom, vec3(up.x, up.y * (0.86 - 0.1 * rain), up.z), soft) * 0.3 + glass(vRoom, up, soft) * 0.4 + glass(vRoom, vec3(up.x, up.y * (1.14 + 0.2 * rain), up.z), soft) * 0.3;
    vec4 who = seenFolk(vRoom, normalize(vec3(go.x + leanTo.x * 0.6, max(0.02, go.y), go.z))); seen = mix(seen, who.rgb, who.a * 0.9); seen += lampsOn(vRoom, go, 0.085) * lamp * 1.5;
    // The rings of the drops catch the sky on one side and lose it on the other.
    seen += mix(high, low, 0.8) * 0.8 * clamp(ring.y, 0.0, 1.0); seen *= 1.0 - 0.55 * clamp(-ring.y, 0.0, 1.0);
    vec3 mud = vec3(0.115, 0.058, 0.032) * (0.6 + 0.8 * dot(outgoingLight, vec3(0.5))), under = mix(outgoingLight * 0.55, mud, smoothstep(0.0, 0.22, depth)), water = mix(under, seen, mirror);
    vec2 off = vRoom.xz - eye.xz; float side = (atan(off.x, -off.y) - 0.62) / 0.3, slope = clamp(0.5 + leanTo.y * 11.0 + leanTo.x * 5.0, 0.0, 1.0); water += glint * exp(-side * side) * 1.1 * slope * slope;
    outgoingLight = mix(outgoingLight, water, pool);
  }
  // A dark line where the water ends.
  outgoingLight *= 1.0 - 0.28 * smoothstep(-0.12, 0.0, depth) * (1.0 - pool);
  // Far off, seen flat, the wet land would shine white: there it is a meadow in the haze.
  { float off = smoothstep(7.5, 11.0, length(vRoom.xz)), glow = min(dot(outgoingLight, vec3(0.33)), 0.34); outgoingLight = mix(outgoingLight, mix(vec3(0.62, 1.08, 0.3) * glow, high * 0.4, 0.22), off * 0.9); }
  #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sawan-yard'; const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = -6; return { mesh, u };
}

/** The fields outside, wet and green, with a hole where the yard is. */
function land() {
  const at = [], uv = [], index = [], R = 46, N = 8;
  for (const [a, b, c, d] of [[-R, YARD.x0, -R, R], [YARD.x1, R, -R, R], [YARD.x0, YARD.x1, -R, YARD.z0], [YARD.x0, YARD.x1, YARD.z1, R]]) {
    const n = at.length / 3; for (let j = 0; j <= N; j += 1) for (let i = 0; i <= N; i += 1) { const x = mix(a, b, i / N), z = mix(c, d, j / N); at.push(x, rise(z) - 0.004, z); uv.push(x / 2.2, z / 2.2); }
    for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) { const q = n + j * (N + 1) + i; index.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const m = wetted(new THREE.MeshStandardMaterial({ color: '#c9e08a', map: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace), roughness: 1 }), 'land', {
    sheen: 0.5, color: `vec3 n = texture2D(spots, vOn.xz * 0.05).rgb; diffuseColor.rgb *= 0.75 + 0.6 * n.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.27, 0.06), 0.5 * n.g);
  // Fields of young rice in the water, with low banks between.
  vec2 f = vec2(vOn.x * 0.16 + 0.03 * vOn.z, vOn.z * 0.23 + 0.2 * n.r); vec2 e = abs(fract(f) - 0.5); float far = smoothstep(-11.0, -13.0, vOn.z), bank = smoothstep(0.455, 0.48, max(e.x, e.y)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.31, 0.055) * (0.7 + 0.6 * n.b), far * (1.0 - bank)); diffuseColor.rgb *= 1.0 - 0.45 * bank * far; gloss = far * (1.0 - bank) * (0.45 + 1.1 * sunny) + 0.2;`,
  });
  return quiet(new THREE.Mesh(g, m), false);
}

/** A rough stone: a box whose corners were knocked off. */
function rock(w, h, d, seed) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 1), p = g.getAttribute('position'), v = new THREE.Vector3(), seen = new Map();
  for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); const key = `${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.z.toFixed(1)}`; if (!seen.has(key)) { const k = seen.size, l = Math.hypot(v.x, v.y, v.z) / 0.62; const q = v.clone().multiplyScalar(mix(1, 1 / Math.max(0.8, l), 0.55)); q.x += 0.1 * (some(seed * 31 + k, 1) - 0.5); q.y += 0.12 * (some(seed * 31 + k, 2) - 0.5); q.z += 0.12 * (some(seed * 31 + k, 3) - 0.5); seen.set(key, q); } const q = seen.get(key); p.setXYZ(i, q.x * w, q.y * h, q.z * d); }
  g.computeVertexNormals(); return g;
}
/** The low wall round the yard, laid dry, with moss on it; a gap where the way goes out to the fields. */
function lowWall() {
  const list = [], tones = ['#f0dfcc', '#d3c4b5', '#ffeeda', '#c2b4a8', '#ead2ba']; let n = 0;
  for (const [a, b] of [[[-3.6, -7.0], [1.35, -7.25]], [[2.75, -7.3], [8.7, -6.5]], [[8.7, -6.4], [8.9, -0.6]]]) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (const [y, h] of [[0, 0.34], [0.32, 0.3]]) for (let s = 0.1 * n % 0.3; s < long;) { const w = 0.42 + 0.4 * some(n, 21), k = (s + w / 2) / long; list.push({ geometry: rock(w * 1.06, h * (1.0 + 0.24 * some(n, 22)), 0.42, n), matrix: place(mix(a[0], b[0], k), G - 0.04 + y + h / 2, mix(a[1], b[1], k), { ry: turn + 0.1 * (some(n, 23) - 0.5) }), color: tones[n % 5], ao: (_, yy) => mix(0.7, 1.35, smooth((yy - G) / 0.5)) }); s += w; n += 1; }
    // Behind the joints it is dark, not open.
    list.push({ geometry: new THREE.BoxGeometry(long, 0.56, 0.26), matrix: place((a[0] + b[0]) / 2, G + 0.27, (a[1] + b[1]) / 2, { ry: turn }), color: '#4a3a30' });
  }
  const m = wetted(photo('rockmoss', { normal: false }), 'low-wall', { sheen: 0.14, color: `vec3 n = texture2D(spots, vOn.xy * vec2(0.5, 0.9) + vOn.z).rgb; diffuseColor.rgb = mix(diffuseColor.rgb * vec3(1.0, 0.9, 0.82), vec3(0.15, 0.25, 0.055) * (0.6 + n.g), 0.8 * smoothstep(0.35, 0.95, vUp.y + 0.5 * (n.r - 0.5))) * mix(1.0, 0.8, wet); gloss = n.b;` });
  return pile(list, m, { tile: 1.5 });
}

/** The clay pot under the roof's edge, on a flat stone; full to the brim. */
function pot() {
  const h = POT_HIGH, line = [[0.088, h], [0.108, h - 0.004], [0.112, h - 0.018], [0.096, h - 0.04], [0.09, h - 0.062], [0.125, h - 0.1], [0.176, h - 0.175], [0.186, h - 0.23], [0.165, h - 0.31], [0.115, h - 0.375], [0.07, h - 0.392]];
  const g = turned(line, { across: 26, rows: 22 }), p = g.getAttribute('position'), n = p.count, paint = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i += 1) { c.set('#b05a38').multiplyScalar(mix(0.62, 1.08, smooth(p.getY(i) / 0.3))); paint.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(paint, 3));
  const m = wetted(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, normalMap: groundMap('plaster_normal.jpg', 1), normalScale: new THREE.Vector2(0.35, 0.35) }), 'pot', {
    sheen: 1.25, color: `float a = atan(vOn.x, vOn.z); vec3 n = texture2D(spots, vec2(a * 0.4, vOn.y * 2.2)).rgb; diffuseColor.rgb *= 0.74 + 0.5 * n.g; float band = smoothstep(0.006, 0.003, abs(vOn.y - ${(h - 0.135).toFixed(3)})) + smoothstep(0.004, 0.002, abs(vOn.y - ${(h - 0.15).toFixed(3)})); diffuseColor.rgb *= 1.0 - 0.45 * min(1.0, band);
  // Water runs down its side in a skin that slips.
  float film = smoothstep(0.42, 0.6, texture2D(spots, vec2(a * 0.55, vOn.y * 0.7 + beat * 0.55)).g) * smoothstep(1.5, 0.3, abs(a - 0.35)); diffuseColor.rgb *= mix(1.0, 0.55, wet) * (1.0 - 0.2 * film); gloss = 0.7 + 1.5 * film * rain;`,
    end: 'float a = atan(vOn.x, vOn.z), film = smoothstep(0.55, 0.68, texture2D(spots, vec2(a * 0.55, vOn.y * 0.7 + beat * 0.55)).g) * smoothstep(1.5, 0.3, abs(a - 0.35)); outgoingLight += low * film * rain * 0.16;',
  });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.userData.castShadow = true;
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), new THREE.ShaderMaterial({ uniforms: { ...U }, fog: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform float beat; uniform float rain; uniform vec3 high; uniform vec3 low; void main() { float r = length(vUv) * 2.0, w = sin(r * 26.0 - beat * 19.0) * exp(-r * 1.6) * rain; gl_FragColor = vec4(mix(vec3(0.1, 0.06, 0.04), mix(high, low, 0.6), 0.62 + 0.3 * w), 1.0);\n#include <colorspace_fragment>\n}' })); water.rotation.x = -Math.PI / 2; water.position.y = h - 0.004;
  const group = new THREE.Group(), base = pile([{ geometry: softBox(0.46, 0.1, 0.42, 0.035, 2), matrix: place(0, 0.0, 0, { ry: 0.3 }), color: '#9c8f84' }], wetted(photo('paving', { bump: 1 }), 'base', { sheen: 0.8, color: 'diffuseColor.rgb *= mix(1.0, 0.5, wet);' }), { tile: 0.8 });
  mesh.position.y = 0.05; water.position.y += 0.05; group.add(base, mesh, quiet(water, false)); group.position.set(POT[0], G, POT[1]); return group;
}

/** The red ball, a little worn, with a pale band. */
export const BALL = 0.105;
export function ball() {
  const g = new THREE.SphereGeometry(BALL, 26, 18), m = wetted(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: false, roughness: 0.5 }), 'ball', { sheen: 0.8, color: `float y = vOn.y / ${BALL.toFixed(3)}; vec3 n = texture2D(spots, vOn.xy * 3.0).rgb; vec3 red = mix(vec3(0.62, 0.035, 0.025), vec3(0.5, 0.02, 0.02), n.g); diffuseColor.rgb = mix(red, vec3(0.86, 0.76, 0.55), smoothstep(0.2, 0.17, abs(y)) * smoothstep(0.03, 0.06, abs(y))); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.16, 0.42), smoothstep(0.045, 0.03, abs(y))); diffuseColor.rgb *= 0.86 + 0.24 * n.r;`, end: 'vec3 r = reflect(-normalize(vViewPosition), normal); outgoingLight += (0.35 + 0.65 * sunny) * low * smoothstep(0.93, 0.99, dot(r, normalize(vec3(0.35, 0.75, 0.55)))) * 0.75;' });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.userData.castShadow = true; return mesh;
}

/** A child's cart of wood: a box on two wheels, its pole on the ground. */
function cart() {
  const parts = [], b = (w, h, d, x, y, z, c, turn = {}) => ({ geometry: softBox(w, h, d, 0.01, 1), matrix: place(x, y, z, turn), color: c, shade: [0.72, 1.04] }), W = '#8a5b38', D = '#6d4529';
  parts.push(...as('wood', b(0.62, 0.03, 0.42, 0, 0.26, 0, W), b(0.62, 0.15, 0.025, 0, 0.35, 0.2, W), b(0.62, 0.15, 0.025, 0, 0.35, -0.2, D), b(0.025, 0.15, 0.4, 0.3, 0.35, 0, D), b(0.025, 0.15, 0.4, -0.3, 0.35, 0, W), rod([0.28, 0.25, 0.08], [0.98, 0.02, 0.04], 0.018, D, 6), rod([0.28, 0.25, -0.08], [0.98, 0.02, -0.04], 0.018, D, 6), rod([0, 0.19, -0.27], [0, 0.19, 0.27], 0.016, D, 6)));
  for (const z of [-0.255, 0.255]) { parts.push(...as('wood', { geometry: new THREE.TorusGeometry(0.17, 0.02, 5, 18), matrix: place(0, 0.19, z), color: D, shade: [0.8, 1.05] }, { geometry: new THREE.CylinderGeometry(0.035, 0.035, 0.05, 8), matrix: place(0, 0.19, z, { rx: Math.PI / 2 }), color: D })); for (let i = 0; i < 3; i += 1) { const a = i * Math.PI / 3; parts.push(...as('wood', rod([-0.16 * Math.cos(a), 0.19 - 0.16 * Math.sin(a), z], [0.16 * Math.cos(a), 0.19 + 0.16 * Math.sin(a), z], 0.011, W, 5))); } }
  const m = finished(parts, { casts: false }); m.position.set(3.35, G, -4.75); m.rotation.y = 0.62; return m;
}

export class Yard {
  /** `root` holds still (sky, hills); `set` is what comes nearer in a close moment. */
  constructor(root, set) {
    freshNoise(); this.root = root; this.set = set; this.sky = dome(); this.hills = hills(); this.ridges = ridges(); this.veils = veils(); root.add(this.sky.mesh, this.ridges.mesh, this.hills.mesh, this.veils.mesh);
    this.probe = new Probe(new THREE.Vector3(1.1, 0.8, -3.4), [this.sky.uniforms.probe, this.hills.uniforms.probe, this.ridges.uniforms.probe]);
    this.ground = yard(this.probe.uniforms); this.land = land(); this.green = new Green(set); this.wall = lowWall(); this.pot = pot(); this.ball = ball(); this.cart = cart(); set.add(this.ground.mesh, this.land, this.wall, this.pot, this.ball, this.cart); this.house = new House(set);
    for (const [i, [x, y, z]] of [[0, [NICHE[0], NICHE[1], WALL + 0.02]], [1, LANTERN]]) { const [rx, rz] = outOf(x, z); SEE.lamps.value[i].set(rx, y, rz); }
    for (const o of [this.sky.mesh, this.ridges.mesh, this.hills.mesh, this.house.root, this.land, this.wall, ...this.green.drawn]) o.traverse((m) => m.layers.enable(DRAWN));
    this.house.light.mesh.layers.disable(DRAWN);
  }

  /** `h`: the hour (sawan-sky.js, `mood`), `w`: { rain, wet, level, wind, heavy, lamp, sway, boss, much, dark, flash }, `lights`: { sun, fill, rim, scene, renderer, seconds, lit }. */
  show(h, beat, w, lights) {
    const k = this.sky.uniforms, H = this.hills.uniforms, V = this.veils.u, y = this.ground.u, b = beat % 1000;
    U.beat.value = b; U.wet.value = w.wet; U.rain.value = w.rain; U.wind.value = w.wind; U.sunny.value = h.sunny; U.lamp.value = w.lamp; U.high.value.copy(h.high); U.low.value.copy(h.low);
    k.flow.value = beat; k.sunny.value = w.sun; k.gold.value = w.gold; k.heavy.value = w.heavy; k.flash.value = w.flash; k.boss.value.set(...w.boss); k.much.value = w.much; k.dark.value = w.dark; k.orb.value.set(...w.orb); k.shine.value = w.shine; k.air.value.copy(h.air);
    H.air.value.copy(h.air); H.beat.value = b; H.sunny.value = w.sun; H.gold.value = w.gold; H.heavy.value = w.heavy; for (const n of ['beat', 'sunny', 'gold', 'heavy']) this.ridges.uniforms[n].value = H[n].value; V.beat.value = b; V.rain.value = w.rain; V.air.value.copy(h.air); this.veils.mesh.visible = w.rain > 0.02;
    y.level.value = w.level; y.air.value.copy(h.air); y.eye.value.set(-this.set.position.x, 1.26, 0.22 - this.set.position.z); y.glint.value.copy(h.sun).multiplyScalar(0.8 * h.sunny);
    const { sun, fill, rim, scene } = lights; if (sun) { sun.color.copy(h.sun); sun.intensity = h.power; } if (fill) { fill.color.copy(h.sky); fill.groundColor.copy(h.ground); fill.intensity = h.fill + 0.25 * w.flash; } rim.color.copy(h.rim); rim.intensity = h.edge; scene.environmentIntensity = h.env; if (scene.fog) { scene.fog.color.copy(h.air); scene.fog.near = h.near; scene.fog.far = h.far; }
    this.green.show(h, w.sway); this.house.show(b, w.wind);
    this.probe.tick([w.sun * 1.6, w.gold * 1.4, w.heavy * 0.25, w.dark * 0.2, w.much * 0.4], w.level, Math.min(0.1, lights.seconds), this.set, scene, lights.renderer, lights.lit);
  }

  /** What the water sees of the children: six round colours for each; and the ball. */
  reflect(kids) {
    const { folk, dyes } = SEE, A = new THREE.Vector3(); let n = 0;
    for (const who of kids) { const { spec } = who, back = (o, dy = 0, dz = 0) => { o.updateWorldMatrix(true, false); A.set(0, dy, dz).applyMatrix4(o.matrixWorld); A.x -= this.set.position.x; A.z -= this.set.position.z; return A; };
      for (const [o, dy, dz, r, dye, k] of [[who.legs[0].userData.knee, -0.02, 0, 0.1, spec.skin, 0.42], [who.hips, 0.02, 0.05, 0.165, spec.bottom, 0.5], [who.body, who.torso * 0.3, 0, 0.155, spec.top, 0.55], [who.body, who.torso * 0.68, 0, 0.16, spec.top, 0.6], [who.skull, 0.02, -0.02, who.R * 1.03, spec.locks, 0.8], [who.skull, -who.R * 0.2, who.R * 0.28, who.R * 0.8, spec.skin, 0.62]]) { const p = back(o, dy, dz); folk.value[n].set(p.x, p.y, p.z, r); dyes.value[n].set(dye).multiplyScalar(k * (0.8 + 0.5 * U.sunny.value)); n += 1; } }
    const b = this.ball.position; folk.value[n].set(b.x, b.y, b.z, BALL); dyes.value[n].set('#c01c14').multiplyScalar(0.55);
  }

  remove() {
    this.probe.remove(); this.house.remove(); this.green.remove(); this.ground.u.lie.value.dispose(); this.hills.uniforms.map.value.dispose(); this.hills.uniforms.woods.value.dispose(); this.ground.u.turf.value.dispose?.(); U.spots.value = null; forgetNoise();
  }
}
