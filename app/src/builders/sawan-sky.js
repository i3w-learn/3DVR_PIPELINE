/**
 * The sky of the rains over the yard of "Rain Rain Go Away": heavy grey layers
 * that move, one great dark cloud that answers the children, hills that go
 * away behind the rain and come back, and curtains of rain that pass.
 *
 * WEATHER. Everything is a mix of three hours: `rain`, `sun` (it has just
 * rained) and `gold` (the evening). `mood({ sun, gold, heavy })` gives the one
 * row of numbers all lamps, the ground and the sky go by.
 *
 * THE GREAT CLOUD. Round heaps laid one on the other in the plane of the sky,
 * eaten into by the same noise the other clouds are made of. How much of it
 * there is towards the light says which side of a heap is bright. `boss`: where
 * it is (radians round and up) and how big; `much`: how much is there; `dark`.
 *
 * All colours of the sky are colours of the screen; while the puddles' pictures
 * are drawn (manghar-probe.js) they are turned back into light (`undo`).
 */
import { cloudNoise, hills as wornHills } from './manghar-sky.js';

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const mix = (a, b, k) => a + (b - a) * k;

/* ---------------------------------------------------------- the weather -- */

/**
 * sun, power: the big lamp    sky, ground, fill: the soft light from above and below    env: how strongly shiny things see the sky
 * air, near, far: the haze    rim, edge: the light from behind    kind: the warm light on the two under the roof
 * high, low: what wet ground sees overhead and along the yard
 */
const HOURS = {
  rain: { sun: '#e4e9f2', power: 1.35, sky: '#b9c6da', ground: '#87684f', fill: 1.05, env: 0.3, air: '#8d9ba8', near: 8, far: 62, rim: '#d3e2f8', edge: 1.15, kind: 1.0, high: '#8e9db0', low: '#c3ccd0' },
  sun: { sun: '#ffdfae', power: 3.5, sky: '#a9cbf4', ground: '#c08d5e', fill: 0.85, env: 0.4, air: '#cfe0e8', near: 14, far: 120, rim: '#ffe9c4', edge: 1.6, kind: 0.35, high: '#7fb0ea', low: '#e6eef0' },
  gold: { sun: '#ffb670', power: 3.2, sky: '#a8b4e6', ground: '#c98a58', fill: 0.75, env: 0.34, air: '#f3c79c', near: 12, far: 90, rim: '#ffc78c', edge: 1.9, kind: 0.7, high: '#8f9fd8', low: '#ffd9a4' },
};
const PAINTS = ['sun', 'sky', 'ground', 'air', 'rim', 'high', 'low'], READY = Object.fromEntries(Object.entries(HOURS).map(([k, h]) => [k, { ...h, ...Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color(h[p])])) }]));
const NOW = { ...READY.rain, ...Object.fromEntries(PAINTS.map((p) => [p, new THREE.Color()])) };
export function mood({ sun = 0, gold = 0, heavy = 0 }) {
  for (const key of Object.keys(HOURS.rain)) {
    const [a, b, c] = [READY.rain[key], READY.sun[key], READY.gold[key]];
    if (PAINTS.includes(key)) NOW[key].copy(a).lerp(b, sun).lerp(c, gold); else NOW[key] = mix(mix(a, b, sun), c, gold);
  }
  // When it pours, all is a little darker and the far things go.
  NOW.power *= 1 - 0.22 * heavy; NOW.fill *= 1 - 0.1 * heavy; NOW.far *= 1 - 0.3 * heavy; NOW.sunny = Math.max(sun, gold);
  return NOW;
}

const UNDO = `uniform float probe;
vec3 undo(vec3 y) { y = clamp(y, 0.0, 0.93); vec3 a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.432951 * y; return probe > 0.5 ? (-b + sqrt(b * b + 0.952324 * a * y)) / (2.0 * a) * 0.6 : y; }
vec3 S(float r, float g, float b) { return pow(vec3(r, g, b) / 255.0, vec3(2.2)); }`;

/* -------------------------------------------------------------- the dome -- */

export function dome() {
  const uniforms = { map: { value: cloudNoise() }, flow: { value: 0 }, sunny: { value: 0 }, gold: { value: 0 }, heavy: { value: 0 }, flash: { value: 0 }, probe: { value: 0 }, boss: { value: new THREE.Vector3(0.5, 0.42, 1) }, much: { value: 1 }, dark: { value: 1 }, orb: { value: new THREE.Vector3(0.473, 0.506, 0.03) }, shine: { value: 0 }, air: { value: new THREE.Color() } };
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(75, 28, 20), new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, toneMapped: false,
    vertexShader: 'varying vec3 vAt;\nvoid main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float;
varying vec3 vAt; uniform sampler2D map; uniform float flow; uniform float sunny; uniform float gold; uniform float heavy; uniform float flash; uniform vec3 boss; uniform float much; uniform float dark; uniform vec3 air; uniform vec3 orb; uniform float shine;
${UNDO}
/** Heaps like a cauliflower: round, with sharp clefts between. */
float heaps(vec2 p) { return 1.0 - 1.5 * (0.46 * abs(texture2D(map, p * 0.5).g * 2.0 - 1.0) + 0.32 * abs(texture2D(map, p * 1.05 + 0.31).g * 2.0 - 1.0) + 0.22 * abs(texture2D(map, p * 1.5 + 0.67).b * 2.0 - 1.0)); }
/** How much of the great cloud there is at q (it is about two wide and one high). */
float great(vec2 q) {
  float s = 0.0;
  s += exp(6.0 * (1.0 - length((q - vec2(-0.68, -0.04)) / vec2(0.42, 0.3)))); s += exp(6.0 * (1.0 - length((q - vec2(-0.3, 0.12)) / vec2(0.44, 0.42))));
  s += exp(6.0 * (1.0 - length((q - vec2(0.1, 0.26)) / vec2(0.46, 0.48)))); s += exp(6.0 * (1.0 - length((q - vec2(0.52, 0.08)) / vec2(0.44, 0.38))));
  s += exp(6.0 * (1.0 - length((q - vec2(0.86, -0.06)) / vec2(0.36, 0.26)))); s += exp(6.0 * (1.0 - length((q - vec2(0.05, -0.1)) / vec2(0.95, 0.27))));
  return log(s) / 6.0;
}
/** The sun, over the sky and under the great cloud. orb: round, up, and how wide (radians). A disc, a near glow, a wide one, and a few faint rays that turn. */
vec3 sunOn(vec3 sky, vec3 d) {
  vec3 o = vec3(sin(orb.x) * cos(orb.y), sin(orb.y), -cos(orb.x) * cos(orb.y)); float f = dot(d, o); if (shine < 0.003 || f < 0.4) return sky;
  // A flat window draws round things longer the farther they are from its middle, a headset does not: half of that is taken back.
  vec3 e = d / f - o, a = normalize(vec3(0.0, 0.0, -1.0) + o * o.z), b = cross(o, a); vec2 k = vec2(dot(e, a) * inversesqrt(-o.z), dot(e, b)); float r = length(k) / orb.z, turn = atan(k.y, k.x), slow = flow * 0.045;
  float disc = 1.0 - smoothstep(0.9, 1.08, r), close = exp(-max(r - 0.9, 0.0) * 0.85), wide = exp(-r * 0.2);
  float rays = 0.6 * pow(0.5 + 0.5 * cos(turn * 7.0 + slow * 7.0), 3.0) + 0.4 * pow(0.5 + 0.5 * cos(turn * 5.0 - slow * 3.0 + 1.0), 3.0); rays *= smoothstep(1.0, 2.4, r) * exp(-r * 0.24);
  vec3 warm = mix(S(255.0, 240.0, 196.0), S(255.0, 142.0, 66.0), gold), core = mix(S(255.0, 252.0, 232.0), S(255.0, 176.0, 78.0), gold);
  sky = mix(sky, warm, clamp((0.72 * close + 0.42 * wide + 0.3 * rays) * shine, 0.0, 1.0)); return mix(sky, core, disc * shine);
}
void main() {
  vec3 d = normalize(vAt); float under = step(d.y, 0.0); d.y = abs(d.y);
  float up = asin(d.y), round = atan(d.x, -d.z);
  // The open sky, and the lid of the rains: pale along the hills, slate overhead.
  vec3 open = mix(mix(S(196.0, 222.0, 238.0), S(58.0, 118.0, 196.0), pow(d.y, 0.55)), mix(S(255.0, 205.0, 142.0), S(110.0, 130.0, 196.0), pow(d.y, 0.5)), gold);
  vec3 lid = mix(S(190.0, 197.0, 196.0), S(98.0, 111.0, 128.0), smoothstep(0.0, 0.42, d.y)); lid = mix(lid, S(80.0, 92.0, 109.0), smoothstep(0.35, 0.95, d.y)) * (1.0 - 0.22 * heavy);
  // Two layers that pass over each other.
  vec2 p = d.xz / (d.y + 0.2) * 0.15; vec2 go = vec2(-flow * 0.0042, flow * 0.0016);
  float a = texture2D(map, p + go).r, b = texture2D(map, p * 2.1 + go * 1.7 + 0.37).g, c = texture2D(map, p * 4.3 + go * 2.6).b, n = a * 0.6 + b * 0.27 + c * 0.13;
  float lean = texture2D(map, p + go + vec2(-0.012, 0.02)).r * 0.6 + texture2D(map, (p + vec2(-0.012, 0.02)) * 2.1 + go * 1.7 + 0.37).g * 0.27;
  float lit = clamp(0.5 + (n - 0.065 - lean) * 7.0, 0.0, 1.0);
  vec3 grey = lid * mix(0.72, 1.32, smoothstep(0.3, 0.7, n)) * mix(0.86, 1.14, lit);
  vec3 white = mix(mix(S(176.0, 190.0, 206.0), S(255.0, 252.0, 246.0), lit), mix(S(190.0, 142.0, 142.0), S(255.0, 218.0, 168.0), lit), gold);
  float cover = smoothstep(0.52, 0.76, n) * smoothstep(0.0, 0.12, d.y);
  vec3 fair = mix(open, white, cover * 0.95);
  // The lid breaks where the noise is thin first.
  float breaks = smoothstep(n * 0.75, n * 0.75 + 0.3, sunny * 1.25);
  vec3 sky = mix(grey, fair, breaks);
  // The bright band behind the hills.
  sky = mix(sky, mix(S(206.0, 209.0, 200.0), S(228.0, 236.0, 238.0), sunny), (0.62 - 0.3 * heavy) * exp(-d.y * 11.0) * (1.0 - gold));
  sky = sunOn(sky, d);
  // The great cloud.
  vec2 q = vec2(round - boss.x, (up - boss.y) * 1.12) / (0.56 * boss.z);
  if (much > 0.01 && abs(q.x) < 2.0 && abs(q.y) < 1.7) {
    vec2 drift = vec2(flow * 0.006, 0.0), w = vec2(texture2D(map, q * 0.35 + drift).r, texture2D(map, q * 0.35 + drift + 0.5).r) - 0.5; vec2 e = q + w * 0.16;
    float h = heaps(q * 0.62 + drift), s = great(e) + (h - 0.42) * 0.62 - (1.0 - much) * 0.9;
    vec2 l = vec2(0.05, 0.1); float s1 = great(e + l) + (heaps((q + l) * 0.62 + drift) - 0.42) * 0.62 - (1.0 - much) * 0.9;
    float body = smoothstep(0.0, 0.2, s), side = clamp(0.36 + (s - s1) * 1.7, 0.0, 1.0), rim = smoothstep(0.34, 0.02, s) * smoothstep(-0.25, 0.35, q.y), low = smoothstep(0.45, -0.35, q.y);
    vec3 belly = mix(S(120.0, 128.0, 146.0), S(46.0, 54.0, 72.0), dark), crown = mix(S(236.0, 238.0, 240.0), S(142.0, 153.0, 170.0), dark);
    crown = mix(crown, S(255.0, 214.0, 170.0), gold * 0.8); belly = mix(belly, S(158.0, 118.0, 132.0), gold * 0.7);
    vec3 mass = mix(belly, crown, side * side * mix(1.0, 0.35, low) + 0.5 * rim * (1.0 - low * 0.6)); mass *= 1.0 - 0.3 * low * dark;
    mass += S(170.0, 180.0, 214.0) * flash * exp(-dot(q - vec2(0.2, 0.0), q - vec2(0.2, 0.0)) * 3.0) * (0.4 + 0.8 * h);
    // Rain hangs from it to the hills in grey threads.
    float thread = texture2D(map, vec2(q.x * 1.6 + q.y * 0.32, q.y * 0.1 + flow * 0.035)).g, fall = smoothstep(-0.12, -0.42, q.y) * smoothstep(1.05, 0.55, abs(q.x + 0.1 + q.y * 0.2)) * (1.0 - sunny) * much;
    sky = mix(sky, mix(S(92.0, 103.0, 120.0), S(150.0, 160.0, 168.0), smoothstep(0.35, 0.0, d.y)), fall * (0.5 + 0.5 * thread) * 0.8);
    sky = mix(sky, mass, body);
  }
  sky = mix(sky, pow(air, vec3(1.0)), 0.55 * pow(1.0 - d.y, 14.0));
  gl_FragColor = vec4(undo(sky * mix(1.0, 0.82, under)), 1.0);
  #include <colorspace_fragment>
}`,
  }));
  mesh.renderOrder = -20; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; mesh.position.y = 1.2;
  return { mesh, uniforms };
}

/* -------------------------------------------------------------- the hills -- */

/** The rain-cut hills of the feelings lesson, green as they are in the rains; how much of them is seen goes by the rain that passes before them. */
export function hills() {
  const { mesh, uniforms } = wornHills();
  Object.assign(uniforms, { spots: { value: cloudNoise() }, beat: { value: 0 }, sunny: { value: 0 }, gold: { value: 0 }, heavy: { value: 0 } });
  mesh.material.fragmentShader = `precision highp float; varying vec2 vUv; varying vec3 vAt; uniform sampler2D map; uniform sampler2D woods; uniform sampler2D spots; uniform vec3 air; uniform float beat; uniform float sunny; uniform float gold; uniform float heavy;
${UNDO}
void main() {
  vec4 f = texture2D(map, vUv); vec2 r = normalize(vAt.xz), l = (f.rg - 0.5) * vec2(15.0, 8.0);
  vec3 n = normalize(vec3(l.x * r.y - l.y * r.x, 1.0, -l.x * r.x - l.y * r.y));
  vec4 b = texture2D(woods, vUv * vec2(34.0, 4.0)); float wide = texture2D(woods, vUv * vec2(6.0, 0.9) + 0.31).b;
  float wood = smoothstep(0.04, 0.42, b.b) * smoothstep(0.12, 0.42, 0.85 - 0.05 * vAt.y + 0.5 * f.b + 0.3 * wide - 0.45 * b.a);
  n = normalize(n * vec3(0.8, 1.0, 0.8) + wood * 0.95 * (vec3(-r.y, 0.0, r.x) * (b.r - 0.5) + vec3(r.x, 0.9, r.y) * (b.g - 0.5)));
  float sun = clamp(dot(n, normalize(vec3(0.62, 0.5, 0.55))) * 1.35, 0.0, 1.0), steep = clamp((1.0 - n.y) * 1.1, 0.0, 1.0);
  vec3 c = mix(S(104.0, 146.0, 62.0), S(134.0, 152.0, 74.0), smoothstep(3.0, 11.0, vAt.y)); c = mix(c, S(128.0, 92.0, 66.0), smoothstep(0.45, 0.9, steep) * 0.35); c = mix(c, S(48.0, 82.0, 40.0), smoothstep(0.15, 0.7, f.b) * 0.7);
  c = mix(c, mix(S(38.0, 72.0, 36.0), S(98.0, 128.0, 50.0), b.a), wood * 0.92) * mix(1.0, 0.4 + 0.75 * b.b, wood);
  c *= mix(vec3(0.66, 0.74, 0.76) + 0.72 * sun, mix(vec3(0.42, 0.5, 0.62) + vec3(1.35, 1.2, 0.86) * sun, vec3(0.46, 0.42, 0.6) + vec3(1.5, 0.92, 0.5) * sun, gold), max(sunny, gold));
  // The further, the more air; and the rain passes before them in broad curtains.
  float round = atan(vAt.x, -vAt.z), pass = texture2D(spots, vec2(round * 0.33 - beat * 0.0065, 0.21 + beat * 0.0011)).r * 0.75 + 0.25 * texture2D(spots, vec2(round * 0.9 - beat * 0.013, 0.7)).g;
  float far = smoothstep(0.05, 0.85, vUv.y), haze = mix(0.14 + 0.34 * far, 0.05 + 0.4 * far, max(sunny, gold)), veil = (1.0 - max(sunny, gold)) * smoothstep(0.62 - 0.4 * heavy, 0.9 - 0.3 * heavy, pass);
  vec3 blue = mix(air, S(118.0, 142.0, 166.0), 0.5 * far * (1.0 - gold)) * mix(0.9, 1.0, max(sunny, gold)); c = mix(c, blue, haze); c = mix(c, mix(air, S(112.0, 126.0, 140.0), 0.8), 0.5 * veil);
  gl_FragColor = vec4(undo(c), 1.0);
  #include <colorspace_fragment>
}`;
  return { mesh, uniforms };
}

/**
 * Two rows of hills behind those, only their outline and their air: each paler than the one before it, with mist lying at
 * its foot. So the land goes away in soft layers.
 */
export function ridges() {
  const span = 2.7, u = { spots: { value: cloudNoise() }, beat: { value: 0 }, sunny: { value: 0 }, gold: { value: 0 }, heavy: { value: 0 }, probe: { value: 0 } }, mesh = new THREE.Mesh(new THREE.CylinderGeometry(68, 68, 34, 26, 1, true, Math.PI - span / 2, span), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.BackSide,
    vertexShader: 'varying vec3 vAt; void main() { vAt = position + vec3(0.0, 17.0, 0.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `precision highp float; varying vec3 vAt; uniform sampler2D spots; uniform float beat; uniform float sunny; uniform float gold; uniform float heavy;
${UNDO}
float line(float a, float k) { return texture2D(spots, vec2(a * 0.42 + k, k * 0.7)).r * 0.62 + texture2D(spots, vec2(a * 1.3 + k * 1.7, k)).g * 0.26 + 0.05; }
void main() {
  float a = atan(vAt.x, -vAt.z), y = vAt.y, fair = max(sunny, gold), h1 = 12.5 + 19.0 * line(a, 0.17), h2 = 7.5 + 21.0 * line(a, 0.63), one = smoothstep(h1 + 0.12, h1 - 0.12, y), two = smoothstep(h2 + 0.12, h2 - 0.12, y);
  float drift = texture2D(spots, vec2(a * 0.5 - beat * 0.004, 0.3)).r, mist1 = smoothstep(h1 - 1.0, h1 - 11.0, y), mist2 = smoothstep(h2 - 0.6, h2 - 10.0, y);
  vec3 pale = mix(mix(S(164.0, 175.0, 184.0), S(158.0, 192.0, 216.0), sunny), S(236.0, 186.0, 164.0), gold), deep = mix(mix(S(116.0, 132.0, 143.0), S(112.0, 156.0, 170.0), sunny), S(190.0, 142.0, 146.0), gold), fog = mix(mix(S(182.0, 191.0, 194.0), S(212.0, 228.0, 234.0), sunny), S(255.0, 214.0, 172.0), gold);
  vec3 c = mix(mix(pale, fog, 0.8 * mist1), mix(deep, fog, 0.75 * mist2), two) * (1.0 - 0.18 * heavy); float seen = max(one * smoothstep(h1, h1 - 3.5, y) * mix(0.5 + 0.35 * drift, 0.85, fair) * (1.0 - 0.5 * heavy), two * smoothstep(h2 + 0.5, h2 - 2.0, y) * mix(0.86, 0.95, fair));
  gl_FragColor = vec4(undo(c), seen);
  #include <colorspace_fragment>
}`,
  })); mesh.position.y = 17; mesh.renderOrder = -12; mesh.frustumCulled = false; mesh.userData.castShadow = false; mesh.userData.receiveShadow = false; return { mesh, uniforms: u };
}

/* --------------------------------------------------------- the grey veil -- */

/** Curtains of far rain between the yard and the hills: soft threads that run down and pass with the wind. */
export function veils() {
  const g = new THREE.Group(), u = { map: { value: cloudNoise() }, beat: { value: 0 }, rain: { value: 1 }, air: { value: new THREE.Color() } };
  for (const [r, tall, strong, tight] of [[27, 15, 0.5, 5.0], [15.5, 9, 0.32, 5.5], [10.2, 6.2, 0.2, 6.0]]) {
    const span = 2.5, geometry = new THREE.CylinderGeometry(r, r, tall, 24, 1, true, Math.PI - span / 2 - 0.35, span);
    const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
      uniforms: { ...u, strong: { value: strong }, tight: { value: tight } }, transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.BackSide,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec2 vUv; uniform sampler2D map; uniform float beat; uniform float rain; uniform float strong; uniform float tight; uniform vec3 air;
void main() {
  float x = vUv.x * tight + vUv.y * 0.12, broad = texture2D(map, vec2(vUv.x * 0.9 + beat * 0.011, vUv.y * 0.08 + 0.4)).r;
  float t = texture2D(map, vec2(x * 1.3, vUv.y * 0.16 + beat * 0.33)).g * 0.55 + texture2D(map, vec2(x * 3.1 + 0.4, vUv.y * 0.24 + beat * 0.5)).b * 0.45;
  float a = strong * rain * smoothstep(0.28, 0.75, broad) * (0.35 + 0.95 * smoothstep(0.3, 0.8, t)) * smoothstep(1.0, 0.72, vUv.y) * smoothstep(0.0, 0.09, vUv.x) * smoothstep(1.0, 0.91, vUv.x);
  gl_FragColor = vec4(air * (0.98 + 0.3 * t), a);
  #include <colorspace_fragment>
}`,
    }));
    m.position.y = tall / 2; m.renderOrder = r > 20 ? -9 : r > 12 ? 0 : 1; m.frustumCulled = false; m.userData.castShadow = false; m.userData.receiveShadow = false; g.add(m);
  }
  return { mesh: g, u };
}
export { clamp01 };
