/**
 * The hours of the day over the girl's home (Feelings): the sky, its clouds,
 * the worn hills, and the one colour mood of each hour.
 *
 * SKY. A dome of our own. Its colour is a short sum from the height of the
 * sun: light that has come a long way through the air has lost its blue, so a
 * high sun gives blue above and pale at the horizon, a low one gold and rose,
 * and none at all a deep blue. Below the horizon it is the same sky upside
 * down: that is what the puddles of the yard look into (manghar-place.js).
 *
 * CLOUDS. Two layers of noise on the dome. How much the noise falls away
 * towards the sun says which side of a cloud is lit, so it has a bright edge
 * and a dark belly. `flash` lights them from inside, softly.
 *
 * HOURS. Every hour is one row of numbers (HOURS): sun, sky light, haze,
 * clouds. `hour(step, t, T, W)` in manghar.js says between which two we are.
 *
 * EROSION. `worn` lets some thousand drops of rain run down a field of numbers, each
 * taking a little earth where it runs fast and leaving it where it slows. The
 * hills and the low places of the yard both come from it.
 *
 * Every picture is worked out as numbers; nothing here comes from a canvas.
 */

import { seeded } from './random.js';

const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };

/** Smooth unevenness that comes round to itself, `n` lumps across, from 0 to 1. */
export function lumps(seed, n, m = n) {
  const random = seeded(seed), grid = Float32Array.from({ length: n * m }, () => random());
  return (u, v) => {
    const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j), at = (p, q) => grid[(((q % m) + m) % m) * n + (((p % n) + n) % n)];
    return mix(mix(at(i, j), at(i + 1, j), a), mix(at(i, j + 1), at(i + 1, j + 1), a), b);
  };
}
/** Several sizes of it, one on the other. */
export function billow(seed, n, turns = 5, m = n) { const all = Array.from({ length: turns }, (_, i) => lumps(seed + i * 17, n << i, m << i)); return (u, v) => { let s = 0, k = 0.5, w = 0; for (const f of all) { s += k * f(u, v); w += k; k *= 0.52; } return s / w; }; }

/** Rain on a field of heights, `w` by `h`, that meets itself from side to side: gullies are cut, and what was cut is laid down lower. */
export function worn(field, w, h, { drops = 6000, seed = 3, cut = 0.32, lay = 0.3, round = false } = {}) {
  const random = seeded(seed), at = (x, y) => Math.max(0, Math.min(h - 1, y)) * w + (round ? ((x % w) + w) % w : Math.max(0, Math.min(w - 1, x)));
  for (let n = 0; n < drops; n += 1) {
    let x = random() * w, y = random() * (h - 1), dx = 0, dy = 0, speed = 0, earth = 0;
    for (let s = 0; s < 34; s += 1) {
      const i = Math.floor(x), j = Math.floor(y), here = field[at(i, j)], gx = field[at(i + 1, j)] - field[at(i - 1, j)], gy = field[at(i, j + 1)] - field[at(i, j - 1)];
      dx = dx * 0.35 - gx * 0.65; dy = dy * 0.35 - gy * 0.65; const l = Math.hypot(dx, dy); if (l < 1e-5) { field[at(i, j)] += earth; break; }
      dx /= l; dy /= l; x += dx; y += dy; if (y < 0 || y > h - 1 || (!round && (x < 0 || x > w - 1))) break;
      const fall = here - field[at(Math.floor(x), Math.floor(y))];
      if (fall < 0) { const d = Math.min(earth, -fall); field[at(i, j)] += d; earth -= d; speed *= 0.4; continue; }
      speed = Math.min(1, speed * 0.85 + fall * 9);
      const room = speed * 0.05;
      if (earth > room) { const d = (earth - room) * lay; field[at(i, j)] += d; earth -= d; } else { const d = Math.min((room - earth) * cut, fall * 0.8); field[at(i, j)] -= d; earth += d; }
    }
  }
  return field;
}

/* ------------------------------------------------------------ the hours -- */

/**
 * sun: how high it is (1 is overhead), where round (radians from straight ahead, + to the right), its colour and strength
 * sky, ground, fill: the soft light from above and below      env: how strongly the sky is seen in shiny things
 * air: the colour of the haze, thick: how thick                cover: how much cloud, dark: how dark its belly
 * rim: the light from behind on hair and shoulders            shaft: sun shafts     mist: low mist over the yard
 */
export const HOURS = {
  bright: { high: 0.17, round: -2.3, sun: '#ffb974', power: 3.5, sky: '#aebfee', ground: '#d9a878', fill: 0.62, env: 0.36, air: '#ffcf8e', thick: 0.018, cover: 0.64, dark: 0.1, rim: '#ffd09a', edge: 1.7, shaft: 0.9, mist: 0.14, lamp: 0 },
  gold: { high: 0.11, round: -2.35, sun: '#ffa65c', power: 3.5, sky: '#a5b4ea', ground: '#d69a68', fill: 0.64, env: 0.34, air: '#ffc07c', thick: 0.021, cover: 0.64, dark: 0.16, rim: '#ffc489', edge: 1.9, shaft: 1, mist: 0.16, lamp: 0.05 },
  gather: { high: 0.14, round: -2.3, sun: '#ffb880', power: 2.3, sky: '#aab6de', ground: '#b8916f', fill: 0.78, env: 0.36, air: '#d9b79c', thick: 0.023, cover: 0.82, dark: 0.5, rim: '#e8d6de', edge: 1.4, shaft: 0.1, mist: 0.14, lamp: 0.2 },
  storm: { high: 0.2, round: -2.3, sun: '#ffdcc2', power: 1.55, sky: '#93a6d4', ground: '#7f747a', fill: 1.0, env: 0.24, air: '#5d6a84', thick: 0.034, cover: 1, dark: 0.95, rim: '#c4d4ff', edge: 1.5, shaft: 0, mist: 0.3, lamp: 0.75 },
  clearing: { high: 0.12, round: -2.2, sun: '#ffb87c', power: 2.2, sky: '#b0bde8', ground: '#b98f74', fill: 0.78, env: 0.34, air: '#dcb39c', thick: 0.025, cover: 0.76, dark: 0.45, rim: '#ffd0a4', edge: 1.8, shaft: 0.4, mist: 0.5, lamp: 0.35 },
  washed: { high: 0.1, round: -2.2, sun: '#ffa862', power: 3.3, sky: '#aebcf0', ground: '#d29c70', fill: 0.66, env: 0.36, air: '#ffc48e', thick: 0.02, cover: 0.64, dark: 0.2, rim: '#ffc68e', edge: 2.1, shaft: 0.8, mist: 0.4, lamp: 0.15 },
  dusk: { high: -0.03, round: -2.0, sun: '#ffb27c', power: 1.6, sky: '#969ed2', ground: '#8f6b70', fill: 0.62, env: 0.26, air: '#a58aa6', thick: 0.022, cover: 0.44, dark: 0.35, rim: '#a9a4ff', edge: 1.3, shaft: 0, mist: 0.4, lamp: 1 },
  night: { high: -0.13, round: -1.9, sun: '#ffb67e', power: 1.45, sky: '#7a86c8', ground: '#6d5a70', fill: 0.62, env: 0.16, air: '#39427a', thick: 0.022, cover: 0.3, dark: 0.3, rim: '#8f9aff', edge: 1.2, shaft: 0, mist: 0.25, lamp: 1 },
  fresh: { high: 0.17, round: -2.35, sun: '#ffbe7c', power: 3.4, sky: '#b3c3f0', ground: '#d9ab7e', fill: 0.64, env: 0.38, air: '#ffd299', thick: 0.018, cover: 0.64, dark: 0.08, rim: '#ffd4a0', edge: 1.7, shaft: 0.9, mist: 0.26, lamp: 0 },
};
const PAINTS = ['sun', 'sky', 'ground', 'air', 'rim'], READY = Object.fromEntries(Object.entries(HOURS).map(([k, h]) => [k, { ...h, ...Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color(h[p])])) }]));
const NOW = { ...READY.bright, ...Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color()])) };
/** The hour between two others. */
export function between(from, to, k) {
  const a = READY[from], b = READY[to];
  for (const key of Object.keys(a)) if (PAINTS.includes(key)) NOW[key].copy(a[key]).lerp(b[key], k); else NOW[key] = mix(a[key], b[key], k);
  return NOW;
}

/** While the puddles' cube is drawn (manghar-probe.js), colours of the screen are turned back into light. */
const UNDO = `uniform float probe;
vec3 undo(vec3 y) { y = clamp(y, 0.0, 0.93); vec3 a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.432951 * y; return probe > 0.5 ? (-b + sqrt(b * b + 0.952324 * a * y)) / (2.0 * a) * 0.6 : y; }`;

/* -------------------------------------------------------------- the dome -- */

/** Two kinds of cloud noise in one picture. */
let noise = null;
export function cloudNoise() {
  if (noise) return noise;
  const N = 256, data = new Uint8Array(N * N * 4), a = billow(11, 4, 6), b = billow(71, 7, 5), c = billow(131, 12, 4);
  let lo = 1, hi = 0; const list = new Float32Array(N * N);
  for (let i = 0; i < N * N; i += 1) { const v = a((i % N) / N, Math.floor(i / N) / N); list[i] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  for (let i = 0; i < N * N; i += 1) { const u = (i % N) / N, v = Math.floor(i / N) / N; data[i * 4] = 255 * (list[i] - lo) / (hi - lo); data[i * 4 + 1] = 255 * clamp01(b(u, v) * 1.8 - 0.4); data[i * 4 + 2] = 255 * clamp01(c(u, v) * 1.8 - 0.4); data[i * 4 + 3] = 255; }
  noise = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.needsUpdate = true;
  return noise;
}
export function forgetNoise() { noise?.dispose(); noise = null; }

export function dome() {
  const uniforms = { sun: { value: new THREE.Vector3(0, 1, 0) }, cover: { value: 0.3 }, dark: { value: 0 }, flash: { value: 0 }, flow: { value: 0 }, air: { value: new THREE.Color() }, glow: { value: 0 }, probe: { value: 0 }, map: { value: cloudNoise() } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(75, 28, 20), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vAt;\nvoid main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float;
varying vec3 vAt; uniform vec3 sun; uniform float cover; uniform float dark; uniform float flash; uniform float flow; uniform vec3 air; uniform float glow; uniform sampler2D map;
${UNDO}
void main() {
  vec3 d = normalize(vAt); float under = step(d.y, 0.0); d.y = abs(d.y);
  // How much air the look goes through, and how much the sun's light has gone through.
  const vec3 B = vec3(0.16, 0.38, 1.0);
  float path = 1.0 / (d.y + 0.085), deep = 1.0 / (max(sun.y, 0.0) + 0.085);
  vec3 light = exp(-B * 0.085 * deep) * exp(min(sun.y, 0.0) * 13.0);
  float near = max(0.0, dot(d, sun));
  vec3 sky = light * (1.0 - exp(-B * 0.36 * path)) * vec3(0.98, 0.99, 1.02);
  // What is left when the sun has gone.
  sky += vec3(0.028, 0.045, 0.14) * (1.0 + 0.9 * (1.0 - d.y));
  sky += light * (0.34 * pow(near, 7.0) + 0.5 * pow(near, 60.0));
  // A low sun: gold along the hills, peach over it, blue above.
  vec3 band = mix(vec3(0.93, 0.5, 0.33), vec3(1.0, 0.72, 0.34), smoothstep(0.24, 0.07, d.y));
  sky = mix(sky, band, glow * 0.9 * smoothstep(0.42, 0.1, d.y));
  // The clouds, thin at the horizon.
  vec2 p = d.xz / (d.y + 0.24) * 0.17, to = normalize(sun.xz + 1e-4) * 0.022;
  vec4 far = texture2D(map, p + vec2(flow * 0.004, flow * 0.0011)); vec4 nearer = texture2D(map, p * 1.9 + vec2(flow * 0.007, 0.37));
  float n = far.r * 0.72 + nearer.g * 0.2 + nearer.b * 0.08;
  float lean = texture2D(map, p + to + vec2(flow * 0.004, flow * 0.0011)).r * 0.72 + texture2D(map, p * 1.9 + to * 1.9 + vec2(flow * 0.007, 0.37)).g * 0.2;
  float edge = mix(0.82, 0.12, cover), body = smoothstep(edge, edge + 0.24, n) * smoothstep(0.0, 0.09, d.y);
  float lit = clamp(0.52 + (n - 0.03 - lean) * mix(5.5, 9.0, glow) - (n - edge) * 0.55 * dark, 0.0, 1.0);
  vec3 shade = mix(air * 0.9, vec3(0.2, 0.235, 0.33), dark), top = mix(vec3(1.0), light, 0.5) * mix(1.02, 0.42, dark) + vec3(0.16, 0.05, 0.08) * (1.0 - smoothstep(0.0, 0.25, sun.y)) * light.r;
  top *= 0.18 + 0.82 * clamp(light.r * 1.15, 0.0, 1.0); shade *= 0.2 + 0.8 * clamp(light.r * 1.2, 0.0, 1.0);
  shade = mix(shade, vec3(0.5, 0.36, 0.42), glow * 0.75); top = mix(top, vec3(1.05, 0.8, 0.56), glow * 0.8);
  vec3 cloud = mix(shade, top, lit);
  // Lightning far off: a round of light inside the clouds, nothing more.
  float spot = exp(-pow(length((d - normalize(vec3(0.42, 0.3, -1.0))) * vec3(1.0, 1.5, 1.0)) * 2.7, 2.0));
  cloud += vec3(0.46, 0.5, 0.72) * flash * spot * (0.35 + 0.9 * n);
  // A lid of grey over all of it when the storm is here.
  sky = mix(sky, shade * 1.15, 0.92 * smoothstep(0.66, 1.0, cover));
  sky = mix(sky, cloud, body * 0.94);
  sky = mix(sky, air, 0.8 * pow(1.0 - d.y, 6.5));
  gl_FragColor = vec4(undo(sky * mix(1.0, 0.86, under)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; mesh.position.y = 1.2;
  return { mesh, uniforms };
}

/* -------------------------------------------------------------- the hills -- */

/**
 * A piece of wood seen from afar, that repeats without a seam: round crowns of
 * trees and bushes close together. As numbers: how each spot leans two ways,
 * how high it is, and each crown's own tone.
 */
function woods(size = 256, many = 150) {
  const random = seeded(211), data = new Uint8Array(size * size * 4), high = new Float32Array(size * size), crowns = Array.from({ length: many }, () => ({ x: random(), y: random(), r: 0.035 + 0.045 * random() ** 1.6, tone: random(), a: random() * TAU }));
  for (let i = 0; i < size * size; i += 1) data.set([128, 128, 0, 128], i * 4);
  for (const { x, y, r, tone, a } of crowns) for (let j = -Math.ceil(r * size * 1.2); j <= r * size * 1.2; j += 1) for (let i = -Math.ceil(r * size * 1.2); i <= r * size * 1.2; i += 1) {
    const u = i / size / r, v = j / size / r, turn = Math.atan2(v, u), edge = 1 + 0.11 * Math.sin(turn * 5 + a) + 0.07 * Math.sin(turn * 9 + a * 3), d = Math.hypot(u, v) / edge; if (d >= 1) continue;
    const X = (Math.round(x * size) + i + size) % size, Y = (Math.round(y * size) + j + size) % size, k = Y * size + X, h = Math.sqrt(1 - d * d) * (0.55 + 0.45 * r / 0.08) + 0.1 * Math.sin(u * 9 + a) * Math.sin(v * 8 + a);
    if (h > high[k]) { high[k] = h; data.set([255 * clamp01(0.5 + 0.5 * u + 0.16 * Math.sin(u * 13 + a)), 255 * clamp01(0.5 + 0.5 * v + 0.16 * Math.sin(v * 12 + a * 2)), 255 * clamp01(h), 255 * tone], k * 4); }
  }
  const map = new THREE.DataTexture(data, size, size, THREE.RGBAFormat); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}

/**
 * Hills all round, cut by rain: ridges with gullies between, earth laid at
 * their feet, bushes in the gullies. The shape is coarse; the field it comes
 * from is five times finer, and is kept as a picture of numbers (how it leans
 * two ways, how much the rain took, how steep), so each gully has a side in
 * the low sun and a side in the shade without a triangle more.
 */
export function hills() {
  const W = 480, H = 80, base = billow(5, 6, 5, 2), ridge = lumps(29, 24, 5), run = lumps(57, 64, 5), rill = lumps(83, 150, 7), field = new Float32Array(W * H), TALL = 16.5;
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const u = i / W, v = j / (H - 1), r = 1 - Math.abs(2 * base(u, v * 0.6) - 1), far = smooth(v / 0.75) * (1 - 0.75 * smooth((v - 0.8) / 0.2));
    // Where water has run down: long valleys, and small ones that join them, winding a little.
    const bend = 0.012 * Math.sin(v * 9 + u * 60) + 0.02 * ridge(u, v), cut = (n) => (1 - Math.abs(2 * n - 1)) ** 2.2;
    field[j * W + i] = far * (0.2 + 0.85 * r * r + 0.13 * ridge(u, v) - 0.27 * cut(run(u + bend, v)) - 0.14 * cut(rill(u + bend * 1.4, v)) + 0.1);
  }
  const before = field.map((v, k) => v + 0.05 * smooth((k / W) / H / 0.4)); worn(field, W, H, { drops: 42000, round: true, seed: 9 });
  const at = [], uv = [], index = [], R = (j) => 34 + 30 * (j / (H - 1)), put = (i, j) => field[Math.max(0, Math.min(H - 1, j)) * W + ((i + W) % W)], data = new Uint8Array(W * H * 4);
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const k = (j * W + i) * 4, s = ((put(i + 1, j) - put(i - 1, j)) * TALL) / (2 * (TAU / W) * R(j)), o = ((put(i, j + 1) - put(i, j - 1)) * TALL) / (R(j + 1) - R(j - 1));
    data[k] = 255 * clamp01(0.5 + s * 0.22); data[k + 1] = 255 * clamp01(0.5 + o * 0.22); data[k + 2] = 255 * clamp01((before[j * W + i] - put(i, j)) * 11); data[k + 3] = 255 * clamp01(put(i, j));
  }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); map.wrapS = THREE.RepeatWrapping; map.magFilter = THREE.LinearFilter; map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  // The corners stand close where the child looks and far apart behind; the outline is taken from a softened field, so that no hill has a ruled edge.
  const N = 118, soft = (x, j) => { let sum = 0, all = 0; for (let q = -5; q <= 5; q += 1) { const k = Math.exp(-q * q / 9), X = x + q * 0.8, i = Math.floor(X); sum += k * mix(put(i + W, j), put(i + 1 + W, j), X - i); all += k; } return sum / all; };
  for (let j = 0; j < H; j += 4) for (let n = 0; n <= N; n += 1) { const s = (n / N) * 2 - 1, v = Math.abs(s), a = Math.sign(s) * (v < 0.8 ? v * 1.375 : 1.1 + (v - 0.8) * (Math.PI - 1.1) * 5), x = (((a / TAU) % 1) + 1) % 1 * W; at.push(Math.sin(a) * R(j), soft(x, j) * TALL - 0.35, -Math.cos(a) * R(j)); uv.push((a / TAU * W + 0.5) / W, (j + 0.5) / H); }
  const cols = N + 1, rows = H / 4; for (let j = 0; j < rows - 1; j += 1) for (let i = 0; i < cols - 1; i += 1) { const a = j * cols + i, b = a + cols; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  const uniforms = { map: { value: map }, woods: { value: woods() }, light: { value: new THREE.Color() }, shade: { value: new THREE.Color() }, air: { value: new THREE.Color() }, thick: { value: 0.5 }, probe: { value: 0 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, fog: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; varying vec3 vAt;\nvoid main() { vUv = uv; vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vAt; uniform sampler2D map; uniform sampler2D woods; uniform vec3 light; uniform vec3 shade; uniform vec3 air; uniform float thick;
${UNDO}
void main() {
  vec4 f = texture2D(map, vUv); vec2 r = normalize(vAt.xz), l = (f.rg - 0.5) * vec2(15.0, 8.0);
  vec3 n = normalize(vec3(l.x * r.y - l.y * r.x, 1.0, -l.x * r.x - l.y * r.y));
  // Trees and bushes stand on it, thick at its foot and in the gullies, thin on the ridges.
  vec4 b = texture2D(woods, vUv * vec2(34.0, 4.0)); float wide = texture2D(woods, vUv * vec2(6.0, 0.9) + 0.31).b;
  float wood = smoothstep(0.04, 0.42, b.b) * smoothstep(0.18, 0.5, 0.75 - 0.055 * vAt.y + 0.5 * f.b + 0.3 * wide - 0.45 * b.a);
  n = normalize(n * vec3(0.8, 1.0, 0.8) + wood * 0.95 * (vec3(-r.y, 0.0, r.x) * (b.r - 0.5) + vec3(r.x, 0.9, r.y) * (b.g - 0.5)));
  float sun = clamp(dot(n, normalize(vec3(-0.86, 0.3, 0.4))) * 1.5, 0.0, 1.0), steep = clamp((1.0 - n.y) * 1.1, 0.0, 1.0), high = clamp(vAt.y / 10.0, 0.0, 1.0);
  vec3 c = mix(vec3(0.19, 0.3, 0.06), vec3(0.42, 0.3, 0.11), smoothstep(0.35, 0.95, high)); c = mix(c, vec3(0.46, 0.22, 0.1), steep * 0.32); c = mix(c, vec3(0.06, 0.13, 0.035), smoothstep(0.15, 0.7, f.b) * 0.75);
  c = mix(c, mix(vec3(0.075, 0.15, 0.03), vec3(0.23, 0.27, 0.06), b.a), wood * 0.92) * mix(1.0, 0.36 + 0.78 * b.b, wood);
  c *= light * sun * 2.2 + shade * 0.62;
  float k = clamp((0.03 + 0.8 * vUv.y * vUv.y) * (0.62 + thick) * (1.1 - 0.03 * vAt.y), 0.0, 0.86);
  gl_FragColor = vec4(undo(mix(c, mix(air, vec3(0.36, 0.43, 0.62) * dot(air, vec3(0.4)), smoothstep(0.2, 0.8, vUv.y) * 0.75), k)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false;
  return { mesh, uniforms };
}
