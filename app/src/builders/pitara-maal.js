/**
 * What the things in "My toys" are made of, and how they are shaped (pitara.js).
 *
 * `Form` builds nets: turned on a lathe, bent round a line, blocks with round edges, eggs. Each corner carries its colour and its `trait`: how rough, how much
 * metal, how much light goes through, and of what KIND the stuff is; each kind has its own fine lines, worked out for every point while it is drawn:
 *   0 plain   1 varnished wood   2 lac on turned wood (its streaks run round, as the stick of lac was pressed on)   3 a print on wood or tin
 *   4 cloth   5 printed cloth    6 yarn and rope       7 the skin of a drum       8 metal                             9 a limewashed wall
 * One material (`paint`) draws all of it. The floor has one of its own (`boards`), that also carries the soft dark that lies under everything that stands on it.
 */
import { SIZE, TAU, U, V, clamp01, patch, picture, shady, sunlit, tint, WALL, WINDOW, numbers, ramp, some } from './pitara-stuff.js';

export const PLAIN = 0, WOOD = 1, LAC = 2, PRINT = 3, CLOTH = 4, WOVEN = 5, YARN = 6, HIDE = 7, METAL = 8, LIME = 9;
/** Where each print lies on its sheet (of 2048: from the left, from the top, how wide, how high). The same list is in tools/build/pitara-pictures.js. */
const PRINTS = {
  star: [0, 0, 256, 256], sun: [256, 0, 256, 256], fish: [512, 0, 256, 256], leaf: [768, 0, 256, 256], moon: [1024, 0, 256, 256], boat: [1280, 0, 256, 256], mango: [1536, 0, 256, 256], house: [1792, 0, 256, 256],
  rug: [0, 256, 1024, 1024], cushion: [1024, 256, 512, 512], cushion2: [1536, 256, 512, 512], dress: [1024, 768, 1024, 256], drum: [1024, 1024, 1024, 128], chest: [1024, 1152, 1024, 256], border: [1024, 1408, 1024, 128], frieze: [768, 1280, 256, 128], tall: [768, 1408, 256, 128],
  quilt: [0, 1280, 768, 768], books: [768, 1536, 512, 512], cap: [1792, 1536, 256, 256], drawn1: [1280, 1536, 256, 256], drawn2: [1536, 1536, 256, 256], drawn3: [1280, 1792, 256, 256], drawn4: [1536, 1792, 256, 256], drawn5: [1792, 1792, 256, 256],
};
/** The place on the sheet of a point of print `n` (0 to 1 from the left and from below). */
export const onPrint = (n, u, v, edge = 1.5) => { const [x, y, w, h] = PRINTS[n]; return [(x + edge + (w - 2 * edge) * u) / 2048, 1 - (y + edge + (h - 2 * edge) * (1 - v)) / 2048]; };

/* --------------------------------------------------------- the materials -- */

const DENTS = `
vec3 dented(vec3 n, float h) { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec3 g = sign(d) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(max(abs(d), 1e-12) * n - g); }`;
/** `side`: also from behind (cloth, paper). */
export function paint({ both = false } = {}) {
  U.prints.value ??= picture('pitara_prints.webp'); U.grain.value ??= picture('pitara_grain.webp', { raw: true, repeat: true });
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1, side: both ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { printMap: U.prints, grainMap: U.grain });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 trait; attribute vec2 grain; varying vec4 vTrait; varying vec2 vGrain;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvTrait = trait; vGrain = grain;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec4 vTrait; varying vec2 vGrain; uniform sampler2D printMap; uniform sampler2D grainMap;${DENTS}`],
      ['#include <color_fragment>', `#include <color_fragment>
int kind = int(vTrait.w + 0.5); float rough = vTrait.x, dent = 0.0; vec2 fw = fwidth(vGrain);
if (kind == 1) { vec3 g = texture2D(grainMap, vGrain).rgb; diffuseColor.rgb *= mix(vec3(0.62, 0.50, 0.40), vec3(1.10, 1.09, 1.07), smoothstep(0.45, 1.0, g.r)); rough += 0.22 * (1.0 - g.r); dent = 0.0011 * g.r; }
else if (kind == 2) { float g = texture2D(grainMap, vec2(vGrain.y * 1.7, vGrain.x * 0.5)).r, w = texture2D(grainMap, vGrain * vec2(2.0, 0.6)).r; diffuseColor.rgb *= mix(0.86, 1.05, g) * mix(0.93, 1.03, w); rough += 0.10 * (1.0 - g); dent = 0.00042 * g + 0.0002 * w; }
else if (kind == 3) { vec4 q = texture2D(printMap, vGrain); vec2 a = vGrain * 8.0; float g = texture2D(grainMap, a * vec2(0.5, 0.25)).r; diffuseColor.rgb *= q.rgb * mix(0.84, 1.05, g); rough += 0.12 * (1.0 - g); dent = 0.0005 * g; }
else if (kind == 4 || kind == 5) { vec2 at = kind == 5 ? vGrain * 330.0 : vGrain; if (kind == 5) diffuseColor.rgb *= texture2D(printMap, vGrain).rgb; vec2 f = fwidth(at); float seen = smoothstep(0.55, 0.16, max(f.x, f.y)), a = sin(at.x * 6.2832), b = sin(at.y * 6.2832), over = step(0.0, sin(at.x * 3.1416) * sin(at.y * 3.1416)), t = mix(abs(a), abs(b), over), n = texture2D(grainMap, at * 0.021).b; diffuseColor.rgb *= mix(1.0, 0.72 + 0.36 * t, seen) * (0.84 + 0.32 * n); dent = seen * 0.0016 * t + 0.0016 * n; }
else if (kind == 6) { float v = vGrain.y + vGrain.x * 1.0, f = fwidth(v), t = abs(fract(v) - 0.5) * 2.0, seen = smoothstep(0.6, 0.2, f); diffuseColor.rgb *= mix(0.86, 0.60 + 0.46 * sqrt(max(0.0, 1.0 - t * t)), seen); dent = seen * 0.0030 * sqrt(max(0.0, 1.0 - t * t)); }
else if (kind == 7) { float n = texture2D(grainMap, vGrain * 0.9).g, q = texture2D(grainMap, vGrain * 2.7 + 0.3).b; diffuseColor.rgb *= vec3(0.80 + 0.36 * n, 0.76 + 0.42 * n, 0.68 + 0.54 * n) * (0.94 + 0.12 * q); rough += 0.2 * (0.5 - n); dent = 0.0012 * n; }
else if (kind == 8) { float g = texture2D(grainMap, vGrain * 0.7).g; rough = clamp(rough + 0.22 * (g - 0.45), 0.04, 1.0); diffuseColor.rgb *= 0.9 + 0.16 * g; }
else if (kind == 9) { float g = texture2D(grainMap, vGrain).g, h = texture2D(grainMap, vGrain * 3.7 + 0.4).g, a = texture2D(grainMap, vGrain * 0.23 + 0.7).g; diffuseColor.rgb *= 0.80 + 0.17 * g + 0.10 * h + 0.16 * a; dent = 0.011 * g + 0.004 * h; }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.04, 1.0);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vTrait.y;'],
      ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (dent != 0.0) normal = dented(normal, dent);'],
      ['#include <opaque_fragment>', `{ float away = 1.0 - clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0); vec3 fell = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
if (kind == 4 || kind == 5 || kind == 6) outgoingLight += fell * 0.75 * away * away * away;
#if NUM_DIR_LIGHTS > 0
if (vTrait.z > 0.0) outgoingLight += diffuseColor.rgb * directionalLights[0].color * sunny(vRoom) * RECIPROCAL_PI * vTrait.z * clamp(-dot(normal, directionalLights[0].direction) * 0.8 + 0.2, 0.0, 1.0);
#endif
/* near the ground less light comes from below */ float up = max(0.0, (vRoom.y - roomAt.y) * roomAt.w); vec3 wn = inverseTransformDirection(normal, viewMatrix); outgoingLight *= 1.0 - 0.62 * exp(-up * 26.0) * clamp(0.62 - 0.62 * wn.y, 0.0, 1.0); }
#include <opaque_fragment>`]]);
    sunlit(s);
  }; m.customProgramCacheKey = () => `pitara-paint-${both ? 2 : 1}`; return m;
}
/** How many soft darks can lie on the ground at once, one under each foot, wheel and thing. */
export const DARKS = 18;
export const darks = { list: { value: Array.from({ length: DARKS }, () => new THREE.Vector4(0, 0, 0.1, 0)) }, n: 0 };
export const darkBegin = () => { darks.n = 0; };
/** A soft dark on the ground at x, z (true metres), `r` wide; `high`: how far above the ground the thing is. */
export function dark(x, z, r, k = 0.7, high = 0) { if (darks.n >= DARKS) return; const h = Math.max(0, high); darks.list.value[darks.n].set(x, z, r * (1 + 2.6 * h), k * Math.exp(-h * 9)); darks.n += 1; }
export const darkEnd = () => { for (let i = darks.n; i < DARKS; i += 1) darks.list.value[i].w = 0; };
const UNDER = `
uniform vec4 darks[${DARKS}];
float under(vec2 p) { float k = 1.0; for (int i = 0; i < ${DARKS}; i += 1) { vec4 d = darks[i]; if (d.w <= 0.001) continue; float q = clamp(1.0 - distance(p, d.xy) / d.z, 0.0, 1.0); k *= 1.0 - d.w * q * q * (1.6 - 0.6 * q); } return k; }`;
/** The shadow of a branch with leaves as it falls through the window: 0 where the sun comes, 1 behind a leaf; along the top and down one side. */
function leafShade() {
  const list = Array.from({ length: 46 }, (_, i) => { const k = i / 45, side = i % 2 ? 1 : -1, top = k < 0.62, q = top ? k / 0.62 : (k - 0.62) / 0.38, x = top ? 1.02 - 1.02 * q : 0.20 + 0.10 * Math.sin(q * 5), y = top ? 0.93 - 0.10 * Math.sin(q * 2.6) : 0.86 - 0.34 * q, a = (top ? Math.PI + 0.1 : -Math.PI / 2) + side * (0.75 + 0.3 * some(i, 5)), l = 0.050 + 0.026 * some(i, 6); return { x: x + Math.cos(a) * l, y: y + (Math.sin(a) * l) / 1.51, a, l }; });
  return numbers(128, 192, (u, v) => { let k = 0; for (const q of list) { const dx = u - q.x, dy = (v - q.y) * 1.51, c = Math.cos(q.a), s = Math.sin(q.a), e = (dx * c + dy * s) / q.l, f = (-dx * s + dy * c) / (q.l * 0.42 * Math.max(0.05, 1 - e * e * 0.7)), d = Math.hypot(e, f); k = Math.max(k, 1 - ramp(0.70, 1.15, d)); } return [k, k, k, 1]; });
}
/** The boards of the floor, or a cloth that lies on them (`print`): what stands there lays its soft dark on both. */
export function ground({ cloth = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: cloth ? 0.95 : 0.42, metalness: 0, envMapIntensity: cloth ? 0.7 : 0.85, vertexColors: true });
  U.leaves.value ??= leafShade(); if (cloth) U.prints.value ??= picture('pitara_prints.webp'); else U.floorMap.value ??= picture('pitara_floor.webp', { repeat: true }); U.grain.value ??= picture('pitara_grain.webp', { raw: true, repeat: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { floorMap: cloth ? U.prints : U.floorMap, grainMap: U.grain, darks: darks.list, leafMap: U.leaves, beat: U.beat });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec2 grain; varying vec2 vGrain;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying vec2 vGrain; uniform sampler2D floorMap; uniform sampler2D grainMap; uniform sampler2D leafMap; uniform float beat;${UNDER}${DENTS}`],
      ['#include <color_fragment>', cloth ? `#include <color_fragment>
diffuseColor.rgb *= texture2D(floorMap, vGrain).rgb; vec2 at = vGrain * vec2(300.0, 620.0), f = fwidth(at); float seen = smoothstep(0.6, 0.16, max(f.x, f.y)), row = floor(at.y), x = at.x + 0.5 * mod(row, 2.0), t = sin(3.1416 * fract(x)) * sin(3.1416 * fract(at.y)), n = texture2D(grainMap, vGrain * 9.0).b, wide = texture2D(grainMap, vGrain * 2.0).g; diffuseColor.rgb *= mix(0.92, 0.62 + 0.52 * t, seen) * (0.80 + 0.40 * n) * (0.88 + 0.24 * wide); float dent = seen * 0.0045 * t + 0.003 * n, rough = 0.95;`
        : `#include <color_fragment>
vec3 wood = texture2D(floorMap, vGrain).rgb; diffuseColor.rgb *= wood; float lum = dot(wood, vec3(0.33)), worn = texture2D(grainMap, vGrain * 0.31).g, dent = 0.0016 * smoothstep(0.03, 0.35, lum), rough = 0.30 + 0.34 * (1.0 - smoothstep(0.1, 0.5, lum)) + 0.40 * (worn - 0.4);`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rough, 0.16, 1.0);'], ['#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = dented(normal, dent);'],
      ['#include <opaque_fragment>', `{ float k = under((vRoom.xz - roomAt.xz) * roomAt.w); outgoingLight *= mix(vec3(0.16, 0.09, 0.06), vec3(1.0), k); }\n#include <opaque_fragment>`]]);
    // A branch outside the window lays a small shadow of leaves into the sun on the floor; it moves with the wind.
    sunlit(s, `{ vec3 p = (vRoom - roomAt.xyz) * roomAt.w; float a = (${WALL.right.toFixed(3)} - p.x) / sunTo.x; vec3 w = p + sunTo * a; vec2 q = vec2((w.z - ${WINDOW.z[0].toFixed(3)}) / ${(WINDOW.z[1] - WINDOW.z[0]).toFixed(3)}, (w.y - ${WINDOW.y[0].toFixed(3)}) / ${(WINDOW.y[1] - WINDOW.y[0]).toFixed(3)}); q += vec2(0.016 * sin(beat * 0.9 + q.y * 4.0) + 0.006 * sin(beat * 2.3 + q.x * 9.0), 0.010 * sin(beat * 1.25 + q.x * 5.0)); directLight.color *= 1.0 - 0.62 * texture2D(leafMap, q).r; }`);
  }; m.customProgramCacheKey = () => `pitara-ground-${cloth ? 2 : 1}`; return m;
}

/* ------------------------------------------------------------- the shapes -- */

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** A soft line through [r, y] points for the lathe; a point given twice is a sharp edge. `n`: how many steps between two points. */
export function turned(points, n = 3) {
  const out = [], runs = [[]]; for (let i = 0; i < points.length; i += 1) { runs.at(-1).push(points[i]); const q = points[i + 1]; if (q && Math.hypot(q[0] - points[i][0], q[1] - points[i][1]) < 1e-7) runs.push([]); }
  for (const run of runs) { if (run.length < 3) { out.push(...run); continue; } const c = new THREE.CatmullRomCurve3(run.map(([r, y]) => V(r, y, 0)), false, 'centripetal'); for (const p of c.getPoints((run.length - 1) * n)) out.push([Math.max(0, p.x), p.y]); } return out;
}

/** Rings of a turned thing that lie on a straight line with their neighbours are left out; `far` is how far off the line still counts as straight (metres). */
export function thin(list, far, how = {}) {
  const hue = list.map((q, i) => (typeof how.color === 'function' ? how.color(0.01, i / (list.length - 1), [0, q[1], q[0]]).map((v) => v.toFixed(3)).join() : '')), keep = [list[0]]; let from = 0; for (let i = 1; i < list.length - 1; i += 1) { const a = list[from], c = list[i + 1], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy); let off = hue[i] !== hue[i - 1] || hue[i] !== hue[i + 1] ? 1 : Math.hypot(list[i][0] - list[i - 1][0], list[i][1] - list[i - 1][1]) < 1e-7 || Math.hypot(list[i + 1][0] - list[i][0], list[i + 1][1] - list[i][1]) < 1e-7 ? 1 : l < 1e-7 ? 1 : 0; for (let j = from + 1; j <= i && off < far; j += 1) off = Math.max(off, Math.abs((list[j][0] - a[0]) * dy - (list[j][1] - a[1]) * dx) / l); if (off >= far) { keep.push(list[i]); from = i; } } keep.push(list.at(-1)); return keep;
}
export class Form {
  /** `q`: how finely round things are cut, 1 is the finest (a thing that is only seen from afar needs less). */
  constructor(q = 1) { this.q = q; this.p = []; this.n = []; this.c = []; this.t = []; this.w = []; this.i = []; this.m = null; this.nm = new THREE.Matrix3(); }
  /** All that is built inside `fn` stands at `m`. */
  at(m, fn) { const was = this.m; this.m = was ? was.clone().multiply(m) : m; this.nm.getNormalMatrix(this.m); fn(this); this.m = was; if (was) this.nm.getNormalMatrix(was); return this; }
  put(x, y, z, turn = [0, 0, 0], size = 1) { return new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), Array.isArray(size) ? V(...size) : V(size, size, size)); }
  point(p, n, how, u, v) {
    let P = p, N = n; if (this.m) { const a = V(...p).applyMatrix4(this.m), b = V(...n).applyMatrix3(this.nm).normalize(); P = [a.x, a.y, a.z]; N = [b.x, b.y, b.z]; }
    const c = typeof how.color === 'function' ? how.color(u, v, p, n) : how.color ?? [1, 1, 1], t = typeof how.trait === 'function' ? how.trait(u, v, p) : how.trait ?? [0.6, 0, 0], k = how.kind ?? PLAIN, g = how.print ? onPrint(how.print, ...(how.on ? how.on(u, v, p) : [u, v])) : how.on ? how.on(u, v, p) : [u, v];
    this.p.push(...P); this.n.push(...N); this.c.push(...c); this.t.push(t[0], t[1], t[2] ?? 0, k); this.w.push(...g); return this.p.length / 3 - 1;
  }
  few(n, least, how) { return how.exact ? n : Math.max(Math.min(n, least), Math.round(n * this.q)); }
  tri(a, b, c) { const P = this.p, same = (i, j) => Math.abs(P[i * 3] - P[j * 3]) + Math.abs(P[i * 3 + 1] - P[j * 3 + 1]) + Math.abs(P[i * 3 + 2] - P[j * 3 + 2]) < 1e-7; if (!same(a, b) && !same(b, c) && !same(a, c)) this.i.push(a, b, c); }
  /** A net of `rows` by `across`; `place(a, b)` gives a point; its outside is where a × b looks (`flip`: the other side). */
  net(rows, across, place, how = {}) {
    const P = [], N = [], W = across + 1; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) P.push(place(i / rows, j / across));
    const g = P.map(() => [0, 0, 0]), F = []; for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; for (const f of how.flip ? [[a, c, b], [b, c, d]] : [[a, b, c], [b, d, c]]) { F.push(f); const [p, q, r] = f.map((k) => P[k]), u = sub(q, p), v = sub(r, p), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const k of f) for (let e = 0; e < 3; e += 1) g[k][e] += n[e]; } }
    // Where a round closes, and where all points of a row fall together, they look the same way.
    const near = (a, b) => Math.hypot(...sub(P[a], P[b])) < 1e-6, join = (l) => { const s = [0, 0, 0]; for (const k of l) for (let e = 0; e < 3; e += 1) s[e] += g[k][e]; for (const k of l) g[k] = [...s]; };
    for (let i = 0; i <= rows; i += 1) if (near(i * W, i * W + across)) join([i * W, i * W + across]); for (const i of [0, rows]) if (near(i * W, i * W + 1) && near(i * W, i * W + (across >> 1))) join(Array.from({ length: W }, (_, j) => i * W + j)); if (how.ring) for (let j = 0; j <= across; j += 1) join([j, rows * W + j]);
    void N; const from = P.map((p, k) => this.point(p, unit(g[k]), how, Math.floor(k / W) / rows, (k % W) / across))[0]; for (const f of F) this.tri(...f.map((k) => k + from)); return this;
  }
  /** Turned on a lathe round the upright: `profile` is [r, y] from below. u goes round, v is the height (in metres / `tall`). */
  lathe(profile, how = {}) {
    if (this.q < 1 && !how.exact) profile = thin(profile, 0.0016 * (1 - this.q), how); const n = profile.length, across = this.few(how.across ?? 24, 8, how), same = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-7, seg = (a, b) => { const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; };
    const normal = profile.map((q, i) => { const a = profile[i - 1], b = profile[i + 1], s = [0, 0]; if (a && !same(a, q)) { const m = seg(a, q); s[0] += m[0]; s[1] += m[1]; } if (b && !same(b, q)) { const m = seg(q, b); s[0] += m[0]; s[1] += m[1]; } if (q[0] < 1e-6) s[0] = 0; const l = Math.hypot(...s) || 1; return [s[0] / l, s[1] / l]; }), from = this.p.length / 3, wave = how.wave;
    profile.forEach(([r, y], i) => { for (let j = 0; j <= across; j += 1) { const a = (j / across) * TAU, s = Math.sin(a), c = Math.cos(a), k = wave ? wave(j / across, y, r) : 1; this.point([s * r * k, y, c * r * k], [s * normal[i][0], normal[i][1], c * normal[i][0]], { ...how, on: how.on ?? ((u, v, p) => [u * (how.round ?? 1), p[1] * (how.tall ?? 4)]) }, j / across, i / (n - 1)); } });
    for (let i = 0; i < n - 1; i += 1) { if (same(profile[i], profile[i + 1])) continue; for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); } } return this;
  }
  /** An egg: middle, half sizes. */
  egg(c, r, how = {}) { const rows = this.few(how.rows ?? 10, 4, how), across = this.few(how.across ?? 14, 6, how), R = Array.isArray(r) ? r : [r, r, r], from = this.p.length / 3; for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const a = (i / rows) * Math.PI, b = (j / across) * TAU, n = [Math.sin(a) * Math.sin(b), -Math.cos(a), Math.sin(a) * Math.cos(b)]; this.point([c[0] + n[0] * R[0], c[1] + n[1] * R[1], c[2] + n[2] * R[2]], unit([n[0] / R[0], n[1] / R[1], n[2] / R[2]]), how, j / across, i / rows); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j, b = a + 1, c2 = a + across + 1, d = c2 + 1; this.tri(a, b, d); this.tri(a, d, c2); } return this; }
  /** A round line along points; `wide` a number or `wide(a)`. u goes round it, v along it in metres. */
  bar(points, wide, how = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((q) => V(...q)), how.ring ?? false, 'centripetal'), rows = this.few(how.rows ?? 8, 2, how), across = this.few(how.across ?? 8, 4, how), P = curve.getPoints(rows), F = curve.computeFrenetFrames(rows, how.ring ?? false), r = typeof wide === 'function' ? wide : () => wide, long = curve.getLength(), from = this.p.length / 3, twist = how.twist ?? 0;
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const a = i / rows, b = j / across, w = b * TAU, n = F.normals[i].clone().multiplyScalar(Math.cos(w)).addScaledVector(F.binormals[i], Math.sin(w)), q = r(a), p = P[i].clone().addScaledVector(n, q); this.point([p.x, p.y, p.z], [n.x, n.y, n.z], { ...how, on: how.on ? (u, v) => how.on(u, v, long) : (u, v) => [u * (how.strands ?? 2) + twist, (v * long) / (how.pitch ?? 0.012)] }, b, a); }
    for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j, b = a + 1, c = a + across + 1, d = c + 1; this.tri(a, b, d); this.tri(a, d, c); }
    if (how.caps !== false && !how.ring) for (const [i, s] of [[0, -1], [rows, 1]]) { const t = F.tangents[i].clone().multiplyScalar(s), mid = this.point([P[i].x + t.x * r(i / rows) * 0.3, P[i].y + t.y * r(i / rows) * 0.3, P[i].z + t.z * r(i / rows) * 0.3], [t.x, t.y, t.z], { ...how, on: () => [0, 0] }, 0, i / rows); for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j; if (s < 0) this.tri(a, mid, a + 1); else this.tri(a, a + 1, mid); } } return this;
  }
  /** A block with round edges: middle, size, how round. `face(k)` (0 +x, 1 -x, 2 top, 3 below, 4 before, 5 behind) may give its own colour, kind and print. */
  box([x, y, z], [w, h, d], r = 0.01, how = {}) {
    const n = how.steps ?? 1, H = [w / 2, h / 2, d / 2], R = Math.min(r, ...H), AX = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]], half = (p, q) => p / (2 * H[q]) + 0.5;
    const line = (len) => (n < 1 ? [[-len + R, -0.30], [len - R, 0.30]] : [...Array.from({ length: n + 1 }, (_, i) => [-len + R, -Math.tan((1 - i / n) * (Math.PI / 4))]), ...Array.from({ length: n + 1 }, (_, i) => [len - R, Math.tan((i / n) * (Math.PI / 4))])]);
    AX.forEach(([a, b, c, s], k) => {
      if (how.without?.includes(k)) return; const all = { ...how, ...(how.face?.(k) ?? {}) }, lb = line(H[b]), lc = line(H[c]), from = this.p.length / 3, W = lc.length;
      for (const [pb, nb] of lb) for (const [pc, nc] of lc) { const l = Math.hypot(1, nb, nc), N = [0, 0, 0], P = [0, 0, 0]; N[a] = s / l; N[b] = nb / l; N[c] = nc / l; P[a] = s * (H[a] - R) + N[a] * R; P[b] = pb + N[b] * R; P[c] = pc + N[c] * R; /* seen from outside: u to the right, v up */ const uv = k === 0 ? [1 - half(P[2], 2), half(P[1], 1)] : k === 1 ? [half(P[2], 2), half(P[1], 1)] : k === 2 ? [half(P[0], 0), 1 - half(P[2], 2)] : k === 3 ? [half(P[0], 0), half(P[2], 2)] : k === 4 ? [half(P[0], 0), half(P[1], 1)] : [1 - half(P[0], 0), half(P[1], 1)]; this.point([x + P[0], y + P[1], z + P[2]], N, all, uv[0], uv[1]); }
      for (let i = 0; i < lb.length - 1; i += 1) for (let j = 0; j < W - 1; j += 1) { const q = from + i * W + j, e = q + 1, f = q + W, g = f + 1; if (s > 0) { this.tri(q, f, e); this.tri(e, f, g); } else { this.tri(q, e, f); this.tri(e, g, f); } }
    }); return this;
  }
  /** Any ready net. */
  add(g, how = {}) { const q = g.index ? g : g, p = q.getAttribute('position'), n = q.getAttribute('normal'), t = q.getAttribute('uv'), from = this.p.length / 3; for (let i = 0; i < p.count; i += 1) this.point([p.getX(i), p.getY(i), p.getZ(i)], [n.getX(i), n.getY(i), n.getZ(i)], how, t ? t.getX(i) : 0, t ? t.getY(i) : 0); const I = q.index; if (I) for (let i = 0; i < I.count; i += 3) this.tri(from + I.getX(i), from + I.getX(i + 1), from + I.getX(i + 2)); else for (let i = 0; i < p.count; i += 3) this.tri(from + i, from + i + 1, from + i + 2); g.dispose(); return this; }
  geometry() { const g = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['trait', this.t, 4], ['grain', this.w, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
  mesh(stuff, casts = true, takes = true) { return shady(new THREE.Mesh(this.geometry(), stuff), casts, takes); }
}

/** Colours of an Indian toy maker: lac in a few strong colours. */
export const LACS = { red: '#c51f26', yellow: '#f3ad1c', green: '#1f8a45', blue: '#1b5fb4', orange: '#e9671a', maroon: '#6d1a1d', cream: '#f6e6c4', pink: '#d93a78', black: '#231a17', wood: '#d9a566', dark: '#8a5527', teal: '#0f7f7c', brass: '#d8a13a', steel: '#c9ccd2' };
export const lac = (n, k = 1) => tint(LACS[n]).map((v) => v * k);
void SIZE; void clamp01;
