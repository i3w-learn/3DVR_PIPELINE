/**
 * Metal, wood and enamel of the things that sound in "Sounds around me" (goonj.js): bell push, cooker, telephone, temple bell, clock. (dhatu: metal.)
 *
 * ONE material for all of it: each corner carries its colour, how rough, how metal and of which kind it is (`how`), and which way it was brushed (`comb`). Metal
 * mirrors the evening itself, as a short sum (`eveningAt`): the blue sky, the warm lamp, the lit wall, the dark ground; so it shines alike in both eyes and costs no picture.
 * The shapes (spun, block, rod, sheet) are those of "Things in our kitchen" (rasoighar-dhatu.js), copied. Registers nothing.
 */
import { U, clamp01, patch, shady, smooth } from './goonj-stuff.js';

export const PLAIN = 0, BRUSHED = 1, POLISHED = 2, WOOD = 4, IRON = 5, GLOSS = 7, LIT = 12;
/** The evening as a bright thing sees it; `lamp`: how warm and strong the lamp shines there (U.lampOn). */
export const EVENING = /* glsl */ `
uniform float lampOn; vec3 eveningAt(vec3 d, float soft) { float up = d.y * 0.5 + 0.5; vec3 sky = mix(vec3(0.10, 0.075, 0.06), vec3(0.16, 0.26, 0.50), smoothstep(0.42, 0.95, up)); float low = exp(-pow((d.y - 0.06) / (0.16 + soft * 0.3), 2.0)); sky += vec3(0.62, 0.40, 0.20) * low * (0.25 + 0.55 * lampOn) * (0.55 + 0.45 * d.x * -1.0);
  float a = dot(d, normalize(vec3(-0.62, 0.50, 0.60))), b = dot(d, normalize(vec3(0.85, 0.28, 0.45))); float w = mix(0.955, 0.70, soft); sky += vec3(3.3, 2.15, 1.10) * lampOn * smoothstep(w, mix(0.985, 1.0, soft), a) * mix(1.0, 0.42, soft); sky += vec3(0.55, 0.75, 1.15) * smoothstep(mix(0.90, 0.6, soft), mix(0.97, 1.0, soft), b) * 0.7; return sky; }`;
const PARS = `varying vec4 vHow; varying vec3 vComb; varying vec2 vLay; uniform float warmth; ${EVENING}
float n21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); } float s21(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(n21(i), n21(i + vec2(1.0, 0.0)), f.x), mix(n21(i + vec2(0.0, 1.0)), n21(i + vec2(1.0, 1.0)), f.x), f.y); }`;
export function dhatu({ side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side, envMapIntensity: 0.25 }); m.userData.warmth = { value: 0 };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { warmth: m.userData.warmth, lampOn: U.lampOn });
    s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec4 how; attribute vec3 comb; varying vec4 vHow; varying vec3 vComb; varying vec2 vLay;'], ['#include <project_vertex>', '#include <project_vertex>\nvHow = how; vLay = uv; vComb = normalize(mat3(modelMatrix) * comb);']]);
    s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>\n${PARS}`],
      ['#include <color_fragment>', `#include <color_fragment>
float kind0 = floor(vHow.z * 16.0 + 0.5), rgh = vHow.x; { vec3 own = diffuseColor.rgb; if (kind0 > 3.5 && kind0 < 4.5) { /* wood: long fibres, darker rings */ float g = s21(vec2(vLay.x * 3.0, vLay.y * 46.0)) * 0.6 + s21(vec2(vLay.x * 9.0, vLay.y * 150.0)) * 0.4, ring = s21(vec2(vLay.x * 1.3, vLay.y * 13.0 + 3.0)); own *= mix(0.62, 1.22, g * 0.55 + ring * 0.45); rgh += 0.14 * (g - 0.5); }
  else if (kind0 > 0.5 && kind0 < 2.5) { float h = s21(vec2(vLay.x * 3.0, vLay.y * 900.0)), c = s21(vLay * 26.0); own *= 0.94 + 0.08 * h; rgh += (kind0 < 1.5 ? 0.08 : 0.03) * (h - 0.5) + 0.05 * (c - 0.5); } else own *= 0.97 + 0.05 * s21(vLay * 30.0); diffuseColor.rgb = max(own, vec3(0.0)); }`],
      ['#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(rgh, 0.05, 1.0);'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = vHow.y;'],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
{ float open = clamp(vHow.w, 0.0, 1.0); reflectedLight.indirectDiffuse *= open; reflectedLight.directDiffuse *= mix(0.6, 1.0, open); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.7)); vec3 see = geometryViewDir, sum = vec3(0.0); float soft = clamp(rgh * 1.15, 0.0, 1.0); vec3 across = normalize(cross(normal, normalize((viewMatrix * vec4(vComb, 0.0)).xyz) + 1e-4)); float spread = kind0 > 0.5 && kind0 < 1.5 ? 0.30 : 0.05;
  for (int i = -1; i <= 1; i += 1) { vec3 n = normalize(normal + across * float(i) * spread); sum += eveningAt(inverseTransformDirection(reflect(-see, n), viewMatrix), soft); } sum /= 3.0; float fr = pow(1.0 - clamp(dot(normal, see), 0.0, 1.0), 5.0); vec3 F = mix(vec3(0.04) * (1.0 - 0.7 * rgh), diffuseColor.rgb, vHow.y); F += (1.0 - F) * fr * (1.0 - 0.7 * rgh); reflectedLight.indirectSpecular = sum * F * mix(open, 1.0, 0.2); }`],
      ['#include <opaque_fragment>', 'if (kind0 > 11.5) outgoingLight += diffuseColor.rgb * vHow.w; outgoingLight += diffuseColor.rgb * vec3(1.0, 0.82, 0.55) * warmth; outgoingLight = min(outgoingLight, vec3(0.84));\n#include <opaque_fragment>'] ]);
  };
  m.customProgramCacheKey = () => 'goonj-dhatu'; return m;
}

/* ------------------------------------------------------------------ shapes -- */
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lin = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
/** What something is made of: `colour`, how rough, how metal, which kind. */
export const of = (colour, rough = 0.5, metal = 0, kind = PLAIN) => ({ hue: lin(colour), rough, metal, kind });
export const STEEL = of('#d9dadb', 0.24, 1, BRUSHED), MIRROR = of('#dfe0e1', 0.085, 1, POLISHED), SHEET = of('#cfd1d3', 0.3, 1, BRUSHED), BRASS = of('#cfa75c', 0.2, 1, POLISHED), COPPER = of('#c9754a', 0.24, 1, POLISHED), BLACK = of('#17171a', 0.42, 0, GLOSS), TAWA = of('#56565a', 0.5, 0.45, IRON), CAST = of('#26272a', 0.55, 0.6, IRON), TERRA = of('#94553c', 0.84, 0, PLAIN), TEAK = of('#795237', 0.5, 0, WOOD), PALE = of('#c79a62', 0.52, 0, WOOD), GRANITE = of('#3d443f', 0.3, 0, GLOSS), MARBLE = of('#e6e0d4', 0.24, 0, GLOSS);
/** How finely shapes are made. Two eyes in a headset are twice the work: what is not what the step is about is drawn there with fewer corners (`Lean`). */
let fine = 1; const less = (n, least) => (fine === 1 ? n : Math.min(n, Math.max(least, Math.round(n * fine))));
/** A thing made twice, as it is and lean; `show(yes)` says which is drawn. Both have the same meshes in the same order. */
export class Lean {
  constructor(thing, make, k = 0.58) { fine = k; let other; try { other = make(); } finally { fine = 1; } const A = [], B = []; thing.traverse((o) => { if (o.isMesh) A.push(o); }); other.traverse((o) => { if (o.isMesh) B.push(o); }); if (A.length !== B.length) throw new Error(`goonj: ${thing.name} is not the same when lean`); this.pairs = A.map((o, i) => [o, o.geometry, B[i].geometry]); this.is = false; }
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
