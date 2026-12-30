/**
 * The courtyard of an old village house: a yard of beaten earth, swept clean and
 * smeared by hand, with a white rangoli; clay walls, red below and pale above,
 * with a border painted in rice white by the women of the house; a carved door
 * of teak and turquoise with warm light behind it; a roof of straw.
 *
 * CLAY is one stuff (`clayStuff`). `cut` says what a piece is:
 *   0  a wall: `uv` is metres along it and up it, and the painting goes by them
 *   1  the ground of the yard, with the rangoli
 *   2  worked clay: the plinth, the stove, the house of the tulsi
 *   3  straw, laid down the slope of the roof
 * It is lit by the moon (the scene's sun, with its shadows), by the sky, and by
 * the fires of angna-stuff.js; the lamp that lights the faces does not touch it.
 * The leaves of the neem let the moon through in spots that move.
 */
import { groundMap } from '../scene/ground-material.js';
import { finished, softBox, turned } from './finish-kit.js';
import { seen, thinned } from './kila-thin.js';
import { place } from './terrain.js';
import { FIRES, G, POOLS, U, mix, quiet, smooth, some } from './angna-stuff.js';

/** The front of the house: where it stands, from where to where, how high; the door and the niche in it (the middle, half as wide, how high). */
export const FRONT = { z: -4.35, x0: -7.4, x1: -1.02, high: 2.42 }, DOOR = { x: -3.02, half: 0.52, high: 1.86 }, NICHE = { x: FIRES[0][0] + 0.0, y: 1.2, half: 0.17, high: 0.4 };
/** The wall behind the yard, and the plinth before the house. */
export const BACKWALL = { z: -5.75, high: 1.62 }, PLINTH = { z: -3.62, high: 0.2 }, RANGOLI = [0.02, -3.32, 0.66];

let clay = null;
/** The lights of a Lambert stuff without all but the first (the moon). */
export const MOONLIT = () => THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= UNROLLED_LOOP_INDEX == 0 ? 1.0 : 0.0;');
/** Spots of moonlight through the neem, at place p of the yard. */
const LEAFSHADE = `float leafShade(vec3 p) { vec2 q = p.xz - vec2(0.42, -1.25) * p.y, w = vec2(sin(beat * 0.5), cos(beat * 0.41)) * 0.022 * (0.4 + wind); float near = smoothstep(4.6, 1.5, length((q - vec2(2.2, -3.2)) * vec2(0.8, 1.0))); float a = texture2D(spots, q * 0.21 + w).g, b = texture2D(spots, q * 0.57 - w * 1.6 + 0.3).b, c = texture2D(spots, q * 0.1 + 0.2).r; return mix(1.0, mix(0.34, 1.12, smoothstep(0.36, 0.6, a * 0.6 + b * 0.3 + c * 0.3)), near); }`;
export function clayStuff() {
  if (clay) return clay;
  const m = clay = new THREE.MeshLambertMaterial({ map: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace), vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide }); m.userData.leafFinished = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 cut; varying vec2 vCut; varying vec3 vOn; varying vec3 vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCut = cut; vOn = position; vUp = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', MOONLIT()).replace('#include <common>', `#include <common>
precision highp float;
uniform mat3 normalMatrix; varying vec2 vCut; varying vec3 vOn; varying vec3 vUp; uniform sampler2D spots; uniform float beat; uniform float wind;
${POOLS}
${LEAFSHADE}
vec3 bend = vec3(0.0), own0 = vec3(0.0); float leaf0 = 1.0, px = 0.001;
float h11(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float inkOf(float d) { return 1.0 - smoothstep(-px, px, d); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, r = b - a; return length(q - r * clamp(dot(q, r) / dot(r, r), 0.0, 1.0)); }
/** The painted border over the red: a row of hills, a line, a creeper with leaves, a line, dots. y from 0 to 0.3. */
float border(vec2 p) {
  float k = 0.0, x = abs(fract(p.x / 0.13) - 0.5) * 0.13; k = max(k, inkOf(abs(p.y - 0.002) - 0.0055)); k = max(k, inkOf(max(p.y - 0.07 + x * 1.02, -p.y + 0.004)) * (1.0 - inkOf(max(p.y - 0.045 + x * 1.02, -p.y + 0.004))));
  k = max(k, inkOf(length(vec2(x - 0.065, p.y - 0.056)) - 0.0085)); k = max(k, inkOf(abs(p.y - 0.093) - 0.0045));
  float w = 0.024 * sin(p.x * 24.166); k = max(k, inkOf(abs(p.y - 0.155 - w) * 0.86 - 0.0045)); float c = floor(p.x / 0.13 + 0.5), s = mod(c, 2.0) * 2.0 - 1.0; vec2 q = vec2(p.x - c * 0.13, (p.y - 0.155) * 1.0); { float side = floor(p.x / 0.065); vec2 l = vec2(p.x - (side + 0.5) * 0.065, p.y - 0.155 - 0.024 * sin((side + 0.5) * 0.065 * 24.166)); float up = mod(side, 2.0) < 0.5 ? 1.0 : -1.0; l.y *= -up; l = mat2(0.8, 0.6, -0.6, 0.8) * (l - vec2(0.0, 0.026)); k = max(k, inkOf((length(l * vec2(1.0, 2.1)) - 0.021) * 0.6)); }
  k = max(k, inkOf(abs(p.y - 0.217) - 0.0045)); k = max(k, inkOf(length(vec2(fract(p.x / 0.05) * 0.05 - 0.025, p.y - 0.243)) - 0.0085)); return k; }
/** A flower with eight petals inside two rings, one across. */
float flower(vec2 p, float r) { float l = length(p), a = atan(p.y, p.x), pet = abs(sin(a * 4.0)); float k = inkOf(abs(l - r) - 0.006); k = max(k, inkOf((l - r * (0.24 + 0.58 * pow(pet, 0.7))) * 0.6) * (1.0 - inkOf((l - r * (0.12 + 0.52 * pow(pet, 0.9))) * 0.6))); k = max(k, inkOf(l - r * 0.13)); float n = 24.0, b = (fract(a / 6.28318 * n) - 0.5) / n * 6.28318 * l; k = max(k, inkOf(length(vec2(b, l - r * 1.17)) - r * 0.045)); return k; }`)
      .replace('#include <map_fragment>', `{
  float kind = floor(vCut.x + 0.5); vec2 p = vMapUv; px = max(fwidth(p.x), fwidth(p.y)) * 0.75 + 0.0002; vec3 c = vec3(1.0);
  vec4 n0 = texture2D(spots, p * 0.17), n1 = texture2D(spots, p * vec2(0.61, 0.53) + 0.37), n2 = texture2D(spots, p * vec2(2.3, 2.7) + 0.11); float soot = 0.0;
  // How the clay leans: the hand has smeared it in short arcs.
  { float e = 0.012; vec2 q = p * 1.35 + vec2(0.02 * sin(p.y * 9.0), 0.0); float a = texture2D(spots, q).g; bend.xy = vec2(texture2D(spots, q + vec2(e, 0.0)).g - a, texture2D(spots, q + vec2(0.0, e)).g - a) * 1.9; vec2 r = p * 5.3; a = texture2D(spots, r).b; bend.xy += vec2(texture2D(spots, r + vec2(e, 0.0)).b - a, texture2D(spots, r + vec2(0.0, e)).b - a) * 0.8; }
  vec3 photo = texture2D(map, p * 0.55).rgb; float grain = dot(photo, vec3(0.333)); grain = clamp(grain / 0.62, 0.55, 1.4);
  if (kind < 0.5) {
    // Doors and niches are cut out.
    if (vCut.y < 0.5) { vec2 d = vec2(abs(p.x - ${DOOR.x.toFixed(3)}), p.y); if (d.x < ${DOOR.half.toFixed(3)} && d.y < ${DOOR.high.toFixed(3)}) discard; vec2 a = vec2(p.x - ${NICHE.x.toFixed(3)}, p.y - ${NICHE.y.toFixed(3)}); float top = ${(NICHE.high - NICHE.half).toFixed(3)}; if (a.y > 0.0 && abs(a.x) < ${NICHE.half.toFixed(3)} && (a.y < top || length(vec2(a.x, (a.y - top) * 0.92)) < ${NICHE.half.toFixed(3)})) discard; }
    float dado = 0.5 + 0.012 * (n1.r - 0.5), low = 1.0 - smoothstep(-px, px + 0.004, p.y - dado); c = mix(vec3(0.56, 0.43, 0.3), vec3(0.3, 0.085, 0.046), low); c *= mix(0.86, 1.14, n0.r) * mix(0.9, 1.1, n1.g); c = mix(c, vec3(0.5, 0.36, 0.25), 0.55 * smoothstep(0.6, 0.85, n1.b) * (1.0 - low)); c = mix(c, vec3(0.26, 0.17, 0.12), 0.65 * (1.0 - smoothstep(0.02, 0.2 + 0.12 * n1.r, p.y)));
    float paint = border(p - vec2(0.0, dado)); { vec2 q = vec2(p.x + 0.14, p.y - 1.13); float id = floor(q.x / 1.18 + 0.5); q.x -= id * 1.18; if (vCut.y > 0.5) paint = max(paint, flower(q, 0.17)); }
    if (vCut.y < 0.5) { vec2 d = vec2(abs(p.x - ${DOOR.x.toFixed(3)}) - ${(DOOR.half + 0.1).toFixed(3)}, p.y - ${(DOOR.high + 0.1).toFixed(3)}); float e = max(d.x, d.y); if (e > -0.02) paint = p.y < dado + 0.27 && e < 0.13 ? 0.0 : paint; paint = max(paint, inkOf(abs(e - 0.015) - 0.006)); paint = max(paint, inkOf(abs(e - 0.105) - 0.006)); float run = d.x > d.y ? p.y : p.x; paint = max(paint, inkOf(length(vec2(fract(run / 0.075) * 0.075 - 0.0375, e - 0.06)) - 0.019)); 
      vec2 a = vec2(p.x - ${NICHE.x.toFixed(3)}, p.y - ${NICHE.y.toFixed(3)}); float top = ${(NICHE.high - NICHE.half).toFixed(3)}, r = a.y < top ? max(abs(a.x), -a.y) : length(vec2(a.x, a.y - top)); if (a.y > -0.12) { paint = max(paint, inkOf(abs(r - ${(NICHE.half + 0.045).toFixed(3)}) - 0.006) * step(-0.03, a.y)); float ang = a.y < top ? a.y / ${(NICHE.half + 0.09).toFixed(3)} : atan(a.y - top, abs(a.x)) + top / ${(NICHE.half + 0.09).toFixed(3)}; paint = max(paint, inkOf(length(vec2((fract(ang / 0.26) - 0.5) * 0.26 * ${(NICHE.half + 0.09).toFixed(3)}, r - ${(NICHE.half + 0.09).toFixed(3)})) - 0.0165) * step(-0.0, a.y)); } }
    // Rice paste: thick here, rubbed off there.
    float rub = smoothstep(0.2, 0.42, 0.55 * n2.g + 0.45 * n1.b + 0.12); c = mix(c, vec3(0.86, 0.82, 0.72) * mix(0.86, 1.05, n2.b), paint * mix(0.45, 0.95, rub));
  } else if (kind < 1.5) {
    // Beaten earth: broad, soft arcs where the hand has gone with the wet clay, one row over the other.
    vec2 q = p / vec2(0.62, 0.4); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0) + 0.3 * h11(row); vec2 f = fract(q) - vec2(0.5, 1.1); float arc = length(f * vec2(1.0, 0.8)) + 0.05 * (n1.g - 0.5), streak = 0.5 + 0.5 * sin(arc * 58.0 + n2.r * 2.0); c = mix(vec3(0.25, 0.17, 0.12), vec3(0.34, 0.238, 0.165), n0.r); c *= mix(0.9, 1.1, n1.g) * (1.0 + 0.07 * (streak - 0.5) * smoothstep(0.03, 0.008, px)) * mix(1.06, 0.94, smoothstep(0.5, 1.15, arc)); c *= 1.0 - 0.25 * smoothstep(0.62, 0.8, n1.r);
    // The rangoli: let fall from the fingers, so its edges are of grains.
    vec2 g = p - vec2(${RANGOLI[0]}, ${-RANGOLI[1]}); float R = ${RANGOLI[2]}, l = length(g), k = 0.0, powder = (texture2D(spots, p * 9.0).b - 0.5) * 0.014; vec3 dye = vec3(0.92, 0.9, 0.86); if (l < R * 1.45) { float a = atan(g.y, g.x), wob = powder; float p8 = abs(sin(a * 4.0)), p8b = abs(cos(a * 4.0));
      float out8 = l - R * (0.42 + 0.5 * pow(p8, 0.75)), in8 = l - R * (0.36 + 0.46 * pow(p8, 0.9)); k = max(k, inkOf(out8 * 0.62 + wob) * (1.0 - inkOf(in8 * 0.62 + wob))); float b0 = l - R * (0.42 + 0.27 * pow(p8b, 0.8)), b1 = l - R * (0.365 + 0.255 * pow(p8b, 0.95)); k = max(k, inkOf(b0 * 0.7 + wob) * (1.0 - inkOf(b1 * 0.7 + wob)) * (1.0 - inkOf(in8 * 0.62)));
      k = max(k, inkOf(abs(l - R * 0.3) - 0.011 + wob)); k = max(k, inkOf(abs(l - R * 1.06) - 0.011 + wob)); float n = 32.0, t = (fract(a / 6.28318 * n) - 0.5) / n * 6.28318 * l; k = max(k, inkOf(length(vec2(t, l - R * 1.17)) - 0.024 + wob)); n = 16.0; t = (fract(a / 6.28318 * n + 0.5) - 0.5) / n * 6.28318 * l; k = max(k, inkOf(length(vec2(t, l - R * 1.3)) * 1.0 - 0.034 + wob) ); { float n3 = 6.0, a3 = abs(sin(a * 3.0)); k = max(k, inkOf((l - R * 0.24 * (0.35 + 0.65 * a3)) * 0.7 + wob)); }
      // Two of its fields are filled with colour: marigold in the petals, rose in the small ones.
      float fill = inkOf(in8 * 0.62 + 0.02 + wob) * (1.0 - inkOf(l - R * 0.345)), small = inkOf(b1 * 0.7 + 0.014 + wob) * (1.0 - inkOf(l - R * 0.345)); c = mix(c, vec3(0.8, 0.36, 0.05), 0.72 * fill * (1.0 - small)); c = mix(c, vec3(0.62, 0.07, 0.17), 0.75 * small); }
    k *= mix(0.72, 1.0, texture2D(spots, p * 3.7).b); c = mix(c, dye, 0.93 * k); bend.xy *= 0.55 * (1.0 - 0.6 * k);
  } else if (kind < 2.5) { c = vec3(0.47, 0.31, 0.2) * vColor * mix(0.86, 1.14, n1.g) * mix(0.93, 1.07, n2.b); }
  else {
    // Straw: long thin stalks down the slope, in layers whose ends show.
    float lay0 = fract(p.y / 0.34 + 0.1 * n1.r + 0.05 * texture2D(spots, vec2(p.x * 3.0, 0.3)).b), st = texture2D(spots, vec2(p.x * 5.1, p.y * 0.21)).b, s2 = texture2D(spots, vec2(p.x * 11.0 + 0.3, p.y * 0.37 + 0.2)).g; c = mix(vec3(0.3, 0.225, 0.135), vec3(0.62, 0.5, 0.32), 0.55 * st + 0.45 * s2) * mix(0.62, 1.12, lay0) * mix(0.82, 1.12, n0.r); bend.xy = vec2((st - 0.5) * 1.5 + (s2 - 0.5), 0.0); }
  c *= mix(1.0, grain, kind < 2.5 ? 0.5 : 0.0); if (kind < 1.5 || kind > 2.5) c *= vColor; diffuseColor.rgb = c; leaf0 = leafShade(vOn);
  // From the plane of the surface to the yard.
  vec3 up = normalize(vUp), side = kind > 0.5 && kind < 1.5 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(up.z, 0.0, -up.x) + vec3(0.0001, 0.0, 0.0)), rise = kind > 0.5 && kind < 1.5 ? vec3(0.0, 0.0, -1.0) : normalize(cross(up, side)); own0 = normalize(up - side * bend.x - rise * bend.y); }`)
      .replace('#include <color_fragment>', '')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normalMatrix * own0) * (dot(normalMatrix * own0, vViewPosition) < 0.0 && !gl_FrontFacing ? -1.0 : 1.0);')
      .replace('#include <opaque_fragment>', 'outgoingLight -= reflectedLight.directDiffuse * (1.0 - min(1.0, leaf0)); outgoingLight += reflectedLight.directDiffuse * max(0.0, leaf0 - 1.0) + diffuseColor.rgb * pools(vOn, own0);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'angna-clay'; return m;
}
export const forgetClay = () => { clay?.map?.dispose(); clay?.dispose(); clay = null; };

/** Lists that become one mesh of clay. */
export class Clay {
  at = []; uv = []; cut = []; paint = []; index = [];
  /** A sheet of `rows` by `cols`; `fn(i, j)` gives [x, y, z, u, v, light]. */
  sheet(rows, cols, fn, kind, own = 0, flip = false) { const f = this.at.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1) { const [x, y, z, u, v, k = 1] = fn(i / rows, j / cols); this.at.push(x, y, z); this.uv.push(u, v); this.cut.push(kind, own); this.paint.push(...(Array.isArray(k) ? k : [k, k, k])); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < cols; j += 1) { const a = f + i * (cols + 1) + j, b = a + cols + 1; this.index.push(...(flip ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); } }
  /** A thing turned on the wheel or worked by hand, already in its place. */
  add(g, light = [1, 1, 1], kind = 2) { const f = this.at.length / 3, p = g.getAttribute('position'), t = g.getAttribute('uv'), s = g.userData.spread ?? [0.5, 0.5]; for (let i = 0; i < p.count; i += 1) { this.at.push(p.getX(i), p.getY(i), p.getZ(i)); this.uv.push((t ? t.getX(i) : 0) * s[0], (t ? t.getY(i) : 0) * s[1]); this.cut.push(kind, 0); this.paint.push(...light); } for (let i = 0; i < g.index.count; i += 1) this.index.push(g.index.getX(i) + f); g.dispose(); }
  done() { const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', this.at, 3], ['uv', this.uv, 2], ['cut', this.cut, 2], ['color', this.paint, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(this.index); g.computeVertexNormals(); return g; }
}
/** Nothing here was built with a ruler. */
export const wobble = (x, y) => 0.017 * Math.sin(x * 1.9 + 0.7 * Math.sin(y * 2.3)) + 0.011 * Math.sin(x * 4.7 + y * 2.9) + 0.006 * Math.sin(x * 9.1 - y * 6.3);

export class House {
  constructor(set) {
    const c = new Clay();
    // The yard.
    c.sheet(14, 22, (a, b) => { const x = mix(-8, 8, b), z = mix(-6.1, 2.6, a), k = 1 - 0.45 * smooth((-4.9 - z) / 0.8) - 0.25 * smooth((-3.35 - z) / 0.35) * smooth((-1.0 - x) / 0.3); return [x, G + 0.006 * Math.sin(x * 2.1 + z) * Math.sin(z * 1.7), z, x, -z, k]; }, 1);
    // The wall behind the yard: its top is rounded and uneven, washed by many rains.
    const ridge = (x) => BACKWALL.high + 0.05 * Math.sin(x * 1.3 + 0.6) + 0.025 * Math.sin(x * 3.7), profile = (k, high) => (k < 0.72 ? [0.05 * (1 - k / 0.72) ** 2, (k / 0.72) * (high - 0.1)] : (() => { const a = ((k - 0.72) / 0.28) * Math.PI * 0.86; return [-0.13 + 0.13 * Math.cos(a), high - 0.1 + 0.1 * Math.sin(a)]; })());
    c.sheet(16, 46, (a, b) => { const x = mix(-1.6, 8.2, b), high = ridge(x), [o, y] = profile(a, high); return [x, y, BACKWALL.z + o + wobble(x, y), x, y, mix(0.72, 1, smooth(y / 0.3)) * mix(1, 1.15, smooth((y - high + 0.12) / 0.1))]; }, 0, 1, true);
    // The side of the yard on the right, half in the shade of the neem.
    c.sheet(14, 26, (a, b) => { const z = mix(-5.9, 1.5, b), high = ridge(z * 1.7 + 3), [o, y] = profile(a, high); return [5.3 - o + wobble(z + 5, y), y, z, z + 11.2, y, mix(0.72, 1, smooth(y / 0.3))]; }, 0, 1, true);
    // The front of the house, its corner, and the plinth.
    c.sheet(12, 42, (a, b) => { const x = mix(FRONT.x0, FRONT.x1, b), y = a * FRONT.high; return [x, y, FRONT.z + wobble(x, y), x, y, mix(0.75, 1, smooth((y - PLINTH.high) / 0.25)) * mix(1, 0.5, smooth((y - 1.75) / 0.6))]; }, 0, 0, true);
    c.sheet(12, 8, (a, b) => { const z = mix(FRONT.z, BACKWALL.z - 0.4, b), y = a * FRONT.high; return [FRONT.x1 + wobble(z, y) * 0.6, y, z + (b === 0 ? wobble(FRONT.x1, y) : 0), FRONT.x1 - (z - FRONT.z), y, 0.85]; }, 0, 2, true);
    const edge = 0.055, step = [[FRONT.z, PLINTH.high], [PLINTH.z - edge, PLINTH.high], [PLINTH.z - edge * 0.3, PLINTH.high - edge * 0.3], [PLINTH.z, PLINTH.high - edge], [PLINTH.z + 0.012, 0.0]]; c.sheet(step.length - 1, 40, (a, b) => { const x = mix(FRONT.x0, FRONT.x1 + 0.12, b), [z, y] = step[Math.round(a * (step.length - 1))]; return [x, y + 0.004 * Math.sin(x * 5), z + 0.012 * Math.sin(x * 2.3), x, z * 1.0 + y, [1.02, 0.96, 0.92].map((v) => v * (y < 0.01 ? 0.62 : 1))]; }, 2, 0, false);
    c.sheet(1, 4, (a, b) => [FRONT.x1 + 0.12, a * PLINTH.high, mix(PLINTH.z, FRONT.z - 0.1, b), b, a, 0.7], 2, 0, true);
    // The hollow of the niche.
    { const n = 14, r = NICHE.half, top = NICHE.high - r, ring = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [Math.cos(a) * r, top + Math.sin(a) * r]; }), line = [[r, 0], ...ring, [-r, 0], [r, 0]]; c.sheet(3, line.length - 1, (a, b) => { const [x, y] = line[Math.round(b * (line.length - 1))], k = [1.04, 0.97, 0.8, 0][Math.round(a * 3)], deep = [0.012, -0.07, -0.13, -0.15][Math.round(a * 3)]; return [NICHE.x + x * k, NICHE.y + (y - 0.12) * k + 0.12, FRONT.z + wobble(NICHE.x + x, NICHE.y + y) + deep, x, y + a * 0.2, [1.3, 1.15, 0.95]]; }, 2, 0, false); c.sheet(1, 6, (a, b) => { const x = mix(-r * 1.08, r * 1.08, b); return [NICHE.x + x, NICHE.y + 0.002, FRONT.z + wobble(NICHE.x + x, NICHE.y) + mix(-0.13, 0.02, a), x, a * 0.2, [1.3, 1.15, 0.95]]; }, 2); }
    // The roof: a thick coat of straw that hangs over the plinth, and its ragged edge.
    const EAVE = [2.13, -3.42], TOP = [3.32, -5.7]; c.sheet(7, 30, (a, b) => { const x = mix(FRONT.x0 - 0.4, FRONT.x1 + 0.34, b), k = a, bow = 0.07 * Math.sin(Math.PI * k), end = smooth((x - FRONT.x1 - 0.1) / 0.26); return [x, mix(EAVE[0], TOP[0], k) + bow + 0.018 * Math.sin(x * 3.1 + k * 4) - 0.1 * end, mix(EAVE[1], TOP[1], k), x, k * 2.6, 1]; }, 3, 0, false);
    c.sheet(3, 60, (a, b) => { const x = mix(FRONT.x0 - 0.4, FRONT.x1 + 0.3, b), k = a; return [x, EAVE[0] + 0.012 - 0.15 * k - 0.02 * some(Math.round(b * 60), 901) * (k > 0.9 ? 1.6 : 0), EAVE[1] + 0.012 - 0.05 * k, x, 2.8 + k * 0.17, mix(1.12, 0.5, k)]; }, 3, 0, false);
    c.sheet(1, 40, (a, b) => { const x = mix(FRONT.x0 - 0.4, FRONT.x1 + 0.3, b); return [x, EAVE[0] - 0.14 + a * 0.55, EAVE[1] - 0.04 - a * 1.05, x, 3 + a, 0.3]; }, 3, 0, true);
    c.sheet(1, 6, (a, b) => [FRONT.x1 + 0.33 - 0.03 * a, mix(EAVE[0], TOP[0], b) - 0.12 * a - 0.09, mix(EAVE[1], TOP[1], b), b * 2.6, a * 0.2, 0.55], 3, 0, true);
    this.mesh = quiet(new THREE.Mesh(c.done(), clayStuff()), true); set.add(this.mesh);
    set.add(this.straws(EAVE)); this.door(set);
  }
  /** The ends of the straw along the eave: thin blades, some long, some short. */
  straws([y, z]) {
    const at = [], n = 520, paint = []; for (let i = 0; i < n; i += 1) { const x = mix(FRONT.x0 - 0.4, FRONT.x1 + 0.3, some(i, 911)), l = 0.05 + 0.1 * some(i, 912) ** 2, w = 0.004 + 0.004 * some(i, 913), s = 0.06 * (some(i, 914) - 0.5), y0 = y - 0.1 - 0.05 * some(i, 915), z0 = z + 0.0 + 0.012 * some(i, 916), v = 0.5 + 0.6 * some(i, 917); at.push(x - w, y0, z0, x + w, y0, z0, x + s, y0 - l, z0 + 0.03 * (some(i, 918) - 0.3)); for (let q = 0; q < 3; q += 1) paint.push(0.42 * v, 0.36 * v, 0.27 * v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(paint, 3)); return quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })));
  }
  /** Two carved leaves in a carved frame; the right one stands a little open, and there is light behind it. */
  door(set) {
    const { x, half, high } = DOOR, z = FRONT.z, y0 = PLINTH.high, H = high - y0, wood = (g, m, color, shade = [0.72, 1.05]) => ({ geometry: g, matrix: m, color, shade, kind: 'wood' }), parts = [], TEAK = '#6e4226', TURQ = '#145a63', BRASS = '#d79a3e', leaf = (s, open) => { const o = [], w = half - 0.02, add = (g, X, Y, Z, color, kind = 'wood', how = {}) => o.push({ geometry: g, matrix: place(X, Y, Z, how), color, kind, shade: [0.75, 1.05] }); add(softBox(w, H - 0.03, 0.045, 0.008, 1), 0, H / 2, 0, TEAK); for (let r = 0; r < 4; r += 1) { const h = (H - 0.16) / 4, cy = 0.06 + h * (r + 0.5) + 0.012 * r; add(softBox(w - 0.13, h - 0.035, 0.03, 0.012, 2), 0, cy, 0.022, TURQ, 'painted'); add(softBox(w - 0.25, h - 0.15, 0.026, 0.012, 2), 0, cy, 0.04, '#1f747a', 'painted'); add(turned([[0, 0.012], [0.014, 0.01], [0.021, 0.003], [0.022, 0]], { across: 10, rows: 4 }), 0, cy, 0.052, BRASS, 'brass', { rx: Math.PI / 2 }); } for (let r = 0; r <= 4; r += 1) for (const q of [-1, 1]) add(new THREE.SphereGeometry(0.0125, 7, 5), q * (w / 2 - 0.032), 0.045 + ((H - 0.11) / 4) * r, 0.025, BRASS, 'brass'); add(new THREE.TorusGeometry(0.036, 0.006, 5, 16), -s * (w / 2 - 0.075), H * 0.5, 0.045, BRASS, 'brass'); const M = new THREE.Matrix4().makeTranslation(x + s * half, y0, z - 0.09).multiply(new THREE.Matrix4().makeRotationY(open)).multiply(new THREE.Matrix4().makeTranslation(-s * (w / 2 + 0.01), 0, 0)); for (const p of o) p.matrix = M.clone().multiply(p.matrix); return o; };
    parts.push(...leaf(-1, -0.12), ...leaf(1, -0.95));
    // The frame: two posts with rings, a beam with a row of carved leaves, a small shelf above.
    for (const s of [-1, 1]) { parts.push(wood(softBox(0.12, H + 0.02, 0.15, 0.014, 1), place(x + s * (half + 0.03), y0 + H / 2, z + 0.0), TEAK)); for (let i = 0; i < 9; i += 1) parts.push(wood(softBox(0.076, 0.1, 0.03, 0.02, 1), place(x + s * (half + 0.03), y0 + 0.12 + i * 0.176, z + 0.078, { rz: i % 2 ? 0.0 : Math.PI / 4, sx: i % 2 ? 1 : 0.78, sy: i % 2 ? 1 : 0.78 }), i % 2 ? '#7f4e2d' : '#96602f')); }
    parts.push(wood(softBox(half * 2 + 0.34, 0.16, 0.18, 0.016, 1), place(x, high + 0.03, z), TEAK)); for (let i = 0; i < 11; i += 1) parts.push({ geometry: new THREE.SphereGeometry(0.05, 10, 7), matrix: place(x + (i - 5) * 0.112, high + 0.03, z + 0.088, { sx: 0.8, sy: 1.15, sz: 0.36 }), color: i % 2 ? '#96602f' : '#7f4e2d', kind: 'wood', shade: [0.8, 1.1] }); parts.push(wood(softBox(half * 2 + 0.46, 0.05, 0.25, 0.014, 1), place(x, high + 0.135, z + 0.02), '#7a4a2a'));
    this.wood = thinned(seen(finished(parts, { casts: false, takes: false })), 0.38); set.add(this.wood);
    // Behind it: a lit room. Warm, brighter below, nothing in it.
    const g = new THREE.PlaneGeometry(half * 2.2, H), k = g.getAttribute('position'), dye = []; for (let i = 0; i < k.count; i += 1) { const v = 0.55 + 0.45 * (0.5 - k.getY(i) / H); dye.push(0.95 * v, 0.36 * v, 0.075 * v); } g.setAttribute('color', new THREE.Float32BufferAttribute(dye, 3)); const room = quiet(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))); room.position.set(x, y0 + H / 2, z - 0.5); set.add(room);
  }
}
