/**
 * What the things of "Things in our kitchen" are made of (rasoighar.js): steel, brass, iron, clay, wood, stone, enamel, plaster, tiles. (dhatu: metal.)
 *
 * ONE material for all of it, so a whole cooker is one mesh and the whole room is one mesh. Each corner carries what it is (`how`: rough, metal, kind,
 * how open it lies), its colour, and which way it was brushed or grown (`comb`: round the axis of a spun pot, along the grain of a board).
 *
 * STEEL MIRRORS THIS ROOM. In the dark before step 1 the kitchen itself is photographed once from the counter (`Darpan`: a cube of six pictures, light
 * brighter than white kept). A mirrored ray is followed to the wall it meets, so the window stands in the right place in every pot and moves over the
 * steel when one leans. Brushed steel gathers the light across its scratches: the picture of the window becomes the long soft streak one knows from a lid.
 *
 * Registers nothing.
 */
import { U, clamp01, numbers, patch, shady, smooth } from './rasoighar-stuff.js';
import { MORNING, sunlit } from './rasoighar-dhoop.js';

/** Kinds of surface, as `how` carries them. */
export const PLAIN = 0, BRUSHED = 1, POLISHED = 2, CLAY = 3, WOOD = 4, IRON = 5, STONE = 6, GLOSS = 7, PLASTER = 8, TILE = 9, CLOTH = 10, WASH = 11, LIT = 12;

/* ------------------------------------------------------------------ small unevennesses, as numbers -- */
let soil = null;
/** Noise that repeats at its edges: `n` cells across. */
const lattice = (n, m, own) => { const v = new Float32Array(n * m); let s = own * 7919 + 13; for (let i = 0; i < v.length; i += 1) { s = (s * 1103515245 + 12345) % 2147483648; v[i] = s / 2147483648; } return (x, y) => { const X = ((x % 1) + 1) % 1 * n, Y = ((y % 1) + 1) % 1 * m, i = Math.floor(X), j = Math.floor(Y), a = smooth(X - i), b = smooth(Y - j), g = (p, q) => v[(q % m) * n + (p % n)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; }; };
/** Red: broad clouds. Green: fine grain. Blue: hair lines that run along u. Alpha: fibres along u, broader and wavy (wood, thread). */
export function soilMap() {
  if (soil) return soil; const a = lattice(5, 5, 1), b = lattice(11, 11, 2), c = lattice(23, 23, 3), d = lattice(61, 61, 4), e = lattice(128, 128, 5), h1 = lattice(5, 256, 6), h2 = lattice(9, 131, 7), f1 = lattice(3, 40, 8), f2 = lattice(6, 97, 9);
  soil = numbers(256, 256, (u, v) => { const w = v + 0.018 * Math.sin(u * Math.PI * 2) + 0.03 * (b(u, v) - 0.5); return [0.48 * a(u, v) + 0.32 * b(u, v) + 0.2 * c(u, v), 0.35 * c(u, v) + 0.3 * d(u, v) + 0.35 * e(u, v), 0.6 * h1(u, v) + 0.4 * h2(u, v), 0.55 * f1(u, w) + 0.45 * f2(u, w)]; }, { repeat: true }); soil.anisotropy = 8; return soil;
}

/* ------------------------------------------------------------------ the mirror -- */
/** The box of the room, and where its picture is taken: in the metres of the set. */
export const BOX = { low: new THREE.Vector3(-1.95, 0.79, -1.75), high: new THREE.Vector3(2.15, 2.62, 2.2), from: new THREE.Vector3(-0.05, 1.08, -0.2) };
const E = { envFrom: { value: BOX.from }, envLow: { value: BOX.low }, envHigh: { value: BOX.high } };
/** The room photographed from the counter. `take()` once in the dark; `hide`: who shall not be in it. */
export class Darpan {
  constructor(size = 256) { this.target = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false }); this.camera = new THREE.CubeCamera(0.05, 60, this.target); this.made = false; }
  get map() { return this.target.texture; }
  take(renderer, scene, set, hide = []) {
    const were = hide.map((o) => o.visible), tone = renderer.toneMapping, xr = renderer.xr.enabled; hide.forEach((o) => { o.visible = false; }); renderer.xr.enabled = false; renderer.toneMapping = THREE.NoToneMapping; this.camera.position.copy(set.localToWorld(BOX.from.clone())); this.camera.updateMatrixWorld(true); U.probe.value = 1; U.room.value = null; this.camera.update(renderer, scene); U.probe.value = 0; U.room.value = this.map;
    renderer.toneMapping = tone; renderer.xr.enabled = xr; hide.forEach((o, i) => { o.visible = were[i]; }); this.made = true;
  }
  remove() { this.target.dispose(); }
}

/* ------------------------------------------------------------------ the material -- */
const PARS = /* glsl */ `
varying vec4 vHow; varying vec3 vComb; varying vec3 vAt; varying vec2 vLay; uniform sampler2D soil; uniform sampler2D tiles; uniform vec3 envFrom, envLow, envHigh; uniform float setSize; uniform vec4 fire; uniform vec4 fire2; uniform float probe; uniform vec3 glowAt, glowOf; uniform float glowUp; uniform float warmth; uniform float wetness;
${MORNING}
vec3 leanBy(vec3 N, float h, float face) { vec3 p = -vViewPosition, sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, N), r2 = cross(N, sx); float det = dot(sx, r1) * face; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize((abs(det) + 1e-12) * N - g); }
float how0, kind0; vec3 comb0;`;
const LOOK = `
#ifdef USE_ENVMAP
vec3 roomAt(vec3 way) { vec3 d = inverseTransformDirection(way, viewMatrix), a = clamp(vAt, envLow + 0.01, envHigh - 0.01), f = max((envHigh - a) / d, (envLow - a) / d); float t = min(min(f.x, f.y), f.z); return a + d * t - envFrom; }
/* The garden in the window would make steel look like green paint: metal keeps the light of what it mirrors, and only a part of its colour. */
vec3 calm(vec3 c) { return mix(c, dot(c, vec3(0.30, 0.55, 0.15)) * vec3(1.05, 1.0, 0.95), 0.72 * vHow.y); }
vec3 glance(vec3 viewDir, vec3 N, float rough) {
  vec3 r = reflect(-viewDir, N); r = normalize(mix(r, N, rough * rough));
  if (how0 < 0.02) return calm(textureCubeUV(envMap, roomAt(r), rough).rgb) * envMapIntensity;
  // Brushed: the light is gathered across the scratches, in five looks.
  vec3 across = normalize(cross(N, comb0)), sum = vec3(0.0); float all = 0.0;
  for (int i = -2; i <= 2; i += 1) { float k = float(i) * 0.5, w = 1.0 - 0.3 * abs(float(i)); vec3 n = normalize(N + across * k * how0); sum += w * textureCubeUV(envMap, roomAt(reflect(-viewDir, n)), max(rough * 0.8, 0.1)).rgb; all += w; }
  return calm(sum / all) * envMapIntensity;
}
#endif`;
const SKIN = `
kind0 = floor(vHow.z * 16.0 + 0.5); how0 = 0.0; comb0 = normalize((viewMatrix * vec4(vComb, 0.0)).xyz); float rgh = vHow.x, high = 0.0, glint = 0.0; vec3 own = diffuseColor.rgb; vec2 L = vLay;
vec4 broad = texture2D(soil, L * 1.7 + 0.13), mid0 = texture2D(soil, L * 6.0 + 0.41);
if (kind0 < 0.5) { own *= 0.95 + 0.1 * broad.r; }
else if (kind0 < 1.5) { vec4 hair = texture2D(soil, vec2(L.x * 1.6, L.y * 17.0)); how0 = 0.34; rgh += 0.10 * (mid0.r - 0.5) + 0.16 * (hair.b - 0.5); own *= 0.93 + 0.12 * hair.b; }
else if (kind0 < 2.5) { vec4 hair = texture2D(soil, vec2(L.x * 1.1, L.y * 11.0)); how0 = 0.075; rgh += 0.10 * smoothstep(0.42, 0.72, mid0.r) + 0.05 * (hair.b - 0.5); own *= 0.97 + 0.05 * broad.r; high = broad.r * 0.0011; }
else if (kind0 < 3.5) { vec4 ring = texture2D(soil, vec2(L.x * 0.7, L.y * 6.0)), pore = texture2D(soil, L * 9.0), sand = texture2D(soil, L * 26.0); own *= mix(vec3(0.78, 0.74, 0.70), vec3(1.16, 1.12, 1.06), clamp(0.75 * broad.r + 0.45 * ring.b + 0.12 * (sand.g - 0.5), 0.0, 1.0)); own = mix(own, own * vec3(0.74, 0.60, 0.52), 0.55 * smoothstep(0.55, 0.78, mid0.r * 0.5 + broad.r * 0.55)); high = 0.00055 * ring.b + 0.0003 * pore.g + 0.0002 * sand.g; float damp = wetness * smoothstep(0.35, 0.62, vHow.w * 0.35 + broad.r * 0.55 + 0.12); own *= mix(vec3(1.0), vec3(0.62, 0.56, 0.52), damp); rgh = mix(rgh, 0.42, damp * 0.8) + 0.12 * (sand.g - 0.5); }
else if (kind0 < 4.5) { vec4 g1 = texture2D(soil, vec2(L.x * 0.55, L.y * 2.3)), g2 = texture2D(soil, vec2(L.x * 1.7, L.y * 9.0)); float ring = g1.a, line = smoothstep(0.52, 0.8, 0.5 * g2.a + 0.5 * g1.a); own *= mix(vec3(0.62, 0.52, 0.44), vec3(1.2, 1.14, 1.06), ring); own *= 1.0 - 0.38 * line; high = 0.0003 * g2.a; rgh += 0.14 * (g2.a - 0.5) + 0.1 * line; }
else if (kind0 < 5.5) { vec4 pit = texture2D(soil, L * 14.0), hair = texture2D(soil, vec2(L.x * 1.2, L.y * 10.0)); how0 = 0.16; own *= 0.72 + 0.5 * broad.r + 0.2 * (hair.b - 0.5); own += vec3(0.02, 0.012, 0.006) * smoothstep(0.55, 0.8, mid0.r); high = 0.00035 * pit.g + 0.0002 * hair.b; rgh += 0.22 * (mid0.r - 0.5) + 0.1 * (pit.g - 0.5); }
else if (kind0 < 6.5) { vec4 s1 = texture2D(soil, L * 8.0), s2 = texture2D(soil, L * 21.0 + 0.3), s3 = texture2D(soil, L * 13.0 + 0.7); own *= 0.55 + 0.9 * s1.g; own = mix(own, vec3(0.20, 0.215, 0.19), 0.5 * smoothstep(0.60, 0.74, s2.g)); own = mix(own, vec3(0.012, 0.014, 0.013), 0.75 * smoothstep(0.58, 0.7, s3.g)); own *= 0.85 + 0.3 * broad.r; rgh += 0.12 * (mid0.r - 0.5); high = 0.00006 * s2.g; }
else if (kind0 < 7.5) { high = 0.00014 * mid0.r; rgh += 0.05 * (mid0.r - 0.5); }
else if (kind0 < 8.5) { vec4 grain = texture2D(soil, L * 5.0), trowel = texture2D(soil, L * vec2(0.6, 0.9) + 0.2); own *= mix(vec3(0.90, 0.875, 0.845), vec3(1.05, 1.045, 1.04), 0.6 * trowel.r + 0.4 * broad.r); own *= 0.97 + 0.06 * grain.g; high = 0.0016 * trowel.r + 0.00035 * grain.g; }
else if (kind0 < 9.5) { vec4 t = texture2D(tiles, L); own *= t.rgb; float joint = 2.0 - 2.0 * t.a; rgh = mix(rgh, 0.85, joint); high = -0.0012 * joint + 0.0002 * mid0.r; }
else if (kind0 > 10.5 && kind0 < 11.5) { /* lime wash: brushed on by hand in broad strokes, thin here and thick there, and worn to a paler blue */ vec4 grain = texture2D(soil, L * 5.0), brush = texture2D(soil, vec2(L.x * 0.62 + 0.15 * broad.g, L.y * 0.34) + 0.2), stroke = texture2D(soil, vec2(L.x * 2.6, L.y * 0.9) + 0.6); float k = 0.50 * brush.r + 0.30 * broad.r + 0.20 * stroke.r; own = mix(own * vec3(0.90, 0.915, 0.94), mix(own, vec3(0.72, 0.80, 0.88), 0.10) * 1.04, smoothstep(0.28, 0.74, k)); own *= 0.975 + 0.05 * grain.g; high = 0.0014 * brush.r + 0.00035 * grain.g; }
else if (kind0 > 11.5) { own *= 0.98 + 0.04 * broad.r; }
else { vec4 y1 = texture2D(soil, L * vec2(3.0, 70.0)), y2 = texture2D(soil, vec2(L.y, L.x) * vec2(3.0, 70.0)); own *= 0.8 + 0.3 * (y1.b * 0.5 + y2.b * 0.5); }
diffuseColor.rgb = max(own, vec3(0.0));`;

export function dhatu({ side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side });
  m.userData.warmth = { value: 0 }; m.userData.wetness = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, E, { soil: { value: soilMap() }, tiles: U.tiles, setAt: U.setAt, setSize: U.setSize, curtain: U.curtain, fire: U.fire, fire2: U.fire2, probe: U.probe, glowAt: U.glowAt, glowOf: U.glowOf, glowUp: U.glowUp, warmth: m.userData.warmth, wetness: m.userData.wetness });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 how; attribute vec3 comb; varying vec4 vHow; varying vec3 vComb; varying vec3 vAt; varying vec2 vLay; uniform vec3 setAt; uniform float setSize;'], ['#include <project_vertex>', `#include <project_vertex>
vHow = how; vLay = uv; { mat4 whole = modelMatrix;
#ifdef USE_INSTANCING
whole = modelMatrix * instanceMatrix;
#endif
vComb = normalize(mat3(whole) * comb); vAt = ((whole * vec4(transformed, 1.0)).xyz - setAt) / setSize; }`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>${PARS}`], ['#include <envmap_physical_pars_fragment>', `#include <envmap_physical_pars_fragment>${LOOK}`],
      ['#include <color_fragment>', `#include <color_fragment>\n${SKIN}`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, 0.045, 1.0);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vHow.y;'],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (high != 0.0) normal = leanBy(normal, high * setSize, faceDirection);'],
      ['#include <lights_fragment_begin>', sunlit('vAt')],
      ['#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/radiance \+= getIBLRadiance\( geometryViewDir, geometryNormal, material\.roughness \);/, 'radiance += glance(geometryViewDir, geometryNormal, material.roughness);')],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float open = clamp(vHow.w, 0.0, 1.0); reflectedLight.indirectDiffuse *= pow(vec3(open), vec3(0.85, 1.0, 1.12)); reflectedLight.indirectSpecular *= mix(open * open, 1.0, 0.25 * vHow.y); reflectedLight.directDiffuse *= mix(0.6, 1.0, open);
  /* the flame lights what stands round it */ vec3 N = inverseTransformDirection(normal, viewMatrix); for (int i = 0; i < 2; i += 1) { vec4 f = i == 0 ? fire : fire2; if (f.w > 0.003) { vec3 to = f.xyz - vAt; float d2 = dot(to, to) + 0.0009; float n = clamp(dot(N, to) / sqrt(d2) * 0.75 + 0.25, 0.0, 1.0), near = f.w * n / (1.0 + d2 * 420.0); reflectedLight.directDiffuse += (material.diffuseColor + 0.55 * material.specularColor) * vec3(0.16, 0.42, 1.6) * near; } }
}`],
      ['#include <opaque_fragment>', '/* the one thing that is named gleams: all that lies in an egg of space round it */ if (glowUp > 0.002) { float q = glowUp * (1.0 - smoothstep(0.75, 1.05, length((vAt - glowAt) / glowOf))); outgoingLight = outgoingLight * (1.0 + 0.26 * q) + (diffuseColor.rgb * vec3(0.30, 0.22, 0.12) + vec3(0.030, 0.021, 0.010)) * q; } if (kind0 > 11.5) outgoingLight += diffuseColor.rgb * vec3(0.36, 0.42, 0.46) * vHow.w; outgoingLight += diffuseColor.rgb * vec3(1.0, 0.82, 0.55) * warmth + vec3(0.05, 0.038, 0.02) * warmth; if (!(dot(outgoingLight, vec3(1.0)) < 400.0)) outgoingLight = vec3(0.3);\n#include <opaque_fragment>'],
    ]);
  };
  m.customProgramCacheKey = () => 'rasoighar-dhatu'; return m;
}

/* ------------------------------------------------------------------ shapes -- */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** What something is made of: `colour`, how rough, how metal, which kind. */
export const of = (colour, rough = 0.5, metal = 0, kind = PLAIN) => ({ hue: lin(colour), rough, metal, kind });
export const STEEL = of('#d9dadb', 0.24, 1, BRUSHED), MIRROR = of('#dfe0e1', 0.085, 1, POLISHED), SHEET = of('#cfd1d3', 0.3, 1, BRUSHED), BRASS = of('#cfa75c', 0.2, 1, POLISHED), COPPER = of('#c9754a', 0.24, 1, POLISHED), BLACK = of('#17171a', 0.42, 0, GLOSS), TAWA = of('#56565a', 0.5, 0.45, IRON), CAST = of('#26272a', 0.55, 0.6, IRON), TERRA = of('#94553c', 0.84, 0, CLAY), TEAK = of('#795237', 0.5, 0, WOOD), PALE = of('#c79a62', 0.52, 0, WOOD), GRANITE = of('#3d443f', 0.3, 0, STONE), MARBLE = of('#e6e0d4', 0.24, 0, GLOSS);
/** How finely shapes are made. Two eyes in a headset are twice the work: what is not what the step is about is drawn there with fewer corners (`Lean`). */
let fine = 1; const less = (n, least) => (fine === 1 ? n : Math.min(n, Math.max(least, Math.round(n * fine))));
/** A thing made twice, as it is and lean; `show(yes)` says which is drawn. Both have the same meshes in the same order. */
export class Lean {
  constructor(thing, make, k = 0.58) { fine = k; let other; try { other = make(); } finally { fine = 1; } const A = [], B = []; thing.traverse((o) => { if (o.isMesh) A.push(o); }); other.traverse((o) => { if (o.isMesh) B.push(o); }); if (A.length !== B.length) throw new Error(`rasoighar: ${thing.name} is not the same when lean`); this.pairs = A.map((o, i) => [o, o.geometry, B[i].geometry]); this.is = false; }
  show(lean) { if (lean === this.is) return; this.is = lean; for (const [o, a, b] of this.pairs) o.geometry = lean ? b : a; }
  remove() { this.show(false); for (const [, , b] of this.pairs) b.dispose(); }
}
/** A net from rows of points; `at(i, j)` gives { p, n, c, u, v, s }. */
function weave(rows, cols, at, stuff, flip = false) {
  const n = (rows + 1) * (cols + 1), g = { at: new Float32Array(n * 3), n: new Float32Array(n * 3), uv: new Float32Array(n * 2), hue: new Float32Array(n * 3), how: new Float32Array(n * 4), comb: new Float32Array(n * 3), list: [] };
  for (let i = 0, k = 0; i <= rows; i += 1) for (let j = 0; j <= cols; j += 1, k += 1) { const q = at(i, j), own = q.stuff ?? stuff; g.at.set(q.p, k * 3); g.n.set(q.n, k * 3); g.uv.set([q.u ?? 0, q.v ?? 0], k * 2); g.hue.set(q.hue ?? own.hue, k * 3); g.how.set([own.rough, own.metal, own.kind / 16, q.s ?? 1], k * 4); g.comb.set(q.c ?? [1, 0, 0], k * 3); if (i < rows && j < cols) { const a = k, b = k + 1, c = k + cols + 1, d = c + 1; if (flip) g.list.push(a, b, c, b, d, c); else g.list.push(a, c, b, b, c, d); } }
  // Where a row runs together in one point, every second triangle has no face: left out.
  const P = g.at, one = (a, b) => Math.abs(P[a * 3] - P[b * 3]) + Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) + Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) < 2e-6; g.list = g.list.filter((_, q, all) => { const t = q - (q % 3), [a, b, c] = [all[t], all[t + 1], all[t + 2]]; return !(one(a, b) || one(b, c) || one(a, c)); }); return g;
}
/**
 * Spun on a wheel. `line`: points [radius, height, how open, stuff] from below to above on the outside (then inside, if it is hollow). A point given twice makes an edge;
 * else the skin is smooth. `round`: how many corners; `wave(a, k)` adds to the radius.
 */
export function spun(line, stuff, { round = 40, wave = null, from = 0, to = Math.PI * 2 } = {}) {
  round = less(round, 7);
  const runs = [[]]; for (const p of line) { const r = runs.at(-1), l = r.at(-1); if (l && Math.abs(l[0] - p[0]) < 1e-7 && Math.abs(l[1] - p[1]) < 1e-7) runs.push([p]); else r.push(p); }
  let far = 0; const out = []; for (const run of runs) { if (run.length < 2) continue; const long = run.map((p, i) => { if (i) far += Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]); return far; }), tan = run.map((p, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; });
    out.push(weave(run.length - 1, round, (i, j) => { const w = from + ((to - from) * j) / round, [r1, y, s = 1, own = null] = run[i], r0 = r1 < 0.0012 ? 0 : r1, r = r0 + (wave ? wave(w, i, r0, y) : 0), S = Math.sin(w), C = Math.cos(w), [tr, ty] = tan[i]; return { p: [-S * r, y, -C * r], n: [-S * ty, -tr, -C * ty], c: [-C, 0, S], u: w * Math.max(r0, 0.02), v: long[i], s, stuff: own ?? undefined }; }, stuff, true)); }
  return out;
}
/** A box with rounded edges. */
/** (`r` 0: a plain one with sharp edges, for what is as small as a pinhole.) */
export function block(w, h, d, r, stuff, { grain = null, shade = null, lay = 1 } = {}) {
  if (!r || (fine < 1 && Math.max(w, h, d) < 0.2)) { const out = []; for (let ax = 0; ax < 3; ax += 1) for (const s of [-1, 1]) { const H = [w / 2, h / 2, d / 2], a = (ax + 1) % 3, b = (ax + 2) % 3, n = [0, 0, 0]; n[ax] = s; out.push(weave(1, 1, (i, j) => { const p = [0, 0, 0]; p[ax] = s * H[ax]; p[a] = (i * 2 - 1) * H[a]; p[b] = (j * 2 - 1) * H[b]; return { p, n, u: p[0], v: p[1] + p[2] }; }, stuff, s < 0)); } return out; }
  const H = [w / 2, h / 2, d / 2], R = Math.min(r, ...H.map((v) => v * 0.98)), long = grain ?? (w >= h && w >= d ? 0 : d >= h ? 2 : 1), out = []; const comb = [0, 0, 0]; comb[long] = 1;
  for (let ax = 0; ax < 3; ax += 1) for (const s of [-1, 1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, grid = (q) => [-H[q], -H[q] + R, H[q] - R, H[q]]; out.push(weave(3, 3, (i, j) => { const p = [0, 0, 0]; p[ax] = s * H[ax]; p[a] = grid(a)[i]; p[b] = grid(b)[j]; const c = p.map((v, q) => Math.max(-(H[q] - R), Math.min(H[q] - R, v))), n = p.map((v, q) => v - c[q]), l = Math.hypot(...n) || 1, u = n.map((v) => v / l), at = c.map((v, q) => v + u[q] * R), t = long === ax ? a : long, o = [0, 1, 2].find((q) => q !== ax && q !== t); return { p: at, n: u, c: long === ax ? [0, 1, 2].map((q) => (q === a ? 1 : 0)) : comb, u: at[t] * lay, v: at[o] * lay + ax * 0.37 + (s > 0 ? 0.11 : 0), s: shade ? shade(at, u) : 1 }; }, stuff, s < 0)); }
  return out;
}
/** A rod along a way of points; `thick` a number or a sum of the way (0 to 1). */
export function rod(points, thick, stuff, { round = 8, steps = 16, ends = true, tension = 0.5, flat = 1 } = {}) {
  round = less(round, 4); steps = points.length > 2 ? less(steps, 3) : steps;
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), false, 'catmullrom', tension), F = curve.computeFrenetFrames(steps, false), long = curve.getLength(), T = typeof thick === 'number' ? () => thick : thick, rows = ends ? steps + 2 : steps;
  return [weave(rows, round, (i, j) => { const e = ends ? Math.max(0, Math.min(steps, i - 1)) : i, k = e / steps, p = curve.getPointAt(k), a = (j / round) * Math.PI * 2, N = F.normals[e], B = F.binormals[e], t = F.tangents[e], cap = ends && (i === 0 || i === rows), r = cap ? 0 : T(k), c = Math.cos(a), s = Math.sin(a), n = N.clone().multiplyScalar(c).addScaledVector(B, s / flat).normalize(); return { p: [p.x + (N.x * c + B.x * s * flat) * r, p.y + (N.y * c + B.y * s * flat) * r, p.z + (N.z * c + B.z * s * flat) * r], n: cap ? t.clone().multiplyScalar(i ? 1 : -1).toArray() : n.toArray(), c: t.toArray(), u: k * long, v: (a / 6.283) * r * 6.283 }; }, stuff, true)];
}
/** Any sheet: `fn(i / rows, j / cols)` gives a point [x, y, z] (and how open it lies); its normals are worked out. */
export function sheet(rows, cols, fn, stuff, { flip = false, comb = [1, 0, 0], lay = null } = {}) {
  rows = less(rows, 4); cols = less(cols, 5);
  const P = (i, j) => fn(i / rows, j / cols), e = 0.002; return [weave(rows, cols, (i, j) => { const u = i / rows, v = j / cols, p = P(i, j), across = (w) => { const a = fn(w + e, v), b = fn(w - e, v), c = fn(w, v + e), d = fn(w, v - e); return V(a[0] - b[0], a[1] - b[1], a[2] - b[2]).cross(V(c[0] - d[0], c[1] - d[1], c[2] - d[2])); }; let n = across(u); /* where all corners of a row meet in one point, the middle of a round one, it is read a little beside it */ if (n.length() < 1e-9) n = across(u < 0.5 ? u + 0.03 : u - 0.03); n.normalize().multiplyScalar(flip ? -1 : 1); return { p: p.slice(0, 3), n: n.toArray(), c: comb, ...(lay ? { u: lay(u, v, p)[0], v: lay(u, v, p)[1] } : { u: p[0], v: p[2] + p[1] }), s: p[3] ?? 1 }; }, stuff, flip)];
}
/** Moves, turns, stretches parts. */
export function set(parts, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, order = 'YXZ' } = {}) {
  const S = Array.isArray(size) ? V(...size) : V(size, size, size), m = new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn, order)), S), N = new THREE.Matrix3().getNormalMatrix(m), v = V(); const less = m.determinant() < 0;
  return [parts].flat(9).map((g) => { const q = { ...g, at: g.at.slice(), n: g.n.slice(), comb: g.comb.slice() }; for (let i = 0; i < q.at.length; i += 3) { v.fromArray(q.at, i).applyMatrix4(m).toArray(q.at, i); v.fromArray(q.n, i).applyMatrix3(N).normalize().toArray(q.n, i); v.fromArray(q.comb, i).transformDirection(m).toArray(q.comb, i); } if (less) { q.list = q.list.slice(); for (let i = 0; i < q.list.length; i += 3) { const t = q.list[i + 1]; q.list[i + 1] = q.list[i + 2]; q.list[i + 2] = t; } } return q; });
}
/** Darkens corners by a sum of their place. */
export const dim = (parts, fn) => [parts].flat(9).map((g) => { const how = g.how.slice(); for (let i = 0, k = 0; i < how.length; i += 4, k += 3) how[i + 3] *= clamp01(fn(g.at[k], g.at[k + 1], g.at[k + 2], g.n[k], g.n[k + 1], g.n[k + 2])); return { ...g, how }; });
/** One geometry of all parts. */
export function join(...parts) {
  const all = parts.flat(9), many = all.reduce((a, g) => a + g.at.length / 3, 0), long = all.reduce((a, g) => a + g.list.length, 0), G = new THREE.BufferGeometry(), at = new Float32Array(many * 3), n = new Int8Array(many * 3), uv = new Float32Array(many * 2), hue = new Float32Array(many * 3), how = new Uint8Array(many * 4), comb = new Int8Array(many * 3), list = many > 65535 ? new Uint32Array(long) : new Uint16Array(long); let o = 0, k = 0;
  for (const g of all) { at.set(g.at, o * 3); uv.set(g.uv, o * 2); hue.set(g.hue, o * 3); for (let i = 0; i < g.n.length; i += 1) { n[o * 3 + i] = Math.round(Math.max(-1, Math.min(1, g.n[i])) * 127); comb[o * 3 + i] = Math.round(Math.max(-1, Math.min(1, g.comb[i])) * 127); } for (let i = 0; i < g.how.length; i += 1) how[o * 4 + i] = Math.round(clamp01(g.how[i]) * 255); for (const q of g.list) { list[k] = q + o; k += 1; } o += g.at.length / 3; }
  G.setAttribute('position', new THREE.BufferAttribute(at, 3)); G.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(hue, 3)); G.setAttribute('how', new THREE.BufferAttribute(how, 4, true)); G.setAttribute('comb', new THREE.BufferAttribute(comb, 3, true)); G.setIndex(new THREE.BufferAttribute(list, 1)); return G;
}
/** A plain shape that is not seen and only throws the shadow of `on`: the fine shape is not drawn a second time for it. It lies a little inside the real one. */
let unseen = null; export function casts(on, ...parts) { unseen ??= new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); const all = parts.flat(9), P = [], I = []; for (const g of all) { const off = P.length / 3; for (const v of g.at) P.push(v); for (const i of g.list) I.push(i + off); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); on.traverse((o) => { if (o.isMesh) shady(o, false, true); }); const m = shady(new THREE.Mesh(g, unseen), true, false); m.renderOrder = -5; on.add(m); return m; }
export const mesh = (stuff, ...parts) => shady(new THREE.Mesh(join(...parts), stuff));
export const letSoilGo = () => { soil?.dispose(); soil = null; };
