/**
 * What people have built in the farm yard of "The Little Red Hen": the mud house with its painted
 * wall and roof of straw, the clay oven under its own small roof, the hand mill, the cot with its
 * patchwork quilt, the hand pump, the duck's tub, water pots, the little gate in the water channel;
 * and what the hen works with: hoe, basket, golden grains.
 *
 * CLAY and STRAW are one stuff (`clayStuff`); `cut` says what a piece is: 0 a painted wall (`uv` is
 * metres along it and up it), 1 worked clay, 2 straw laid down a slope. All the rest is of the kit's
 * own stuffs (finish-kit.js). What a touch or a story moves (`moves`) is a mesh of its own.
 *
 * Registers nothing. (The way of building goes back to angna-house.js.)
 */
import { groundMap } from '../scene/ground-material.js';
import { finished, softBox, turned } from './finish-kit.js';
import { place } from './terrain.js';
import { DECK, SEAT, TAU, U, deck, land, mix, on, pipe, quiet, smooth, some } from './fasal-stuff.js';
import { LEAFY } from './fasal-zameen.js';

export const HOUSE = { x0: -8.6, x1: -1.32, z: -6.05, floor: 0.6, high: 2.58 }, DOOR = { x: SEAT.door[0], half: 0.43, high: 2.05 };

let clay = null;
function clayStuff() {
  if (clay) return clay; const m = clay = new THREE.MeshLambertMaterial({ map: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cut; varying float vCut; varying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = cut; vOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp float; uniform mat3 normalMatrix; varying float vCut; varying vec3 vOn; varying vec3 vUp; uniform sampler2D spots; uniform float night; uniform float beat; uniform float wind; uniform float dapple; vec3 own0; float px = 0.001;
${LEAFY}
float ink(float d) { return 1.0 - smoothstep(-px, px, d); }
/** The painted band over the red: hills with a dot over each, a creeper with leaves, a row of dots. y from 0 to 0.42. */
float band(vec2 p) {
  float k = ink(abs(p.y - 0.008) - 0.012), x = abs(fract(p.x / 0.2) - 0.5) * 0.2; k = max(k, ink(max(p.y - 0.115 + x * 1.05, 0.02 - p.y))); k = max(k, ink(length(vec2(x - 0.1, p.y - 0.098)) - 0.017)); k = max(k, ink(abs(p.y - 0.15) - 0.008));
  k = max(k, ink(abs(p.y - 0.235 - 0.034 * sin(p.x * 15.708)) * 0.87 - 0.009)); { float side = floor(p.x / 0.1), up = mod(side, 2.0) < 0.5 ? 1.0 : -1.0; vec2 l = vec2(p.x - (side + 0.5) * 0.1, p.y - 0.235 - 0.034 * sin((side + 0.5) * 1.5708)); l.y *= -up; l = mat2(0.8, 0.6, -0.6, 0.8) * (l - vec2(0.0, 0.04)); k = max(k, ink((length(l * vec2(1.0, 2.0)) - 0.034) * 0.6)); }
  k = max(k, ink(abs(p.y - 0.325) - 0.008)); k = max(k, ink(length(vec2(fract(p.x / 0.08) * 0.08 - 0.04, p.y - 0.365)) - 0.016)); return k; }
/** A flower of eight petals in a ring of dots; gives white, and how much of it is filled with colour. */
vec2 flower(vec2 p, float r) { float l = length(p), a = atan(p.y, p.x), pet = pow(abs(sin(a * 4.0)), 0.7); float k = ink(abs(l - r) - 0.011), out0 = ink((l - r * (0.26 + 0.58 * pet)) * 0.6), in0 = ink((l - r * (0.14 + 0.5 * pet)) * 0.6); k = max(k, out0 * (1.0 - in0)); k = max(k, ink(l - r * 0.12)); float n = 18.0, b = (fract(a / 6.28318 * n) - 0.5) / n * 6.28318 * l; k = max(k, ink(length(vec2(b, l - r * 1.2)) - r * 0.075)); return vec2(k, in0 * (1.0 - ink(l - r * 0.17))); }`)
      .replace('#include <map_fragment>', `{
  float kind = floor(vCut + 0.5); vec2 p = vMapUv; px = max(fwidth(p.x), fwidth(p.y)) * 0.8 + 0.0002; vec3 c; vec4 n0 = texture2D(spots, p * 0.17), n1 = texture2D(spots, p * vec2(0.61, 0.53) + 0.37), n2 = texture2D(spots, p * vec2(2.3, 2.7) + 0.11); vec2 bend = vec2(0.0);
  { float e = 0.014; vec2 q = p * 1.35 + vec2(0.02 * sin(p.y * 9.0), 0.0); float a = texture2D(spots, q).g; bend = vec2(texture2D(spots, q + vec2(e, 0.0)).g - a, texture2D(spots, q + vec2(0.0, e)).g - a) * 1.6; }
  float grain = clamp(dot(texture2D(map, p * 0.55).rgb, vec3(0.333)) / 0.62, 0.6, 1.35);
  if (kind < 0.5) {
    vec2 d = vec2(abs(p.x - (${DOOR.x.toFixed(3)})), p.y); if (d.x < ${DOOR.half.toFixed(3)} && d.y < ${DOOR.high.toFixed(3)}) discard;
    float dado = 1.08 + 0.014 * (n1.r - 0.5), low = 1.0 - smoothstep(-px, px + 0.004, p.y - dado); c = mix(vec3(0.44, 0.27, 0.13), vec3(0.3, 0.062, 0.028), low); c *= mix(0.86, 1.12, n0.r) * mix(0.92, 1.08, n1.g); c = mix(c, vec3(0.33, 0.2, 0.105), 0.5 * smoothstep(0.55, 0.85, n1.b) * (1.0 - low)); c = mix(c, vec3(0.2, 0.115, 0.066), 0.6 * (1.0 - smoothstep(0.62, 0.8 + 0.12 * n1.r, p.y)));
    float paint = band(p - vec2(0.0, dado)), fill = 0.0; { vec2 q = vec2(p.x + 1.98 + 0.0, p.y - 1.82); if (p.x > -2.2) { vec2 w = flower(q, 0.17); paint = max(paint, w.x); fill = w.y; } else { q.x = p.x + 3.7; float id = floor(q.x / 0.98 + 0.5); q.x -= id * 0.98; if (id < 0.5) { vec2 w = flower(q, 0.2); paint = max(paint, w.x); fill = w.y; } } }
    { vec2 e2 = vec2(d.x - ${(DOOR.half + 0.11).toFixed(3)}, p.y - ${(DOOR.high + 0.11).toFixed(3)}); float e = max(e2.x, e2.y); if (e < 0.17) { paint = 0.0; fill = 0.0; c = mix(vec3(0.3, 0.07, 0.035) * mix(0.86, 1.12, n0.r), c, smoothstep(0.15, 0.17, e)); } paint = max(paint, ink(abs(e - 0.015) - 0.011)); paint = max(paint, ink(abs(e - 0.14) - 0.011)); float run = e2.x > e2.y ? p.y : p.x; paint = max(paint, ink(length(vec2(fract(run / 0.11) * 0.11 - 0.055, e - 0.078)) - 0.029)); }
    float rub = smoothstep(0.16, 0.42, 0.55 * n2.g + 0.45 * n1.b + 0.12); c = mix(c, vec3(0.62, 0.13, 0.05), 0.8 * fill); c = mix(c, vec3(0.9, 0.85, 0.74) * mix(0.88, 1.05, n2.b), paint * mix(0.6, 0.97, rub));
  } else if (kind < 1.5) { if (vCut > 1.1 && vCut < 1.3) { vec2 q = vOn.xz - vec2(${SEAT.oven[0].toFixed(3)}, ${SEAT.oven[1].toFixed(3)}); float ahead = q.x * ${Math.sin(FACES).toFixed(4)} + q.y * ${Math.cos(FACES).toFixed(4)}, high = vOn.y - ${(land(...SEAT.oven) + STEP + 0.2 * BIG).toFixed(3)}; if (ahead > 0.0 && high > -0.03 && length(vec2((q.x * ${Math.cos(FACES).toFixed(4)} - q.y * ${Math.sin(FACES).toFixed(4)}) / 0.37, high / 0.39)) < 1.0) discard; }
    c = vec3(0.37, 0.21, 0.118) * vColor * mix(0.86, 1.14, n1.g) * mix(0.93, 1.07, n2.b); c *= leafy(vOn.xz); }
  else { float lay0 = fract(p.y / 0.3 + 0.1 * n1.r + 0.05 * texture2D(spots, vec2(p.x * 3.0, 0.3)).b), st = texture2D(spots, vec2(p.x * 3.4, p.y * 0.17)).b, s2 = texture2D(spots, vec2(p.x * 7.6 + 0.3, p.y * 0.3 + 0.2)).g; c = mix(vec3(0.27, 0.17, 0.07), vec3(0.72, 0.49, 0.21), 0.5 * st + 0.5 * s2) * mix(0.62, 1.1, smoothstep(0.0, 0.35, lay0)) * mix(0.84, 1.1, n0.r); bend = vec2((st - 0.5) * 1.3 + (s2 - 0.5), 0.0); }
  c *= mix(1.0, grain, kind < 1.5 ? 0.5 : 0.0); if (kind < 0.5 || kind > 1.5) c *= vColor; diffuseColor.rgb = c; vec3 up = normalize(vUp), side = normalize(vec3(up.z, 0.0, -up.x) + vec3(0.0001, 0.0, 0.0)), rise = normalize(cross(up, side)); own0 = normalize(up - side * bend.x - rise * bend.y); }`)
      .replace('#include <color_fragment>', '').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normalMatrix * own0) * (dot(normalMatrix * own0, vViewPosition) < 0.0 && !gl_FrontFacing ? -1.0 : 1.0);');
  };
  m.customProgramCacheKey = () => 'fasal-clay'; return m;
}
/** Lists that become one mesh of clay and straw. */
class Clay {
  at = []; uv = []; cut = []; paint = []; index = [];
  sheet(rows, cols, fn, kind, flip = false) { const f = this.at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const [x, y, z, u, v, k = 1] = fn(i / rows, j / cols); this.at.push(x, y, z); this.uv.push(u, v); this.cut.push(kind); this.paint.push(...(Array.isArray(k) ? k : [k, k, k])); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = f + i * (cols + 1) + j, b = a + cols + 1; this.index.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
  add(g, matrix, light = 1, kind = 1) { if (matrix) g.applyMatrix4(matrix); const f = this.at.length / 3, p = g.getAttribute('position'), t = g.getAttribute('uv'), s = g.userData.spread ?? [0.5, 0.5]; g.computeBoundingBox(); for (let i = 0; i < p.count; i += 1) { this.at.push(p.getX(i), p.getY(i), p.getZ(i)); this.uv.push((t ? t.getX(i) : 0) * s[0], (t ? t.getY(i) : 0) * s[1]); this.cut.push(kind); this.paint.push(light, light, light); } for (let i = 0; i < g.index.count; i += 1) this.index.push(g.index.getX(i) + f); g.dispose(); }
  /** Loose ends of straw along an edge: thin blades, some long, some short. `edge(k)`: where. */
  straws(many, edge, long, seed, lay = [0, 0]) { for (let i = 0; i < many; i += 1) { const [x, y, z] = edge(some(i, seed)), l = long * (0.5 + 0.9 * some(i, seed + 1) ** 2), w = 0.007 + 0.006 * some(i, seed + 2), s = 0.06 * (some(i, seed + 3) - 0.5), v = 0.7 + 0.6 * some(i, seed + 4), f = this.at.length / 3; this.at.push(x - w, y, z, x + w, y, z, x + s + lay[0] * l, y - l, z + lay[1] * l + 0.02 * some(i, seed + 5)); this.uv.push(x, 0.12, x + 0.02, 0.12, x, 0.14); for (let q = 0; q < 3; q += 1) { this.cut.push(2); this.paint.push(v, v, v); } this.index.push(f, f + 2, f + 1); } }
  done(casts = false) { const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', this.at, 3], ['uv', this.uv, 2], ['cut', this.cut, 1], ['color', this.paint, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(this.index); g.computeVertexNormals(); return quiet(new THREE.Mesh(g, clayStuff()), true, casts); }
}
const wobble = (x, y) => 0.018 * Math.sin(x * 1.9 + 0.7 * Math.sin(y * 2.3)) + 0.011 * Math.sin(x * 4.7 + y * 2.9);

function house() {
  const c = new Clay(), { x0, x1, z, floor, high } = HOUSE, EAVE = [2.5, z + 0.95], TOP = [3.6, z - 1.0];
  c.sheet(12, 44, (a, b) => { const x = mix(x0, x1, b), y = mix(floor - 0.05, high + 0.44, a); return [x, y, z + wobble(x, y), x, y, mix(0.72, 1, smooth((y - floor) / 0.25)) * mix(1, 0.6, smooth((y - 2.1) / 0.4))]; }, 0, true);
  c.sheet(8, 8, (a, b) => { const q = mix(z, z - 2.0, b), y = b === 0 && a > 0.9 ? high + 0.44 : mix(0.3, high + 0.5, a); return [x1 + (b === 0 ? 0 : wobble(q, y) * 0.6), y, q + (b === 0 ? wobble(x1, y) : 0), x1 + (z - q) + 0.62, y, 0.88]; }, 0, true);
  // The step before the house, its edge rounded by many hands.
  { const f = z + 0.86, line = [[z - 0.02, floor], [f - 0.07, floor], [f - 0.02, floor - 0.025], [f, floor - 0.08], [f + 0.02, 0.36]]; c.sheet(line.length - 1, 30, (a, b) => { const x = mix(x0, x1 + 0.16, b), [q, y] = line[Math.round(a * (line.length - 1))]; return [x, y + 0.006 * Math.sin(x * 5), q + 0.014 * Math.sin(x * 2.3), x, q + y, y < 0.4 ? 0.72 : 1.12]; }, 1); c.sheet(1, 4, (a, b) => [x1 + 0.16, mix(0.3, floor, a), mix(f, z - 0.2, b), b, a, 0.85], 1, true); }
  // The roof: a thick coat of straw; its edges are ragged.
  c.sheet(8, 30, (a, b) => { const x = mix(x0 - 0.2, x1 + 0.42, b), end = smooth((x - x1 - 0.1) / 0.32); return [x, mix(EAVE[0], TOP[0], a) + 0.09 * Math.sin(Math.PI * a) + 0.02 * Math.sin(x * 3.1 + a * 4) - 0.12 * end, mix(EAVE[1], TOP[1], a), x, a * 2.4, 1]; }, 2);
  c.sheet(3, 44, (a, b) => { const x = mix(x0 - 0.2, x1 + 0.4, b); return [x, EAVE[0] + 0.012 - 0.17 * a - 0.02 * some(Math.round(b * 44), 901) * (a > 0.9 ? 1.6 : 0) - 0.12 * smooth((x - x1 - 0.1) / 0.32), EAVE[1] + 0.02 - 0.06 * a, x, 0.02 + a * 0.12, mix(1.15, 0.62, a)]; }, 2);
  c.sheet(1, 20, (a, b) => { const x = mix(x0 - 0.2, x1 + 0.38, b); return [x, EAVE[0] - 0.15 + a * 0.35, EAVE[1] - 0.05 - a * 0.85, x, 3 + a, 0.32]; }, 2, true);
  c.sheet(2, 8, (a, b) => [x1 + 0.42 - 0.05 * a, mix(EAVE[0], TOP[0], b) + 0.09 * Math.sin(Math.PI * b) - 0.12 - 0.16 * a, mix(EAVE[1], TOP[1], b), b * 2.4, 0.1 + a * 0.1, 0.8], 2, true);
  c.straws(230, (k) => { const x = mix(x0, x1 + 0.38, k); return [x, EAVE[0] - 0.11 - 0.12 * smooth((x - x1 - 0.1) / 0.32), EAVE[1] - 0.01]; }, 0.13, 911); c.straws(46, (k) => [x1 + 0.4, mix(EAVE[0], TOP[0], k) - 0.2, mix(EAVE[1], TOP[1], k)], 0.12, 931, [0.3, 0]);
  return c.done();
}
/** The oven: how big it is made, how far it is turned to us, how high its floor lies, how wide its mouth is, and how far its roof goes to each side. */
const BIG = 1.4, ROOF = 0.86, STEP = 0.1, WIDE = 1.12; export const FACES = 0.6;
/** A place of the oven, seen from its middle (x to its right, z out of its mouth), in the yard. */
export const byOven = (X, Y, Z) => { const c = Math.cos(FACES), n = Math.sin(FACES), [x, z] = SEAT.oven; return [x + X * c + Z * n, land(x, z) + Y, z - X * n + Z * c]; };
/** Where bread lies in its mouth. */
export const MOUTH = byOven(0, STEP + 0.2 * BIG + 0.026, 0.42);
/** Which way the handle of the bread shovel comes out of the oven to her; and the fork of wood it lies on, `FORK` metres from the bread in the oven. */
export const OUT = (() => { const v = [0.7, 0.115, 0.714], l = Math.hypot(...v); return v.map((q) => q / l); })(), FORK = 0.98;
/** The mill: how high its mud platform is, how much bigger than life the stones are; how far from its middle the peg stands; where its spout looks, how far it goes, and where the basket stands under it. */
export const PLINTH = 0.16, STONE = 1.2, PEG = 0.18, SPOUT = [0.951, 0.309], LIP = 0.58, CANE = [SEAT.mill[0] + 0.66, SEAT.mill[1] + 0.214];
/** Where her wings hold the peg when the stone is turned by `angle`. */
export const pegAt = (angle) => { const [x, z] = SEAT.mill, r = PEG * STONE; return [x + r * Math.cos(angle), land(x, z) + PLINTH + 0.17 + 0.23 * STONE, z - r * Math.sin(angle)]; };
/** The oven: a round belly of clay with a wide mouth that looks to us, on a low step; four posts and a small roof of straw. And the mill's platform with its trough and spout. */
function oven() {
  const c = new Clay(), [x, z] = SEAT.oven, y = land(x, z), B = BIG, at = (Y) => place(x, y + Y, z, { sx: B, sy: B, sz: B }), put = (fn) => (a, b) => { const [X, Y, Z, ...more] = fn(a, b); return [...byOven(X, Y, Z), ...more]; }; c.add(turned([[0.0, 0.1], [0.5, 0.1], [0.545, 0.075], [0.56, 0.02], [0.56, -0.12]], { across: 22, rows: 5 }), at(STEP), 1.1);
  c.add(turned([[0.0, 0.62], [0.12, 0.612], [0.2, 0.575], [0.33, 0.48], [0.415, 0.33], [0.43, 0.18], [0.415, 0.0]], { across: 22, rows: 9 }), at(STEP + 0.08 * B), 1.18, /* open at the mouth, see the material */ 1.2);
  // Its mouth: a short thick arch of clay that stands out of the dome, with a sill to push the bread over.
  { const Y0 = STEP + 0.2 * B, W = B * WIDE, row = [[0.31, 0.275, 1.2], [0.45, 0.272, 1.24], [0.488, 0.256, 1.3], [0.496, 0.232, 1.34], [0.484, 0.21, 1.1], [0.42, 0.2, 0.5], [0.34, 0.198, 0.3]]; c.sheet(row.length - 1, 14, put((a, b) => { const [Z, R, k] = row[Math.round(a * (row.length - 1))], q = Math.PI * (1 - b), w = 1 + 0.02 * Math.sin(q * 5 + 1); return [R * W * w * Math.cos(q), Y0 + R * W * 1.05 * w * Math.sin(q), Z * B, q * 0.4, Z, k]; }), 1, true);
    const sill = [[0.32, 0.0, 0.5], [0.47, 0.0, 1.2], [0.505, -0.012, 1.34], [0.515, -0.04, 1.2], [0.51, -0.12, 1.0]]; c.sheet(sill.length - 1, 4, put((a, b) => { const [Z, Y, k] = sill[Math.round(a * (sill.length - 1))]; return [(b - 0.5) * 0.548 * W, Y0 + Y * B, Z * B, b * 0.6, Z + Y, k]; }), 1, false); for (const s of [-1, 1]) c.sheet(1, 1, put((a, b) => [s * 0.274 * W, Y0 - 0.12 * B * a, mix(0.31, 0.511, b) * B, b * 0.2, a * 0.12, 1.05]), 1, s > 0); }
  const T = 1.66, R = ROOF, ridge = -0.2, deep = (s) => (s > 0 ? 0.72 : 0.74); for (const s of [-1, 1]) c.sheet(5, 12, put((a, b) => { const X = mix(-R, R, b); return [X, T + 0.32 - 0.36 * a + 0.03 * Math.sin(Math.PI * a) + 0.012 * Math.sin(X * 7 + a * 3), ridge + s * (0.02 + deep(s) * a), X, a * 0.95 + 0.3, 1.04]; }), 2, s < 0); c.straws(80, (k) => byOven(mix(-R, R, k), T - 0.03, ridge + 0.75), 0.12, 951); c.straws(30, (k) => byOven(R, T + 0.3 - 0.36 * k, ridge + 0.74 * k), 0.1, 971, [0.2, 0]); c.straws(30, (k) => byOven(-R, T + 0.3 - 0.36 * k, ridge + 0.74 * k), 0.1, 981, [-0.2, 0]);
  // The mill's place: a low platform of trodden mud, a trough round the stones, and a spout the flour runs over.
  terrace(c); { const [mx, mz] = SEAT.mill, base = land(mx, mz), [ux, uz] = SPOUT, l = Math.hypot(ux, uz), dx = ux / l, dz = uz / l; c.add(turned([[0.0, PLINTH], [0.475, PLINTH], [0.505, PLINTH - 0.012], [0.525, PLINTH - 0.06], [0.55, -0.05]], { across: 32, rows: 7 }), place(mx, base, mz), 1.12); c.add(turned([[0.365, 0.02], [0.375, 0.07], [0.4, 0.1], [0.43, 0.1], [0.46, 0.06], [0.475, 0.0]], { across: 24, rows: 6 }), place(mx, base + PLINTH, mz), 1.24);
    // The spout: a short thick gutter of mud with raised sides, closed at its end.
    { const side = [[-0.1, -1], [-0.108, 0.035], [-0.092, 0.05], [-0.068, 0.034], [-0.04, 0.002], [0.04, 0.002], [0.068, 0.034], [0.092, 0.05], [0.108, 0.035], [0.1, -1]], at = (q, [s, up]) => { const top = PLINTH + 0.118 - 0.075 * (q - 0.37), k = smooth((q - 0.37) / 0.08), /* a bracket carries it out of the wall */ low = q < 0.55 ? PLINTH - 0.17 : top - 0.035; return [mx + dx * q - dz * s, base + (up < 0 ? low : top + up * k), mz + dz * q + dx * s, s, q, up < 0 ? 0.95 : 1.28]; }; c.sheet(5, 9, (a, b) => at(mix(0.37, LIP, a), side[Math.round(b * 9)]), 1); c.sheet(1, 9, (a, b) => { const p = side[Math.round(b * 9)], v = at(LIP, p); v[1] = mix(v[1], base + PLINTH + 0.118 - 0.075 * (LIP - 0.37) - 0.035, a); v[4] = a * 0.05; v[5] = 0.95; return v; }, 1); c.sheet(3, 1, (a, b) => { const q = mix(0.46, LIP, a), v = at(q, [b < 0.5 ? 0.1 : -0.1, -1]); v[5] = 0.7; return v; }, 1); } } return c.done(true);
}
/** The mud terrace round the foot of the tree: a plain limewashed wall with a red edge, its top trodden. */
function terrace(c) {
  const { x0, x1, z0, z1 } = DECK, y = deck(), R = 0.34, path = (k) => { const a = z0 - R - z1, b = (Math.PI / 2) * R, l = x1 - x0 - R, s = k * (a + b + l); if (s < a) return [x0, z1 + s, -1, 0, s]; if (s < a + b) { const t = ((s - a) / b) * Math.PI / 2; return [x0 + R - R * Math.cos(t), z0 - R + R * Math.sin(t), -Math.cos(t), Math.sin(t), s]; } return [x0 + R + s - a - b, z0, 0, 1, s]; };
  const LIME = [1.72, 2.28, 2.95], RED = [1.0, 0.5, 0.36], MUD = [1.2, 1.3, 1.36], profile = [[0.05, null, [0.9, 0.9, 0.86]], [0.035, 0.1, LIME], [0.012, 0.24, LIME], [0.004, 0.3, LIME], [0.002, 0.302, RED], [-0.004, 0.36, RED], [-0.03, 0.392, RED], [-0.075, 0.402, MUD]]; const n = profile.length;
  c.sheet(n + 2, 30, (a, b) => { const i = Math.round(a * (n + 2)), [px, pz, nx, nz, s] = path(b), w = 0.012 * Math.sin(s * 5.1) + 0.006 * Math.sin(s * 13 + i); if (i < n) { const [out, h, paint] = profile[i], x = px + nx * (out + w), z = pz + nz * (out + w); return [x, h === null ? land(x, z) - 0.08 : y - DECK.high + h + 0.004 * Math.sin(s * 7), z, s, h ?? 0, paint]; } const k = [0.35, 0.7, 1][i - n]; return [mix(px, x1, k), y + 0.004 + 0.01 * Math.sin(px * 5 + k * 6), mix(pz, z1, k), px, pz, MUD]; }, 1, true);
}
/** The mouth of the oven: dark, or full of embers. */
function mouth() {
  const [x, z] = SEAT.oven, g = new THREE.CircleGeometry(0.265, 18, 0, Math.PI), own = { fire: { value: 0 }, beat: U.beat, spots: U.spots };
  // One flat piece; what is behind it is reckoned for each point: a round hollow of soot and a floor of embers.
  const m = new THREE.ShaderMaterial({ uniforms: own, vertexShader: 'varying vec3 vAt; varying vec3 vEye; void main() { vAt = position; vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float fire; uniform float beat; uniform sampler2D spots; varying vec3 vAt; varying vec3 vEye;
void main() { vec3 d = normalize(vAt - vEye), R = vec3(0.4, 0.42, 0.4), mid = vec3(0.0, 0.0, -0.22), o = (vAt - mid) / R, e = d / R; float a = dot(e, e), b = dot(o, e), c0 = dot(o, o) - 1.0, far = (-b + sqrt(max(b * b - a * c0, 0.0))) / a, down = d.y < -0.001 ? -vAt.y / d.y : 9.0; bool lies = down < far; vec3 p = vAt + d * min(far, down);
  float live = 0.82 + 0.1 * sin(beat * 6.1) + 0.08 * sin(beat * 9.7 + 1.0), glow = fire * live; vec4 n = texture2D(spots, p.xz * 2.6 + 0.3), f = texture2D(spots, p.xz * 7.0 + vec2(beat * 0.012, 0.1)); vec3 c;
  if (lies) { float ember = smoothstep(0.34, 0.72, 0.55 * n.r + 0.45 * f.g + 0.14 * sin(beat * 1.7 + n.b * 20.0) * f.r), far1 = smoothstep(0.0, -0.3, p.z); c = mix(vec3(0.03, 0.018, 0.014), vec3(0.09, 0.07, 0.06), f.r) + glow * mix(vec3(0.3, 0.022, 0.002), vec3(2.3, 0.52, 0.05), ember) * mix(0.45, 1.0, far1); }
  else { float low = exp(-p.y * 6.5); c = mix(vec3(0.02, 0.013, 0.01), vec3(0.06, 0.036, 0.024), n.r) + glow * vec3(1.05, 0.15, 0.012) * low * (0.75 + 0.5 * n.g) + glow * vec3(0.16, 0.018, 0.003);
    c += glow * exp(-p.y * 9.0 - abs(p.x) * 5.0) * vec3(1.3, 0.42, 0.05) * (0.8 + 0.2 * sin(beat * 7.3 + p.x * 9.0)); }
  gl_FragColor = vec4(c, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }); const mesh = quiet(new THREE.Mesh(g, m)); /* the bread goes in behind this piece: it is drawn after the oven and before the bread, and leaves no depth */ m.depthWrite = false; mesh.renderOrder = 1; mesh.position.set(...byOven(0, STEP + 0.2 * BIG, 0.605)); mesh.rotation.y = FACES; mesh.scale.setScalar(1.24); void x; void z; return { mesh, own };
}

/** How wide the tub is, as a part of half a metre. */
export const TUB = 0.86;
/** All of wood, iron, stone and cloth that never moves. */
function things() {
  const parts = [], add = (geometry, matrix, color, kind = 'wood', shade = [0.8, 1.05]) => parts.push({ geometry, matrix, color, kind, shade }), TEAK = '#7a4b2a', IRON = '#2f6b5a', y0 = HOUSE.floor, z0 = HOUSE.z, { x, half, high } = DOOR, H = high - y0;
  // The door: a frame, and two leaves of old blue wood; one stands open, for she comes and goes.
  for (const s of [-1, 1]) add(softBox(0.1, H + 0.04, 0.14, 0.012, 1), place(x + s * (half + 0.0), y0 + H / 2, z0), TEAK); add(softBox(half * 2 + 0.3, 0.13, 0.17, 0.014, 1), place(x, high + 0.02, z0 + 0.01), TEAK); for (let i = 0; i < 7; i += 1) add(new THREE.SphereGeometry(0.04, 7, 3, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), place(x + (i - 3) * 0.125, high + 0.02, z0 + 0.09, { sz: 0.45 }), '#a8743c');
  const leaf = (s, open) => { const w = half - 0.03, turn = new THREE.Matrix4().makeTranslation(x + s * (half - 0.04), y0, z0 + 0.01).multiply(new THREE.Matrix4().makeRotationY(-s * open)), put = (g, X, Y, Z, color, kind = 'painted') => add(g, turn.clone().multiply(place(-s * X, Y, Z)), color, kind); put(softBox(w, H - 0.06, 0.045, 0.008, 1), w / 2, H / 2 - 0.01, 0, '#2f6f86'); for (let r = 0; r < 3; r += 1) put(softBox(w - 0.12, (H - 0.2) / 3 - 0.06, 0.03, 0.012, 1), w / 2, 0.1 + ((H - 0.2) / 3) * (r + 0.5), 0.022, '#3f8ba0'); put(new THREE.TorusGeometry(0.03, 0.008, 6, 12), w - 0.06, H * 0.5, 0.05, '#c89a3e', 'brass'); }; leaf(-1, 0.1); leaf(1, 1.25);
  // Posts of the oven's roof, and its beams; the wood for its fire.
  { const [ox, oz] = SEAT.oven, oy = land(ox, oz), stands = new THREE.Matrix4().makeTranslation(ox, oy, oz).multiply(new THREE.Matrix4().makeRotationY(FACES)), at = (X, Y, Z, how) => stands.clone().multiply(place(X, Y, Z, how)), side = ROOF - 0.14; for (const a of [-side, side]) for (const b of [-0.78, 0.36]) add(pipe([[0, -0.05, 0, 0.032], [0.012 * a, 0.7, 0, 0.028], [0, 1.64, 0, 0.026]], 6, true), at(a, 0, b), '#6d4a2c'); for (const b of [-0.78, 0.36]) add(pipe([[-ROOF, 0, 0, 0.025], [0, 0.012, 0, 0.027], [ROOF, 0, 0, 0.024]], 5, true), at(0, 1.64, b), '#6d4a2c'); add(pipe([[-ROOF, 0, 0, 0.025], [ROOF, 0, 0, 0.025]], 5, true), at(0, 1.95, -0.2), '#6d4a2c'); for (let i = 0; i < 9; i += 1) add(pipe([[-0.24, 0, 0, 0.022], [0, 0.01, 0.01, 0.026], [0.24, 0, 0, 0.02]], 5, true), at(-0.98 + 0.05 * (i % 3), 0.04 + 0.05 * Math.floor(i / 3), 0.5 + 0.055 * (i % 3), { ry: 0.3 + 0.12 * (some(i, 21) - 0.5) }), i % 2 ? '#7b5434' : '#8f6540'); }
  // The fork on which the handle of the shovel lies.
  { const [fx, fy, fz] = MOUTH.map((v, q) => v + OUT[q] * FORK), low = land(fx, fz), a = 0.045 * OUT[2], b = -0.045 * OUT[0]; add(pipe([[fx, low - 0.05, fz, 0.024], [fx + 0.008, mix(low, fy, 0.5), fz, 0.021], [fx, fy - 0.07, fz, 0.022], [fx + a, fy - 0.01, fz + b, 0.016], [fx + 1.25 * a, fy + 0.045, fz + 1.25 * b, 0.012]], 7, true), null, '#7a5533'); add(pipe([[fx, fy - 0.085, fz, 0.018], [fx - a, fy - 0.01, fz - b, 0.015], [fx - 1.25 * a, fy + 0.04, fz - 1.25 * b, 0.011]], 6, true), null, '#7a5533'); }
  // The lower stone of the mill.
  { const [mx, mz] = SEAT.mill, my = land(mx, mz); add(turned([[0.0, 0.1], [0.27, 0.1], [0.3, 0.085], [0.305, 0.03], [0.3, 0]], { across: 16, rows: 4 }), place(mx, my + PLINTH + 0.05, mz, { sx: STONE, sz: STONE }), '#8d8a84', 'clay', [0.75, 1.05]); }
  // The pump, green iron, on a slab of stone.
  { const [px, pz] = SEAT.pump, py = land(px, pz), at = (X, Y, Z, how) => place(px + X, py + Y, pz + Z, how); add(softBox(0.62, 0.09, 0.56, 0.03, 1), at(0, 0.03, 0.02), '#a59a88', 'clay'); add(turned([[0, 0.98], [0.03, 0.97], [0.05, 0.94], [0.096, 0.93], [0.1, 0.9], [0.088, 0.88], [0.086, 0.66], [0.1, 0.64], [0.1, 0.61], [0.06, 0.59], [0.052, 0.55], [0.052, 0.16], [0.066, 0.13], [0.13, 0.11], [0.135, 0.07]], { across: 9, rows: 17 }), at(0, 0, 0), IRON, 'painted', [0.72, 1.1]); add(pipe([[0, 0.74, 0.05, 0.036], [-0.045, 0.75, 0.14, 0.034], [-0.09, 0.735, 0.22, 0.034], [-0.108, 0.66, 0.255, 0.038]], 9), at(0, 0, 0), IRON, 'painted'); add(softBox(0.045, 0.16, 0.04, 0.01, 1), at(0.09, 0.98, 0), IRON, 'painted'); }
  // The duck's tub: old blue enamel with a rolled rim, two ears.
  { const p = on(SEAT.tub), at = (X, Y, Z) => place(p[0] + X, p[1] + Y, p[2] + Z, { sx: TUB, sz: TUB }); add(turned([[0.4, 0.255], [0.44, 0.3], [0.468, 0.318], [0.492, 0.306], [0.488, 0.282], [0.462, 0.27], [0.452, 0.2], [0.42, 0.06], [0.405, 0.012], [0.4, -0.02]], { across: 24, rows: 9 }), at(0, 0, 0), '#4d86a6', 'painted', [0.66, 1.1]); add(new THREE.TorusGeometry(0.455, 0.011, 3, 24).rotateX(Math.PI / 2), at(0, 0.215, 0), '#e8ddc4', 'painted'); /* its two ears, one to the front and one to the back, so that they stand before nobody */ for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.06, 0.014, 4, 9, Math.PI).rotateZ(-s * Math.PI / 2).translate(s * 0.48, 0.225, 0).rotateY(0.95), at(0, 0, 0), '#3d6f8c', 'painted'); }
  cot(add); return quiet(finished(parts), true, true);
}
/** The low cot: four turned legs in bright lacquer, two long poles, a web of cord, over it a quilt of many patches, and a red bolster. It stands on the terrace and faces us, its middle at SEAT.cot. */
export const COT = { high: 0.33, wide: 0.7, deep: 0.33 };
function cot(add) {
  const p = [SEAT.cot[0], deck(), SEAT.cot[1]], at = (X, Y, Z, how) => place(p[0] + X, p[1] + Y, p[2] + Z, how), { high: h, wide: w, deep: d } = COT; for (const a of [-1, 1]) for (const b of [-1, 1]) { const y = 0; add(turned([[0, h + 0.12], [0.026, h + 0.11], [0.034, h + 0.07], [0.046, h + 0.03], [0.046, h - 0.06], [0.03, h - 0.1], [0.044, h - 0.15], [0.03, h - 0.2], [0.036, 0.07], [0.028, 0]], { across: 8, rows: 10 }), at(a * w, y - 0.02, b * d), b > 0 ? '#c2571f' : '#a84a1c', 'painted', [0.6, 1.1]); add(new THREE.TorusGeometry(0.043, 0.01, 3, 8).rotateX(Math.PI / 2), at(a * w, h - 0.16, b * d), '#e8b23a', 'painted'); }
  for (const b of [-1, 1]) add(pipe([[-w, 0, 0, 0.03], [0, -0.012, 0, 0.032], [w, 0, 0, 0.03]], 8), at(0, h, b * d), '#8a5a30'); for (const a of [-1, 1]) add(pipe([[0, 0, -d, 0.027], [0, 0, d, 0.027]], 8), at(a * w, h, 0), '#8a5a30');
  // Patches sewn together: madder, indigo, turmeric, cream. It lies soft and hangs over the front.
  const HUES = ['#b8352a', '#26467e', '#dba02e', '#efe2c4', '#2f7a6c', '#c9622a'], NX = 8, NY = 6, lie = (u, v) => { const x = mix(-w + 0.06, w - 0.06, u), s = v * 1.04, flat = d * 2 + 0.03, over = Math.max(0, s - flat); return over > 0 ? [x + 0.012 * Math.sin(u * 19) * over * 4, h + 0.036 - over + 0.01, d + 0.036 + 0.014 * Math.sin(u * 23 + 1) * smooth(over / 0.15)] : [x, h + 0.038 + 0.012 * Math.sin(u * 13 + v * 5) * Math.sin(v * 9 + 1) - 0.03 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, s / flat)), -d - 0.0 + s]; };
  for (let i = 0; i < NX; i += 1) for (let j = 0; j < NY; j += 1) { const n = 2, q = [], uv = [], index = []; for (let a = 0; a <= n; a += 1) for (let b = 0; b <= n; b += 1) { const e = lie((i + a / n) / NX, (j + b / n) / NY), puff = 0.011 * Math.sin((Math.PI * a) / n) * Math.sin((Math.PI * b) / n); q.push(e[0], e[1] + (e[2] > d + 0.03 ? 0 : puff), e[2] + (e[2] > d + 0.03 ? puff : 0)); uv.push(a / n, b / n); } for (let a = 0; a < n; a += 1) for (let b = 0; b < n; b += 1) { const k = a * (n + 1) + b, l = k + n + 1; index.push(k, k + 1, l, l, k + 1, l + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); g.userData.spread = [0.16, 0.17]; add(g, at(0, 0, 0), HUES[(i * 5 + j * 7 + ((i * j) % 3)) % 6], 'cloth', [1, 1]); }
  add(turned([[0, 0.24], [0.05, 0.236], [0.095, 0.215], [0.108, 0.16], [0.11, 0], [0.108, -0.16], [0.095, -0.215], [0.05, -0.236], [0, -0.24]], { across: 12, rows: 8 }).rotateX(Math.PI / 2), at(w - 0.2, h + 0.14, -0.05), '#a3262e', 'cloth'); for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.1, 0.012, 3, 11), at(w - 0.2, h + 0.14, -0.05 + s * 0.19), '#e6b548', 'cloth');
}

/* ------------------------------------------------ the things that move -- */

/** A water pot with a painted neck. */
function pot(r, color) { const at = (y) => place(0, y, 0); return quiet(finished([{ geometry: turned([[0.52, 1.18], [0.6, 1.2], [0.62, 1.15], [0.46, 1.08], [0.44, 1.0], [0.62, 0.9], [0.92, 0.62], [1.0, 0.38], [0.88, 0.12], [0.55, 0.01], [0.0, 0.0]].map(([a, b]) => [a * r, b * r]), { across: 14, rows: 11 }), matrix: at(0), color, kind: 'clay', shade: [0.7, 1.08] }, { geometry: new THREE.TorusGeometry(r * 0.8, r * 0.035, 3, 16).rotateX(Math.PI / 2), matrix: at(r * 0.77), color: '#f0e2c4', kind: 'painted' }, { geometry: new THREE.CircleGeometry(r * 0.5, 12).rotateX(-Math.PI / 2), matrix: at(r * 1.09), color: '#1c0f09', kind: 'plain' }]), true, true); }
/** A thin cut in the stone: a plain small box, nobody sees its corners. */
const groove = () => { const g = new THREE.BoxGeometry(0.008, 0.012, 0.1); g.userData.spread = [0.1, 0.012]; return g; };
/** The upper stone with its wooden peg. */
function stone() { const g = quiet(finished([{ geometry: turned([[0.05, 0.1], [0.06, 0.125], [0.1, 0.13], [0.25, 0.122], [0.288, 0.1], [0.294, 0.03], [0.288, 0.0], [0.0, 0.0]], { across: 26, rows: 10 }), matrix: null, color: '#a19d95', kind: 'clay', shade: [0.72, 1.06] }, /* wheat lies in the eye of the stone */ { geometry: new THREE.SphereGeometry(0.056, 10, 3, 0, TAU, 0, Math.PI / 2), matrix: place(0, 0.112, 0, { sy: 0.62 }), color: '#e0a42c', kind: 'sugar' }, { geometry: pipe([[0, 0.1, 0, 0.02], [0, 0.2, 0, 0.018], [0, 0.28, 0, 0.022]], 8, true), matrix: place(PEG, 0, 0), color: '#8a5a30', kind: 'wood' }, ...Array.from({ length: 10 }, (_, i) => ({ geometry: groove(), matrix: new THREE.Matrix4().makeRotationY((i / 10) * TAU).multiply(place(0, 0.124, 0.18)), color: '#7d7972', kind: 'clay' }))]), true, true); const p = on(SEAT.mill, PLINTH + 0.17); g.position.set(...p); g.scale.setScalar(STONE); return g; }
/** The long handle of the pump; it swings about its pin. */
function lever() { const g = quiet(finished([{ geometry: pipe([[-0.06, 0.02, 0, 0.02], [0.08, 0.035, 0, 0.022], [0.3, 0.0, 0, 0.018], [0.52, -0.12, 0, 0.017], [0.62, -0.22, 0, 0.022]], 8, true), matrix: null, color: '#2f6b5a', kind: 'painted' }]), true, true), p = on(SEAT.pump, 1.04); g.position.set(p[0] + 0.09, p[1], p[2]); return g; }
/** The little gate: two posts that stay, and a board with a grip that is lifted. */
function gate(set) {
  const [x, z] = SEAT.gate, y = land(x, z), wood = '#8f5f36'; set.add(quiet(finished([...[-1, 1].map((s) => ({ geometry: softBox(0.06, 0.4, 0.045, 0.01, 1), matrix: place(x, y + 0.13, z + s * 0.14), color: '#7a4d2a', kind: 'wood', shade: [0.6, 1.1] })), { geometry: softBox(0.075, 0.035, 0.35, 0.01, 1), matrix: place(x, y + 0.33, z), color: '#7a4d2a', kind: 'wood' }]), true, true));
  const board = quiet(finished([{ geometry: softBox(0.026, 0.24, 0.235, 0.006, 1), matrix: place(0, 0.09, 0), color: wood, kind: 'wood', shade: [0.55, 1.1] }, { geometry: softBox(0.024, 0.3, 0.035, 0.006, 1), matrix: place(0, 0.33, 0), color: wood, kind: 'wood' }, { geometry: pipe([[0, 0, -0.09, 0.017], [0, 0.004, 0, 0.019], [0, 0, 0.09, 0.017]], 8, true), matrix: place(0, 0.49, 0), color: '#a8713f', kind: 'wood' }]), true, true); board.position.set(x, y - 0.03, z); board.userData.low = y - 0.03; set.add(board); return board;
}
/** Her hoe: a smooth handle, an iron blade set across its foot. Along y; the edge of the blade is at (0, -0.6, 0.12). */
export function hoe() { const g = quiet(finished([{ geometry: pipe([[0, -0.56, 0, 0.018], [0, -0.2, 0.004, 0.0165], [0, 0.08, -0.003, 0.016], [0, 0.18, 0, 0.0195]], 9, true), matrix: null, color: '#b07a44', kind: 'wood' }, { geometry: turned([[0.03, 0.05], [0.034, 0.02], [0.032, -0.03], [0.0, -0.035]], { across: 12, rows: 5 }), matrix: place(0, -0.545, 0), color: '#6a6e74', kind: 'steel' }, { geometry: new THREE.BoxGeometry(0.16, 0.012, 0.15, 6, 1, 4), matrix: place(0, -0.585, 0.065, { rx: 0.42 }), color: '#8b9097', kind: 'steel' }]), true, true); return g; }
/** A small round basket of cane that catches the flour. Its foot at 0. */
export function basket() { const parts = [], cane = ['#c08a48', '#a8733a', '#d3a05c'], add = (geometry, matrix, color, kind = 'wood') => parts.push({ geometry, matrix, color, kind, shade: [0.8, 1.05] }); for (let i = 0; i < 6; i += 1) add(new THREE.TorusGeometry(0.106 + 0.009 * i, 0.0115, 4, 18).rotateX(Math.PI / 2), place(0, 0.012 + 0.0185 * i, 0), cane[i % 3]); add(new THREE.CircleGeometry(0.108, 14).rotateX(-Math.PI / 2), place(0, 0.008, 0), cane[1]); add(new THREE.TorusGeometry(0.162, 0.014, 5, 20).rotateX(Math.PI / 2), place(0, 0.12, 0), cane[2]); return quiet(finished(parts), true, true); }
/** Her bread shovel: a flat round board on a long handle. The middle of the board at 0, the handle goes along +z; y is up. */
export function peel() { const board = turned([[0.0, 0.009], [0.235, 0.009], [0.25, 0.002], [0.235, -0.007], [0.0, -0.007]], { across: 20, rows: 4 }); board.scale(0.94, 1, 1.08); return quiet(finished([{ geometry: board, matrix: null, color: '#c4935a', kind: 'wood', shade: [0.85, 1.05] }, { geometry: pipe([[0, 0, 0.2, 0.028], [0, 0.002, 0.34, 0.019], [0, 0, 0.9, 0.0185], [0, 0, 1.54, 0.022]], 7, true), matrix: null, color: '#a9743f', kind: 'wood' }]), true, true); }

/** Grains of wheat, each plump with a crease along it. */
export class Grains {
  constructor(set, many = 64) { const g = new THREE.SphereGeometry(1, 10, 7).rotateX(Math.PI / 2), p = g.getAttribute('position'), c = []; for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), dip = Math.exp(-(x * x) * 26) * smooth(y / 0.4) * (1 - z ** 4), slim = 1 - 0.42 * z * z; p.setXYZ(i, x * 0.45 * slim, y * (0.42 - 0.17 * dip) * slim, z * 1.06); const k = 1 - 0.62 * dip - 0.3 * smooth((-z - 0.55) / 0.4), w = 0.28 * smooth((z - 0.75) / 0.25); c.push(mix(k, 1.1, w), mix(k * mix(0.8, 1, k), 1.1, w), mix(k * 0.9, 1.6, w)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); this.mesh = quiet(new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#dd8d17', vertexColors: true, roughness: 0.38, metalness: 0 }), many), true, true); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); this.n = 0; set.add(this.mesh); }
  begin() { this.n = 0; } /** At x, y, z, how long, turned how. */ put(x, y, z, size, turn = 0, tip = 0, roll = 0) { if (size < 0.002 || this.n >= this.mesh.instanceMatrix.count) return; const { o } = this; o.position.set(x, y, z); o.rotation.set(tip, turn, roll, 'YXZ'); o.scale.setScalar(size); o.updateMatrix(); this.mesh.setMatrixAt(this.n, o.matrix); this.n += 1; } end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; }
}
/** The water in the tub: a round of it that shines, with rings that run out from where something went in. */
function pool() {
  const own = { rings: { value: [new THREE.Vector4(0, 0, 9, 0), new THREE.Vector4(0, 0, 9, 0), new THREE.Vector4(0, 0, 9, 0)] }, light: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: { ...own, beat: U.beat, spots: U.spots, skyHue: U.skyHue, sunHue: U.sunHue, sunTo: U.sunTo }, vertexShader: 'varying vec3 vAt; varying vec3 vEye; void main() { vAt = position; vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec4 rings[3]; uniform float beat; uniform sampler2D spots; uniform vec3 skyHue; uniform vec3 sunHue; uniform vec3 sunTo; uniform float light; varying vec3 vAt; varying vec3 vEye;
void main() { vec2 p = vAt.xz; float e = 0.02; vec2 a = p * 1.5 + vec2(beat * 0.03, -beat * 0.021); float h = texture2D(spots, a).g; vec2 lean = vec2(texture2D(spots, a + vec2(e, 0.0)).g - h, texture2D(spots, a + vec2(0.0, e)).g - h) * 0.9; float crest = 0.0; for (int i = 0; i < 3; i += 1) { vec4 r = rings[i]; vec2 d = p - r.xy; float l = length(d) + 1e-4, w = (l - r.z * 0.42) * 46.0, k = r.w * exp(-w * w * 0.05) * exp(-r.z * 1.6); lean += d / l * cos(w) * k * 0.7; crest += k * max(0.0, sin(w)); }
  vec3 up = normalize(vec3(lean.x, 1.0, lean.y)), look = normalize(vEye - vAt), r = reflect(-look, up); float graze = pow(1.0 - clamp(dot(up, look), 0.0, 1.0), 2.6), side = smoothstep(0.42, 0.2, length(p)); vec3 deep = mix(vec3(0.05, 0.2, 0.3), vec3(0.16, 0.42, 0.52), side), sky = mix(vec3(0.95, 0.97, 1.0), skyHue, clamp(r.y, 0.0, 1.0)); vec3 c = mix(deep, sky, clamp(0.2 + graze, 0.0, 1.0)) * light + vec3(0.7, 0.8, 0.85) * crest * 0.5 * light; c += sunHue * light * pow(clamp(dot(r, sunTo), 0.0, 1.0), 90.0) * 2.0; gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }); const mesh = quiet(new THREE.Mesh(new THREE.CircleGeometry(0.46 * TUB, 36).rotateX(-Math.PI / 2), m)); mesh.position.set(...on(SEAT.tub, 0.262)); return { mesh, own };
}

/** Where the water pots stand: [x, z, how big, colour]. */
export const POTS = [[-1.9, -5.3, 0.2, '#b0592c'], [-0.72, -5.0, 0.2, '#a24e26'], [-4.35, -3.4, 0.22, '#b86434']];
export class Yard {
  constructor(set) {
    this.house = house(); this.oven = oven(); this.things = things(); const m = mouth(), w = pool(); this.fire = m.own.fire; this.rings = w.own.rings.value; this.pool = w.own; set.add(this.house, this.oven, this.things, m.mesh, w.mesh);
    // Behind the open door it is dim and warm.
    { const g = new THREE.PlaneGeometry(DOOR.half * 2.3, DOOR.high - HOUSE.floor), k = g.getAttribute('position'), dye = []; for (let i = 0; i < k.count; i += 1) { const v = k.getY(i) > 0 ? 0.05 : 0.11; dye.push(v, v * 0.52, v * 0.28); } g.setAttribute('color', new THREE.Float32BufferAttribute(dye, 3)); this.room = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))); this.room.position.set(DOOR.x, (HOUSE.floor + DOOR.high) / 2, HOUSE.z - 0.42); set.add(this.room); }
    this.stone = stone(); this.lever = lever(); this.gate = gate(set); this.pots = POTS.map(([x, z, r, hue]) => { const p = pot(r, hue), g = new THREE.Group(); g.add(p); g.position.set(x, z < -5.18 && x < HOUSE.x1 ? HOUSE.floor : land(x, z), z); set.add(g); return g; }); set.add(this.stone, this.lever); for (const o of [this.house, this.oven, this.things]) o.frustumCulled = false;
  }
  /** Things as they are: `turn` of the mill, `pull` of the pump's handle, `lift` of the gate (0 to 1), `rock` of each pot. */
  show({ turn = 0, pull = 0, lift = 0, rock = [], fire = 0, light = 1 }) { this.stone.rotation.y = turn; this.lever.rotation.z = -0.1 + 0.55 * pull; this.gate.position.y = this.gate.userData.low + 0.2 * lift; this.pots.forEach((p, i) => { p.rotation.set(0, 0, rock[i] ?? 0); }); this.fire.value = fire; this.pool.light.value = light; }
  remove() { clay?.map?.dispose(); clay?.dispose(); clay = null; }
}
