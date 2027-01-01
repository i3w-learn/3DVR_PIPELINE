/**
 * Home, in "The Greedy Dog" (puliya.js): a small mud house under a thick roof of straw, on the right bank. A lamp burns inside,
 * so its window is warm already in the afternoon. The front carries the painted border of a village house (red earth, white lines and dots,
 * a flower), the door is of old blue boards in a frame, and a pot with marigolds stands on the mud seat beside it.
 *
 * Mud, straw and wood are photographs, the front is painted by puliya-pictures.js (all on puliya_sheet.webp); the shape is our own. The roof
 * lies in layers, one over the other, each with the loose ends of its straw. Registers nothing.
 */
import { one, onSheet, sheetStuff } from './puliya-place.js';
import { TAU, U, mix, quiet, shape, some } from './puliya-stuff.js';

export const HOUSE = { at: [4.72, 0.02, -4.4], turn: -0.5, size: 0.88 };
const W = 1.25, H = 1.32, D = 0.95;
/** A flat piece from four corners (left below, right below, right above, left above), painted by `tone(u, v)`. */
function flat(name, [a, b, c, d], n, tone, { nu = 1, nv = 1, from = [0, 0], to = [1, 1] } = {}) {
  const P = [], N = [], C = [], T = [], I = []; for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) { const u = i / nu, v = j / nv; for (let q = 0; q < 3; q += 1) P.push(mix(mix(a[q], b[q], u), mix(d[q], c[q], u), v)); N.push(...n); C.push(...tone(u, v)); T.push(...onSheet(name, mix(from[0], to[0], u), mix(from[1], to[1], v))); if (i < nu && j < nv) { const q = j * (nu + 1) + i; I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } }
  return shape(P, N, I, { color: [C, 3], uv: [T, 2] });
}
/** Turned on a wheel: [radius, height] in turn. */
function turned(name, line, sides, [x, y, z], tone) {
  const P = [], C = [], T = [], I = []; line.forEach(([r, h], j) => { for (let i = 0; i <= sides; i += 1) { const a = (i / sides) * TAU; P.push(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r); C.push(...tone(j / (line.length - 1))); T.push(...onSheet(name, Math.abs((i / sides) * 2 - 1), j / line.length)); if (i < sides && j < line.length - 1) { const q = j * (sides + 1) + i; I.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2); } } });
  return shape(P, null, I, { color: [C, 3], uv: [T, 2] });
}
export class House {
  constructor(set) {
    const g = this.group = new THREE.Group(); g.position.set(...HOUSE.at); g.rotation.y = HOUSE.turn; g.scale.setScalar(HOUSE.size); set.add(g); const list = [], even = (r, gr = r, b = r) => () => [r, gr, b];
    // The walls: darker under the roof. The front is one painting.
    const wall = (u, v) => { const k = 0.74 - 0.36 * Math.max(0, (v - 0.72) / 0.28); return [k, k * 0.97, k * 0.92]; }; list.push(flat('front', [[-W, 0, D], [W, 0, D], [W, H, D], [-W, H, D]], [0, 0, 1], wall, { nv: 5 }));
    const side = (y0, y1, tone) => list.push(flat('mud', [[-W, y0, -D], [-W, y0, D], [-W, y1, D], [-W, y1, -D]], [-1, 0, 0], tone, { nv: 2 })); side(0, 0.24, even(0.62, 0.32, 0.26)); side(0.262, H, (u, v) => { const k = 0.8 - 0.36 * v * v; return [k, k * 0.98, k * 0.94]; }); side(0.24, 0.262, even(1.5, 1.95, 3.0));
    // The low seat of mud along the front, with its worn edge.
    const x0 = -W - 0.1, x1 = W + 0.1, y = 0.12, z1 = D + 0.36; list.push(flat('mud', [[x0, y, z1], [x1, y, z1], [x1, y, D], [x0, y, D]], [0, 1, 0], even(1.2, 1.14, 1.05)), flat('mud', [[x0, 0, z1], [x1, 0, z1], [x1, y - 0.015, z1 + 0.012], [x0, y - 0.015, z1 + 0.012]], [0, 0.1, 1], even(0.72, 0.42, 0.34)), flat('mud', [[x0, y - 0.015, z1 + 0.012], [x1, y - 0.015, z1 + 0.012], [x1, y, z1], [x0, y, z1]], [0, 0.7, 0.7], even(1.35, 1.3, 1.2)), flat('mud', [[x0, 0, D], [x0, 0, z1], [x0, y, z1], [x0, y, D]], [-1, 0, 0], even(0.7, 0.4, 0.32)));
    // Door and window, each in a frame of old wood that stands out of the wall.
    const beam = (ax, ay, bx, by, k = 1) => { const z = D + 0.045, up = by - ay > bx - ax, uv = up ? { from: [0.02, 0], to: [0.12, 1] } : { from: [0.02, 0.1], to: [0.2, 0.3] }, t = even(1.0 * k, 0.86 * k, 0.72 * k), e = even(0.5 * k, 0.4 * k, 0.32 * k); list.push(flat('wood', [[ax, ay, z], [bx, ay, z], [bx, by, z], [ax, by, z]], [0, 0, 1], t, uv), flat('wood', [[ax, ay, D], [ax, ay, z], [ax, by, z], [ax, by, D]], [-1, 0, 0], e, uv), flat('wood', [[ax, by, z], [bx, by, z], [bx, by, D], [ax, by, D]], [0, 1, 0], t, uv)); };
    beam(0.13, 0.12, 0.18, 1.02); beam(0.66, 0.12, 0.71, 1.02); beam(0.09, 1.0, 0.75, 1.07); beam(-0.76, 0.5, -0.72, 0.95); beam(-0.32, 0.5, -0.28, 0.95); beam(-0.78, 0.94, -0.26, 0.99); beam(-0.8, 0.46, -0.24, 0.51); beam(-0.53, 0.5, -0.51, 0.95, 0.8); beam(-0.73, 0.72, -0.31, 0.74, 0.8);
    for (let i = 0; i < 4; i += 1) { const a = 0.18 + 0.12 * i, k = 0.86 + 0.24 * some(i, 3); list.push(flat('wood', [[a + 0.004, 0.12, D + 0.012], [a + 0.116, 0.12, D + 0.012], [a + 0.116, 1.0, D + 0.012], [a + 0.004, 1.0, D + 0.012]], [0, 0, 1], even(0.42 * k, 0.86 * k, 1.22 * k), { from: [0.02 + 0.25 * i, 0], to: [0.2 + 0.25 * i, 0.9] })); } list.push(flat('wood', [[0.18, 0.12, D + 0.006], [0.66, 0.12, D + 0.006], [0.66, 1.0, D + 0.006], [0.18, 1.0, D + 0.006]], [0, 0, 1], even(0.1, 0.09, 0.08)));
    for (const h of [0.32, 0.8]) list.push(flat('wood', [[0.19, h, D + 0.02], [0.65, h, D + 0.02], [0.65, h + 0.06, D + 0.02], [0.19, h + 0.06, D + 0.02]], [0, 0, 1], even(0.36, 0.74, 1.05), { from: [0.02, 0.1], to: [0.2, 0.2] }));
    // The roof: layers of straw from below upwards; each lies over the last one and ends in loose straws.
    const top = 2.26, lip = 1.13, ow = W + 0.34, od = D + 0.44, ridge = 0.62, many = 5, face = (a, b, c, d, nu) => { const e1 = b.map((q, i) => q - a[i]), e2 = d.map((q, i) => q - a[i]), n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n), at = (u, v, out) => [0, 1, 2].map((q) => mix(mix(a[q], b[q], u), mix(d[q], c[q], u), v) + (n[q] / l) * (out - 0.09 * Math.sin(Math.PI * Math.max(0, v)) + 0.012 * Math.sin(u * 23 + v * 9)));
      for (let r = 0; r < many; r += 1) { const P = [], N = [], C = [], T = [], I = []; for (let i = 0; i <= nu; i += 1) for (const s of [0, 1]) { const u = i / nu, v = s ? (r + 1.02) / many : (r - 0.42 - 0.1 * some(i, r + 7)) / many, low = !s; P.push(...at(u, Math.min(1, v), low ? 0.07 : 0.0)); N.push(n[0] / l, n[1] / l, n[2] / l); const k = (low ? 1.12 : 0.66) * (0.93 + 0.14 * some(i, r + 1)) * mix(0.92, 1.08, r / many); C.push(1.2 * k, 1.06 * k, 0.84 * k); const w = (i / nu) * Math.max(1, Math.round(nu / 5)) + 0.37 * r; T.push(...onSheet('fringe', Math.abs(((w + 1) % 2) - 1), s)); if (i < nu && !s) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } list.push(shape(P, N, I, { color: [C, 3], uv: [T, 2] })); } };
    face([-ow, lip, od], [ow, lip, od], [ridge, top, 0], [-ridge, top, 0], 14); face([-ow, lip, -od], [-ow, lip, od], [-ridge, top, 0], [-ridge, top, 0], 10); face([ow, lip, od], [ow, lip, -od], [ridge, top, 0], [ridge, top, 0], 4);
    // Under the roof it is dark; a roll of straw lies on the ridge, tied down.
    list.push(flat('thatch', [[-ow + 0.05, lip - 0.03, od - 0.05], [ow - 0.05, lip - 0.03, od - 0.05], [ow - 0.05, H, 0], [-ow + 0.05, H, 0]], [0, -1, 0.2], even(0.36, 0.28, 0.2)));
    { const P = [], N = [], C = [], T = [], I = [], n = 9, m = 5; for (let i = 0; i <= n; i += 1) for (let j = 0; j <= m; j += 1) { const k = i / n, a = mix(-0.5, Math.PI + 0.5, j / m), r = 0.08 * (i % 3 === 1 ? 0.86 : 1.04); P.push(mix(-ridge - 0.12, ridge + 0.12, k), top - 0.02 + Math.sin(a) * r, Math.cos(a) * r); N.push(0, Math.sin(a), Math.cos(a)); C.push(...[1.12, 0.98, 0.76].map((q) => q * (i % 3 === 1 ? 0.55 : 1))); T.push(...onSheet('thatch', j / m, k)); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } list.push(shape(P, N, I, { color: [C, 3], uv: [T, 2] })); }
    for (const x of [-W - 0.05, W + 0.05]) list.push(turned('wood', [[0.05, 0], [0.036, 0.1], [0.034, 1.16]], 6, [x, 0, D + 0.3], (k) => [1.0 - 0.3 * k, 0.86 - 0.26 * k, 0.72 - 0.22 * k]));
    // A clay pot with marigolds beside the door.
    const at = [0.98, 0.12, D + 0.18]; list.push(turned('soil', [[0.055, 0], [0.085, 0.09], [0.092, 0.13], [0.105, 0.135], [0.1, 0.165], [0.08, 0.16], [0.02, 0.15]], 9, at, (k) => (k > 0.9 ? [0.4, 0.3, 0.25] : [2.3, 1.75, 1.5])));
    for (let i = 0; i < 7; i += 1) { const a = i * 2.4, r = 0.05 + 0.05 * some(i, 5), h = 0.13 + 0.17 * some(i, 6), c = [at[0] + Math.cos(a) * r * 1.7, at[1] + 0.14 + h, at[2] + Math.sin(a) * r], leaf = flat('fern', [[at[0], at[1] + 0.13, at[2]], [c[0], c[1] - 0.03, c[2]], [c[0] - 0.05 * Math.cos(a), c[1] + 0.05, c[2]], [at[0] - 0.03, at[1] + 0.21, at[2]]], [0.2, 0.8, 0.5], even(1.3, 1.35, 0.8)); list.push(leaf); const b = new THREE.IcosahedronGeometry(0.036 + 0.014 * some(i, 8), 0), n = b.attributes.position.count, C = [], T = []; b.translate(...c); for (let q = 0; q < n; q += 1) { C.push(...(i % 3 ? [1.1, 0.42, 0.03] : [1.15, 0.72, 0.06])); T.push(...onSheet('bone', 0.5, 0.5)); } list.push(shape(b.attributes.position.array, b.attributes.normal.array, Array.from({ length: n }, (_, q) => q), { color: [C, 3], uv: [T, 2] })); b.dispose(); }
    this.mesh = quiet(new THREE.Mesh(one(list), sheetStuff({ wet: false, two: true, cut: true, key: 'house' })), true, false); g.add(this.mesh);
    // The lamp behind the window and through the crack of the door.
    this.lamp = { value: 1 }; const glow = new THREE.ShaderMaterial({ uniforms: { lamp: this.lamp, dusk: U.dusk }, toneMapped: false, fog: false, vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vAt; uniform float lamp; uniform float dusk; void main() { float r = length((vAt - vec2(0.55, 0.32)) * vec2(1.0, 1.1)); vec3 c = mix(vec3(1.0, 0.70, 0.26), vec3(0.72, 0.28, 0.05), smoothstep(0.05, 0.75, r)); c += vec3(0.6, 0.42, 0.18) * smoothstep(0.32, 0.0, r); gl_FragColor = vec4(c * (0.86 + 0.5 * dusk) * lamp, 1.0);\n#include <colorspace_fragment>\n}' });
    this.window = quiet(new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.46), glow)); this.window.position.set(-0.52, 0.73, D + 0.008); g.add(this.window);
  }
  /** `bright`: how strongly the lamp calls. */
  show(clock, bright) { this.lamp.value = (0.94 + 0.05 * Math.sin(clock * 5.1) * Math.sin(clock * 2.3)) * (1 + bright); }
}
