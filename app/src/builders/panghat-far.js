/**
 * All that lies behind the hill of "Jack and Jill": the sky, blue hills, and
 * below them a wide green valley with fields, a small shining river, a village
 * whose kitchens smoke, a white temple, and trees; everything paler and bluer the
 * further off it is (`HAZE` in panghat-stuff.js).
 *
 * FIELDS. One picture of numbers holds the whole valley (`chart`): whose field a
 * spot is, how near its hedge, how near the river, which way its rows run. The
 * shader makes young rice, mustard, ploughed earth and fallow of it.
 *
 * What is far is given in colours of the screen, as the sky is (toneMapped
 * false): so the haze meets the sky without a seam.
 */
import { groundMap } from '../scene/ground-material.js';
import { cloudNoise, dome, hills, lumps } from './manghar-sky.js';
import { seeded } from './random.js';
import { picture, softShadow, sprites } from './finish-kit.js';
import { DEEP, HAZE, TAU, U, V, clamp01, land, mix, quiet, smooth, some } from './panghat-stuff.js';

/** The river in the valley: it comes from the far left, passes the village and goes behind the hill to the right. */
const RIVER = [[-90, -66], [-60, -50], [-40, -47], [-27, -41], [-15, -44], [-5, -36], [6, -31], [17, -37], [28, -46], [46, -47], [70, -62], [92, -66]];
/** The village: its houses stand round here; and the temple on the other side. */
const VILLAGE = { x: -26, z: -33 }, TEMPLE = { x: 19.5, z: -30 };
const SIDE = 176, LO = [-88, -96];

/** The chart of the valley: red whose field, green how near the hedge, blue how near the river, alpha which way the rows run. */
function chart(N = 512) {
  const data = new Uint8Array(N * N * 4), C = 11, river = new THREE.CatmullRomCurve3(RIVER.map(([x, z]) => V(x, 0, z))).getPoints(140), G = Math.ceil(SIDE / C) + 2, sx = [], sz = [];
  for (let j = 0; j < G; j += 1) for (let i = 0; i < G; i += 1) { sx.push((i - 0.5 + 0.72 * (some(i, j + 0.3) - 0.5)) * C); sz.push((j - 0.5 + 0.72 * (some(i, j + 7.7) - 0.5)) * C); }
  const w = lumps(41, 9), T = 0.34, c = Math.cos(T), s = Math.sin(T), reach = new Float32Array(N * N).fill(99);
  // The river is written first, spot by spot along its line.
  for (const p of river) for (let j = -9; j <= 9; j += 1) for (let i = -9; i <= 9; i += 1) { const a = Math.round(((p.x - LO[0]) / SIDE) * N) + i, b = Math.round(((p.z - LO[1]) / SIDE) * N) + j; if (a < 0 || b < 0 || a >= N || b >= N) continue; const x = LO[0] + (a / N) * SIDE, z = LO[1] + (b / N) * SIDE, d = Math.hypot(x - p.x, z - p.z); reach[b * N + a] = Math.min(reach[b * N + a], d); }
  for (let j = 0; j < N; j += 1) for (let i = 0; i < N; i += 1) {
    const u = (i / N) * SIDE, v = (j / N) * SIDE, bx = u + 5 * (w(i / N, j / N) - 0.5), bz = v + 5 * (w(j / N, i / N) - 0.5), x = bx, z = bz, gi = Math.floor(x / C), gj = Math.floor(z / C); let best = 1e9, next = 1e9, who = 0;
    // Fields have straight sides: the greater of the two ways counts, measured along the lie of the land.
    for (let q = gj - 1; q <= gj + 2; q += 1) for (let p = gi - 1; p <= gi + 2; p += 1) { if (p < 0 || q < 0 || p >= G || q >= G) continue; const k = q * G + p, dx = x - sx[k], dz = z - sz[k], e = Math.max(Math.abs(dx * c - dz * s) * 0.82, Math.abs(dx * s + dz * c)) + 0.12 * Math.hypot(dx, dz); if (e < best) { next = best; best = e; who = k; } else if (e < next) next = e; }
    const k = (j * N + i) * 4; data[k] = 255 * some(who, 3); data[k + 1] = 255 * clamp01((next - best) / 3); data[k + 2] = 255 * clamp01(1 - reach[j * N + i] / 8); data[k + 3] = some(who, 9) > 0.5 ? 255 : 0;
  }
  const map = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 8; map.needsUpdate = true; return map;
}

function valley() {
  const at = [], normal = [], index = [], R = [9.5, 12, 14.5, 17, 20, 23.5, 27, 31, 35, 39, 44, 49, 55, 62, 70, 80, 92], A = 72, n = V(0, 1, 0);
  for (const r of R) for (let i = 0; i <= A; i += 1) { const a = (i / A) * TAU, x = Math.sin(a) * r, z = -3 - Math.cos(a) * r, y = land(x, z), e = 0.8; n.set(land(x - e, z) - land(x + e, z), 2 * e, land(x, z - e) - land(x, z + e)).normalize(); at.push(x, y - (r < 13 ? 0.16 : 0), z); normal.push(n.x, n.y, n.z); }
  for (let j = 0; j < R.length - 1; j += 1) for (let i = 0; i < A; i += 1) { const a = j * (A + 1) + i, b = a + A + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3)); g.setIndex(index);
  const m = new THREE.ShaderMaterial({
    uniforms: { ...U, chart: { value: chart() }, grass: { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) }, spots: { value: cloudNoise() }, lo: { value: new THREE.Vector2(...LO) } }, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vAt; varying vec3 vUp; varying float vFar;\nvoid main() { vAt = position; vUp = normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vFar = length(p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: `precision highp float; varying vec3 vAt; varying vec3 vUp; varying float vFar; uniform sampler2D chart; uniform sampler2D grass; uniform sampler2D spots; uniform vec2 lo; uniform vec3 sunHue; uniform vec3 skyHue; uniform float beat; uniform float low;
${HAZE}
void main() {
  vec2 p = vAt.xz; vec4 f = texture2D(chart, (p - lo) / ${SIDE.toFixed(1)}), s1 = texture2D(spots, p * 0.031), s2 = texture2D(spots, p.yx * 0.17 + 0.3); vec3 g = texture2D(grass, p * 0.33).rgb, g2 = texture2D(grass, p.yx * 0.07).rgb; float bits = dot(g, vec3(0.5)) + dot(g2, vec3(0.5)), own = f.r;
  // Young rice, mustard in flower, ploughed earth, ripe grain, fallow grass.
  vec3 c = mix(vec3(0.13, 0.31, 0.035), vec3(0.2, 0.4, 0.04), s1.g); c = mix(c, vec3(0.62, 0.5, 0.05), step(0.78, own)); c = mix(c, vec3(0.27, 0.16, 0.085), step(0.62, own) * step(own, 0.72)); c = mix(c, vec3(0.44, 0.35, 0.13), step(0.5, own) * step(own, 0.58)); c = mix(c, vec3(0.105, 0.2, 0.045), step(own, 0.2));
  // Its rows, as long as they are wider than a point of the screen.
  float way = mix(p.x * 0.94 + p.y * 0.34, p.y * 0.94 - p.x * 0.34, step(0.5, f.a)) * 5.0, thin = clamp(1.4 - fwidth(way) * 1.6, 0.0, 1.0); c *= 1.0 + 0.26 * thin * (sin(way * 1.4) - 0.2);
  c *= (0.45 + 1.5 * bits) * (0.72 + 0.56 * s2.r);
  // The slope of the meadow and of the hill: pasture, no field.
  float field = smoothstep(${(DEEP + 1.7).toFixed(2)}, ${(DEEP + 0.7).toFixed(2)}, vAt.y) + smoothstep(48.0, 56.0, length(p)); vec3 pasture = mix(vec3(0.17, 0.27, 0.05), vec3(0.3, 0.33, 0.075), s1.r) * (0.35 + 1.7 * bits); c = mix(pasture, c, clamp(field, 0.0, 1.0));
  // Hedges and paths between the fields.
  float hedge = (1.0 - smoothstep(0.05, 0.2 + 0.1 * s2.g, f.g)) * clamp(field, 0.0, 1.0); c = mix(c, mix(vec3(0.05, 0.1, 0.022), vec3(0.36, 0.27, 0.14), step(0.62, s1.b)), hedge * 0.85);
  float sun = clamp(dot(normalize(vUp + 0.25 * vec3(s2.r - 0.5, 0.0, s2.g - 0.5)), normalize(sunTo)), 0.0, 1.0); c *= sunHue * (0.35 + 1.25 * sun) + skyHue * 0.42;
  // The shades of the clouds go over the land.
  c *= mix(1.0, 0.62, smoothstep(0.52, 0.72, texture2D(spots, p * 0.0065 + vec2(beat * 0.0011, 0.2)).r) * (1.0 - low));
  // The river: reeds and wet sand at its banks, then the sky in it, and the sun.
  float d = (1.0 - f.b) * 8.0; if (d < 4.5) { float bank = smoothstep(4.0, 2.9, d + 0.8 * (s2.r - 0.5)); c = mix(c, vec3(0.13, 0.2, 0.05) * (sunHue + skyHue) * 0.7, bank * 0.8); c = mix(c, vec3(0.5, 0.4, 0.25) * (sunHue * 0.8 + skyHue * 0.35), smoothstep(2.75, 2.45, d + 0.7 * (s1.g - 0.5)));
    float wet = smoothstep(2.2, 1.95, d + 0.6 * (s1.g - 0.5)); vec2 q = p * vec2(0.5, 1.7); float r1 = texture2D(spots, q * 0.21 + vec2(beat * 0.012, beat * 0.004)).g, r2 = texture2D(spots, q.yx * 0.5 - vec2(beat * 0.02, 0.0)).b; vec3 sky = mix(blue * 1.02, air, 0.35 + 0.5 * r1); sky = mix(sky, vec3(0.2, 0.3, 0.26), 0.32 * smoothstep(1.3, 2.0, d)); vec3 water = sky + sunHue * vec3(1.0, 0.95, 0.85) * 1.6 * smoothstep(0.66, 0.86, r1 * 0.5 + r2 * 0.62) ; c = mix(c, water, wet); }
  gl_FragColor = vec4(hazed(c, vFar, vAt.y), 1.0);
  #include <colorspace_fragment>
}`,
  });
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = -8; return mesh;
}

/** Stuff that is far: lit softly, in colours of the screen, with the haze over it. `more`: what else its colour does. */
function distant(m, key, more = '') {
  m.toneMapped = false;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { spots: { value: cloudNoise() } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh; varying vec2 vOwn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = uv;').replace('#include <project_vertex>', `#include <project_vertex>
  vec4 where = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  where = instanceMatrix * where;
#endif
  vHigh = where.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vHigh; varying vec2 vOwn; uniform sampler2D spots;\n${HAZE}`).replace('#include <color_fragment>', `#include <color_fragment>\n${more}`).replace('#include <opaque_fragment>', 'outgoingLight = hazed(min(outgoingLight, vec3(1.15)), length(vViewPosition), vHigh);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => `panghat-far-${key}`; return m;
}

/** The village: small houses of mud and lime with tiled and thatched roofs, a white temple. One mesh. `chimneys` is where smoke rises. */
function village() {
  const at = [], paint = [], uv = [], index = [], c = new THREE.Color(), chimneys = [];
  const quad = (p, color, dark = 1, kind = 0) => { const b = at.length / 3, w = p[0].distanceTo(p[1]), h = p[1].distanceTo(p[2]); p.forEach((v, i) => { c.set(color).multiplyScalar(i < 2 ? dark : 1); at.push(v.x, v.y, v.z); paint.push(c.r, c.g, c.b); uv.push((i === 0 || i === 3 ? 0 : w), (i < 2 ? 0 : h) + kind * 100); }); index.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const house = (x, z, turn, w, d, h, wall, roof, thatch) => {
    const y0 = land(x, z) - 0.25, co = Math.cos(turn), si = Math.sin(turn), P = (a, y, b) => V(x + a * co + b * si, y0 + y, z - a * si + b * co), up = h + (thatch ? 1.55 : 1.15) * (d / 3.2), o = thatch ? 0.45 : 0.32;
    for (const [a, b, e, f] of [[-w, d, w, d], [w, d, w, -d], [-w, -d, -w, d], [w, -d, -w, -d]]) { quad([P(a / 2, 0, b / 2), P(e / 2, 0, f / 2), P(e / 2, 0.75, f / 2), P(a / 2, 0.75, b / 2)], '#8f5a3c', 0.6); quad([P(a / 2, 0.75, b / 2), P(e / 2, 0.75, f / 2), P(e / 2, h - 0.5, f / 2), P(a / 2, h - 0.5, b / 2)], wall, 0.86, 3); const n = at.length / 3; quad([P(a / 2, h - 0.5, b / 2), P(e / 2, h - 0.5, f / 2), P(e / 2, h, f / 2), P(a / 2, h, b / 2)], wall, 1, 3); if (b * f > 0) for (const q of [n + 2, n + 3]) for (let s = 0; s < 3; s += 1) paint[q * 3 + s] *= 0.42; }
    for (const s of [-1, 1]) { const b = at.length / 3; for (const v of [P((s * w) / 2, h, -d / 2), P((s * w) / 2, h, d / 2), P((s * w) / 2, up - 0.1, 0)]) { at.push(v.x, v.y, v.z); c.set(wall).multiplyScalar(0.92); paint.push(c.r, c.g, c.b); uv.push(v.z * 0.7, 300 + v.y * 0.5 + 8); } index.push(b, b + 1, b + 2); }
    const E = w / 2 + 0.35, k = (d / 2 + o) / (d / 2), low = up - (up - h) * k; quad([P(-E, low, d / 2 + o), P(E, low, d / 2 + o), P(E, up, 0), P(-E, up, 0)], roof, 0.86, thatch ? 2 : 1); quad([P(E, low, -d / 2 - o), P(-E, low, -d / 2 - o), P(-E, up, 0), P(E, up, 0)], roof, 0.86, thatch ? 2 : 1); quad([P(-E, low - 0.12, d / 2 + o), P(E, low - 0.12, d / 2 + o), P(E, low, d / 2 + o), P(-E, low, d / 2 + o)], '#4a2c1c', 0.8);
    const f = d / 2 + 0.03, door = some(x, z) - 0.5; quad([P(door - 0.42, 0.1, f), P(door + 0.42, 0.1, f), P(door + 0.42, 1.75, f), P(door - 0.42, 1.75, f)], ['#2a5d86', '#3c2417', '#2f6a55'][Math.floor(some(x, 2) * 3)], 0.75); for (const s of [-1, 1]) if (w > 3.6 || s > 0) quad([P(s * w * 0.32 - 0.25, 1.05, f), P(s * w * 0.32 + 0.25, 1.05, f), P(s * w * 0.32 + 0.25, 1.6, f), P(s * w * 0.32 - 0.25, 1.6, f)], '#2b1a12');
    return P(w * 0.3, up - 0.1, 0);
  };
  const walls = ['#d9b98c', '#e9dcc4', '#c99a6b', '#efe6d6', '#d8c3a0', '#a9c6d6'], tile = ['#b2583a', '#a34c33', '#c06a48', '#9c5a40'], grass = ['#a98a54', '#8f7748', '#b99a62'], random = seeded(19);
  const spots = [[-7.4, 2.6], [-4.0, 4.6], [-0.6, 5.4], [2.8, 3.4], [6.0, 4.8], [-9.6, -2.4], [-5.6, -1.6], [-1.8, 0.4], [1.8, -1.2], [5.2, -0.4], [8.4, 1.4], [-3.2, -6.0], [0.6, -5.2], [4.4, -5.6], [9.6, -4.0], [-12.4, 1.6]];
  spots.forEach(([a, b], i) => { const x = VILLAGE.x + a * 1.12, z = VILLAGE.z + b * 1.1, th = random() < 0.38, w = 3.2 + 2.0 * random(), p = house(x, z, 0.55 + 0.7 * (random() - 0.5) + (random() < 0.25 ? 1.3 : 0), w, 2.6 + 0.8 * random(), 2.0 + 0.4 * random(), walls[Math.floor(random() * walls.length)], th ? grass[Math.floor(random() * 3)] : tile[Math.floor(random() * 4)], th); if ([1, 6, 9, 12].includes(i)) chimneys.push(p); });
  house(TEMPLE.x + 5.5, TEMPLE.z - 2, -0.5, 3.6, 2.8, 2.1, '#e9dcc4', '#b2583a', false); house(TEMPLE.x - 5.2, TEMPLE.z - 1, 0.2, 4.0, 2.8, 2.1, '#c99a6b', '#a98a54', true); chimneys.push(house(TEMPLE.x + 9.5, TEMPLE.z + 1, -0.7, 3.8, 3.0, 2.2, '#efe6d6', '#a34c33', false));
  { // The temple: a white room and over it a tower that curves in, rib by rib, with a golden pot and a small flag.
    const y0 = land(TEMPLE.x, TEMPLE.z) - 0.2, turned = (rows, color, N = 12, ribs = 0) => { const b = at.length / 3; rows.forEach(([r, y, k = 1], j) => { for (let i = 0; i <= N; i += 1) { const a = (i / N) * TAU + 0.4, R = r * (1 + (i % 2 ? -ribs : ribs)) * (N < 9 ? 1.2 : 1); at.push(TEMPLE.x + Math.sin(a) * R, y0 + y, TEMPLE.z + Math.cos(a) * R); c.set(color).multiplyScalar(k * (i % 2 ? 1 : 0.9)); paint.push(c.r, c.g, c.b); uv.push(0, 0); } if (j) for (let i = 0; i < N; i += 1) { const p = b + (j - 1) * (N + 1) + i, q = p + N + 1; index.push(p, p + 1, q, q, p + 1, q + 1); } }); };
    turned([[2.2, 0, 0.55], [2.2, 0.5, 0.85], [1.75, 0.5], [1.75, 2.3], [1.95, 2.35, 0.8], [1.95, 2.6]], '#f3eadb', 8); const b1 = at.length / 3; turned([[1.62, 2.6, 0.6], [1.6, 3.2], [1.55, 3.8], [1.45, 4.4], [1.3, 4.95], [1.08, 5.45], [0.8, 5.85], [0.52, 6.05, 0.8], [0.7, 6.12, 0.7], [0.72, 6.3], [0.5, 6.42], [0.1, 6.5]], '#f6eee1', 24, 0.065); for (let i = b1; i < at.length / 3; i += 1) { uv[i * 2] = 0; uv[i * 2 + 1] = 400 + at[i * 3 + 1] - y0; } turned([[0.1, 6.35], [0.3, 6.55], [0.24, 6.78], [0.06, 6.9], [0.02, 7.4]], '#e8a92c', 8);
    const F = (x, y) => V(TEMPLE.x + x, y0 + y, TEMPLE.z); quad([F(-0.45, 0.5), F(0.45, 0.5), F(0.45, 1.75), F(-0.45, 1.75)].map((v) => v.add(V(0, 0, 1.8))), '#4a2418'); quad([F(0.02, 6.85), F(1.0, 7.0), F(1.0, 7.12), F(0.02, 7.4)], '#e2572b');
  }
  const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', at, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(index); g.computeVertexNormals();
  const m = distant(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'houses', `diffuseColor.rgb *= 0.5; { float kind = floor((vOwn.y + 50.0) / 100.0); vec2 o = vec2(vOwn.x, vOwn.y - kind * 100.0); vec4 sp = texture2D(spots, o * 0.11 + diffuseColor.rg), sq = texture2D(spots, o * 0.53 + 0.4); if (kind > 3.5) { float t = fract(o.y * 2.6); diffuseColor.rgb *= 0.72 + 0.36 * smoothstep(0.0, 0.3, t) - 0.2 * smoothstep(0.8, 1.0, t); } diffuseColor.rgb *= kind > 2.5 ? (0.72 + 0.5 * sp.r) * (0.86 + 0.28 * sq.g) * mix(vec3(0.86, 0.78, 0.66), vec3(1.0), smoothstep(0.25, 0.6, sq.r)) : vec3(0.62 + 0.45 * sp.r + 0.3 * sq.g); if (kind > 0.5 && kind < 2.5) { float a = o.x * 14.0, b = o.y * 9.0, k = clamp(1.3 - fwidth(a) * 0.5, 0.0, 1.0); diffuseColor.rgb *= kind < 1.5 ? 1.0 - k * 0.5 * (0.5 + 0.5 * sin(a)) - 0.22 * step(0.7, fract(b * 0.4)) - 0.25 * step(0.8, fract(sin(floor(a / 6.283) * 12.9 + floor(b * 0.4) * 78.2) * 43758.5)) : 0.86 + 0.2 * k * sin(a * 2.1 + 3.0 * sin(o.y * 2.0)); } }`);
  const mesh = quiet(new THREE.Mesh(g, m)); mesh.frustumCulled = false; mesh.renderOrder = -6; return { mesh, chimneys, spots: [...spots.map(([a, b]) => [VILLAGE.x + a * 1.12, VILLAGE.z + b * 1.1]), [TEMPLE.x, TEMPLE.z], [TEMPLE.x + 5.5, TEMPLE.z - 2], [TEMPLE.x - 5.2, TEMPLE.z - 1], [TEMPLE.x + 9.5, TEMPLE.z + 1]] };
}

/** Far trees: loose round crowns of photographed mango branches, on one mesh; and bushes at the edge of the meadow. */
function woods() {
  const random = seeded(3), at = [], normal = [], paint = [], uv = [], index = [], c = new THREE.Color(), ENDS = [[0, 0.5], [0.5, 0.5], [0, 0]], n = V(0, 0, 0);
  // One tree, its foot at 0, about 5 m tall; the same for all, turned and sized.
  const heaps = [[0, 3.1, 0, 1.45], [-1.15, 2.6, 0.1, 1.05], [1.2, 2.7, 0.1, 1.1], [0.1, 2.3, 0.7, 1.1], [-0.4, 4.1, 0, 1.0], [0.5, 3.95, 0.05, 0.95]];
  for (const [x, y, z, r] of heaps) for (let i = 0; i < 4; i += 1) { const a = i * 2.4 + random(), v = 0.9 - (1.7 * (i + 0.5)) / 4, s = Math.sqrt(1 - v * v), o = V(Math.cos(a) * s, v, Math.abs(Math.sin(a)) * s * 0.8), p = V(x, y, z).addScaledVector(o, r * 0.62), h = r * 0.94 * (0.85 + 0.35 * random()), t = random() * TAU, ca = Math.cos(t) * h, sa = Math.sin(t) * h, [u0, v0] = ENDS[Math.floor(random() * 3)], b = at.length / 3; n.copy(p).sub(V(0, 2.3, -0.5)).normalize(); const shade = 0.42 + 0.72 * smooth((p.y - 1.4) / 3) * (0.8 + 0.35 * random()); for (const [q, w] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { at.push(p.x + q * ca - w * sa, p.y + (q * sa + w * ca) * 0.9, p.z + 0.18 * q * o.x); normal.push(n.x, n.y, n.z); c.setRGB(0.8 * shade, 0.98 * shade, 0.62 * shade); paint.push(c.r, c.g, c.b); uv.push(u0 + 0.25 * (1 + q), v0 + 0.25 * (1 + w)); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  for (const [q, w] of [[1, 0], [0, 1]]) { const b = at.length / 3; for (const [x, y, k] of [[-0.24, 0, 1], [0.24, 0, 1], [0.13, 2.5, 0.6], [-0.13, 2.5, 0.6]]) { at.push(x * q, y, x * w); normal.push(-0.5, 0.3, 0.8); paint.push(0.9 * k, 0.42 * k, 0.5 * k); uv.push(0.25, 0.75); } index.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); for (const [k, l, m] of [['position', at, 3], ['normal', normal, 3], ['color', paint, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, m)); g.setIndex(index);
  const map = groundMap('mangotree_leaves.webp', 1, THREE.SRGBColorSpace); map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping; const m = distant(new THREE.MeshLambertMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true }), 'trees', 'diffuseColor.rgb *= vec3(0.44, 0.46, 0.42);'); m.userData.leafFinished = true;
  const cut = m.onBeforeCompile; m.onBeforeCompile = (s) => { cut(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
  const spots = []; { // Round the village and the temple, along the river and the hedges; and low bushes where the meadow ends.
    for (let i = 0; i < 26; i += 1) { const a = random() * TAU, r = 5 + 10 * random(); spots.push([VILLAGE.x + Math.cos(a) * r * 1.2, VILLAGE.z + Math.sin(a) * r * 0.9 - 1, 0.75 + 0.5 * random()]); }
    for (let i = 0; i < 9; i += 1) { const a = random() * TAU, r = 5 + 6 * random(); spots.push([TEMPLE.x + Math.cos(a) * r * 1.3, TEMPLE.z + Math.sin(a) * r - 3, 0.75 + 0.45 * random()]); }
    for (let i = 0; i < 44; i += 1) { const a = (random() - 0.5) * 2.9, r = 34 + 34 * random() ** 1.2; spots.push([Math.sin(a) * r, -3 - Math.cos(a) * r, 0.7 + 0.6 * random()]); }
    for (let i = 0; i < 12; i += 1) { const a = 1.5 + (random()) * 3.3, r = 22 + 26 * random(); spots.push([Math.sin(a) * r, -3 - Math.cos(a) * r, 0.9 + 0.5 * random()]); }
    for (const [x, z, s] of [[7.8, -10.4, 0.42], [9.6, -9.6, 0.5], [11.4, -7.4, 0.55], [6.2, -12.2, 0.4], [12.5, -4.5, 0.6], [13.6, -11.5, 0.8], [11.2, 0.6, 0.5]]) spots.push([x, z, s, 0.5]);
  }
  const mesh = new THREE.InstancedMesh(g, m, spots.length), o = new THREE.Object3D(); spots.forEach(([x, z, s, low = 1], i) => { o.position.set(x, land(x, z) - (low < 1 ? 0.62 * s : 0.15), z); o.rotation.y = Math.atan2(-x, 0.2 - z) + 0.7 * (some(i, 2) - 0.5); o.scale.set(s * (0.9 + 0.3 * some(i, 4)), s * low * (0.85 + 0.3 * some(i, 5)), s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, c.setRGB(...[[1, 1, 1], [0.86, 0.98, 0.8], [1.18, 1.08, 0.72], [0.8, 0.9, 0.86]][Math.floor(some(i, 6) * 4)])); });
  mesh.frustumCulled = false; mesh.renderOrder = -5; mesh.userData.spots = spots.filter((s) => !s[3]).map(([x, z, s]) => [x, land(x, z), z, s]); return quiet(mesh);
}

/** Three birds, small, far over the valley: two wings that beat, then glide. */
function birds() {
  const g = new THREE.BufferGeometry(), at = [], wing = []; for (const s of [-1, 1]) { at.push(0, 0, -0.09, s * 0.3, 0.05, -0.1, 0, 0, 0.07, s * 0.3, 0.05, -0.1, s * 0.66, 0, 0.06, 0, 0, 0.07); wing.push(0, 0.5, 0, 0.5, 1, 0); } at.push(0, 0, -0.2, 0.035, 0, 0.05, 0, 0.02, 0.3, 0, 0, -0.2, -0.035, 0, 0.05, 0, 0.02, 0.3); wing.push(0, 0, 0, 0, 0, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('wing', new THREE.Float32BufferAttribute(wing, 1)); const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: 'attribute float wing; uniform float beat; void main() { float own = instanceMatrix[3].x * 3.0, glide = smoothstep(-0.2, 0.5, sin(beat * 0.6 + own)); vec3 p = position; p.y += wing * mix(0.1, 0.42 * sin(beat * 9.0 + own), glide); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform vec3 blue; void main() { gl_FragColor = vec4(mix(vec3(0.05, 0.045, 0.05), blue, 0.16), 1.0);\n#include <colorspace_fragment>\n}' }), 5); m.frustumCulled = false; m.renderOrder = -4; return quiet(m);
}

export class Far {
  constructor(far, set) {
    this.sky = dome(); { // Clouds of our own weather: finer at their edges, heaped, and flat below.
      const m = this.sky.mesh.material; m.fragmentShader = m.fragmentShader.replace('float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08;', 'vec4 fine = texture2D(map, p * 5.1 + vec2(flow * 0.009, 0.11)), hair = texture2D(map, p * 12.3 + vec2(flow * 0.012, 0.6)); float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08 + 0.13 * (fine.r - 0.5) + 0.055 * (hair.r - 0.5);').replace('smoothstep(edge, edge + 0.24, n)', 'smoothstep(edge, edge + 0.15, n)').replace('(n - 0.03 - lean) * mix(5.5, 9.0, glow)', '(n - 0.03 - lean) * mix(5.0, 6.5, glow)');
    } this.hills = hills(); const h = this.hills.mesh; h.scale.set(1.75, 0.9, 1.75); h.position.set(0, DEEP + 3.6, -4);
    { /* Seen from so far, half the corners are enough: their shading lies in a picture. And the haze lies thick before them. */ const C = 119, index = [], rows = [0, 3, 6, 9, 11, 13, 14, 15, 16, 17, 19]; for (let j = 0; j < rows.length - 1; j += 1) for (let i = 0; i < C - 1; i += 1) { const a = rows[j] * C + i, b = rows[j + 1] * C + i; index.push(a, a + 1, b, b, a + 1, b + 1); } h.geometry.setIndex(index); const m = h.material; m.fragmentShader = m.fragmentShader.replace('float k = clamp((0.03', 'float k = clamp(0.3 * thick + (0.03').replace('0.0, 0.86);', '0.0, 0.94);'); } far.add(this.sky.mesh); set.add(h);
    this.valley = valley(); this.houses = village(); this.trees = woods(); this.birds = birds(); set.add(this.valley, this.houses.mesh, this.trees, this.birds);
    this.smoke = sprites(64, picture(128, (x, y) => { const r = Math.hypot(x, y); return [1, 1, 1, (1 - smooth(r / 0.98)) ** 1.5]; }), { order: -3 }); set.add(this.smoke.mesh);
    const under = this.under = sprites(150, softShadow(), { flat: true, order: -7 }); set.add(under.mesh); under.begin(); for (const [x, y, z, s] of this.trees.userData.spots) under.add(x + 0.9 * s, y + 0.35, z - 0.2, 7.0 * s, 5.4 * s, '#0c1408', 0.62); for (const [x, z] of this.houses.spots) under.add(x + 1.2, land(x, z) + 0.14, z - 0.4, 10.5, 8.0, '#100d08', 0.62); under.end();
    this.drawn = [this.sky.mesh, h, this.valley, this.houses.mesh, this.trees]; this.flat = [this.sky.uniforms.probe, this.hills.uniforms.probe]; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }

  /** `h` is the hour as it is now. */
  show(h, clock) {
    const s = this.sky.uniforms, a = h.round, up = Math.max(-0.2, h.high); s.sun.value.set(Math.sin(a) * Math.cos(up), Math.sin(up), -Math.cos(a) * Math.cos(up)); s.cover.value = h.cover; s.dark.value = h.dark; s.flow.value = clock; s.air.value.copy(h.air); s.glow.value = h.glow;
    const g = this.hills.uniforms; g.light.value.copy(h.sun).multiplyScalar(0.36 * h.power * 0.3 + 0.3); g.shade.value.copy(h.sky).multiplyScalar(0.62); g.air.value.copy(h.air).lerp(this.c.set('#a8bfe4'), 0.5); g.thick.value = 1.0 + 0.75 * h.mist;
    this.smoke.begin(); this.houses.chimneys.forEach((p, n) => { for (let i = 0; i < 12; i += 1) { const k = (clock * 0.045 + i / 12 + n * 0.37) % 1, w = 0.5 + 2.6 * k ** 0.8; this.smoke.add(p.x + (1.5 + 3.4 * k) * k + 0.35 * Math.sin(k * 7 + n * 2 + clock * 0.2) * k, p.y + 0.2 + 5.2 * k ** 0.85, p.z, w, w * 1.15, this.c.copy(h.air).lerp(U.blue.value, 0.35), 0.42 * smooth(k / 0.12) * (1 - k) ** 1.2, i * 2 + clock * 0.05); } }); this.smoke.end();
    for (let i = 0; i < 5; i += 1) { const t = clock * 0.03 + i * 0.06, { o } = this; o.position.set(-24 + ((t * 22) % 60) + 1.6 * i, 10.4 + 1.2 * Math.sin(clock * 0.21 + i * 1.3) + 0.8 * i, -34 - 2.2 * (i % 3)); o.rotation.set(0, -1.35, 0.15 * Math.sin(clock * 0.4 + i)); o.scale.setScalar(0.9); o.updateMatrix(); this.birds.setMatrixAt(i, o.matrix); } this.birds.instanceMatrix.needsUpdate = true;
  }

  remove() { this.smoke.dispose(); this.under.dispose(); this.valley.material.uniforms.chart.value.dispose(); this.hills.uniforms.map.value.dispose(); this.hills.uniforms.woods.value.dispose(); this.trees.dispose(); this.birds.dispose(); }
}
