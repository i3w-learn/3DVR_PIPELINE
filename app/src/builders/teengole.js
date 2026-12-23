/**
 * The Sun, the Moon and the Earth as three toy balls with kind faces, floating
 * in front of the child on one plain night-blue page (the UKG lesson "Sun,
 * moon and earth"; tools/build/sunmoonearth.js writes the lesson, its place
 * app/stages/neelgagan.json, and the second at which each word is spoken).
 *
 *   teengole   the whole play, one step a sentence
 *
 *    1  hello   the three float in as each is named, and wave
 *    2  Sun     alone and big; at "ball of fire" its flames leap
 *    3  light   the Sun's light reaches the dark Earth, its face to us; at "heat" all goes rosy
 *    4  Earth   big; a small house and a waving child pop up on it
 *    5  India   the Earth comes close, India to the front, glowing; the child
 *               steps aside onto the sea and points to it
 *    6  spins   two slow turns and on, west to east, the child riding round
 *    7  day     India comes round into the Sun's light
 *    8  night   and on into the dark: the window lights, stars twinkle
 *    9  Moon    by itself, big; then small, round the Earth, under its chin
 *               and behind it, ending at its side
 *   10  shines  dull and grey, until the Sun wakes and its light comes over
 *   11-13       the child on the Earth's dark side, and the one Moon in her sky:
 *               all of it, half of it, and then none, only stars
 *   14  end     each does its part as it is said; then all three in a row
 *
 * WHERE THINGS ARE is given as they are seen: pixels on the flat 1280x720
 * view (437 px to a metre at one metre, the eye 1.25 m up), all of it five
 * metres off. `spot` turns that into metres.
 *
 * WHAT MOVES is a list of tweens a step (`SCORE`): channel, where to, when,
 * how long. A step starts from where the one before it ended, so nothing
 * jumps, and any step can be opened first. All of it is a sum of the step's
 * own seconds (lesson-seconds.js): Pause holds it, and every headset agrees.
 *
 * LIGHT: the balls are painted by their own shaders, not by the land's lamps.
 * From step 6 the Sun is always on the child's left, and so is the light.
 *
 * WHICH WAY INDIA FACES is an angle seen from above: 90 to the child, 180 to
 * the left (the Sun), 0 to the right. The Earth turns west to east, which
 * carries the land from left to right across the front: the angle goes DOWN.
 * The Earth's surface is the picture the app already has
 * (assets/planets/earth.webp), only lit brighter: no land is drawn here.
 */

import { stepNumber, stepSeconds } from './lesson-seconds.js';
import { loadOutlines } from './letter3d.js';
import { mergeParts, place } from './terrain.js';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;
const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const smooth = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const mix = (a, b, k) => a + (b - a) * k;
/** 0 before `at`, then up past 1 and back to it: a thing popping up. */
const pop = (t, at, long = 0.5) => { const u = clamp01((t - at) / long); return u <= 0 ? 0 : smooth(u) * (1 + 0.22 * Math.sin(Math.PI * u)); };
/** Up at `from`, down at `to`, softly. */
const during = (t, from, to, soft = 0.35) => Math.min(smooth((t - from) / soft), smooth((to - t) / soft));

const EASE = {
  soft: smooth,
  even: clamp01,
  /** Gathers way, goes on evenly, and slows to rest. */
  glide: (k) => { const c = clamp01(k), e = 0.12; return (c < e ? (c * c) / (2 * e) : c > 1 - e ? 1 - e - ((1 - c) ** 2) / (2 * e) : c - e / 2) / (1 - e); },
  bounce: (k) => { const c = clamp01(k); return smooth(c) * (1 + 0.16 * Math.sin(Math.PI * c)); },
};

/* ------------------------------------------------- where everything is -- */

const FOCAL = 437, EYE = 1.25, AWAY = 5;
/** A place seen at pixel (px, py) and `d` metres off. */
const spot = (px, py, d = AWAY, out = new THREE.Vector3()) => out.set(((px - 640) / FOCAL) * d, EYE - ((py - 360) / FOCAL) * d, -d);
/** How many metres a thing `size` pixels big is, `d` metres off. */
const metres = (size, d = AWAY) => (size / FOCAL) * d;

/** India, on the picture of the Earth. */
const INDIA = { lon: 79, lat: 22 };
/** The child and the house stand a little north in it, so the land below them is seen. */
const HOME = { lon: 79, lat: 30 };
const PITCH = 24, LEAN = -20;

/** Step 5: the child steps aside onto the sea, so all of India is seen. */
const SEA = { lon: 60, lat: -2 };
/** Step 4: the child and the house stand higher up, clear of the Earth's eyes. */
const HILL = { lon: 84, lat: 50 };

/** How big the Moon is, in pixels, beside the Earth. In the child's sky (steps 11 to 13, `SKY`) it is the thing taught, and bigger. */
const MOON = 110;
/** The Moon's round: about the Earth's middle, seen from above enough to pass under the Earth's chin in front, and over its head behind. */
const ORBIT = { x: 594, y: 280, wide: 195, deep: 0.64, drop: 1, size: MOON };
/** Steps 11 to 13: the Earth with the child on it, and the Moon in her sky. */
const NIGHTS = { x: 490, y: 385, size: 240 };
const SKY = { x: 895, y: 178, size: 172 };

/*
 * HOW BIG: whenever two of them are seen together the Sun is the biggest, at
 * least half as wide again as the Earth, and the Moon is the smallest. (A big
 * ball looks a little bigger than its number here: we see round its sides.)
 */

/** Which way the Sun's light comes from: the child's left, a touch from the front. */
const LEFT = new THREE.Vector3(-1, 0.06, 0.1).normalize();
/** In step 3 it comes more from the front, so that the Earth's face is in it. */
const AHEAD = new THREE.Vector3(-0.62, 0.2, 0.8).normalize();

/* --------------------------------------------------------------- score -- */

/** Before step 1. */
const ROW = { sun: [330, 240], moon: [625, MOON], earth: [890, 156], y: 240 };
const START = {
  sx: ROW.sun[0], sy: -220, sd: ROW.sun[1], ex: ROW.earth[0], ey: -190, ed: ROW.earth[1], mx: ROW.moon[0], my: -190, md: ROW.moon[1], mz: AWAY,
  on: 1, flame: 0.22, glow: 0.55, turn: 215,
  power: 1, all: 1, warm: 0, ahead: 0, eface: 1, mpower: 1, mall: 1, mp: 90, mface: 1, gone: 0,
  orb: 0, oa: 0, child: 0, big: 1, house: 0, side: 1, sea: 0, hill: 1, window: 0, mark: 0, beam: 0, heat: 0,
  watch: 0, hands: 0,
};

/** Each step's tweens: [channel, to, at, long, ease]. `c` is when its words are spoken. */
const SCORE = [
  (c) => [
    ['sy', ROW.y, c.sun - 0.5, 0.9, 'bounce'], ['my', ROW.y, c.moon - 0.45, 0.9, 'bounce'], ['ey', ROW.y, c.earth - 0.4, 0.9, 'bounce'],
    ['turn', 150, 0, 8.5, 'even'], ['hands', 1, 0, 0.01],
  ],
  (c) => [
    ['hands', 0, 0, 0.3], ['md', 0, 0, 0.5], ['ed', 0, 0, 0.5],
    ['sx', 545, 0.05, 0.8], ['sy', 290, 0.05, 0.8], ['sd', 325, 0.05, 0.8],
    ['flame', 0.4, c.fire - 0.2, 0.5], ['glow', 0.95, c.fire - 0.2, 0.6], ['flame', 0.32, c.fire + 2.2, 1],
  ],
  (c) => [
    ['ex', 1180, 0, 0.01], ['ey', 280, 0, 0.01], ['all', 0, 0, 0.01], ['power', 0, 0, 0.01], ['ahead', 1, 0, 0.01],
    ['sx', 285, 0, 0.8], ['sy', 265, 0, 0.8], ['sd', 280, 0, 0.8], ['flame', 0.22, 0, 0.6], ['glow', 0.45, 0, 0.6],
    ['ed', 180, 0.05, 0.5], ['ex', 690, 0.05, 0.9],
    ['beam', 1, c.light - 0.15, 0.6], ['glow', 0.8, c.light - 0.15, 0.6], ['power', 1, c.light + 0.15, 0.6],
    ['heat', 1, c.heat - 0.05, 0.7], ['warm', 1, c.heat + 0.1, 0.7],
    ['turn', 131, 0, 7, 'even'],
  ],
  (c) => [
    ['beam', 0, 0, 0.3], ['heat', 0, 0, 0.4], ['warm', 0, 0, 0.5], ['all', 1, 0, 0.6], ['ahead', 0, 0.7, 0.01],
    ['sx', -330, 0, 0.8], ['glow', 0, 0, 0.7], ['sd', 0, 0.8, 0.01],
    ['ex', 555, 0, 0.9], ['ey', 325, 0, 0.9], ['ed', 300, 0, 0.9], ['turn', 112, 0, 1.2],
    ['big', 1.25, 0, 0.01], ['house', 1, c.live - 0.1, 0.55, 'bounce'], ['child', 1, c.live + 0.25, 0.55, 'bounce'],
  ],
  (c) => [
    ['eface', 0, 0, 0.4], ['turn', 90, 0.05, c.india + 0.45], ['big', 0.8, 0.05, c.india + 0.45], ['house', 0, 0, 0.4], ['side', -1, 0.5, 0.01],
    ['ex', 545, 0.05, c.india + 0.45], ['ey', 302, 0.05, c.india + 0.45], ['ed', 450, 0.05, c.india + 0.45], ['sea', 1, 0.05, c.india + 0.45], ['hill', 0, 0.05, 0.9],
    ['mark', 0.6, c.india - 0.1, 0.5], ['mark', 1, c.ours - 0.1, 0.4],
  ],
  (c) => [
    ['ex', 638, 0, 0.9], ['ey', 290, 0, 0.9], ['ed', 258, 0, 0.9], ['mark', 0.7, 0, 0.5], ['house', 1, 0.2, 0.7], ['big', 1.25, 0, 0.9], ['sea', 0, 0, 0.9],
    ['sx', -330, 0, 0.01], ['sy', 290, 0, 0.01], ['sd', 392, 0, 0.01], ['sx', 178, 0.02, 1], ['flame', 0.2, 0, 0.01], ['all', 0, 0.1, 0.9], ['glow', 0.5, 0, 0.5],
    ['turn', 100 - 720, c.spin - 0.25, 9.3 - c.spin, 'glide'],
  ],
  (c) => [
    ['turn', 134 - 1080, 0.1, c.day + 0.1, 'glide'], ['glow', 0.75, c.faces, 0.6], ['beam', 0.75, c.faces - 0.1, 0.7],
  ],
  (c) => [
    ['glow', 0.5, 0, 0.6], ['beam', 0, 0, 0.6],
    ['turn', 74 - 1080, 0.25, c.away + 0.9], ['window', 1, c.night - 0.1, 0.35], ['mark', 0.35, 0.5, 1],
  ],
  (c) => [
    // The Moon by itself, big; then the Earth and the Sun come back, and it is the smallest of the three.
    ['child', 0, 0, 0.4], ['house', 0, 0, 0.4], ['mark', 0, 0, 0.4], ['window', 0, 0, 0.3], ['eface', 1, 0.6, 0.01],
    ['sx', -330, 0, 0.7], ['glow', 0, 0, 0.6], ['glow', 0.5, c.goes - 0.3, 0.8], ['ed', 0, 0, 0.55],
    ['ex', ORBIT.x, 0.6, 0.01], ['ey', ORBIT.y, 0.6, 0.01], ['sy', ORBIT.y, 0.75, 0.01], ['sd', 292, 0.75, 0.01],
    ['mx', 1130, 0, 0.01], ['my', 60, 0, 0.01], ['mz', 3.2, 0, 0.01], ['mall', 1, 0, 0.01], ['mp', 90, 0, 0.01],
    ['mx', 590, 0.02, 0.9], ['my', 290, 0.02, 0.9], ['md', 240, 0.02, 0.9],
    ['orb', 1, c.goes - 0.45, 0.9], ['mall', 0.12, c.goes - 0.2, 1.1], ['ed', 184, c.goes - 0.15, 0.7], ['sx', 145, c.goes - 0.3, 0.9],
    ['oa', 310, 0, 0.01], ['oa', 1080, c.goes + 0.3, 9.6 - c.goes, 'glide'],
    ['turn', 74 - 1080 - 170, 0, 10.4, 'even'],
  ],
  (c) => [
    ['ed', 0, 0, 0.6], ['orb', 0, 0, 0.9], ['mz', AWAY, 0, 0.01], ['mx', 690, 0, 0.01], ['my', 290, 0, 0.01], ['md', 210, 0, 0.9],
    ['sx', 260, 0, 0.9], ['sy', 290, 0, 0.9], ['sd', 330, 0, 0.9],
    ['on', 0, 0.1, 0.8], ['glow', 0.12, 0.1, 0.8], ['flame', 0.1, 0.1, 0.8],
    ['mall', 0, 0, 0.8], ['mpower', 0, c.none - 0.4, 0.8],
    ['on', 1, c.light - 0.3, 0.5], ['glow', 0.75, c.light - 0.3, 0.6], ['flame', 0.22, c.light - 0.3, 0.6],
    ['beam', 1, c.light - 0.05, 0.8], ['mpower', 1, c.shine - 0.5, 0.7],
  ],
  (c) => [
    // The Sun at the left edge, the child on the Earth's dark side, and the one Moon in her sky, as she sees it.
    ['beam', 0, 0, 0.4], ['glow', 0.45, 0, 0.6],
    ['sx', 95, 0, 0.9], ['sy', 350, 0, 0.9], ['sd', 360, 0, 0.9],
    ['ex', NIGHTS.x, 0, 0.01], ['ey', NIGHTS.y, 0, 0.01], ['eface', 0, 0, 0.01], ['turn', -1240, 0, 0.01],
    ['ed', NIGHTS.size, 0.25, 0.7],
    ['mx', SKY.x, 0.05, 0.9], ['my', SKY.y, 0.05, 0.9], ['md', SKY.size, 0.05, 0.9],
    ['watch', 1, 0.7, 0.5, 'bounce'],
    ['mp', 0, c.see - 0.5, 1],
  ],
  (c) => [
    ['gone', 0.93, 0.1, 0.5], ['mp', 90, 0.2, c.half],
  ],
  (c) => [
    ['gone', 1, 0, 0.5], ['mp', 180, 0.2, c.none - 0.1],
  ],
  (c) => [
    ['watch', 0, 0, 0.35], ['gone', 0, 0.75, 0.5], ['mp', 90, 0.7, 0.5], ['eface', 1, 0.2, 0.6],
    ['oa', -150, 0, 0.01], ['orb', 1, 0, 0.01], ['ex', ORBIT.x, 0, 0.9], ['ey', ORBIT.y, 0, 0.9], ['ed', 184, 0, 0.9],
    ['sx', 145, 0, 0.9], ['sy', ORBIT.y, 0, 0.9], ['sd', 292, 0, 0.9], ['glow', 0.35, 0, 0.5],
    ['glow', 0.95, c.light - 0.2, 0.5], ['flame', 0.36, c.light - 0.2, 0.5], ['beam', 0.9, c.light - 0.1, 0.7],
    ['beam', 0, c.spin - 0.2, 0.6], ['glow', 0.55, c.spin, 0.6], ['flame', 0.22, c.spin, 0.6],
    // It ends with India to the front.
    ['turn', -1240 - 820, c.spin - 0.2, 11.8 - c.spin, 'glide'],
    // Once round, ending on the left: so that the Earth, going to its place on the right, does not cross it.
    ['oa', 185, c.goes - 0.15, c.done - c.goes + 0.35],
    ['sx', ROW.sun[0], c.done + 0.25, 1], ['sy', ROW.y, c.done + 0.25, 1], ['sd', ROW.sun[1], c.done + 0.25, 1],
    ['ex', ROW.earth[0], c.done + 0.25, 1], ['ey', ROW.y, c.done + 0.25, 1], ['ed', ROW.earth[1], c.done + 0.25, 1],
    ['mx', ROW.moon[0], c.done, 0.01], ['my', ROW.y, c.done, 0.01], ['md', ROW.moon[1], c.done, 0.01], ['orb', 0, c.done + 0.4, 1], ['all', 1, c.done + 0.3, 1], ['mall', 1, c.done + 0.3, 1],
    ['hands', 1, c.done + 1, 0.4],
  ],
];

/* -------------------------------------------------------------- shaders -- */

const NOISE = `
  float hash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;
/** `vFace` is the ball's own normal as the child sees it: x right, y up, z to the child. */
const BALL_VERTEX = `
  uniform mat3 uRot; varying vec3 vFace; varying vec2 vUv;
  void main() { vFace = uRot * normal; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const HEAD = `
  varying vec3 vFace; varying vec2 vUv;
  uniform sampler2D uFaceMap; uniform float uFace;
  vec4 look(vec3 n) { vec4 f = texture2D(uFaceMap, n.xy * 0.5 + 0.5); f.a *= uFace * step(0.0, n.z); return f; }`;
const TAIL = '\n#include <colorspace_fragment>\n';

function ballMaterial(uniforms, body) {
  return new THREE.ShaderMaterial({
    uniforms: { uRot: { value: new THREE.Matrix3() }, uFaceMap: { value: null }, uFace: { value: 1 }, uSun: { value: LEFT.clone() }, ...uniforms },
    vertexShader: BALL_VERTEX, fragmentShader: HEAD + body, toneMapped: false,
  });
}

const EARTH_FRAGMENT = `
  uniform sampler2D uMap; uniform vec3 uSun; uniform float uPower, uAll, uWarm;
  void main() {
    vec3 n = normalize(vFace);
    vec3 t = texture2D(uMap, vUv).rgb;
    float sea = smoothstep(0.02, 0.09, t.b - max(t.r, t.g));
    float grey = dot(t, vec3(0.3, 0.6, 0.1));
    vec3 land = mix(vec3(grey), t, 1.3) * 1.7 + vec3(0.03, 0.045, 0.01);
    vec3 water = mix(vec3(0.035, 0.26, 0.74), vec3(0.09, 0.44, 0.92), clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
    vec3 col = mix(land, water, sea);
    float form = 0.72 + 0.36 * max(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
    float day = mix(smoothstep(-0.1, 0.22, dot(n, uSun)) * uPower, 1.0, uAll);
    float rim = pow(1.0 - max(n.z, 0.0), 3.0);
    vec3 c = mix(col * vec3(0.075, 0.10, 0.225) + vec3(0.002, 0.005, 0.02), col * form, day);
    c += rim * vec3(0.12, 0.42, 0.95) * (0.16 + 0.42 * day);
    c = mix(c, c * vec3(1.3, 0.86, 0.72) + vec3(0.24, 0.05, 0.04) * day, uWarm * 0.75);
    vec4 f = look(n);
    c = mix(c, f.rgb * mix(0.35, 1.0, day), f.a);
    gl_FragColor = vec4(c, 1.0);${TAIL}  }`;

/** The Moon's soft craters: where on its front, and how wide. */
const CRATERS = [[-0.52, 0.56, 0.2], [0.12, 0.74, 0.13], [0.6, 0.5, 0.15], [-0.84, 0.08, 0.13], [0.86, -0.02, 0.15], [-0.5, -0.66, 0.17], [0.42, -0.72, 0.21], [-0.02, -0.86, 0.1], [0.34, 0.42, 0.07], [-0.72, -0.36, 0.08], [-0.16, 0.48, 0.075]]
  .map(([x, y, r]) => new THREE.Vector4(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)), r));
const MOON_FRAGMENT = `
  uniform vec3 uSun; uniform float uPower, uAll, uGone; uniform vec4 uCrater[${CRATERS.length}];
  void main() {
    vec3 n = normalize(vFace);
    vec3 col = vec3(0.72, 0.73, 0.80);
    for (int i = 0; i < ${CRATERS.length}; i++) {
      vec3 away = n - uCrater[i].xyz; float r = uCrater[i].w, d = length(away) / r;
      float up = dot(away, vec3(-0.5, 0.75, 0.0)) / r;
      col *= 1.0 - 0.26 * smoothstep(1.0, 0.8, d) * (0.75 + 0.35 * up);
      col += 0.10 * smoothstep(0.86, 1.0, d) * smoothstep(1.2, 1.0, d) * clamp(0.4 - up, 0.0, 1.0);
    }
    float form = 0.80 + 0.32 * max(dot(n, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
    float day = mix(smoothstep(-0.05, 0.11, dot(n, uSun)) * uPower, 1.0, uAll);
    float rim = pow(1.0 - max(n.z, 0.0), 3.0);
    vec3 dark = col * vec3(0.17, 0.18, 0.225);
    vec3 c = mix(dark, col * form * vec3(1.08, 1.05, 0.98), day);
    c += rim * vec3(0.5, 0.6, 0.95) * 0.10 * (1.0 - day);
    vec4 f = look(n);
    c = mix(c, f.rgb * mix(0.22, 1.0, day), f.a);
    // uGone: the part the Sun does not light melts into the page.
    gl_FragColor = vec4(c, mix(1.0, day, uGone));${TAIL}  }`;

const SUN_FRAGMENT = `
  uniform float uTime, uOn; ${NOISE}
  void main() {
    vec3 n = normalize(vFace);
    float edge = pow(1.0 - max(n.z, 0.0), 1.4);
    float swirl = noise(n * 3.2 + vec3(0.0, -uTime * 0.25, uTime * 0.12));
    vec3 c = mix(vec3(1.0, 0.71, 0.075), vec3(1.0, 0.31, 0.012), clamp(edge + (swirl - 0.5) * 0.45, 0.0, 1.0));
    c += vec3(0.12, 0.12, 0.05) * pow(max(dot(n, normalize(vec3(-0.35, 0.5, 0.8))), 0.0), 5.0);
    vec4 f = look(n);
    c = mix(c, f.rgb, f.a);
    gl_FragColor = vec4(c * mix(vec3(0.36, 0.25, 0.3), vec3(1.0), uOn), 1.0);${TAIL}  }`;

/** The flames: soft tongues all round the Sun's edge, on a card behind it. The card reaches two radii out. */
const FLAME_FRAGMENT = `
  varying vec2 vUv; uniform float uTime, uFlame, uOn; ${NOISE}
  float tongue(float a, float k, float turn, float seed) {
    float wave = noise(vec3(cos(a) * 1.6 + seed, sin(a) * 1.6, uTime * 0.9)) - 0.5;
    float s = abs(sin(a * k + turn + wave * 2.2));
    float tall = 0.55 + 0.8 * noise(vec3(cos(a) * 2.6, sin(a) * 2.6 + seed, uTime * 1.5));
    return pow(1.0 - s, 1.15) * tall;
  }
  void main() {
    vec2 p = (vUv - 0.5) * 4.0; float r = length(p), a = atan(p.y, p.x);
    float h = max(tongue(a, 7.0, uTime * 0.25, 0.0), tongue(a, 5.0, -uTime * 0.2 + 1.3, 4.0) * 0.85);
    float outer = 1.0 + uFlame * (0.3 + 1.15 * h), inner = 1.0 + uFlame * (0.12 + 0.62 * h);
    float A = smoothstep(outer + 0.012, outer - 0.03, r);
    if (A < 0.01) discard;
    vec3 c = mix(vec3(1.0, 0.18, 0.010), vec3(1.0, 0.56, 0.03), smoothstep(inner + 0.02, inner - 0.04, r));
    gl_FragColor = vec4(c * mix(vec3(0.36, 0.25, 0.3), vec3(1.0), uOn), A);${TAIL}  }`;

/** The Sun's light, reaching from it to a ball: soft at its sides, brightest at the Sun. `uGo` is how far it has come. */
const BEAM_FRAGMENT = `
  varying vec2 vUv; uniform float uGo, uTime, uFrom, uTo; uniform vec3 uColor; uniform float uStrong;
  void main() {
    float half_ = mix(uFrom, uTo, vUv.x), y = abs(vUv.y - 0.5) * 2.0 / half_;
    float side = 1.0 - smoothstep(0.0, 1.0, y);
    float come = 1.0 - smoothstep(uGo * 1.25 - 0.25, uGo * 1.25, vUv.x);
    float flow = 0.9 + 0.1 * sin(vUv.x * 14.0 - uTime * 5.0);
    gl_FragColor = vec4(uColor, side * come * flow * uStrong * mix(0.85, 0.5, vUv.x));${TAIL}  }`;
const CARD_VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';

/** Small built things: their own colours, a soft light from above, and how much of the Sun is on them. */
function toy(lit) {
  return new THREE.ShaderMaterial({
    uniforms: { uLit: lit }, vertexColors: true, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vN; varying vec3 vC; void main() { vN = normalMatrix * normal; vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vN; varying vec3 vC; uniform float uLit;
      void main() {
        float form = 0.70 + 0.38 * max(dot(normalize(vN), normalize(vec3(-0.4, 0.6, 0.7))), 0.0);
        gl_FragColor = vec4(vC * form * mix(vec3(0.30, 0.34, 0.60), vec3(1.0), uLit), 1.0);${TAIL}      }`,
  });
}

/* ------------------------------------------------------------- pictures -- */

const once = (make) => { let made = null; return () => (made ??= make()); };
function paint(wide, high, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = wide; canvas.height = high;
  draw(canvas.getContext('2d'), wide, high);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}
const softRound = once(() => paint(256, 256, (g) => {
  const fade = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, a] of [[0, 1], [0.3, 0.72], [0.5, 0.36], [0.72, 0.12], [0.88, 0.03], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${a})`);
  g.fillStyle = fade; g.fillRect(0, 0, 256, 256);
}));
const glint = once(() => paint(128, 128, (g) => {
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(64, 2);
  for (const [cx, cy, x, y] of [[70, 58, 126, 64], [70, 70, 64, 126], [58, 70, 2, 64], [58, 58, 64, 2]]) g.quadraticCurveTo(cx, cy, x, y);
  g.fill();
}));

/**
 * A ball's face, as it lies on its front: the canvas spans the whole disc.
 * `eyes`: open, joy (shut in a laugh) or sleepy; `mouth`: smile, laugh or ah.
 */
function facePicture(eyes, mouth, cheek, ink = '#3a2010') {
  return paint(512, 512, (g) => {
    const wide = 76, y = 232;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const s of [-1, 1]) {
      const x = 256 + s * wide;
      const blush = g.createRadialGradient(256 + s * 132, 296, 0, 256 + s * 132, 296, 34);
      blush.addColorStop(0, cheek); blush.addColorStop(0.55, cheek); blush.addColorStop(1, `${cheek.slice(0, 7)}00`);
      g.fillStyle = blush; g.fillRect(256 + s * 132 - 36, 258, 72, 76);
      g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 11;
      if (eyes === 'open') {
        g.beginPath(); g.ellipse(x, y, 27, 36, 0, 0, TAU); g.fill();
        g.fillStyle = '#ffffff';
        g.beginPath(); g.ellipse(x + 8, y - 14, 10, 12, 0, 0, TAU); g.fill();
        g.beginPath(); g.arc(x - 9, y + 15, 5, 0, TAU); g.fill();
      } else if (eyes === 'joy') {
        g.beginPath(); g.arc(x, y + 14, 29, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      } else {
        g.beginPath(); g.arc(x, y - 12, 31, Math.PI * 0.12, Math.PI * 0.88); g.stroke();
        g.lineWidth = 7;
        for (const a of [0.24, 0.5, 0.76]) { g.beginPath(); g.moveTo(x + 32 * Math.cos(a * Math.PI), y - 12 + 32 * Math.sin(a * Math.PI)); g.lineTo(x + 45 * Math.cos(a * Math.PI), y - 12 + 45 * Math.sin(a * Math.PI)); g.stroke(); }
      }
    }
    g.lineWidth = 10; g.strokeStyle = ink;
    if (mouth === 'smile') { g.beginPath(); g.arc(256, 272, 46, Math.PI * 0.16, Math.PI * 0.84); g.stroke(); return; }
    // An open mouth, its tongue inside it.
    g.save(); g.beginPath();
    if (mouth === 'laugh') { g.moveTo(206, 292); g.quadraticCurveTo(256, 306, 306, 292); g.bezierCurveTo(304, 366, 208, 366, 206, 292); }
    else { g.moveTo(222, 298); g.quadraticCurveTo(256, 288, 290, 298); g.bezierCurveTo(296, 352, 216, 352, 222, 298); }
    g.closePath(); g.fillStyle = '#7a1f1a'; g.fill(); g.clip();
    g.fillStyle = '#f5838a'; g.beginPath(); g.ellipse(256, 356, 34, 24, 0, 0, TAU); g.fill(); g.restore();
  });
}
const FACES = once(() => {
  const set = (cheek, rest = 'open') => ({
    rest: facePicture(rest, 'smile', cheek), blink: facePicture('sleepy', 'smile', cheek),
    laugh: facePicture('open', 'laugh', cheek), joy: facePicture('joy', 'laugh', cheek), ah: facePicture('joy', 'ah', cheek),
  });
  return { sun: set('#ff6a3dcc'), earth: set('#ff8fa3cc'), moon: set('#e79aa8cc', 'sleepy') };
});

const quiet = (o) => { o.userData.castShadow = false; o.userData.receiveShadow = false; o.frustumCulled = false; return o; };
function light(color, order = 0) {
  const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: softRound(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })));
  s.renderOrder = order;
  return s;
}
const solid = (parts, material) => quiet(new THREE.Mesh(mergeParts(parts), material));
const ball = (r, x, y, z, color, turn = {}, shade = [0.88, 1.05], across = 14, down = 10) =>
  ({ geometry: new THREE.SphereGeometry(r, across, down), matrix: place(x, y, z, turn), color, shade });

/* ------------------------------------------------- the small child, home -- */

/** One unit tall; its place is the ground under its feet. */
function smallChild(material) {
  const SKIN = '#c98a58', DEEP = '#b57747', HAIR = '#2a1a14', DRESS = '#ffb52e', TRIM = '#e8433f', INK = '#2a1710';
  const group = new THREE.Group(), head = new THREE.Group();
  const low = [];
  for (const s of [-1, 1]) {
    low.push({ geometry: new THREE.CylinderGeometry(0.046, 0.046, 0.2, 8), matrix: place(s * 0.08, 0.15, 0), color: DEEP });
    low.push(ball(0.07, s * 0.08, 0.045, 0.03, TRIM, { sy: 0.65, sz: 1.4 }));
  }
  const dress = [[0.001, 0.21], [0.215, 0.21], [0.22, 0.25], [0.17, 0.4], [0.12, 0.52], [0.07, 0.585], [0.001, 0.6]].map(([r, h]) => new THREE.Vector2(r, h));
  low.push({ geometry: new THREE.LatheGeometry(dress, 18), color: DRESS, shade: [0.86, 1.05] });
  low.push({ geometry: new THREE.TorusGeometry(0.217, 0.018, 6, 20), matrix: place(0, 0.232, 0, { rx: Math.PI / 2 }), color: TRIM });
  group.add(solid(low, material));

  const R = 0.225, up = 0.2;
  head.position.y = 0.56;
  head.add(solid([
    ball(R, 0, up, 0, SKIN, {}, [0.94, 1.05], 20, 14),
    { geometry: new THREE.SphereGeometry(R * 1.05, 20, 9, 0, TAU, 0, Math.PI * 0.46), matrix: place(0, up, 0, { rx: -0.5 }), color: HAIR, shade: [1, 1.5] },
    ball(0.075, -0.08, up + R * 0.72, R * 0.56, HAIR, { sy: 0.6, sz: 0.7, rz: 0.35 }), ball(0.075, 0.07, up + R * 0.74, R * 0.56, HAIR, { sy: 0.6, sz: 0.7, rz: -0.3 }),
    ball(0.075, -R * 1.05, up + R * 0.5, -0.03, HAIR), ball(0.075, R * 1.05, up + R * 0.5, -0.03, HAIR),
    ball(0.032, -R * 0.86, up + R * 0.46, 0.01, TRIM), ball(0.032, R * 0.86, up + R * 0.46, 0.01, TRIM),
    ...[-1, 1].map((s) => ball(0.032, s * 0.14, up - 0.065, R * 0.8, '#e88f7c', { sz: 0.4 }, [1, 1])),
    { geometry: new THREE.TorusGeometry(0.06, 0.013, 5, 12, Math.PI), matrix: place(0, up - 0.06, R * 0.97, { rz: Math.PI }), color: '#7a1f1a' },
  ], material));
  const open = solid([-1, 1].map((s) => ball(0.034, s * 0.08, up + 0.012, R * 0.93, INK, { sy: 1.3, sz: 0.5 }, [1, 1])), material);
  const shut = solid([-1, 1].map((s) => ({ geometry: new THREE.TorusGeometry(0.035, 0.011, 5, 10, Math.PI), matrix: place(s * 0.08, up, R * 0.96), color: INK })), material);
  head.add(open, shut);
  group.add(head);
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group();
    arm.position.set(s * 0.125, 0.52, 0);
    arm.add(solid([{ geometry: new THREE.CapsuleGeometry(0.042, 0.17, 3, 8), matrix: place(0, -0.1, 0), color: DRESS }, ball(0.052, 0, -0.24, 0, SKIN)], material));
    group.add(arm);
    return arm;
  });
  return { group, head, open, shut, arms };
}

/** A small house, one unit tall, its door to us. Its window is its own piece, so it can be lit. */
function smallHouse(material) {
  const group = new THREE.Group();
  const roof = new THREE.CylinderGeometry(0.001, 0.62, 0.42, 4, 1);
  group.add(solid([
    { geometry: new THREE.BoxGeometry(0.76, 0.56, 0.6), matrix: place(0, 0.28, 0), color: '#fff0d8', shade: [0.88, 1.04] },
    { geometry: roof, matrix: place(0, 0.76, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4)), color: '#e8583a', shade: [0.86, 1.08] },
    { geometry: new THREE.BoxGeometry(0.2, 0.36, 0.04), matrix: place(-0.18, 0.18, 0.3), color: '#2a9d8f' },
    { geometry: new THREE.BoxGeometry(0.27, 0.27, 0.03), matrix: place(0.17, 0.32, 0.3), color: '#ffffff' },
  ], material));
  const pane = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false })));
  pane.position.set(0.17, 0.32, 0.325);
  const glow = light('#ffc24a', 3);
  glow.position.set(0.17, 0.32, 0.36);
  group.add(pane, glow);
  return { group, pane, glow };
}

/** A short arm and a round mitten at its end, reaching out along x from the ball's edge; its thumb towards the head. */
const reach = (color, side, long, material) => solid([
  { geometry: new THREE.CapsuleGeometry(0.055, long, 3, 10), matrix: place(long / 2, 0, 0, { rz: Math.PI / 2 }), color, shade: [0.84, 0.96] },
  ball(0.15, long + 0.1, 0, 0.02, color, { sz: 0.6, sx: 1.1 }), ball(0.062, long + 0.05, side * 0.14, 0.03, color, { sz: 0.7, sy: 1.35 }),
], material);

/* ---------------------------------------------------------------- words -- */

const FACE = 'TeenGoleDevanagari';
/** A word in solid letters, `tall` metres high, its middle at nought: gold fronts, deeper sides. */
function solidWord(font, text, tall) {
  const k = 1 / font.unitsPerEm, em = tall / 0.714, parts = [];
  let pen = 0, left = Infinity, right = -Infinity;
  for (const char of text) {
    if (char === ' ') { pen += 0.3; continue; }
    const glyph = font.glyphs[char], path = new THREE.ShapePath(), x = (v) => v * k + pen, y = (v) => -v * k;
    for (const c of glyph.commands) {
      if (c[0] === 'M') path.moveTo(x(c[1]), y(c[2]));
      else if (c[0] === 'L') path.lineTo(x(c[1]), y(c[2]));
      else if (c[0] === 'Q') path.quadraticCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]));
      else if (c[0] === 'C') path.bezierCurveTo(x(c[1]), y(c[2]), x(c[3]), y(c[4]), x(c[5]), y(c[6]));
    }
    const geometry = new THREE.ExtrudeGeometry(path.toShapes(false), { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 1, curveSegments: 6 });
    geometry.computeBoundingBox();
    left = Math.min(left, geometry.boundingBox.min.x); right = Math.max(right, geometry.boundingBox.max.x);
    parts.push({ geometry, color: '#ffffff' });
    pen += glyph.advance * k + 0.05;
  }
  const move = new THREE.Matrix4().makeScale(em, em, em).multiply(new THREE.Matrix4().makeTranslation(-(left + right) / 2, -0.357, 0));
  for (const part of parts) part.matrix = move;
  const letters = mergeParts(parts), way = letters.getAttribute('normal'), dye = letters.getAttribute('color');
  const front = new THREE.Color('#ffd23f'), side = new THREE.Color('#b8720e');
  for (let i = 0; i < way.count; i += 1) { const c = way.getZ(i) > 0.5 ? front : side; dye.setXYZ(i, c.r, c.g, c.b); }
  return quiet(new THREE.Mesh(letters, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false })));
}

/** Its Hindi on a white card, `tall` metres high. The browser's own writing joins every matra. */
function hindiCard(text, tall) {
  const dots = 128, size = Math.round(dots * 0.6), font = `${size}px "${FACE}", "Noto Sans Devanagari", sans-serif`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const wide = Math.ceil(probe.measureText(text).width + dots * 0.7);
  const map = paint(wide, dots, (g) => {
    const box = (inset, r, color) => { g.fillStyle = color; g.beginPath(); g.roundRect(inset, inset, wide - 2 * inset, dots - 2 * inset, r); g.fill(); };
    box(0, 32, '#ffc83a'); box(8, 25, '#fffdf6');
    g.font = font; g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#1b2550'; g.lineWidth = 2; g.lineJoin = 'round';
    g.strokeText(text, wide / 2, dots * 0.7); g.fillText(text, wide / 2, dots * 0.7);
  });
  return quiet(new THREE.Mesh(new THREE.PlaneGeometry((tall * wide) / dots, tall), new THREE.MeshBasicMaterial({ map, alphaTest: 0.5, toneMapped: false, fog: false })));
}

/* ----------------------------------------------------------------- play -- */

function showing(el) {
  for (let o = el.object3D; o; o = o.parent) if (!o.visible) return false;
  return true;
}
/** Where a place on the Earth is on its ball, before it is turned: the same sum as the picture's. */
function outward({ lon, lat }) {
  const phi = (0.5 + lon / 360) * TAU, theta = (90 - lat) * DEG;
  return new THREE.Vector3(-Math.cos(phi) * Math.sin(theta), Math.cos(theta), Math.sin(phi) * Math.sin(theta));
}

AFRAME.registerComponent('teengole', {
  schema: {
    /** When each step's words are spoken, by language: { en: [{ sun: 2.9, … }, …], hi: … }. */
    cues: { type: 'string', default: '{}' },
    /** Each step's names: [[{ word, hindi, at: [x, y], cue }], …]; `at` is where its middle is seen, in pixels. */
    names: { type: 'string', default: '[]' },
    /** How tall the letters and the cards are, in pixels as they are seen. */
    tall: { type: 'number', default: 38 },
    card: { type: 'number', default: 44 },
  },

  init() {
    this.cues = JSON.parse(this.data.cues);
    this.names = JSON.parse(this.data.names);
    const root = new THREE.Group();
    this.root = root;
    this.el.setObject3D('mesh', root);
    this.lit = { home: { value: 1 }, hand: { value: 1 } };
    const home = toy(this.lit.home), hand = toy(this.lit.hand);

    this.makeStars(root);

    const sphere = new THREE.SphereGeometry(1, 64, 44);
    const body = (material) => {
      const group = new THREE.Group(), mesh = quiet(new THREE.Mesh(sphere, material));
      group.add(mesh); root.add(group);
      return { group, mesh, u: material.uniforms };
    };
    const map = new THREE.TextureLoader().load('assets/planets/earth.webp');
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    this.sun = body(ballMaterial({ uTime: { value: 0 }, uOn: { value: 1 } }, SUN_FRAGMENT));
    this.earth = body(ballMaterial({ uMap: { value: map }, uPower: { value: 1 }, uAll: { value: 1 }, uWarm: { value: 0 } }, EARTH_FRAGMENT));
    this.moon = body(ballMaterial({ uPower: { value: 1 }, uAll: { value: 0 }, uGone: { value: 0 }, uCrater: { value: CRATERS } }, MOON_FRAGMENT));

    // The Sun's flames and glow.
    this.flames = quiet(new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uFlame: { value: 0.2 }, uOn: { value: 1 } },
      vertexShader: CARD_VERTEX, fragmentShader: FLAME_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
    })));
    this.flames.position.z = -0.12;
    this.flames.renderOrder = 2;
    this.sun.group.add(this.flames);
    this.glow = light('#ff9d2e', -3);
    this.moonGlow = light('#aebcff', -3);
    this.rose = light('#ff5a4a', -4);
    this.beam = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { uGo: { value: 0 }, uTime: { value: 0 }, uFrom: { value: 0.5 }, uTo: { value: 1 }, uStrong: { value: 1 }, uColor: { value: new THREE.Color() } },
      vertexShader: CARD_VERTEX, fragmentShader: BEAM_FRAGMENT, transparent: true, depthWrite: false, toneMapped: false,
    })));
    this.beam.renderOrder = -2;
    root.add(this.glow, this.moonGlow, this.rose, this.beam);

    // On the Earth: small round clouds that turn with it, India's warm glow, the house and the child.
    this.clouds = [[20, -14], [-28, -38], [62, -20], [118, 2], [168, 24], [-140, -8], [-95, 40], [-30, 30], [128, -44], [30, 56]].map(([lon, lat], i) => {
      const lit = { value: 1 };
      const cloud = solid([ball(0.075, -0.085, 0, 0, '#ffffff', { sz: 0.42 }), ball(0.105, 0, 0.022, 0, '#ffffff', { sz: 0.42 }), ball(0.078, 0.095, 0.002, 0, '#ffffff', { sz: 0.42 })], toy(lit));
      cloud.userData.out = outward({ lon, lat }); cloud.userData.lit = lit; cloud.userData.size = 0.78 + (i % 3) * 0.14;
      this.earth.group.add(cloud);
      return cloud;
    });
    this.india = outward(INDIA);
    this.mark = quiet(new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshBasicMaterial({ map: softRound(), color: '#ff7a10', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })));
    this.mark.renderOrder = 1;
    this.child = smallChild(home);
    this.house = smallHouse(home);
    this.home = outward(HOME); this.sea = outward(SEA); this.hill = outward(HILL);
    this.earth.group.add(this.mark, this.child.group, this.house.group);

    this.hands = [[this.sun, '#ffa51f', 0.4], [this.moon, '#c9ccd9', 0.24], [this.earth, '#2f9df0', 0.24]].map(([who, color, long]) => [-1, 1].map((side) => {
      const h = reach(color, side, long, hand); who.group.add(h); h.userData.who = who; return h;
    }));

    this.nameplates = [];
    this.write();
  },

  /** A few tiny still stars on the page, and those that twinkle over the Earth's night side. */
  makeStars(root) {
    const parts = [], at = new THREE.Vector3();
    let seed = 7;
    const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let i = 0; i < 90; i += 1) {
      const round = chance() * TAU, up = (chance() * 1.35 - 0.45);
      at.set(Math.sin(round) * Math.cos(up), Math.sin(up), -Math.cos(round) * Math.cos(up)).multiplyScalar(36);
      const px = 640 + (FOCAL * at.x) / -at.z, py = 360 - (FOCAL * at.y) / -at.z;
      // None where a name will stand: a star beside a letter reads as a full stop.
      if (at.z < 0 && ((px > 720 && px < 1100 && py > 180 && py < 450) || (px > 190 && px < 1010 && py > 395 && py < 545))) continue;
      const matrix = new THREE.Matrix4().lookAt(new THREE.Vector3(), at, new THREE.Vector3(0, 1, 0));
      matrix.setPosition(at.x, at.y + EYE, at.z);
      parts.push({ geometry: new THREE.CircleGeometry(0.075 + chance() * 0.085, 8), matrix, color: chance() > 0.3 ? '#8fa0e6' : '#cdbf96' });
    }
    this.stars = quiet(new THREE.Mesh(mergeParts(parts), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false, depthWrite: false })));
    this.stars.renderOrder = -8;
    root.add(this.stars);
    this.twinkles = [[776, 142, 30], [836, 190, 40], [850, 268, 26], [712, 118, 22], [812, 448, 34], [745, 482, 24], [908, 236, 22],
      [790, 120, 30, true], [872, 72, 24, true], [968, 108, 36, true], [1010, 205, 24, true], [905, 176, 26, true], [815, 226, 34, true]].map(([x, y, size, late]) => {
      const s = quiet(new THREE.Sprite(new THREE.SpriteMaterial({ map: glint(), color: '#fff3b8', transparent: true, depthWrite: false, toneMapped: false, fog: false })));
      spot(x, y, 5.6, s.position);
      s.userData.size = metres(size, 5.6); s.userData.late = late;
      root.add(s);
      return s;
    });
  },

  async write() {
    const face = new FontFace(FACE, 'url(lib/fonts/NotoSansDevanagari-Regular.ttf)');
    const [font] = await Promise.all([loadOutlines(), face.load().then((f) => document.fonts.add(f)).catch((error) => console.error('[teengole] no Devanagari face', error))]);
    if (!this.root) return;
    const made = new Map();
    this.names.forEach((list, i) => list.forEach((name) => {
      const key = `${name.word} ${name.at}`;
      if (!made.has(key)) {
        const group = new THREE.Group(), word = solidWord(font, name.word, metres(this.data.tall)), card = hindiCard(name.hindi, metres(this.data.card));
        spot(...name.at, AWAY, group.position);
        card.position.y = -metres(this.data.tall / 2 + 12 + this.data.card / 2);
        group.add(word, card);
        group.visible = false;
        this.root.add(group);
        made.set(key, { group, word, card, cues: {} });
        this.nameplates.push(made.get(key));
      }
      made.get(key).cues[i + 1] = name.cue;
    }));
  },

  /** The language that is being spoken, by the clip that is playing. */
  spoken() {
    const voice = document.querySelector('#voice');
    const lang = /audio\/([a-z]+)\//.exec(String(voice?.currentSrc || voice?.src || ''))?.[1] ?? document.body.dataset.lang;
    return this.cues[lang] ? lang : 'en';
  },

  /** Every channel's value at second `t` of a step: from where the step before it ended. */
  state(step, t, lang) {
    this.starts ??= {};
    if (!this.starts[lang]) {
      const from = [{ ...START }];
      this.tweens ??= {};
      this.tweens[lang] = SCORE.map((score, i) => {
        const list = score(this.cues[lang][i]).map(([channel, to, at, long, ease = 'soft']) => ({ channel, to, at: Math.max(0, at), long: Math.max(0.01, long), ease: EASE[ease] })).sort((a, b) => a.at - b.at);
        const end = { ...from[i] };
        for (const tween of list) end[tween.channel] = tween.to;
        from.push(end);
        return list;
      });
      this.starts[lang] = from;
    }
    const now = { ...this.starts[lang][step - 1] };
    for (const { channel, to, at, long, ease } of this.tweens[lang][step - 1]) if (t > at) now[channel] = mix(now[channel], to, ease((t - at) / long));
    return now;
  },

  tick() {
    if (!this.root || !showing(this.el)) return;
    const step = Math.min(SCORE.length, Math.max(1, stepNumber())), t = stepSeconds(), lang = this.spoken();
    const c = this.cues[lang][step - 1], v = this.state(step, t, lang);
    const cheer = step === 14 ? smooth((t - c.done - 1.1) / 0.4) : 0;

    /* Where the three are. */
    const set = (who, px, py, size, d = AWAY, hop = 0, sway = 0) => {
      who.group.visible = size > 0.5;
      spot(px, py - hop, d, who.group.position);
      who.sway = sway;
      this.fit(who, metres(size / 2, d));
    };
    const bob = (seed) => 3 * Math.sin(t * 1.3 + seed);
    const jump = (i) => (cheer === 0 ? 0 : cheer * 26 * Math.abs(Math.sin((t - c.done) * 3.4 - i * 0.55)));
    set(this.sun, v.sx, v.sy, v.sd, AWAY, bob(0) + jump(0), 0.03 * Math.sin(t * 1.1));
    set(this.earth, v.ex, v.ey, v.ed, AWAY, (step > 3 && step < 9 ? 0 : bob(2)) + jump(2));
    // The Moon: at a place of its own, or on its round.
    const oa = v.oa * DEG, back = Math.sin(oa) * metres(ORBIT.wide);
    const own = spot(v.mx, v.my, v.mz), round = spot(ORBIT.x + ORBIT.wide * Math.cos(oa), ORBIT.y);
    round.z -= back * ORBIT.deep; round.y += back * ORBIT.deep * ORBIT.drop * 0.72;
    set(this.moon, v.mx, v.my, v.md, v.mz, v.orb > 0.01 ? 0 : bob(1) + jump(1), 0.03 * Math.sin(t * 0.9 + 1));
    if (v.orb > 0.001) {
      this.moon.group.position.lerpVectors(own, round, v.orb);
      // It looks the same size all the way round, before the Earth and behind it.
      this.moon.sway = 0;
      this.fit(this.moon, mix(metres(v.md / 2, v.mz), metres(ORBIT.size / 2, -this.moon.group.position.z), v.orb));
      this.moon.group.visible = v.md > 0.5 || v.orb > 0.99;
    }
    if (v.gone > 0.99 && v.mp > 174) this.moon.group.visible = false;

    /* The Sun. */
    const flicker = 1 + 0.05 * Math.sin(t * 5.3) + 0.03 * Math.sin(t * 8.1);
    this.sun.u.uTime.value = this.flames.material.uniforms.uTime.value = t + 20;
    this.sun.u.uOn.value = this.flames.material.uniforms.uOn.value = v.on;
    this.flames.material.uniforms.uFlame.value = v.flame * flicker;
    this.shine(this.glow, this.sun, 5.2, v.glow * 0.62 * flicker);
    this.sun.u.uFaceMap.value = this.expression('sun', step, t, c, cheer, v);

    /* The Earth and what is on it. */
    const sunward = WAY.copy(LEFT).lerp(AHEAD, v.ahead).normalize();
    const e = this.earth.u, rot = ROT.setFromEuler(TILT);
    TURN.setFromAxisAngle(UP, (Math.atan2(this.india.z, this.india.x) / DEG - v.turn) * DEG);
    rot.multiply(TURN);
    this.earth.mesh.quaternion.copy(rot);
    e.uRot.value.setFromMatrix4(M4.makeRotationFromQuaternion(rot));
    e.uSun.value.copy(sunward);
    e.uPower.value = v.power; e.uAll.value = v.all; e.uWarm.value = v.warm; e.uFace.value = v.eface;
    e.uFaceMap.value = this.expression('earth', step, t, c, cheer, v);
    const day = (n) => mix(smooth((n.dot(sunward) + 0.12) / 0.34) * v.power, 1, v.all);
    for (const cloud of this.clouds) {
      const n = P.copy(cloud.userData.out).applyQuaternion(rot);
      cloud.position.copy(n).multiplyScalar(0.985);
      cloud.quaternion.setFromUnitVectors(FRONT, n);
      // While the Earth has its face, only the clouds on top are there: one at its side looks like an ear.
      cloud.scale.setScalar(Math.max(0.001, cloud.userData.size * (1 - v.eface * smooth((0.72 - n.y) / 0.14))));
      cloud.userData.lit.value = day(n);
    }
    const spotOn = P.copy(this.india).applyQuaternion(rot);
    const beat = 0.5 + 0.5 * Math.sin(t * 4.2);
    this.mark.visible = v.mark > 0.01 && spotOn.z > 0;
    this.mark.position.copy(spotOn).multiplyScalar(1.03);
    this.mark.quaternion.setFromUnitVectors(FRONT, spotOn);
    this.mark.scale.setScalar(0.27 + 0.06 * v.mark * beat);
    this.mark.material.opacity = v.mark * (0.5 + 0.2 * beat) * clamp01(spotOn.z * 3);
    this.homeOnEarth(step, t, c, v, rot, day);

    /* The Moon. */
    const mp = v.mp * DEG;
    this.moon.u.uSun.value.set(-Math.sin(mp), 0.0, Math.cos(mp)).normalize();
    this.moon.u.uPower.value = v.mpower; this.moon.u.uAll.value = v.mall; this.moon.u.uGone.value = v.gone; this.moon.mesh.material.transparent = v.gone > 0; this.moon.u.uFace.value = v.mface;
    this.moon.u.uFaceMap.value = this.expression('moon', step, t, c, cheer, v);
    const bright = mix(v.mpower * (0.5 + 0.5 * Math.cos(mp)), 1, v.mall);
    this.shine(this.moonGlow, this.moon, 3.6, 0.42 * bright * (v.orb > 0.5 ? 0.3 : 1) * (1 - 0.9 * v.gone));

    /* The Sun's light and its heat, on their way. */
    const to = step === 10 ? this.moon : this.earth, b = this.beam.material.uniforms;
    this.beam.visible = v.beam > 0.01;
    if (this.beam.visible) {
      const from = A.copy(this.sun.group.position), end = B.copy(to.group.position);
      const long = from.distanceTo(end), high = Math.max(to.r, this.sun.r) * 2.7;
      this.beam.position.lerpVectors(from, end, 0.5); this.beam.position.z -= 0.15;
      this.beam.rotation.z = Math.atan2(end.y - from.y, end.x - from.x);
      this.beam.scale.set(long, high, 1);
      b.uFrom.value = (this.sun.r * 2) / high; b.uTo.value = (to.r * 2.6) / high;
      b.uGo.value = clamp01(v.beam); b.uTime.value = t; b.uStrong.value = 0.95;
      b.uColor.value.copy(LIGHT).lerp(HEAT, v.heat * 0.8);
    }
    this.rose.visible = v.heat > 0.01;
    this.shine(this.rose, this.earth, 4.6, v.heat * (0.55 + 0.08 * Math.sin(t * 2.4)));

    /* Hands: a wave as each is named, and all of them at the end. */
    const waves = step === 1 ? [c.sun, c.moon, c.earth].map((at) => pop(t, at + 0.45)) : [1, 1, 1];
    this.hands.forEach((pair, i) => pair.forEach((h, k) => {
      const side = k ? 1 : -1, up = k ? 1 : cheer, k1 = v.hands * waves[i];
      h.visible = k1 > 0.01;
      const lift = mix(-0.35, 0.42, up);
      h.position.set(side * 0.9 * Math.cos(lift), 0.9 * Math.sin(lift), 0.3);
      h.rotation.z = (side > 0 ? 0 : Math.PI) + side * (lift + up * (0.25 + 0.3 * Math.sin(t * 7 + i)));
      // The hand on the outer side is nearer to the screen, which would draw it bigger than its fellow.
      const nearer = A.set(side * 1.3, 0, 0.3).applyMatrix4(h.userData.who.group.matrix).z / h.userData.who.group.position.z;
      h.scale.setScalar(Math.max(0.001, k1 * nearer));
    }));

    /* Stars over the night side; and, on the night of the new moon, where the Moon was. */
    const night = step === 8 ? smooth((t - c.night + 0.2) / 0.7) : step === 9 ? 1 - smooth(t / 0.3) : 0;
    const empty = step === 13 ? smooth((t - c.none) / 0.8) : step === 14 ? 1 - smooth(t / 0.3) : 0;
    this.twinkles.forEach((s, i) => {
      const k = s.userData.late ? empty : night;
      s.visible = k > 0.01;
      s.scale.setScalar(s.userData.size * k * (0.72 + 0.34 * Math.sin(t * 2.6 + i * 1.9)));
    });

    /* Names: each pops up as it is said, and stays while the next step says the same one. */
    for (const { group, word, card, cues } of this.nameplates) {
      const cue = cues[step], kept = cues[step - 1] !== undefined;
      const k = cue === undefined ? (kept ? 1 - smooth(t / 0.22) : 0) : kept ? 1 : pop(t, c[cue] ?? cue, 0.4);
      group.visible = k > 0.01;
      word.scale.setScalar(Math.max(0.001, k));
      card.scale.setScalar(Math.max(0.001, cue === undefined || kept ? k : pop(t, (c[cue] ?? cue) + 0.18, 0.4)));
    }

    this.stars.visible = !this.el.sceneEl.getAttribute('sky-environment')?.blackout;
  },

  /**
   * A ball `r` metres round, its front turned to the child's eyes. A flat
   * screen stretches what is off its middle, away from the middle; so a ball
   * is drawn a little thinner that way, the more the further off it is.
   */
  fit(who, r) {
    const at = who.group.position, across = Math.hypot(at.x, at.y - EYE), way = Math.atan2(at.y - EYE, at.x);
    who.r = Math.max(0.0001, r);
    M4.lookAt(A.set(0, EYE, 0), at, UP);
    who.group.matrixAutoUpdate = false;
    who.group.matrix.makeTranslation(at.x, at.y, at.z).multiply(M4)
      .multiply(M4.makeRotationZ(way)).multiply(M4.makeScale(who.r * Math.cos(Math.atan2(across, -at.z)) ** 0.85, who.r, who.r)).multiply(M4.makeRotationZ(-way + who.sway));
    who.group.matrixWorldNeedsUpdate = true;
  },

  shine(glow, who, size, strength) {
    glow.visible = who.group.visible && strength > 0.01;
    glow.position.copy(who.group.position); glow.position.z -= who.r * 0.4;
    glow.scale.setScalar(who.r * size);
    glow.material.opacity = Math.min(1, strength);
  },

  /** Which face a ball wears now. */
  expression(who, step, t, c, cheer, v) {
    const set = FACES()[who];
    const seed = { sun: 0.4, earth: 1.7, moon: 2.6 }[who];
    if (cheer > 0.3) return who === 'moon' ? set.joy : Math.sin(t * 2.2 + seed) > 0.55 ? set.joy : set.laugh;
    if (step === 1 && t > c[who] && t < c[who] + 2.2) return who === 'moon' ? set.joy : set.laugh;
    if (who === 'sun') {
      if (v.on < 0.5) return set.blink;
      if ((step === 2 && t > c.fire - 0.2) || (step === 3 && t > c.light && t < c.heat + 3) || (step === 10 && t > c.light) || (step === 14 && t > c.light && t < c.light + 1.6)) return set.laugh;
    }
    if (who === 'earth') {
      if (step === 3) return t > c.heat ? set.ah : t > c.light + 0.4 ? set.laugh : set.blink;
      if (step === 4 && t > c.live) return set.laugh;
      if (step === 14 && t > c.spin && t < Math.min(c.spin + 2, c.goes)) return set.laugh;
    }
    if (who === 'moon') {
      if (step === 9 && t > 0.8 && t < c.goes) return set.joy;
      if ((step === 10 && t > c.shine) || (step === 11 && t > c.see + 0.3 && t < c.see + 4) || (step === 14 && t > c.goes && t < c.done)) return set.joy;
      return set.rest;
    }
    return (t + seed) % 3.4 > 3.25 ? set.blink : set.rest;
  },

  /** The child and the house: on India, or (steps 11 to 13) the child on the night side, looking at the Moon. */
  homeOnEarth(step, t, c, v, rot, day) {
    const { group, head, open, shut, arms } = this.child, h = this.house;
    // They stand up as we see it, leaning out where the Earth curves away: seen from above they would be all hat.
    const stand = (thing, out, tall, beside = 0) => {
      A.set(out.x * 0.55, 0.7 + Math.max(0, out.y) * 0.7, 0).normalize();
      thing.position.set(out.x + A.y * beside, out.y - A.x * beside, out.z).normalize().multiplyScalar(0.985);
      thing.rotation.set(0, 0, -Math.atan2(A.x, A.y));
      thing.scale.setScalar(Math.max(0.001, tall));
      thing.visible = tall > 0.01;
    };
    const watching = v.watch > 0.01, at = watching ? WATCH : P.copy(this.home).lerp(this.hill, v.hill).lerp(this.sea, v.sea).normalize().applyQuaternion(rot);
    stand(group, at, watching ? 0.92 * v.watch : 0.36 * v.big * v.child, watching ? 0 : -v.side * 0.18 * v.big * v.house);
    // Low on the front the ball swells out above her feet: a step towards us keeps her whole.
    if (!watching) group.position.z += 0.17 * v.sea;
    this.lit.home.value = watching ? 0.62 : Math.max(0.14, day(at));
    let wave = 0, up = 0, turn = 0, tip = 0, wide = 0, point = 0, asleep = false;
    if (step === 4) wave = smooth((t - c.live - 0.5) / 0.3);
    if (step === 5) { point = smooth((t - c.india) / 0.4); turn = 0.45 * point; }
    if (step === 6) wave = during(t, c.spin, 8.6);
    if (step === 7) { wave = smooth((t - c.faces - 0.6) / 0.3); up = during(t, c.day - 0.1, c.day + 2.4); }
    if (step === 8) asleep = t > c.night + 0.3;
    if (step === 11) { turn = 0.75; tip = -0.08; wave = during(t, c.see, 8.4); }
    if (step === 12) { turn = 0.75; tip = -0.08; up = during(t, c.half, 6, 0.4) * 0.7; }
    if (step === 13) { turn = 0.75 - 1.5 * during(t, c.none + 0.5, c.none + 3, 0.9) - 0.6 * smooth((t - c.none - 4) / 0.8); tip = -0.12; wide = smooth((t - c.none) / 0.5); }
    head.rotation.set(tip, turn, asleep ? 0.22 : 0.05 * Math.sin(t * 1.7));
    const blink = asleep || (t + 0.9) % 2.9 > 2.78;
    open.visible = !blink; shut.visible = blink;
    arms[1].rotation.z = 0.28 + Math.max(wave * (2.35 + 0.35 * Math.sin(t * 9)), up * 2.6, wide * 1.15, point * (1.45 + 0.1 * Math.sin(t * 4)));
    arms[0].rotation.z = -0.28 - Math.max(up * 2.6, wide * 1.15, step === 5 ? smooth((t - c.ours) / 0.3) * (2.35 + 0.35 * Math.sin(t * 9)) : 0);

    P.copy(this.home).lerp(this.hill, v.hill).normalize().applyQuaternion(rot);
    stand(h.group, P, 0.31 * v.big * v.house * (watching ? 0 : 1), v.side * 0.17 * v.big);
    h.pane.material.color.copy(PANE).multiplyScalar(mix(0.3, 1, this.lit.home.value)).lerp(LAMP, v.window);
    h.glow.material.opacity = v.window * 0.55;
    h.glow.visible = v.window > 0.01;
    h.glow.scale.setScalar(1.15);
  },

  remove() {
    this.el.removeObject3D('mesh');
    this.root = null;
  },
});

const UP = new THREE.Vector3(0, 1, 0), FRONT = new THREE.Vector3(0, 0, 1);
const A = new THREE.Vector3(), B = new THREE.Vector3(), P = new THREE.Vector3();
const ROT = new THREE.Quaternion(), TURN = new THREE.Quaternion(), M4 = new THREE.Matrix4();
const WAY = new THREE.Vector3();
const TILT = new THREE.Euler(PITCH * DEG, 0, LEAN * DEG, 'XYZ');
/** Where the child stands on the small Earth: up on its night side. */
const WATCH = new THREE.Vector3(Math.cos(52 * DEG), Math.sin(52 * DEG), 0.12).normalize();
const LIGHT = new THREE.Color('#ffd152'), HEAT = new THREE.Color('#ff7048'), PANE = new THREE.Color('#8fd0f5'), LAMP = new THREE.Color('#ffe08a');
