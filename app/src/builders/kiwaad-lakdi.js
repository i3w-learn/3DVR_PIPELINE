/**
 * WOOD, BRASS, STONE of "A or an" (kiwaad.js): the shapes of the yard as lists of numbers, and the one stuff that draws them all. Every plank has its own board of a photograph of old
 * planks (dhulai_wood, Poly Haven, CC0), with soft broken edges; brass, stone, plaster and straw are worked out where they lie on the thing. Which one it is, is told corner by corner
 * (`layer`), so a whole gate is one drawing. Registers nothing.
 */
import { heap, hex, sweep } from './kiwaad-roop.js';
import { TAU, U, leafSpots, patch, picture, quiet, shady, some } from './kiwaad-stuff.js';

export const KIND = { wood: 0, paint: 1, brass: 2, plaster: 3, stone: 4, iron: 5, straw: 6, cloth: 7, room: 8, glow: 9, skin: 10 };
const { abs, cos, hypot, min, sin } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, lerp = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const BOARD = 1.56, ROWS = 13;
/** Where a board lies on the photograph: `along` metres, `q` -1 to 1 across it, `own` which board. */
export const board = (along, q, own) => [along / BOARD + some(own, 7), (Math.floor(some(own, 3) * ROWS) + 0.5 + 0.40 * q) / ROWS];
const tone = (c) => (typeof c === 'string' ? hex(c) : c);

/**
 * A block from its eight corners [left/right, low/high, back/front], its edges broken by `b` metres. `own`: which board; `long`: along which way its grain runs (0 x, 1 y, 2 z).
 */
export function block(h, P, { kind = KIND.wood, col = [1, 1, 1], b = 0.008, own = h.at.length, long = null } = {}) {
  const c = tone(col), id = (x, y, z) => P[x * 4 + y * 2 + z], size = [hypot(...sub(id(1, 0, 0), id(0, 0, 0))), hypot(...sub(id(0, 1, 0), id(0, 0, 0))), hypot(...sub(id(0, 0, 1), id(0, 0, 0)))], L = long ?? size.indexOf(Math.max(...size)), F = [], at = {};
  const mid = P.reduce((s, p) => s.map((v, i) => v + p[i] / 8), [0, 0, 0]);
  for (let ax = 0; ax < 3; ax += 1) for (const e of [0, 1]) { const [u, v] = [(ax + 1) % 3, (ax + 2) % 3], corner = (i, j) => { const k = [0, 0, 0]; k[ax] = e; k[u] = i; k[v] = j; return { k, p: id(...k) }; }, Q = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)]; let n = unit(cross(sub(Q[1].p, Q[0].p), sub(Q[3].p, Q[0].p))); const m = Q.reduce((s, q) => s.map((w, i) => w + q.p[i] / 4), [0, 0, 0]); if (n[0] * (m[0] - mid[0]) + n[1] * (m[1] - mid[1]) + n[2] * (m[2] - mid[2]) < 0) n = n.map((w) => -w);
    const list = Q.map((q, i) => { const a = Q[(i + 1) % 4].p, d = Q[(i + 3) % 4].p, p = q.p.map((w, t) => w + unit(sub(a, q.p))[t] * min(b, 0.4 * hypot(...sub(a, q.p))) + unit(sub(d, q.p))[t] * min(b, 0.4 * hypot(...sub(d, q.p)))), s = sub(q.p, id(0, 0, 0)), w = L === ax ? u : L, x = w === u ? v : u, along = q.k[w] * size[w], qk = q.k[x] * 2 - 1; void s; const N = h.at.length / 3; h.at.push(...p); h.n.push(...n); h.uv.push(...board(along, qk * min(1, size[x] / 0.12), own + ax)); h.col.push(...c.map((g) => g * (0.94 + 0.1 * some(own, 5)))); h.layer.push(kind); at[`${ax}${e}:${q.k.join('')}`] = N; return N; }); F.push([list, n]); }
  const tri = (a, d, e) => { const p = (i) => h.at.slice(i * 3, i * 3 + 3), n = (i) => h.n.slice(i * 3, i * 3 + 3), g = cross(sub(p(d), p(a)), sub(p(e), p(a))), o = [0, 1, 2].map((i) => n(a)[i] + n(d)[i] + n(e)[i]); if (g[0] * o[0] + g[1] * o[1] + g[2] * o[2] < 0) h.index.push(a, e, d); else h.index.push(a, d, e); };
  for (const [l] of F) { tri(l[0], l[1], l[2]); tri(l[0], l[2], l[3]); }
  for (let ax = 0; ax < 3; ax += 1) { const [u, v] = [(ax + 1) % 3, (ax + 2) % 3]; for (const i of [0, 1]) for (const j of [0, 1]) { const k0 = [0, 0, 0], k1 = [0, 0, 0]; k0[u] = k1[u] = i; k0[v] = k1[v] = j; k1[ax] = 1; const a = at[`${u}${i}:${k0.join('')}`], d = at[`${u}${i}:${k1.join('')}`], e = at[`${v}${j}:${k0.join('')}`], f = at[`${v}${j}:${k1.join('')}`]; tri(a, d, f); tri(a, f, e); } }
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) { const k = `${x}${y}${z}`; tri(at[`0${x}:${k}`], at[`1${y}:${k}`], at[`2${z}:${k}`]); }
  return h;
}
/** A box: its middle, its size, a function that turns a place about the middle. */
export function box(h, at, size, how = {}) { const { turn = (v) => v } = how, P = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const p = turn([x * size[0] / 2, y * size[1] / 2, z * size[2] / 2]); P.push([at[0] + p[0], at[1] + p[1], at[2] + p[2]]); } return block(h, P, how); }
export const roll = (a) => ([x, y, z]) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z], yawed = (a) => ([x, y, z]) => [x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a)], nodded = (a) => ([x, y, z]) => [x, y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)];
/** A round vessel from its outline [[how wide, how high], …] from below upwards. */
export function lathe(h, P, { n = 20, at = [0, 0, 0], col = [1, 1, 1], kind = KIND.wood, turn = (v) => v, squash = 1, own = 1 } = {}) { const first = h.at.length / 3, m = P.length; let far = 0; for (let i = 0; i < m; i += 1) { const a = P[Math.max(0, i - 1)], b = P[min(m - 1, i + 1)], d = unit([b[0] - a[0], b[1] - a[1], 0]), c = tone(typeof col === 'function' ? col(i / (m - 1), P[i]) : col); if (i) far += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); for (let j = 0; j <= n; j += 1) { const w = (j / n) * TAU, C = cos(w), S = sin(w), r = P[i][0], p = turn([C * r, P[i][1], S * r * squash]); h.at.push(at[0] + p[0], at[1] + p[1], at[2] + p[2]); h.n.push(...turn(unit([C * d[1], -d[0], S * d[1]]))); h.uv.push(...board(j / n * 0.6, 0.9 * ((far * 8) % 2 - 1), own)); h.col.push(...c); h.layer.push(kind); } } for (let i = 0; i < m - 1; i += 1) for (let j = 0; j < n; j += 1) { const a = first + i * (n + 1) + j, b = a + n + 1; h.index.push(a, b, b + 1, a, b + 1, a + 1); } return h; }
/** A bar or rope along places; `r`: how thick, a number or (part) => number. */
export const bar = (h, line, r, { kind = KIND.wood, col = [1, 1, 1], sides = 8, cap = true } = {}) => sweep(h, line, typeof r === 'function' ? r : () => r, { sides, layer: kind, tile: [0.08, 1.5], cap, col: () => tone(col) });
/** The faces of any shape of three.js. */
export function lay(h, g, { kind = KIND.plaster, col = [1, 1, 1], put = null } = {}) { if (put) g.applyMatrix4(put); const p = g.getAttribute('position'), n = g.getAttribute('normal'), first = h.at.length / 3, c = tone(col); for (let i = 0; i < p.count; i += 1) { h.at.push(p.getX(i), p.getY(i), p.getZ(i)); h.n.push(n.getX(i), n.getY(i), n.getZ(i)); h.uv.push(p.getX(i), p.getY(i)); h.col.push(...c); h.layer.push(kind); } if (g.index) for (let i = 0; i < g.index.count; i += 1) h.index.push(first + g.index.getX(i)); else for (let i = 0; i < p.count; i += 1) h.index.push(first + i); g.dispose(); return h; }
export { heap, hex };

export const NOISE = `float h31(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n31(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }`;
let photo = null;
export const photos = () => (photo ??= { wood: picture('dhulai_wood.webp', { repeat: true }), rough: picture('dhulai_wood_n.webp', { raw: true, repeat: true }), wall: picture('dhulai_stone.webp', { repeat: true }) });
export const photosReady = () => Object.values(photos()).every((m) => m.userData.ready);
export const letPhotosGo = () => { for (const m of Object.values(photo ?? {})) m.dispose(); photo = null; };
/** The stuff. `glow`: how brightly the rooms behind the doors and the lamps shine (a number that may change). */
export function saamaan({ glow = { value: 0 }, side = THREE.FrontSide, bend = '' } = {}) {
  const P = photos(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0, side }); m.userData.glow = glow;
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { wood0: { value: P.wood }, rough0: { value: P.rough }, wall0: { value: P.wall }, glow0: glow, beat: U.beat, leafMap: U.leafMap }); U.leafMap.value ??= leafSpots();
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute float layer; varying float vKind; varying vec2 vLay; varying vec3 vOwn; varying vec3 vOwnN; uniform float beat;'], ['#include <begin_vertex>', `#include <begin_vertex>\nvKind = layer; vLay = uv; vOwn = position; vOwnN = normal; ${bend}`]]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\nvarying float vKind; varying vec2 vLay; varying vec3 vOwn; varying vec3 vOwnN; uniform sampler2D wood0, rough0, wall0, leafMap; uniform float beat; uniform float glow0; float dull = 0.8, metal0 = 0.0, own0 = 0.0; vec2 dent = vec2(0.0); vec3 bump3 = vec3(0.0);\n${NOISE}`],
      ['#include <color_fragment>', `#include <color_fragment>
{ int k = int(vKind + 0.5); vec3 p = vOwn, c = diffuseColor.rgb; float far0 = clamp(length(fwidth(p)) * 60.0, 0.0, 1.0);
 if (k <= 1) { vec3 w = texture2D(wood0, vLay).rgb; float l = dot(w, vec3(0.34)); dent = (texture2D(rough0, vLay).rg - 0.5) * 1.5 * (1.0 - far0); float big = n31(p * 5.0);
  if (k == 0) { c *= mix(vec3(l), w, 0.72) * 3.0 * (0.82 + 0.3 * big); dull = 0.74; }
  else { /* old blue or yellow paint: the grain stands in it, it is thinner where hands and weather were; bare grey-brown wood only along the edges of a board and at its ends */ float q = abs(fract(vLay.y * 13.0) - 0.5) / 0.40, up = max(smoothstep(0.17, 0.02, p.y), smoothstep(0.075, 0.0, 0.448 - length(vec2(p.x - 0.46, max(p.y - 1.0, 0.0) * 1.0)) + step(p.y, 1.0))), side0 = smoothstep(0.86, 1.0, q), rough = 0.55 * n31(p * vec3(26.0, 5.0, 26.0) + 3.0) + 0.45 * n31(p * vec3(70.0, 16.0, 70.0)), worn = smoothstep(0.55, 0.70, rough * 0.72 + 0.34 * max(up, 0.72 * side0)) * max(up, side0); c *= 0.74 + 1.25 * l + 0.24 * (big - 0.5) + 0.16 * (n31(p * vec3(4.0, 1.2, 4.0) + 9.0) - 0.5); c = mix(c, vec3(0.30, 0.205, 0.125) * (0.35 + 0.85 * l), 0.85 * worn); dull = mix(0.50, 0.88, worn); } }
 else if (k == 2) { float a = n31(p * 26.0), b = n31(p * 90.0); c *= 0.74 + 0.4 * a; c = mix(c, vec3(0.13, 0.075, 0.02), 0.45 * smoothstep(0.62, 0.9, n31(p * 14.0 + 5.0))); dull = 0.27 + 0.22 * b; metal0 = 0.86; }
 else if (k == 3 || k == 8) { vec3 t = texture2D(wall0, p.xy * 0.55 + p.z * vec2(0.55, 0.0) + 0.13).rgb; float g = dot(t, vec3(0.34)), big = n31(p * 2.3), fine = n31(p * 21.0); c *= (0.62 + 1.05 * g) * (0.86 + 0.26 * big) * (0.95 + 0.1 * fine); if (k == 3) { c = mix(c, c * vec3(0.72, 0.62, 0.50), smoothstep(0.5, 0.8, n31(p * 1.4 + 7.0)) * 0.6); c = mix(c, vec3(0.17, 0.17, 0.07), 0.55 * smoothstep(0.42, 0.0, p.y + 0.3 * (big - 0.5))); } bump3 = 0.5 * vec3(n31(p * 17.0) - 0.5, n31(p * 17.0 + 5.0) - 0.5, 0.0) * (1.0 - far0); dull = 0.92; if (k == 8) own0 = 1.0; }
 else if (k == 4) { vec3 t = texture2D(wall0, p.xy * 1.3 + p.zz).rgb; float g = dot(t, vec3(0.34)), a = n31(p * 9.0), b = n31(p * 44.0); c *= (0.6 + 1.1 * g) * (0.75 + 0.4 * a) * (0.9 + 0.2 * b); bump3 = 0.9 * vec3(n31(p * 28.0) - 0.5, n31(p * 28.0 + 9.0) - 0.5, n31(p * 28.0 + 3.0) - 0.5) * (1.0 - far0); dull = 0.9; }
 else if (k == 5) { c *= 0.8 + 0.4 * n31(p * 30.0); dull = 0.5; metal0 = 0.5; }
 else if (k == 6) { float twist = 0.5 + 0.5 * sin(p.y * 260.0 + 2.0 * atan(vOwnN.x, vOwnN.z)); c *= 0.66 + 0.45 * mix(twist, 0.5, far0) + 0.2 * (n31(p * 60.0) - 0.5); dull = 0.95; }
 else if (k == 7) { float weave = mix(0.5 + 0.25 * sin(p.x * 900.0) + 0.25 * sin(p.y * 900.0), 0.5, far0); c *= 0.84 + 0.16 * weave + 0.2 * (n31(p * 12.0) - 0.5); dull = 0.95; }
 else if (k == 9) own0 = 2.0;
 diffuseColor.rgb = c; }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(dull, 0.05, 1.0);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = metal0;'],
      ['#include <normal_fragment_maps>', `{ vec3 e0 = -vViewPosition, q0 = dFdx(e0), q1 = dFdy(e0); vec2 s0 = dFdx(vLay), s1 = dFdy(vLay); vec3 T = cross(q1, normal) * s0.x + cross(normal, q0) * s1.x, B = cross(q1, normal) * s0.y + cross(normal, q0) * s1.y; float most = max(dot(T, T), dot(B, B)); if (most > 0.0 && vKind < 1.5) normal = normalize(normal + (T * dent.x + B * dent.y) * inversesqrt(most)); normal = normalize(normal + (viewMatrix * vec4(bump3, 0.0)).xyz); }`],
      /* the apple tree's leaves throw their shadow on walls and stones, and it moves with the wind */ ['#include <lights_fragment_end>', `#include <lights_fragment_end>
if (vKind > 2.5 && vKind < 4.5) { vec2 q_ = vec2(vOwn.x + 0.6 * vOwn.z, vOwn.y) + 0.16 * vec2(n31(vOwn * 8.0) - 0.5, n31(vOwn * 8.0 + 4.0) - 0.5) + 0.07 * vec2(n31(vOwn * 23.0) - 0.5, n31(vOwn * 23.0 + 4.0) - 0.5), w_ = 0.014 * vec2(sin(beat * 0.7), cos(beat * 0.53)); float gap_ = max(texture2D(leafMap, q_ * vec2(0.44, 0.40) + w_).r, 0.8 * texture2D(leafMap, q_ * vec2(0.63, 0.55) - w_ * 1.4 + 0.31).g), where_ = smoothstep(0.42, 0.62, n31(vec3(q_ * vec2(0.9, 0.7) + 5.0, 2.0)) + 0.16 * (q_.y - 0.6)); reflectedLight.directDiffuse *= mix(1.0, 0.34 + 0.66 * gap_, 0.62 * where_); }`],
      ['#include <opaque_fragment>', `if (own0 > 0.5 && own0 < 1.5) outgoingLight += diffuseColor.rgb * vec3(1.0, 0.72, 0.40) * glow0 * (0.35 + 1.15 * smoothstep(-0.7, -0.05, vOwn.z) ); if (own0 > 1.5) outgoingLight = diffuseColor.rgb * (0.55 + 0.75 * glow0);\n#include <opaque_fragment>`]]); };
  m.customProgramCacheKey = () => `kiwaad-saamaan-${bend.length}`; return m;
}
/** A heap of numbers as a thing in the room. */
export function thing(h, stuff, { casts = true, takes = true } = {}) { const g = new THREE.BufferGeometry(), c = new THREE.Color(), col = new Float32Array(h.col.length); for (let i = 0; i < col.length; i += 3) { c.setRGB(h.col[i], h.col[i + 1], h.col[i + 2], THREE.SRGBColorSpace); col.set([c.r, c.g, c.b], i); } g.setAttribute('position', new THREE.Float32BufferAttribute(h.at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(h.uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('layer', new THREE.Float32BufferAttribute(h.layer, 1)); g.setIndex(h.index); const m = new THREE.Mesh(g, stuff); return casts ? shady(m, true, takes) : quiet(m, takes); }
void abs;
