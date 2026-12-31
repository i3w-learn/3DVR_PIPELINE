/**
 * The ground of the farm yard, the hen's own field, and the water that comes to it.
 *
 * GROUND. One sheet over `land` (fasal-stuff.js): beaten earth, swept in broad soft arcs, with
 * grass coming in from its edges; behind the yard the great field. Photographs of sand, plaster and
 * grass, each read at two sizes, so that no tile is seen to repeat. Dark where things stand on it.
 *
 * FIELD. A plot IN the ground, with low round banks grown over with grass; the ground sheet has a hole
 * there, and outside the banks the field's own sheet takes the ground's colour, so no seam is seen. Its three rows are numbers (`U.rows`): how far a row is opened
 * by the hoe, how far closed again over the grain, how far the water has come. The shape, the light on
 * it and its colour all come from the same sum (`SOIL`), so a furrow opens exactly where the blade
 * goes, and lies dark and shining where the water has been.
 *
 * WATER. A strip along the channel, and one along the rows; each spot knows how far it is from
 * the little gate, and the water is there as far as it has run (`reach`).
 *
 * Registers nothing.
 */
import { groundMap } from '../scene/ground-material.js';
import { BED, CHANNEL, SEAT, TAU, U, V, bed, clamp01, land, mix, quiet, some } from './fasal-stuff.js';

/** The soft dark where a thing stands on the ground: x, z, how wide, how dark. */
const FEET = Array.from({ length: 14 }, () => new THREE.Vector4(0, -99, 1, 0));
export const feet = { value: FEET };

/** The field's outline, for the pictures: its left front corner, how that edge and the right one run back, and how deep it is. */
const [FX, FR, FZ] = BED.front, [BX, BR, BZ] = BED.back, DEEP = FZ - BZ, WIDE = (FR - FX + BR - BX) / 2, f3 = (v) => v.toFixed(3);
const HELP = `uniform sampler2D spots; uniform vec4 rows[3]; uniform float beat; uniform float wind; uniform vec4 feet[${FEET.length}]; uniform float shade; uniform float great;
float ease(float a, float b, float x) { return smoothstep(a, b, x); }
/** Metres outside the edge of the plot at (u, v); inside it is less than 0. Its corners are round, its edge was drawn by a hoe and not by a rule. */
float outside(vec2 b) { vec2 m = (abs(b - 0.5) - 0.5) * vec2(${f3(WIDE)}, ${f3(DEEP)}) + 0.16; float wob = texture2D(spots, b * vec2(0.37, 0.33) + 0.2).g - 0.5 + 0.6 * (texture2D(spots, b * vec2(1.3, 1.15)).b - 0.5); return length(max(m, 0.0)) + min(max(m.x, m.y), 0.0) - 0.16 + 0.085 * wob; }
/** The place (u, v) of the plot that lies under (x, z). */
vec2 plot(vec2 p) { float v = (${f3(FZ)} - p.y) / ${f3(DEEP)}, l = mix(${f3(FX)}, ${f3(BX)}, v), r = mix(${f3(FR)}, ${f3(BR)}, v); return vec2((p.x - l) / (r - l), v); }
/** How high the earth of the field lies over the floor of the plot, at (u, v); y and z: how freshly turned, how wet; w: metres outside. */
vec4 soil(vec2 p) {
  float h = 0.0, fresh = 0.0, wet = 0.0, lump = texture2D(spots, p * vec2(1.7, 1.3)).g - 0.5, crumb = texture2D(spots, p * vec2(4.3, 3.7) + 0.3).b - 0.5, d = outside(p);
  for (int i = 0; i < 3; i += 1) { vec4 r = rows[i]; float at = 0.17 + 0.33 * float(i), q = p.y - at - 0.016 * sin(p.x * 11.0 + float(i) * 2.0) - 0.024 * lump, w = p.x, open = ease(-0.02, 0.05, r.x - w) * ease(0.02, 0.06, p.x - 0.045) * ease(0.985, 0.94, p.x), shut = ease(-0.03, 0.06, r.y - w), a = abs(q);
    float dip = exp(-q * q * 420.0), side = exp(-(a - 0.1) * (a - 0.1) * 620.0) * (1.0 + 1.6 * crumb); h += open * mix(-0.08 * dip + 0.05 * side, -0.03 * dip + 0.036 * side, shut); fresh = max(fresh, open * ease(0.17, 0.08, a) * mix(1.0, 0.7, shut));
    float come = ease(-0.17, 0.03, r.z - p.x + 0.05 * crumb); wet = max(wet, come * ease(0.17, 0.05, a + 0.07 * lump) * r.w); wet = max(wet, come * r.w * 0.8 * ease(0.0, 1.0, r.z - 1.0)); }
  // The furrow along the left edge, by which the water comes in.
  { float q = p.x - 0.045, dip = exp(-q * q * 3400.0) * ease(0.1, 0.15, p.y) * ease(0.9, 0.85, p.y); h -= 0.05 * dip; wet = max(wet, ease(0.075, 0.03, abs(q)) * ease(-0.1, 0.15, max(rows[0].z, max(rows[1].z, rows[2].z))) * rows[0].w * ease(0.06, 0.13, p.y) * ease(0.94, 0.86, p.y)); }
  h += 0.05 * lump + 0.022 * crumb;
  // Round banks of trodden earth all about it; one gap, where the water comes in.
  float gap = exp(-pow((p.y - 0.142) / 0.055, 2.0)) * step(p.x, 0.3), high = 0.062 * (0.8 + 1.1 * (texture2D(spots, p * vec2(0.9, 0.8) + 0.1).b - 0.2)) + 0.02 * lump, bank = exp(-pow((d - 0.075) / 0.075, 2.0)) * high * (1.0 - gap), rim = ease(-0.05, 0.05, d);
  h = mix(h, ${f3(BED.deep)} * (1.0 - gap), rim) + bank - 0.07 * ease(0.17, 0.27, d);
  return vec4(h, fresh, wet, d);
}`;
/** The colour of the yard's own ground at (x, z): beaten earth, grass, the great field; it also sets how it leans (own0) and shines. */
const YARD = `
vec3 yard(vec2 p, vec3 up) {
  vec4 n0 = texture2D(spots, p * 0.071), n1 = texture2D(spots, p * 0.23 + 0.31), n2 = texture2D(spots, p * 0.93 + 0.17); float grain = dot(texture2D(map, p * 0.83).rgb + texture2D(map, p * mat2(0.8, 0.6, -0.6, 0.8) * 0.31).rgb, vec3(0.333)) * 1.9, fine = texture2D(plain, p * 1.7).r;
  // Beaten earth, swept: broad soft arcs, never a line.
  vec2 q = p / vec2(1.5, 1.05); float row = floor(q.y); q.x += 0.5 * mod(row, 2.0); vec2 f = fract(q) - vec2(0.5, 1.15); float arc = length(f), sweep = 0.5 + 0.5 * sin(arc * 34.0 + n2.r * 3.0 + n1.g * 4.0);
  vec3 c = mix(vec3(0.33, 0.205, 0.118), vec3(0.47, 0.315, 0.19), n0.r * 0.6 + n1.g * 0.4) * mix(0.88, 1.09, n2.g) * (0.97 + 0.05 * sweep * ease(-9.0, -4.0, p.y)); c *= mix(0.84, 1.12, clamp(grain - 0.35, 0.0, 1.2)) * mix(0.93, 1.05, fine);
  // Grass comes in from the sides, thin first.
  float far = max(ease(2.7, 5.4, abs(p.x + 0.2) - 0.5 * n0.g), ease(-5.9, -7.2, p.y + 1.1 * (n1.r - 0.5))), near = ease(-1.75, -1.0, p.y + 0.35 * n1.r), ring = ease(0.5, 0.12, outside(plot(p))) * ease(0.35, 0.65, n1.b + 0.35 * n2.g) * 0.8, green = clamp(max(max(far, near), ring) * 1.5 - 1.0 + n1.g * 0.55 + n2.b * 0.4, 0.0, 1.0); green = ease(0.15, 0.75, green);
  vec3 g = texture2D(grass, p * 0.55).rgb * texture2D(grass, p * 0.17 + 0.3).g * 3.1; g = mix(g * vec3(1.18, 1.0, 0.62), g * vec3(0.92, 1.02, 0.6), n0.g); c = mix(c, g, green);
  // The great field: rows of wheat far off, green or gold as its time is.
  float field0 = ease(-7.5, -8.1, p.y + 0.3 * (n1.g - 0.5)); wide0 = field0; if (field0 > 0.0) { float t = n0.g * 0.6 + n1.b * 0.4; vec3 young = mix(vec3(0.16, 0.27, 0.045), vec3(0.3, 0.41, 0.09), t), ripe = mix(vec3(0.62, 0.38, 0.09), vec3(0.88, 0.6, 0.2), t); c = mix(c, mix(young, ripe, clamp(great * 1.4 - 0.4 * n0.r, 0.0, 1.0)) * mix(0.86, 1.1, n2.g), field0); }
  float damp = 0.0; { vec2 w = p - vec2(${f3(SEAT.pump[0] - 0.1)}, ${f3(SEAT.pump[1] + 0.3)}); damp = ease(0.62, 0.2, length(w * vec2(1.0, 1.3)) + 0.4 * (n1.g - 0.5)); } c *= 1.0 - 0.5 * damp; shine0 = damp * 0.4;
  float a0 = texture2D(spots, p * 2.1).g; own0 = normalize(up + vec3(texture2D(spots, p * 2.1 + vec2(0.02, 0.0)).g - a0, 0.0, texture2D(spots, p * 2.1 + vec2(0.0, 0.02)).g - a0) * (0.9 - 0.4 * green)); return c;
}`;
/** The shade of leaves on the ground, with sun falling through: under the tree, and from the side at our feet. Also the terrace takes it (fasal-ghar.js). */
export const LEAFY = `
vec3 leafy(vec2 p) { vec4 n1 = texture2D(spots, p * 0.23 + 0.31); float roof = max(smoothstep(1.3, 0.55, length((p - vec2(3.2, -3.9)) / vec2(2.0, 1.7))), max(smoothstep(-1.1, -2.6, p.x + 0.7 * n1.g) * smoothstep(-2.6, -1.7, p.y), smoothstep(1.1, 2.4, p.x - 0.7 * n1.g) * smoothstep(-2.6, -1.7, p.y)));
  vec2 a = p + 0.05 * wind * vec2(sin(beat * 0.9 + p.y), cos(beat * 0.7 + p.x)); float n = 0.6 * texture2D(spots, a * 0.62).g + 0.4 * texture2D(spots, a * 1.7 + 0.2).b; return mix(vec3(1.0), mix(vec3(0.46, 0.49, 0.6), vec3(1.04, 1.02, 0.96), smoothstep(0.5, 0.6, n)), roof * 0.92 * dapple); }`;
const TAKES = 'uniform mat3 normalMatrix; varying vec3 vOn; varying vec2 vBed; varying vec3 vUp;';

/** Both the ground and the field: `field` true for the second. */
function earth(field) {
  const m = new THREE.MeshLambertMaterial({ map: groundMap('sand_color.jpg', 1, THREE.SRGBColorSpace), side: field ? THREE.DoubleSide : THREE.FrontSide }), grass = { value: groundMap('grass_color.jpg', 1, THREE.SRGBColorSpace) }, plain = { value: groundMap('plaster_color.jpg', 1, THREE.SRGBColorSpace) }; m.userData.leafFinished = true; m.userData.more = [grass.value, plain.value];
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, { feet, grass, plain });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${HELP}\nvarying vec3 vOn; varying vec2 vBed; varying vec3 vUp;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvBed = uv; vUp = normal;${field ? ' transformed.y += soil(uv).x;' : ''} vOn = transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nprecision highp float;\n${HELP}\n${TAKES} uniform float dapple; vec3 own0; float shine0 = 0.0; float wide0 = 0.0; uniform vec3 air;\n${LEAFY}`)
      .replace('#include <map_pars_fragment>', `#include <map_pars_fragment>\nuniform sampler2D grass; uniform sampler2D plain;\n${YARD}`)
      .replace('#include <map_fragment>', `{
  vec2 p = vOn.xz; vec3 up = normalize(vUp), c;
  ${field ? `
  vec2 b = vBed; vec4 s = soil(b); vec3 round0 = yard(p, vec3(0.0, 1.0, 0.0)); float shine1 = shine0; float e = 0.006; vec2 slope = vec2(soil(b + vec2(e, 0.0)).x - s.x, soil(b + vec2(0.0, e)).x - s.x) / e / vec2(${f3(WIDE)}, ${f3(DEEP)});
  // Clods: big ones on turned earth, crumbs everywhere, each with its lit side and its dark side.
  vec2 q = p * 2.9, r = p * 7.7, w = p * 17.0; float k = 0.02; float a0 = texture2D(spots, q).g, a1 = texture2D(spots, r).b, a2 = texture2D(spots, w).g; vec2 clod = vec2(texture2D(spots, q + vec2(k, 0.0)).g - a0, texture2D(spots, q + vec2(0.0, k)).g - a0) * 2.4 + vec2(texture2D(spots, r + vec2(k, 0.0)).b - a1, texture2D(spots, r + vec2(0.0, k)).b - a1) * 2.1 + vec2(texture2D(spots, w + vec2(k, 0.0)).g - a2, texture2D(spots, w + vec2(0.0, k)).g - a2) * 1.1;
  own0 = normalize(vec3(-slope.x - clod.x * (1.0 - 0.6 * s.z), 1.0, slope.y - clod.y * (1.0 - 0.6 * s.z)) + vec3(0.0, 0.0, 0.18)); float hollow = ease(0.62, 0.3, a1) * ease(0.7, 0.35, a2);
  c = mix(vec3(0.165, 0.09, 0.047), vec3(0.245, 0.142, 0.076), texture2D(spots, p * 0.23 + 0.31).r) * mix(0.72, 1.2, a0) * mix(0.8, 1.16, a1) * (1.0 - 0.35 * hollow); c = mix(c, vec3(0.115, 0.058, 0.031) * mix(0.62, 1.5, a0) * mix(0.75, 1.2, a1), 0.85 * s.y); c *= mix(1.0, 0.45, ease(-0.005, -0.06, s.x)); c = mix(c, c * vec3(0.4, 0.33, 0.27), s.z); shine0 = s.z * mix(0.2, 0.75, a1); c *= 1.0 - 0.45 * shade;
  // The banks: trodden and paler, grown over with grass on their backs, and outside them the yard goes on.
  float d = s.w, up0 = ease(-0.045, 0.03, d); vec3 trod = round0 * mix(0.72, 1.0, a0) * mix(0.88, 1.08, a1); float tuft = ease(0.38, 0.6, texture2D(spots, p * 0.61 + 0.2).b + 0.3 * (a1 - 0.5)) * ease(0.0, 0.06, d); vec3 g = texture2D(grass, p * 0.8).rgb * vec3(1.5, 1.42, 0.7); trod = mix(trod, g * mix(0.7, 1.1, a0), 0.75 * tuft); c = mix(c, trod, up0); c = mix(c, round0, ease(0.13, 0.22, d)); shine0 = mix(shine0, shine1, up0);` : `
  if (outside(plot(p)) < 0.115) discard; c = yard(p, up);`}
  c *= leafy(p); float dark = 1.0; for (int i = 0; i < ${FEET.length}; i += 1) { vec4 o = feet[i]; dark *= 1.0 - o.w * (1.0 - smoothstep(0.2, 1.0, length((p - o.xy) / vec2(1.0, 0.86)) / o.z)); } c *= mix(vec3(0.62, 0.66, 0.8), vec3(1.0), dark) * mix(0.55, 1.0, dark);
  diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(normalMatrix * own0);')
      .replace('#include <opaque_fragment>', `
#if NUM_DIR_LIGHTS > 0
  { vec3 look = normalize(vViewPosition), mid = normalize(directionalLights[0].direction + look); float fall = dot(reflectedLight.directDiffuse, vec3(0.333)) / max(0.01, dot(diffuseColor.rgb, vec3(0.333))), graze = pow(1.0 - clamp(dot(normal, look), 0.0, 1.0), 4.0);
    outgoingLight += shine0 * (directionalLights[0].color * pow(clamp(dot(normal, mid), 0.0, 1.0), 22.0) * 0.07 * min(1.0, fall) + vec3(0.3, 0.36, 0.42) * (0.02 + 0.12 * graze)); }
#endif
#include <opaque_fragment>
  if (wide0 > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, air * mix(vec3(0.42, 0.52, 0.36), vec3(0.76, 0.58, 0.32), clamp(great * 1.4, 0.0, 1.0)), wide0 * mix(0.42, 0.84, smoothstep(9.0, 21.0, vViewPosition.z)));`);
  };
  m.customProgramCacheKey = () => (field ? 'fasal-soil' : 'fasal-ground'); return m;
}

/** The ground as one sheet, its squares small near us and wide far off. */
function groundSheet() {
  const xs = [], zs = []; for (let i = 0; i <= 28; i += 1) { const k = (i / 28) * 2 - 1; xs.push(5.2 * k + 25 * Math.sign(k) * Math.abs(k) ** 3.2); } for (let j = 0; j <= 32; j += 1) { const k = j / 32; zs.push(2.0 - 9.5 * k - 24 * k ** 3); }
  const p = [], uv = [], index = [], n = xs.length; for (const z of zs) for (const x of xs) { p.push(x, land(x, z), z); uv.push(0, 0); } for (let j = 0; j < zs.length - 1; j += 1) for (let i = 0; i < n - 1; i += 1) { const a = j * n + i, b = a + n; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function bedSheet() {
  const NU = 36, NV = 50, p = [], uv = [], index = [], out = [0, 0, 0]; for (let j = 0; j <= NV; j += 1) for (let i = 0; i <= NU; i += 1) { const u = mix(-0.19, 1.19, i / NU), v = mix(-0.21, 1.21, j / NV); bed(u, v, out); p.push(...out); uv.push(u, v); } const n = NU + 1; for (let j = 0; j < NV; j += 1) for (let i = 0; i < NU; i += 1) { const a = j * n + i, b = a + n; index.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals(); return g;
}

/* ----------------------------------------------------------- the channel -- */

const LINE = new THREE.CatmullRomCurve3(CHANNEL.map(([x, z]) => V(x, 0, z)), false, 'centripetal'), LONG = LINE.getLength();
/** Where on that line the gate stands, in metres; from there on the water is let in. */
const GATE = (() => { let best = 0, near = 9; const p = V(); for (let i = 0; i <= 200; i += 1) { LINE.getPointAt(i / 200, p); const d = Math.hypot(p.x - SEAT.gate[0], p.z - SEAT.gate[1]); if (d < near) { near = d; best = i / 200; } } return best * LONG; })(), DITCH = LONG - GATE;
/** A strip along a line: `across` gives [aside, up, dark] of each of its corners. */
function strip(line, steps, across, out) { const p = V(), t = V(); for (let i = 0; i <= steps; i += 1) { const k = i / steps; line.getPointAt(k, p); line.getTangentAt(k, t); const y = land(p.x, p.z); for (const [a, h, q] of across(k)) out(p.x - t.z * a, y + h, p.z + t.x * a, q, k, a); } }
function gather(steps, wide, fill) { const at = [], own = [], index = []; fill((x, y, z, q, k, a) => { at.push(x, y, z); own.push(q, k, a); }); for (let i = 0; i < steps; i += 1) for (let j = 0; j < wide - 1; j += 1) { const a = i * wide + j, b = a + wide; index.push(a, b, a + 1, b, b + 1, a + 1); } return { at, own, index }; }

/** Banks of damp earth on both sides, grown over here and there. */
function banks() {
  const PROFILE = [[-0.29, -0.02], [-0.215, 0.05], [-0.15, 0.058], [-0.105, 0.0], [-0.06, -0.03], [0, -0.036], [0.06, -0.03], [0.105, 0.0], [0.15, 0.058], [0.215, 0.05], [0.29, -0.02]], N = 40, { at, own, index } = gather(N, PROFILE.length, (put) => strip(LINE, N, (k) => PROFILE.map(([a, h], i) => [a * (1 + 0.1 * Math.sin(k * 31 + i)), h * (1 + 0.25 * Math.sin(k * 23 + i * 2)), Math.abs(a) < 0.08 ? 0 : 1]), put));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(index); g.setAttribute('uv', new THREE.Float32BufferAttribute(own.filter((_, i) => i % 3 !== 2), 2)); g.computeVertexNormals(); if (g.getAttribute('normal').getY(5) < 0) { for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]; g.setIndex(index); g.computeVertexNormals(); }
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv; varying vec2 vEdge; varying vec3 vOn;').replace('attribute vec2 uv; varying vec2 vEdge', 'varying vec2 vEdge').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = uv; vOn = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEdge; varying vec3 vOn; uniform sampler2D spots;').replace('#include <color_fragment>', 'float a0 = texture2D(spots, vOn.xz * 3.1).g, a1 = texture2D(spots, vOn.xz * 0.9).g; diffuseColor.rgb = mix(vec3(0.13, 0.08, 0.048), mix(vec3(0.27, 0.165, 0.092), vec3(0.2, 0.17, 0.07), 0.4 * smoothstep(0.5, 0.75, a1)), smoothstep(0.1, 0.9, vEdge.x)) * mix(0.7, 1.2, a0);'); }; m.customProgramCacheKey = () => 'fasal-banks'; return quiet(new THREE.Mesh(g, m), true);
}

/** How far from the gate a spot of row `r` lies, for the water that runs there: first along the left edge, then along the row. */
const EDGE = 0.045, INTO = 0.142, turnOff = (r) => DITCH + 0.12 + Math.abs(BED.rows[r] - INTO) * 1.5;
export const RUN = { rows: [0, 1, 2].map(turnOff), long: 1.62 };
/** How far along row `r` (0 to 1) the water is when it has run `reach` metres. */
export const along = (r, reach) => (reach - RUN.rows[r]) / RUN.long;

function water() {
  const at = [], run = [], side = [], index = [], strips = (list, wide) => { const f = at.length / 3; list.forEach(([a, b, q]) => { at.push(...a, ...b); run.push(q, q); side.push(-1, 1); }); for (let i = 0; i < list.length - 1; i += 1) { const a = f + i * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } void wide; };
  { const list = [], p = V(), t = V(), N = 44; for (let i = 0; i <= N; i += 1) { const k = i / N; LINE.getPointAt(k, p); LINE.getTangentAt(k, t); const y = land(p.x, p.z) + 0.006, w = 0.115; list.push([[p.x - t.z * w, y, p.z + t.x * w], [p.x + t.z * w, y, p.z - t.x * w], k * LONG - GATE]); } strips(list); }
  const low = (u, v, d) => { const q = bed(u, v); q[1] += d; return q; };
  // From the gate over the edge into the field, and along the edge, forward and back.
  { const g = CHANNEL.at(-1), y = land(g[0], g[1]); strips([[[g[0], y + 0.006, g[1] - 0.08], [g[0], y + 0.006, g[1] + 0.08], DITCH], [low(EDGE - 0.02, INTO + 0.045, -0.012), low(EDGE - 0.02, INTO - 0.045, -0.012), DITCH + 0.1], [low(EDGE + 0.02, INTO + 0.04, -0.018), low(EDGE + 0.02, INTO - 0.04, -0.018), DITCH + 0.14]]); }
  for (const to of [0.12, 0.86]) strips(Array.from({ length: 13 }, (_, i) => { const v = mix(INTO, to, i / 12); return [low(EDGE - 0.03, v, -0.016), low(EDGE + 0.03, v, -0.016), DITCH + 0.12 + Math.abs(v - INTO) * 1.5]; }));
  BED.rows.forEach((v, r) => strips(Array.from({ length: 25 }, (_, i) => { const u = mix(EDGE, 0.985, i / 24), w = 0.016 * Math.sin(u * 11 + r * 2); return [low(u, v + w - 0.062, -0.004), low(u, v + w + 0.062, -0.004), turnOff(r) + u * RUN.long]; })));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('run', new THREE.Float32BufferAttribute(run, 1)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1)); g.setIndex(index);
  const own = { reach: { value: 0 }, full: { value: 1 }, sun: { value: V(0, 1, 0) }, light: { value: 1 } }, m = new THREE.ShaderMaterial({ uniforms: { ...own, beat: U.beat, spots: U.spots, skyHue: U.skyHue, sunHue: U.sunHue }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute float run; attribute float side; uniform float reach; uniform float full; varying float vRun; varying float vSide; varying vec3 vAt; varying vec3 vEye;\nvoid main() { vRun = run; vSide = side; vec3 p = position; if (run > 0.0) p.y += mix(-0.022, 0.004, smoothstep(0.0, 0.35, reach - run)) - 0.04 * (1.0 - full); vAt = p; vec4 q = modelViewMatrix * vec4(p, 1.0); vEye = (inverse(modelViewMatrix) * vec4(0.0, 0.0, 0.0, 1.0)).xyz; gl_Position = projectionMatrix * q; }',
    fragmentShader: `uniform float reach; uniform float beat; uniform sampler2D spots; uniform vec3 skyHue; uniform vec3 sunHue; uniform vec3 sun; uniform float light; varying float vRun; varying float vSide; varying vec3 vAt; varying vec3 vEye;
void main() {
  float n = texture2D(spots, vAt.xz * 1.9).b, front = vRun > 0.0 ? reach - vRun + 0.07 * (n - 0.5) - 0.13 * (1.0 - sqrt(max(0.0, 1.0 - 0.96 * vSide * vSide))) : 1.0, thin = smoothstep(${(DITCH + 0.1).toFixed(3)}, ${(DITCH + 0.1).toFixed(3)} + 0.2, vRun); if (front < 0.0) discard;
  float moves = vRun > 0.0 ? 1.0 : smoothstep(0.0, 0.4, reach) * 0.8 + 0.2, t = beat * moves, slow = texture2D(spots, vAt.xz * 0.55 + vec2(t * 0.02, 0.0)).b * 6.0, s = vSide + 0.25 * sin(vRun * 9.0 + slow);
  // Long soft ripples that run with the water.
  float a1 = vRun * 24.0 - t * 5.0 + slow + 1.2 * s * s, a2 = vRun * 41.0 - t * 7.3 - s * 2.6 + slow * 1.7, a3 = vRun * 13.0 - t * 2.6 + s * 4.1; vec2 lean = vec2(cos(a1) + 0.7 * cos(a2) + 0.6 * cos(a3), 0.8 * cos(a3) - 0.9 * cos(a2)) * 0.075; float crest = (sin(a1) + 0.7 * sin(a2) + 0.6 * sin(a3)) / 2.3;
  vec3 up = normalize(vec3(lean.x, 1.0, lean.y)), look = normalize(vEye - vAt), r = reflect(-look, up); float turned = pow(1.0 - clamp(dot(up, look), 0.0, 1.0), 4.0), graze = mix(0.08, 0.42, thin) + mix(0.86, 0.5, thin) * turned, deep = 1.0 - vSide * vSide;
  // Clear water: the ground is seen through it, browner green where it is deep; the sky lies on top of it.
  vec3 sky = mix(vec3(0.5, 0.68, 0.8), mix(skyHue, vec3(0.12, 0.34, 0.72), 0.6), clamp(r.y * 1.5, 0.0, 1.0)) * light, bed0 = mix(vec3(0.2, 0.19, 0.12), vec3(0.035, 0.1, 0.1), deep) * light; vec3 c = mix(bed0, sky, graze); float thick = mix(mix(0.22, 0.66, deep), 0.95, graze);
  float net = smoothstep(0.62, 0.95, crest) * smoothstep(1.0, 0.6, abs(vSide)); c += sunHue * light * (pow(clamp(dot(r, sun), 0.0, 1.0), 90.0) * 2.0 + 0.3 * net); { float g0 = texture2D(spots, vAt.xz * 5.3 + vec2(t * 0.03, t * 0.02)).b; c += sunHue * light * 1.1 * smoothstep(0.72, 0.8, g0 + 0.12 * crest) * (0.4 + 0.6 * sin(beat * 3.0 + g0 * 40.0)); } thick = min(1.0, thick + 0.2 * net);
  // The head of the water carries a little foam.
  float foam = vRun > 0.0 ? smoothstep(0.16, 0.0, front) * smoothstep(0.35, 0.7, n + 0.2) : 0.0; c = mix(c, vec3(0.95, 0.95, 0.9) * light, 0.75 * foam); float edge = 1.0 - smoothstep(0.88, 1.0, abs(vSide)) * (vRun > 0.0 ? 1.0 : 0.6);
  float rim0 = smoothstep(0.76, 0.86, abs(vSide)) * smoothstep(0.96, 0.88, abs(vSide)); c = mix(c, vec3(0.88, 0.95, 0.97) * light, 0.6 * rim0); gl_FragColor = vec4(c, (max(thick, 0.7 * rim0) + 0.3 * foam) * edge);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }); const mesh = quiet(new THREE.Mesh(g, m)); mesh.renderOrder = 1; mesh.frustumCulled = false; return { mesh, own };
}

/** Clods on the field, and pebbles in the yard: small round lumps, no two alike. */
function lumps() {
  // The smallest are only some points of the picture wide: they are made of far fewer faces than the big ones.
  const shape = (fine) => { const g = new THREE.IcosahedronGeometry(1, fine), p = g.getAttribute('position'); for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 3.1 + z * 2.2 + 1) + 0.13 * Math.sin(y * 5.3 - x * 2.9); p.setXYZ(i, x * k, y * k * 0.72, z * k); g.getAttribute('normal').setXYZ(i, x, y, z); }
    // What lies in the earth is never seen: only faces that look up or to the side are kept.
    const n = g.getAttribute('normal'), keep = []; for (let i = 0; i < p.count; i += 3) if ((n.getY(i) + n.getY(i + 1) + n.getY(i + 2)) / 3 > -0.3) keep.push(i, i + 1, i + 2); g.setIndex(keep); return g; };
  const list = [], out = [0, 0, 0], put = (x, y, z, r, color) => list.push([x, y, z, r, color]), EARTH = ['#77502f', '#6a452a', '#855b38', '#5c3b23'], STONE = ['#b7a58c', '#9a8b78', '#c9b79a', '#8d7f70'];
  for (let i = 0; i < 150; i += 1) { const a = some(i, 201), b = some(i, 202), v = [0.07, 0.27, 0.4, 0.6, 0.73, 0.93][i % 6] + 0.05 * (b - 0.5); bed(mix(0.08, 0.95, a), v, out); put(out[0], out[1] + 0.03, out[2], 0.008 + 0.022 * some(i, 203) ** 2.4, EARTH[i % 4]); }
  for (let i = 0; i < 46; i += 1) { const a = some(i, 211), side = i % 3; bed(side === 0 ? a : side === 1 ? -0.12 - 0.05 * a : 1.12 + 0.05 * a, side === 0 ? -0.15 - 0.06 * some(i, 212) : a, out); put(out[0], land(out[0], out[2]) + 0.004, out[2], 0.01 + 0.018 * some(i, 213) ** 2, EARTH[(i + 1) % 4]); }
  for (let i = 0; i < 52; i += 1) { const x = mix(-3.4, 3.6, some(i, 221)), z = mix(-2.6, -1.3, some(i, 222)); if (Math.abs(x + 0.4) < 0.7 && z > -2.4) continue; put(x, land(x, z) + 0.002, z, 0.008 + 0.02 * some(i, 223) ** 3, STONE[i % 4]); }
  const o = new THREE.Object3D(), c = new THREE.Color(), stuff = new THREE.MeshLambertMaterial({ color: '#ffffff' }); return [[0, list.filter((s) => s[3] <= 0.022)], [1, list.filter((s) => s[3] > 0.022)]].map(([fine, some0]) => { const m = quiet(new THREE.InstancedMesh(shape(fine), stuff, some0.length), true); some0.forEach(([x, y, z, r, color], i) => { o.position.set(x, y, z); o.rotation.set(some(i, 231) * 0.6, some(i, 232) * TAU, some(i, 233) * 0.6); o.scale.set(r * (1 + 0.5 * some(i, 234)), r, r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(color)); }); m.frustumCulled = false; return m; });
}

export class Ground {
  constructor(set) {
    this.ground = quiet(new THREE.Mesh(groundSheet(), earth(false)), true); this.field = quiet(new THREE.Mesh(bedSheet(), earth(true)), true); this.banks = banks(); const w = water(); this.water = w.own; for (const m of [this.ground, this.field, this.banks]) m.frustumCulled = false; set.add(this.ground, this.field, this.banks, w.mesh, ...lumps());
    const stand = [[SEAT.tub, 0.72, 0.6], [SEAT.oven, 1.0, 0.5], [[SEAT.mill[0] + 0.17, SEAT.mill[1]], 0.86, 0.6], [SEAT.pump, 0.5, 0.45]]; stand.forEach(([[x, z], r, k], i) => FEET[i].set(x, z, r, k)); this.free = stand.length;
  }
  /** The state of the field: each row { cut, shut, wet }, `reach`: metres the water has run, `full`: how high it still stands. */
  show({ rows, reach, full, shade }, sun, light) { rows.forEach((r, i) => U.rows.value[i].set(mix(-0.1, 1.1, r.cut), mix(-0.1, 1.1, r.shut), clamp01(along(i, reach)) * 1.15 - 0.1 + Math.max(0, along(i, reach) - 1) * 1.2, r.wet)); this.water.reach.value = reach; this.water.full.value = full; this.water.sun.value.copy(sun); this.water.light.value = light; U.shade.value = shade; }
  /** The soft dark under one that moves: `i` from 0. */
  under(i, x, z, r, k) { FEET[this.free + i]?.set(x, z, r, k); }
  remove() { for (const m of [this.ground, this.field]) for (const t of m.material.userData.more) t.dispose(); FEET.forEach((f) => f.set(0, -99, 1, 0)); }
}
