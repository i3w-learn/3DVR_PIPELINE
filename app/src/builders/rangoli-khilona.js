/**
 * Flowers in their cups, toys and building blocks for "Patterns" (rangoli.js): a rose that is a spiral of petals, a marigold on
 * its stalk; a teddy of plush, a car and a duck cut out of thick boards of wood, painted, on wheels that turn; bricks of light
 * wood that are piled up, with a number on the last. Registers nothing.
 */
import { ORANGE, genda } from './rangoli-cheez.js';
import { Many, tube, turned, whole } from './rangoli-maal.js';
import { at, block, sunlit } from './rangoli-patthar.js';
import { TAU, clamp01, mix, patch, shady, smooth, some } from './rangoli-stuff.js';

/** Where a flower's head is over the ground of its cup, how large it is. */
export const CUP = 0.135, HEAD = 0.31;
/** Soft where two faces meet at a blunt angle, sharp where they do not. */
function soften(g, most = 0.62) {
  const p = g.attributes.position, n = g.attributes.normal, all = new Map(), key = (i) => `${Math.round(p.getX(i) * 4000)},${Math.round(p.getY(i) * 4000)},${Math.round(p.getZ(i) * 4000)}`, own = Array.from({ length: p.count }, (_, i) => [n.getX(i), n.getY(i), n.getZ(i)]); for (let i = 0; i < p.count; i += 1) { const k = key(i); if (!all.has(k)) all.set(k, []); all.get(k).push(i); }
  for (const list of all.values()) for (const i of list) { const s = [0, 0, 0]; for (const j of list) if (own[i][0] * own[j][0] + own[i][1] * own[j][1] + own[i][2] * own[j][2] > most) for (let q = 0; q < 3; q += 1) s[q] += own[j][q]; const l = Math.hypot(...s) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); } return g;
}
/** A thick board cut along an outline, its edges rounded; its middle is z 0. */
const board = (shape, deep, round, fine = 6, segs = 3) => { const g = new THREE.ExtrudeGeometry(shape, { depth: deep - 2 * round, bevelEnabled: true, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: segs, curveSegments: fine }); g.translate(0, 0, round - deep / 2); return soften(g); };
const ball = (n = 12, m = 8) => new THREE.SphereGeometry(1, n, m);

/* ------------------------------------------------------------- flowers -- */
/** The petals of a rose that looks along +z and is about 1 wide: a tight heart, then rings of five that open more and more, each between two of the one inside. [how open 0 to 1, where round] */
const PETALS = [[0.12, 0.9], [0.19, 3.0], [0.27, 5.1], ...[0, 1, 2, 3, 4].map((i) => [0.5 + 0.03 * i, 0.4 + (i / 5) * TAU]), ...[0, 1, 2, 3, 4].map((i) => [0.78 + 0.02 * i, 1.03 + (i / 5) * TAU]), ...[0, 1, 2, 3, 4].map((i) => [0.98 + 0.01 * i, 0.42 + (i / 5) * TAU])];
const petal = (o, turn, own) => { const R = 0.10 + 0.31 * o, W = mix(1.35, 0.80, smooth(o * 1.4)), H = mix(0.20, 0.02, o ** 1.5), roll = mix(0.012, 0.15, o) * (0.85 + 0.3 * some(own, 3)), low = -0.34; return (a, s) => { const m = Math.abs(s), up = a * (1 - mix(0.05 * m * m, 0.44 * (1 - Math.sqrt(1 - 0.97 * m * m)), smooth((o - 0.25) / 0.25))), e = clamp01((up - 0.62) / 0.38), f = Math.sin(Math.min(1, up * 1.1) * Math.PI * 0.5), r = R * (mix(0.86, 0.30, smooth(o * 2.2)) + mix(0.14, 0.70, smooth(o * 2.2)) * f) + 0.10 * o * up * up + roll * e * e + 0.035 * s * (1 - 0.5 * o) * f, ang = turn + s * W * (0.34 + 0.66 * Math.sin(Math.min(1, 0.14 + up) * Math.PI * 0.5)); return [Math.cos(ang) * r, Math.sin(ang) * r, low + (H - low) * up ** 0.85 - roll * 1.1 * e ** 2.4 - 0.05 * o * m ** 3 * e]; }; };
function roseHead(rows = 4) {
  const P = [], T = [], id = []; PETALS.forEach(([o, turn], i) => { const across = o > 0.4 ? 9 : 6, f = petal(o, turn, i), from = P.length / 3; for (let j = 0; j <= rows; j += 1) for (let k = 0; k <= across; k += 1) { const a = j / rows, s = (k / across) * 2 - 1; P.push(...f(a, s)); T.push(mix(0.10, 0.80, clamp01(0.42 + 0.58 * o) * smooth(a * 1.1 - 0.1)) * (0.90 + 0.2 * some(i, 7)) + mix(0.16, 0.50, smooth((o - 0.1) / 0.4)) * smooth((a - 0.74) / 0.26)); } for (let j = 0; j < rows; j += 1) for (let k = 0; k < across; k += 1) { const a = from + j * (across + 1) + k, b = a + 1, c = a + across + 1, d = c + 1; id.push(a, b, c, b, d, c); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(id); g.computeVertexNormals(); { /* every petal takes the light as part of the round head */ const N = g.attributes.normal, v = new THREE.Vector3(), u = new THREE.Vector3(); for (let i = 0; i < N.count; i += 1) { v.fromBufferAttribute(N, i); u.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2] + 0.42).normalize(); if (v.dot(u) < 0) v.negate(); v.lerp(u, 0.45).normalize(); N.setXYZ(i, v.x, v.y, v.z); } } return { g, tone: T };
}
/** A leaf: folded at its rib, bent down at its tip. */
function leaf(long, wide) { const g = new THREE.PlaneGeometry(1, 1, 2, 6), q = g.attributes.position; for (let i = 0; i < q.count; i += 1) { const u = q.getX(i) * 2, k = q.getY(i) + 0.5; q.setXYZ(i, u * wide * 0.5 * Math.sin(Math.PI * k ** 0.8) ** 0.8, 0.12 * long * Math.sin(k * 2.6) + Math.abs(u) * wide * 0.16 * Math.sin(Math.PI * k), k * long); } g.computeVertexNormals(); return g; }
const stalk = (top = HEAD - 0.012) => [[tube([[0, 0.02, 0], [0.004, 0.12, 0.004], [0, HEAD - 0.09, -0.014], [0, top, top < HEAD - 0.03 ? -0.022 : 0.012]], () => 0.0085, { rows: 7, n: 6 }), null, '#4a7a28', 'leaf'], [leaf(0.13, 0.062), at(0.004, CUP + 0.01, 0.004, -0.42, 1.25, 0), '#3d7a26', 'leaf'], [leaf(0.12, 0.058), at(-0.004, CUP + 0.03, 0.004, -0.42, -1.35, 0), '#4a8a2c', 'leaf']];
function rose() { const short = stalk(HEAD - 0.105); const { g, tone } = roseHead(), S = 0.29; let v = 0; return whole([[g, at(0, HEAD, 0.028, -0.42, 0, 0, S), () => ['#b0081a', tone[v++]], 'bloom'], [ball(14, 9), at(0, HEAD, 0.028, -0.42, 0, 0).multiply(at(0, 0, -0.040, 0, 0, 0, [0.036, 0.036, 0.078])), '#52020b', 'bloom'], [ball(10, 5), at(0, HEAD, 0.028, -0.42, 0, 0).multiply(at(0, 0, -0.088, 0, 0, 0, [0.078, 0.078, 0.026])), '#5c020c', 'bloom'], ...[0, 1, 2, 3, 4].map((i) => [leaf(0.07, 0.030), at(0, HEAD, 0.028, -0.42, 0, 0).multiply(at(0, 0, -0.108, 0, 0, (i / 5) * TAU)).multiply(at(0, 0.02, 0, -1.62, 0, 0)), '#3f7a2a', 'leaf']), ...short]); }
function marigold() { const g = genda(ORANGE, 24, 0.140); return { head: g, more: whole(stalk()) }; }
/** A cup of beaten brass with a rim. */
const cup = () => whole([[turned([[0, 0], [0.05, 0], [0.056, 0.006], [0.05, 0.018], [0.058, 0.034], [0.074, 0.066], [0.076, 0.092], [0.068, 0.112], [0.072, 0.13], [0.08, CUP], [0.076, CUP + 0.003], [0.064, 0.126], [0.06, 0.108], [0, 0.10]], 18), null, '#ffc04a', 'brass']]);

/* ---------------------------------------------------------------- toys -- */
const wheel = (x, y, z, r, hue, hub) => [[turned([[r, -0.016], [r, 0.011], [r * 0.93, 0.016], [0, 0.016]], 15), at(x, y, z, Math.PI / 2, 0, 0), hue, 'wood'], [turned([[0, 0], [r * 0.36, 0], [0, 0.009]], 8), at(x, y, z + 0.016, Math.PI / 2, 0, 0), hub, 'paint']];
/** Its nose is at the left; wheels are parts of their own, so that they turn. */
const AXLE = { car: { r: 0.064, x: 0.118, z: 0.086 }, duck: { r: 0.046, x: 0.098, z: 0.062 } };
function car() {
  const s = new THREE.Shape(); s.moveTo(-0.2, 0.062); s.lineTo(0.2, 0.062); s.quadraticCurveTo(0.212, 0.062, 0.212, 0.082); s.lineTo(0.208, 0.150); s.quadraticCurveTo(0.206, 0.172, 0.186, 0.176); s.lineTo(0.158, 0.182); s.lineTo(0.136, 0.288); s.quadraticCurveTo(0.130, 0.314, 0.104, 0.314); s.lineTo(-0.028, 0.314); s.quadraticCurveTo(-0.052, 0.314, -0.062, 0.296); s.lineTo(-0.104, 0.194); s.quadraticCurveTo(-0.196, 0.188, -0.208, 0.150); s.lineTo(-0.212, 0.082); s.quadraticCurveTo(-0.212, 0.062, -0.2, 0.062);
  const hole = (list) => { const h = new THREE.Path(); list.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y))); h.closePath(); s.holes.push(h); }; hole([[-0.070, 0.200], [-0.036, 0.284], [0.022, 0.284], [0.022, 0.200]]); hole([[0.046, 0.200], [0.046, 0.284], [0.106, 0.284], [0.122, 0.200]]);
  const parts = [[board(s, 0.15, 0.015, 3, 2), null, '#a20a08', 'paint'], [block(0.44, 0.034, 0.164, 0.012, 1), at(0, 0.072, 0), '#a8692a', 'wood']]; for (const e of [-1, 1]) { parts.push([turned([[0, 0], [0.026, 0], [0.024, 0.008], [0, 0.012]], 10), at(-0.206, 0.132, e * 0.042, 0, 0, Math.PI / 2), '#f6c22c', 'paint']); parts.push([block(0.13, 0.014, 0.012, 0.005, 1), at(0.03, 0.152, e * 0.074), '#f7e6c2', 'paint']); } parts.push([tube([[0.018, 0, 0], [0, 0.018, 0], [-0.018, 0, 0]], () => 0.005, { rows: 4, n: 4 }), at(0.04, 0.31, 0), '#a8692a', 'wood']); return whole(parts);
}
function duck() {
  const s = new THREE.Shape(); s.moveTo(-0.096, 0.088); s.lineTo(0.092, 0.088); s.bezierCurveTo(0.140, 0.094, 0.158, 0.142, 0.176, 0.230); s.bezierCurveTo(0.150, 0.226, 0.108, 0.204, 0.062, 0.204); s.bezierCurveTo(0.014, 0.204, -0.012, 0.214, -0.016, 0.244); s.bezierCurveTo(0.002, 0.262, 0.002, 0.342, -0.070, 0.346); s.bezierCurveTo(-0.142, 0.346, -0.146, 0.272, -0.120, 0.250); s.bezierCurveTo(-0.110, 0.230, -0.166, 0.200, -0.158, 0.146); s.bezierCurveTo(-0.152, 0.108, -0.124, 0.090, -0.096, 0.088);
  const parts = [[board(s, 0.104, 0.030, 6, 2), null, '#e08a00', 'paint'], [block(0.31, 0.028, 0.11, 0.010, 2), at(0.0, 0.078, 0), '#a8692a', 'wood'], [ball(9, 6), at(-0.152, 0.290, 0, 0, 0, 0.12, [0.040, 0.0135, 0.030]), '#e04a08', 'paint'], [ball(8, 5), at(-0.144, 0.276, 0, 0, 0, 0.2, [0.028, 0.009, 0.024]), '#c23a06', 'paint']];
  for (const e of [-1, 1]) { parts.push([ball(9, 6), at(-0.084, 0.304, e * 0.047, 0, 0, 0, [0.0165, 0.0175, 0.009]), '#fff6e2', 'paint'], [ball(9, 6), at(-0.087, 0.304, e * 0.052, 0, 0, 0, [0.0115, 0.0125, 0.008]), '#160b06', 'paint']); const w = new THREE.Shape(); w.moveTo(-0.070, 0.158); w.bezierCurveTo(-0.070, 0.112, 0.020, 0.106, 0.098, 0.178); w.bezierCurveTo(0.060, 0.176, 0.050, 0.186, 0.030, 0.186); w.bezierCurveTo(-0.020, 0.190, -0.070, 0.192, -0.070, 0.158); parts.push([board(w, 0.018, 0.007, 4, 1), at(0, 0, e * 0.053), '#c65c04', 'paint']); }
  parts.push([tube([[-0.150, 0.078, 0], [-0.175, 0.066, 0.004], [-0.196, 0.030, 0.012], [-0.212, 0.014, 0.024]], () => 0.0035, { rows: 6, n: 5 }), null, '#f3e6cc', 'cloth'], [ball(7, 5), at(-0.216, 0.016, 0.028, 0, 0, 0, [0.015, 0.015, 0.015]), '#c4130c', 'paint']); return whole(parts);
}
const wheels = (n) => { const { r } = AXLE[n]; return whole([...wheel(0, 0, 0, r, n === 'car' ? '#b87a34' : '#c4130c', n === 'car' ? '#1e63b8' : '#f7e6c2')]); };

/* --------------------------------------------------------------- teddy -- */
export const TEDDY = 0.39;
const HONEY = '#b8661c', DARK = '#8a4614', PALE = '#ecc890';
/** Egg-shaped parts of a bear who sits 1 high and looks along +z: middle, half sizes, turned about y, x, z, colour, how long the fur is, how fine. */
const BEAR = [
  { c: [0, 0.29, 0], r: [0.235, 0.265, 0.2], hue: (n) => (n[2] > 0.66 && Math.abs(n[1]) < 0.66 ? PALE : HONEY), fur: 1, net: [6, 11] }, { c: [0, 0.735, 0.02], r: [0.232, 0.212, 0.205], hue: () => HONEY, fur: 1, net: [7, 12] }, { c: [0, 0.675, 0.19], r: [0.105, 0.08, 0.075], hue: () => PALE, fur: 0.42, net: [5, 7] },
  ...[1, -1].flatMap((m) => [{ c: [0.178 * m, 0.912, 0], r: [0.083, 0.083, 0.04], hue: (n) => (n[2] > 0.72 ? PALE : HONEY), fur: 0.7, net: [5, 7] }, { c: [0.258 * m, 0.345, 0.075], r: [0.07, 0.165, 0.07], z: 0.42 * m, x: -0.5, hue: () => HONEY, fur: 0.8, net: [5, 7] }, { c: [0.158 * m, 0.09, 0.2], r: [0.083, 0.185, 0.085], x: 1.42, y: 0.32 * m, hue: (n) => (n[1] > 0.88 ? PALE : HONEY), fur: 0.75, net: [5, 8] }]),
];
function bearNet(levels, thick) {
  const P = [], N = [], C = [], L = [], id = [], c = new THREE.Color(), v = new THREE.Vector3(); for (const k of levels) for (const q of BEAR) { const from = P.length / 3, [rows, across] = q.net, M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q.x ?? 0, q.y ?? 0, q.z ?? 0, 'YZX')); for (let i = 0; i <= rows; i += 1) for (let j = 0; j <= across; j += 1) { const a = (i / rows) * Math.PI, b = (j / across) * TAU, n = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)], o = [n[0] / q.r[0], n[1] / q.r[1], n[2] / q.r[2]]; v.set(...o).normalize().applyMatrix4(M); const u = [v.x, v.y, v.z]; N.push(...u); v.set(n[0] * q.r[0], n[1] * q.r[1], n[2] * q.r[2]).applyMatrix4(M); const l = k * q.fur * thick; P.push(v.x + q.c[0] + u[0] * l, v.y + q.c[1] + u[1] * l - 0.3 * l, v.z + q.c[2] + u[2] * l); c.set(q.hue(n)); C.push(c.r, c.g, c.b); L.push(k, q.fur); } for (let i = 0; i < rows; i += 1) for (let j = 0; j < across; j += 1) { const a = from + i * (across + 1) + j, b = a + 1, d = a + across + 1, e = d + 1; if (i) id.push(a, d, b); if (i < rows - 1) id.push(b, d, e); } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['fur', L, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(id); return g;
}
/** His body, his eyes of black glass, his nose, his smile, a red bow. */
function bear() {
  const body = bearNet([0], 0), hue = body.attributes.color; let v = 0; const c = new THREE.Color(), parts = [[body, null, () => { c.setRGB(hue.getX(v), hue.getY(v), hue.getZ(v)); v += 1; return [`#${c.getHexString()}`, 0.62]; }, 'cloth']], red = '#b3121a';
  for (const m of [1, -1]) { parts.push([ball(10, 6), at(0.090 * m, 0.785, 0.214, 0, 0, 0, [0.034, 0.036, 0.022]), '#0d0605', 'glass'], [ball(9, 4), at(0.157 * m, 0.0905, 0.3830, 0, 0.32 * m, 0, [0.060, 0.066, 0.012]), PALE, 'cloth'], [ball(9, 6), at(0.078 * m, 0.535, 0.222, 0, -0.25 * m, 0.35 * m, [0.074, 0.050, 0.026]), red, 'cloth'], [tube([[0, 0.652, 0.2690], [0.022 * m, 0.638, 0.2650], [0.044 * m, 0.6405, 0.2560], [0.060 * m, 0.6560, 0.2440]], () => 0.0062, { rows: 4, n: 4 }), null, '#2c140b', 'wood']); }
  parts.push([ball(9, 6), at(0, 0.722, 0.264, 0, 0, 0, [0.040, 0.028, 0.021]), '#1c0a06', 'glass'], [ball(7, 5), at(0, 0.532, 0.236, 0, 0, 0, [0.027, 0.027, 0.021]), red, 'cloth'], [tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * TAU; return [Math.sin(a) * 0.172, 0.548, 0.02 + Math.cos(a) * 0.178]; }), () => 0.024, { rows: 11, n: 4 }), null, red, 'cloth']); return whole(parts);
}
/** The hairs of all bears: layers of the same net, each farther out; in each only the hairs that are that long are left. */
class Fur {
  constructor(set, many) {
    const m = this.stuff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.8, alphaToCoverage: true }); m.onBeforeCompile = (s) => {
      s.vertexShader = patch(s.vertexShader, [['#include <common>', '#include <common>\nattribute vec2 fur; varying vec2 vFur; varying vec3 vSkin;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvFur = fur; vSkin = position;']]);
      s.fragmentShader = patch(s.fragmentShader, [['#include <common>', `#include <common>
varying vec2 vFur; varying vec3 vSkin; float some2(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }`], ['#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vSkin * 96.0 + 0.9 * sin(vSkin.yzx * 41.0), cell = floor(q); float own = some2(cell), long2 = 0.4 + 0.6 * own; if (distance(vec3(abs(vSkin.x), vSkin.yz), vec3(0.090, 0.785, 0.214)) < 0.050 || distance(vSkin, vec3(0.0, 0.70, 0.268)) < 0.055) discard; vec3 off = 0.32 * (vec3(some2(cell + 3.1), some2(cell + 7.7), some2(cell + 1.3)) - 0.5); float thin = length(fract(q) - 0.5 - off) / 0.80, edge = 1.0 - 0.62 * vFur.x / long2 - thin, w = fwidth(thin) + 0.02; diffuseColor.a = clamp(0.5 + edge / w, 0.0, 1.0); if (diffuseColor.a < 0.06) discard; diffuseColor.rgb *= mix(0.72, 1.12, vFur.x) * (0.86 + 0.22 * own); }`],
        ['#include <opaque_fragment>', '{ float away = 1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * vec3(1.0, 0.86, 0.62) * 0.7 * away * away * vFur.x; }\n#include <opaque_fragment>']]); }; m.customProgramCacheKey = () => 'rangoli-fur'; void sunlit;
    this.mesh = shady(new THREE.InstancedMesh(bearNet([0.45, 0.95], 0.050), m, many), false, true); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); set.add(this.mesh);
  }
  /** As many as there are bears, each where its bear is. */
  follow(bears) { const n = bears.used; this.mesh.count = n; this.mesh.visible = n > 0; if (n) { this.mesh.instanceMatrix.array.set(bears.mesh.instanceMatrix.array.subarray(0, 16 * n)); this.mesh.instanceMatrix.needsUpdate = true; } }
  remove() { this.stuff.dispose(); }
}

/* -------------------------------------------------------------- blocks -- */
export const CUBE = 0.118, BRICK = 0.25;
const cube = () => whole([[block(BRICK, CUBE - 0.004, 0.15, 0.013, 1), at(0, CUBE / 2, 0), '#7d6a5c', 'wood'], [new THREE.PlaneGeometry(BRICK * 0.90, CUBE * 0.80), at(0, CUBE / 2, 0.0753), '#fff6ea', 'wood']]);
/** Each storey has a colour of its own, the same in every tower: so they can be counted at one glance. From below. */
const STOREYS = ['#b8241a', '#eda81a', '#d9560f', '#f3d9a4', '#b52a5c'].map((c) => new THREE.Color(c));
/** The numbers 1 to 5 as small signs of paint on the front of a cube. */
class Numbers {
  constructor(set) { const canvas = document.createElement('canvas'); canvas.width = 640; canvas.height = 128; const c = canvas.getContext('2d'); c.clearRect(0, 0, 640, 128); c.font = '800 104px "Avenir Next", "Trebuchet MS", Roboto, "Segoe UI", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let n = 1; n <= 5; n += 1) { const x = 64 + 128 * (n - 1); c.fillStyle = '#fff3d6'; c.beginPath(); c.arc(x, 64, 60, 0, TAU); c.fill(); c.fillStyle = '#5a0d08'; c.fillText(String(n), x, 70); } const map = this.map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; this.stuff = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.all = [1, 2, 3, 4, 5].map((n) => { const g = new THREE.PlaneGeometry(CUBE * 0.98, CUBE * 0.98), uv = g.attributes.uv; for (let i = 0; i < 4; i += 1) uv.setX(i, (n - 1 + uv.getX(i)) / 5); return [0, 1].map(() => { const m = shady(new THREE.Mesh(g, this.stuff), false, true); m.visible = false; m.matrixAutoUpdate = false; m.renderOrder = 2; set.add(m); return m; }); }); this.m = new THREE.Matrix4(); }
  begin() { for (const l of this.all) for (const m of l) m.visible = false; }
  /** Number `n` on the front of the cube with this matrix. */
  put(n, matrix) { const m = this.all[n - 1].find((q) => !q.visible); if (!m) return; m.visible = true; m.matrix.copy(matrix).multiply(this.m.makeTranslation(0, CUBE / 2, 0.0758)); m.matrixWorldNeedsUpdate = true; }
  remove() { this.map.dispose(); this.stuff.dispose(); }
}

export class Khilone {
  constructor(set) {
    const m = marigold(); this.all = { rose: new Many(set, rose(), 7), stalk: new Many(set, m.more, 4), round: new Many(set, m.head, 4), cup: new Many(set, cup(), 7), car: new Many(set, car(), 4), carwheel: new Many(set, wheels('car'), 16), duck: new Many(set, duck(), 4), duckwheel: new Many(set, wheels('duck'), 16), bear: new Many(set, bear(), 4), cube: new Many(set, cube(), 34) }; this.fur = new Fur(set, 4); this.numbers = new Numbers(set); this.m = new THREE.Matrix4();
  }
  begin() { for (const m of Object.values(this.all)) m.begin(); this.numbers.begin(); }
  /** `how`: { at, turn, size, glow, thin, roll: how far it has rolled, open: how far a flower is open, pile: how many cubes, tops: how high each lies over its place }. */
  put(name, how) {
    const { all } = this; if (name === 'car' || name === 'duck') { this.part(name, how); const { r, x, z } = AXLE[name], s = Array.isArray(how.size) ? how.size[0] : how.size ?? 1; for (const a of [-1, 1]) for (const b of [-1, 1]) this.part(`${name}wheel`, how, [a * x, r, b * z], [0, 0, (how.roll ?? 0) / (r * s)]); return; }
    if (name === 'marigold') { this.part('stalk', how); this.part('round', how, [0, HEAD, 0.028], [0.95, 0, 0], how.open ?? 1); return; } if (name === 'rose') { this.part('rose', how); return; }
    if (name === 'pile') { for (let k = 0; k < how.pile; k += 1) { const i = this.part('cube', { ...how, tint: STOREYS[k], turn: [0, (how.tops?.[k]?.turn ?? 0) + (how.turn?.[1] ?? 0) + 0.03 * Math.sin(k * 2.3 + how.pile), 0] }, [0, k * CUBE + (how.tops?.[k]?.up ?? 0), how.tops?.[k]?.back ?? 0], null, how.tops?.[k] === null ? 0 : 1); if (k === how.pile - 1 && i >= 0) { all.cube.mesh.getMatrixAt(i, this.m); this.numbers.put(how.pile, this.m); } } return; }
    this.part(name, how);
  }
  /** One mesh of a thing: at `off` from its foot in its own measure, turned by `spin` there. */
  part(name, how, off = null, spin = null, more = 1) { const s = how.size ?? 1, S = (Array.isArray(s) ? s : [s, s, s]).map((v) => v * more); if (!off && !spin && more === 1) return this.all[name].put(how); const t = this.turned ??= { e: new THREE.Euler(), q: new THREE.Quaternion(), r: new THREE.Quaternion(), v: new THREE.Vector3() }, turn = how.turn; if (turn?.isQuaternion) t.q.copy(turn); else t.q.setFromEuler(t.e.set(...(turn ?? [0, 0, 0]), 'YXZ')); const b = Array.isArray(s) ? s : [s, s, s]; t.v.set((off?.[0] ?? 0) * b[0], (off?.[1] ?? 0) * b[1], (off?.[2] ?? 0) * b[2]).applyQuaternion(t.q); const at = [how.at[0] + t.v.x, how.at[1] + t.v.y, how.at[2] + t.v.z]; if (spin) t.q.multiply(t.r.setFromEuler(t.e.set(...spin, 'YXZ'))); return this.all[name].put({ ...how, at, turn: t.q, size: S }); }
  end() { for (const m of Object.values(this.all)) m.end(); this.fur.follow(this.all.bear); }
  remove() { this.fur.remove(); this.numbers.remove(); }
}
