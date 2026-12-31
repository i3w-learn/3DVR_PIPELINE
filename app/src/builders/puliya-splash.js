/**
 * The great splash of "The Greedy Dog" (puliya.js), and what comes with the second half of the story: the round crown of
 * water that jumps up where the bone falls in, the column in its middle, round drops on their arcs, foam, bubbles, the sand
 * that puffs up when the bone lands on the bed; his own small bowl with a roti; and how the evening comes.
 *
 * All of it is a sum of the seconds since it began. Registers nothing.
 */
import { LEVEL } from './puliya-water.js';
import { onSheet, sheetStuff } from './puliya-place.js';
import { TAU, U, clamp01, mix, quiet, shape, smooth, solid, some } from './puliya-stuff.js';

/** The crown of water at angle `a`, `v` 0 at its foot to 1 at its rim, `t` seconds old: it rises, opens, stands for a moment with round lobes, and sinks back. */
const CROWN = `
float lobe(float a) { return pow(0.5 + 0.5 * cos((a + 0.10 * sin(a * 3.0 + 1.0) + 0.05 * sin(a * 7.0 + 2.3)) * 15.0), 1.25); }
float uneven(float a) { return 0.88 + 0.15 * sin(a * 2.0 + 0.6) + 0.08 * sin(a * 5.0 + 1.9); }
vec3 crown(float a, float v, float t) {
  float rise = 1.0 - pow(1.0 - clamp(t / 0.28, 0.0, 1.0), 2.2), fall = smoothstep(0.34, 1.0, t), grown = smoothstep(0.05, 0.36, t), l = lobe(a), high = 0.235 * rise * (1.0 - fall) * uneven(a) * (1.0 + grown * (0.30 * l - 0.16));
  float r = 0.045 + 0.145 * (1.0 - exp(-t * 4.8)) + 0.05 * fall + v * v * (0.015 + 0.085 * grown) * (0.92 + 0.14 * l); return vec3(cos(a) * r, high * v, sin(a) * r); }`;
/** What water in the air looks like: clear in the middle, bright where it turns away, the low sun on it. */
const CLEAR = `uniform vec3 sunTo;
vec4 clearWater(vec3 n, vec3 see, float lip, float foam) { if (dot(n, see) < 0.0) n = -n; float turned = pow(1.0 - clamp(dot(n, see), 0.0, 1.0), 1.9), up = 0.5 + 0.5 * n.y; vec3 c = mix(vec3(0.20, 0.50, 0.55), vec3(0.62, 0.86, 0.92), up * 0.55); c = mix(c, vec3(0.94, 0.985, 1.0), clamp(turned * 0.85 + lip + foam, 0.0, 1.0));
  vec3 h = normalize(sunTo + see); float g = pow(max(0.0, dot(n, h)), 48.0) + 0.5 * pow(max(0.0, dot(n, normalize(vec3(0.5, 0.35, 0.8) + see))), 90.0); c += vec3(1.0, 0.93, 0.78) * g * 1.5; return vec4(c, clamp(0.17 + 0.62 * turned + 0.7 * lip + 0.75 * foam + g, 0.0, 0.97)); }`;
/** How hard the drops are pulled down again: a little softer than life, so that a child can follow them. */
const FALLS = 3.1, DROPS = 128, NEARER = 0.72 /* towards the child and away they fly less far than to the sides */;
/** Where drop `i` is at second `t` of the splash, or null: [across, up, ahead]. The shader does the same sum. */
const seedOf = (i) => [some(i, 71), some(i, 72), some(i, 73), some(i, 74), some(i, 75)];
function dropAt(i, t) { const [q0, q1, q2, q3] = seedOf(i), t0 = 0.05 + 0.30 * q0, s = t - t0; if (s < 0) return null; const a = q1 * TAU, out = 0.09 + 0.13 * (1 - Math.exp(-t0 * 4.8)) + 0.05, h0 = 0.19 * (1 - (1 - Math.min(1, t0 / 0.28)) ** 2.2), v = 0.08 + 0.44 * q2, up = 0.42 + 0.74 * q3 ** 1.2, y = h0 + up * s - (FALLS / 2) * s * s; return y < 0 ? null : [Math.cos(a) * (out + v * s), y, Math.sin(a) * (out + v * s) * NEARER]; }
/** When it is back on the water, and where. */
function landing(i) { const [q0, q1, q2, q3] = seedOf(i), t0 = 0.05 + 0.30 * q0, h0 = 0.19 * (1 - (1 - Math.min(1, t0 / 0.28)) ** 2.2), up = 0.42 + 0.74 * q3 ** 1.2, s = (up + Math.sqrt(up * up + 2 * FALLS * h0)) / FALLS, r = 0.09 + 0.13 * (1 - Math.exp(-t0 * 4.8)) + 0.05 + (0.08 + 0.44 * q2) * s; return [t0 + s, Math.cos(q1 * TAU) * r, Math.sin(q1 * TAU) * r * NEARER]; }

/** The great splash: a round crown with a soft, rolled rim, a column with a ball of water on its top a moment later, and many single round drops of every size. */
export class Splash {
  constructor(set) {
    // One net for three things: [round, up, which]: 0 the wall of the crown, 1 its rim (a tube laid along it), 2 the column.
    const A = [], I = []; for (const [n, m, which] of [[120, 7, 0], [120, 6, 1], [18, 18, 2]]) { const at = A.length / 3; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { A.push(i / n, which === 2 ? 1 - (1 - j / m) ** 1.6 : j / m, which); if (i < n && j < m) { const q = at + i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } }
    this.age = { value: -1 }; const plain = { transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false, uniforms: { age: this.age, sunTo: U.sunTo } }, stuff = new THREE.ShaderMaterial({ ...plain,
      vertexShader: `attribute vec3 position3; uniform float age; varying vec3 vN; varying vec3 vSee; varying vec3 vMore; ${CROWN}
void main() { float a = position3.x * 6.2831853, v = position3.y, t = max(age, 0.0); vec3 p, n; float lip = 0.0, foam = 0.0, gone = 0.0;
  if (position3.z < 0.5) { p = crown(a, v, t); vec3 along = crown(a + 0.012, v, t) - crown(a - 0.012, v, t), up = crown(a, min(1.0, v + 0.05), t) - crown(a, max(0.0, v - 0.05), t); n = normalize(cross(up, along) + vec3(0.0, 0.00001, 0.0)); lip = 0.16 * smoothstep(0.6, 1.0, v) + 0.10 * (lobe(a) - 0.3) * v; foam = 0.5 * smoothstep(0.24, 0.0, v); gone = smoothstep(0.5, 0.98, t); }
  else if (position3.z < 1.5) { vec3 c = crown(a, 1.0, t), along = normalize(crown(a + 0.012, 1.0, t) - crown(a - 0.012, 1.0, t)), up = normalize(c - crown(a, 0.9, t) + vec3(0.0, 0.0001, 0.0)), side = normalize(cross(up, along)); up = cross(along, side); float q = v * 6.2831853, fat = (0.0062 + 0.0105 * lobe(a) * smoothstep(0.08, 0.3, t)) * smoothstep(0.0, 0.07, t) * (1.0 - 0.75 * smoothstep(0.6, 1.0, t)); n = side * cos(q) + up * sin(q); p = c + n * fat; lip = 0.12; gone = smoothstep(0.66, 1.0, t); }
  else { float s = clamp((t - 0.32) / 0.86, 0.0, 1.0), high = 0.40 * sin(3.14159 * pow(s, 0.82)), ball = sqrt(max(0.0, 1.0 - pow((v - 0.925) / 0.075, 2.0))), stem = 0.024 - 0.012 * smoothstep(0.0, 0.8, v) + 0.055 * pow(1.0 - v, 5.0), w = mix(stem, 0.0285 * ball, smoothstep(0.83, 0.88, v)) * smoothstep(0.0, 0.1, s) * smoothstep(1.0, 0.86, s); p = vec3(cos(a) * w + 0.010 * v * sin(t * 6.0), high * v, sin(a) * w); n = normalize(vec3(cos(a), v > 0.86 ? (v - 0.925) / 0.055 : 0.12, sin(a))); foam = 0.4 * smoothstep(0.2, 0.0, v); lip = 0.05; gone = max(smoothstep(0.92, 1.0, s), step(s, 0.001)); }
  vec4 w = modelMatrix * vec4(p, 1.0); vSee = cameraPosition - w.xyz; vN = normalize(mat3(modelMatrix) * n); vMore = vec3(lip, foam, gone); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vN; varying vec3 vSee; varying vec3 vMore; ${CLEAR}\nvoid main() { vec4 c = clearWater(normalize(vN), normalize(vSee), vMore.x, vMore.y); c.a *= 1.0 - vMore.z; if (c.a < 0.01) discard; gl_FragColor = c;\n#include <colorspace_fragment>\n}` });
    this.mesh = quiet(new THREE.Mesh(shape(new Array(A.length).fill(0), new Array(A.length).fill(0), I, { position3: [A, 3] }), stuff));
    // Each drop is a small card that always faces the eye and is painted as a ball of water: the bright sky below, the dark above, as a drop turns the picture round.
    const C = [], S1 = [], J = []; for (let i = 0; i < DROPS; i += 1) { const q = seedOf(i), at = i * 4, r = 0.0052 + 0.0205 * q[4] ** 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { C.push(x, y, r); S1.push(...q.slice(0, 4)); } J.push(at, at + 1, at + 2, at, at + 2, at + 3); }
    const rain = new THREE.ShaderMaterial({ ...plain, uniforms: { age: this.age }, vertexShader: `attribute vec3 position3; attribute vec4 seed; uniform float age; varying vec2 vC;
void main() { float t0 = 0.05 + 0.30 * seed.x, s = age - t0, a = seed.y * 6.2831853, o = 0.09 + 0.13 * (1.0 - exp(-t0 * 4.8)) + 0.05 + (0.08 + 0.44 * seed.z) * max(s, 0.0), y = 0.19 * (1.0 - pow(1.0 - min(1.0, t0 / 0.28), 2.2)) + (0.42 + 0.74 * pow(seed.w, 1.2)) * s - ${(FALLS / 2).toFixed(3)} * s * s, r = position3.z * smoothstep(0.0, 0.05, s) * smoothstep(-0.012, 0.004, y) * step(0.0, age); vC = position3.xy; vec4 e = modelViewMatrix * vec4(cos(a) * o, y, sin(a) * o * ${NEARER.toFixed(2)}, 1.0); e.xy += position3.xy * r * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * e; }`,
      fragmentShader: `varying vec2 vC;\nvoid main() { float q = dot(vC, vC); if (q > 1.0) discard; float z = sqrt(1.0 - q), edge = pow(1.0 - z, 1.5); vec3 c = mix(vec3(0.90, 0.97, 1.0), vec3(0.27, 0.56, 0.62), smoothstep(-0.75, 0.65, vC.y)); c = mix(c, vec3(0.93, 0.98, 1.0), 0.75 * edge); float g = smoothstep(0.30, 0.12, length(vC - vec2(-0.36, 0.40))) + 0.5 * smoothstep(0.24, 0.05, length(vC - vec2(0.36, -0.42))); c += vec3(1.0, 0.95, 0.84) * g; gl_FragColor = vec4(c, clamp(0.66 + 0.3 * edge + g, 0.0, 1.0) * smoothstep(1.0, 0.84, q));\n#include <colorspace_fragment>\n}` });
    this.rain = quiet(new THREE.Mesh(shape(new Array(C.length).fill(0), new Array(C.length).fill(0), J, { position3: [C, 3], seed: [S1, 4] }), rain));
    for (const [m, order] of [[this.mesh, 4], [this.rain, 4.2]]) { m.renderOrder = order; m.frustumCulled = false; m.visible = false; set.add(m); }
  }
  /** `t` seconds after it began at [x, z]; `size`: how great. */
  show(t, [x, z], size = 1) { this.age.value = t >= 0 ? t : -1; this.size = size; for (const [m, long] of [[this.mesh, 1.2], [this.rain, 1.75]]) { m.visible = t >= 0 && t < long; m.position.set(x, LEVEL - 0.004, z); m.scale.setScalar(size); } }
}
/** What the splash leaves on the water: foam that spreads and melts, a small ring of light where a drop comes back, and the sun that glitters on crown and drops. */
export function spray(bits, t, [x, z], size = 1) {
  if (t < 0 || t > 3.4) return;
  for (let i = 0; i < 15; i += 1) { const from = 0.08 + 0.075 * i + 0.03 * some(i, 81), q = (t - from) / 0.24; if (q <= 0 || q >= 1) continue; const at = dropAt((i * 17 + 5) % DROPS, t) ?? [Math.cos(i * 2.4) * 0.22, 0.10 * (1 - t), Math.sin(i * 2.4) * 0.22]; bits.gleam([x + at[0] * size, LEVEL + at[1] * size, z + at[2] * size + 0.02], Math.sin(Math.PI * q), 0.045 + 0.03 * some(i, 82)); }
  for (let i = 0; i < 42; i += 1) { const [when, dx, dz] = landing(i * 3), q = (t - when) / 0.42; if (q <= 0 || q >= 1) continue; bits.soft.add(x + dx * size, LEVEL + 0.006, z + dz * size, 0.02 + 0.055 * q, 0.006 + 0.014 * q, '#f2fbff', 0.75 * (1 - q), 0); }
  const k = clamp01(t / 3.2), wide = 1 - (1 - k) ** 2.4; for (let i = 0; i < 58; i += 1) { const a = (i / 58) * TAU + 0.5 * some(i, 66), clump = 0.5 + 0.5 * Math.sin(a * 5 + 2 * Math.sin(a * 2)), r = (0.13 + 0.34 * wide) * (0.72 + 0.42 * some(i, 67)), b = 0.018 + 0.036 * some(i, 68) * (0.5 + clump); bits.soft.add(x + Math.cos(a) * r * size, LEVEL + 0.006, z + Math.sin(a) * r * size, b, b * 0.34, '#f6fcff', (0.35 + 0.5 * clump) * smooth((t - 0.04) * 8) * (1 - smooth((k - 0.25) / 0.75)), 0); }
}
/** Bubbles that rise from a sinking thing: `t` seconds since it went by. */
export function bubbles(bits, t, [x, y, z], many, seed) { if (t < 0 || t > 1.5) return; for (let i = 0; i < many; i += 1) { const s = t - 0.35 * some(i, seed), h = y + 0.2 * s; if (s < 0 || h > LEVEL - 0.004) continue; const r = 0.006 + 0.008 * some(i, seed + 1); bits.soft.add(x + 0.09 * (some(i, seed + 2) - 0.5) + 0.008 * Math.sin(s * 11 + i), h, z + 0.05 * (some(i, seed + 3) - 0.5), r, r, '#e6fbff', 0.8, 0); } }

/** His own small bowl of clay, with one roti in it; a piece of it is for the bird. */
export class Bowl {
  constructor(set) {
    const line = [[0.0005, 0], [0.062, 0.0], [0.092, 0.022], [0.108, 0.052], [0.112, 0.062], [0.105, 0.065], [0.098, 0.052], [0.08, 0.026], [0.0005, 0.018]], n = 24, P = [], C = [], T = [], I = []; line.forEach(([r, y], j) => { for (let i = 0; i <= n; i += 1) { const a = (i / n) * TAU; P.push(Math.cos(a) * r, y, Math.sin(a) * r); const k = j > 5 ? 0.55 : j > 3 ? 1.15 : 0.85, w = j === 3 ? [1.6, 2.3, 3.4] : [1.12 * k, 0.62 * k, 0.42 * k]; C.push(...w); T.push(...onSheet('soil', Math.abs((i / n) * 2 - 1), j / 9)); if (i < n && j < line.length - 1) { const q = j * (n + 1) + i; I.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); } } });
    this.group = new THREE.Group(); set.add(this.group); const stuff = sheetStuff({ wet: false, two: true, rough: 0.75, key: 'pot' }); this.bowl = solid(new THREE.Mesh(shape(P, null, I, { color: [C, 3], uv: [T, 2] }), stuff)); this.group.add(this.bowl);
    this.roti = solid(new THREE.Mesh(this.bread(0.5, TAU - 0.35), stuff)); this.bowl.add(this.roti); this.roti.position.set(0.004, 0.05, 0); this.roti.rotation.set(0.34, 0.4, 0.05); this.piece = solid(new THREE.Mesh(this.bread(-0.35, 0.5), stuff)); set.add(this.piece);
  }
  /** A round flat bread, or the part of it from angle `a` to `b`: puffed in the middle, brown where it was on the fire. */
  bread(a, b) { const P = [], C = [], T = [], I = [], n = Math.max(6, Math.round((b - a) * 5)), m = 5, whole = b - a > 5; for (const s of [1, -1]) { const at = P.length / 3; for (let j = 0; j <= m; j += 1) for (let i = 0; i <= n; i += 1) { const k = j / m, w = mix(a, b, i / n), torn = !whole || i === 0 || i === n ? 0.05 * (some(j, 9) - 0.5) : 0, r = 0.099 * k * (1 + 0.03 * Math.sin(w * 5) + torn), x = Math.cos(w) * r, z = Math.sin(w) * r, spot = smooth((0.5 + 0.5 * Math.sin(x * 118 + 2) * Math.sin(z * 131 + 1) - 0.72) / 0.2) * (k < 0.93 ? 1 : 0.3); P.push(x, s * 0.004 + (s > 0 ? 0.007 * (1 - k * k) + 0.002 * Math.sin(x * 90) * Math.cos(z * 80) : 0), z); const c = [mix(0.78, 0.3, 0.85 * spot), mix(0.62, 0.15, 0.85 * spot), mix(0.40, 0.06, 0.85 * spot)].map((v) => v * (s > 0 ? mix(1.0, 0.88, k ** 4) : 0.7)); C.push(...c); T.push(...onSheet('bone', 0.5 + 4 * x, 0.5 + 4 * z)); if (i < n && j < m) { const q = at + j * (n + 1) + i; I.push(...(s > 0 ? [q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1] : [q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2])); } } } return shape(P, null, I, { color: [C, 3], uv: [T, 2] }); }
  /** `piece`: { at: [x, y, z], turn, size } of the torn piece, or null. */
  show(at, piece, { tip = 0 } = {}) { this.group.visible = Boolean(at); this.piece.visible = Boolean(at && piece && piece.size > 0.02); if (!at) return; this.group.position.set(...at); this.bowl.rotation.set(tip, 0, 0); if (this.piece.visible) { this.piece.position.set(...piece.at); this.piece.rotation.set(piece.lean ?? 0, piece.turn, 0); this.piece.scale.setScalar(piece.size); } }
}

/** The evening: sun and sky turn to gold and rose; the light from the front keeps every face clear. */
const DAY = { sun: new THREE.Color('#ffcf90'), sky: new THREE.Color('#a9c4f0'), ground: new THREE.Color('#b98a4c'), rim: new THREE.Color('#ffc27a') }, EVE = { sun: new THREE.Color('#ff9f4e'), sky: new THREE.Color('#a798e0'), ground: new THREE.Color('#e08c52'), rim: new THREE.Color('#ff9a4a') };
export class Evening {
  constructor(light) { this.light = light; this.at = -1; }
  show(k) {
    U.dusk.value = k; if (!this.sun || !this.sky) { this.sun = document.querySelector('#sun')?.getObject3D('light'); this.sky = [...document.querySelectorAll('[light]')].map((e) => e.getObject3D('light')).find((l) => l?.isHemisphereLight); this.at = -1; if (!this.sun || !this.sky) return; this.power = this.sun.intensity; this.air = this.sky.intensity; this.edge = this.light.rim.intensity; }
    if (Math.abs(k - this.at) < 0.001) return; this.at = k; this.sun.color.copy(DAY.sun).lerp(EVE.sun, k); this.sun.intensity = this.power * mix(1, 0.92, k); this.sky.color.copy(DAY.sky).lerp(EVE.sky, k); this.sky.groundColor.copy(DAY.ground).lerp(EVE.ground, k); this.sky.intensity = this.air * mix(1, 1.15, k); this.light.rim.color.copy(DAY.rim).lerp(EVE.rim, k); this.light.rim.intensity = this.edge * mix(1, 1.35, k);
  }
  remove() { if (!this.sun || !this.sky) return; this.show(0); }
}
