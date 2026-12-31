#!/usr/bin/env node
/**
 * The short hair of the girl's friend in "Patterns", worked out from numbers.
 *
 *   node tools/build/rangoli-kesh-b.js        writes app/assets/textures/rangoli_hair_b.bin
 *
 * It grows from the crown at the back of his head forward and down on all sides, in locks, and is combed a little to one side over his forehead.
 * The lists are those of rangoli-kesh.js, so that the same program (app/src/builders/rangoli-baal.js) shows both.
 */
import { TAU, add, clamp, clamp01, cross, dot, hairEdge, mix, noise, outward, ramp, slope, smooth, solid, sub, unit } from './rangoli-roop.js';
import { writeLists } from './rangoli-file.js';

const f = solid(), FROM = unit([0, -0.3, 1]), UP = unit([0, 1, 0.3]), polar = (a, t) => { const A = (a * Math.PI) / 180, T = (t * Math.PI) / 180; return [Math.cos(T) * Math.sin(A), FROM[1] * Math.cos(A) + UP[1] * Math.sin(T) * Math.sin(A), FROM[2] * Math.cos(A) + UP[2] * Math.sin(T) * Math.sin(A)]; };
const at = [], normal = [], along = [], uv = [], look = [], hold = [], index = [], put = (p, n, t, w, l) => { at.push(...p); normal.push(...n); along.push(...t); uv.push(...w); look.push(...l); hold.push(0); return at.length / 3 - 1; };
const fold = (t) => { let q = ((t + 180) % 360 + 360) % 360 - 180; if (q > 90) q = 180 - q; if (q < -90) q = -180 - q; return q / 90; }, edgeAt = (t) => hairEdge(fold(t)) - 1.4 + 2.2 * (noise(t / 9 + 40, 3) - 0.5);
const LOCKS = 30, lockAt = (t, v) => { const q = (t / 360) * LOCKS + 1.1 * (noise(t / 21 + 9, v * 2.4) - 0.5) + 0.9 * v, i = Math.floor(q), k = q - i; return { ridge: 1 - Math.abs(2 * k - 1) ** 2.4, high: noise((((i % LOCKS) + LOCKS) % LOCKS) * 3.1 + 0.5, 2.5) }; };
/** A place of the cap: `t` round the head (90 is the top), `v` from the hair's edge (0) to the crown (1). */
const skin = (t, v) => { const p = outward(f, polar(mix(edgeAt(t), 179.5, v ** 0.92), t)), n = slope(f, p), top = ramp(-0.1, 0.8, fold(t)), l = lockAt(t, v), on = smooth(v / 0.16), near = smooth((1 - v) / 0.1), high = 0.004 + mix(0.034, 0.098, top) * smooth(v / 0.3) * mix(0.8, 1, near) + (0.032 * l.ridge - 0.012 + 0.026 * (l.high - 0.5)) * on * near * mix(0.55, 1, top); return { p: add(p, n, Math.max(0.004, high)), l, top }; };
const NT = 38, NV = 9, id = [], turn = (i) => (i / NT) * 360 - 90;
for (let i = 0; i <= NT; i += 1) for (let j = 0; j <= NV; j += 1) { const t = turn(i), v = (j / NV) ** 1.15, q = skin(t, v), a = sub(skin(t + 3, v).p, skin(t - 3, v).p), b = sub(skin(t, Math.max(0, v - 0.03)).p, skin(t, Math.min(1, v + 0.03)).p); let n = unit(cross(a, b)); if (j === NV || dot(n, sub(q.p, [0, 0, -0.1])) < 0) n = j === NV ? slope(f, q.p) : n.map((e) => -e); id.push(put(q.p, n, unit(b), [(t / 360) * 26 + 0.2, v * 1.3], [mix(0.45, 1, q.l.ridge ** 0.7) * mix(0.7, 1, smooth(v / 0.2)), Math.min(1, smooth(v / 0.05) + 0.12), q.l.high])); }
for (let i = 0; i < NT; i += 1) for (let j = 0; j < NV; j += 1) { const a = id[i * (NV + 1) + j], b = a + 1, c = a + NV + 1, d = c + 1; index.push(a, b, c, b, d, c); }
/** Locks over his forehead and at his temples: from the top forward, combed to his right. */
const LINES = [[52, 40, -6, -16], [64, 44, -8, -20], [76, 47, -10, -23], [88, 48, -11, -25], [100, 47, -11, -25], [112, 45, -10, -23], [124, 42, -8, -20], [136, 38, -6, -15], [70, 26, -5, -14], [94, 27, -6, -16], [118, 25, -5, -13], [34, 30, -3, -8], [148, 30, -3, -8]];
LINES.forEach(([t0, back, over, sweep], q) => {
  const w0 = 0.082 + 0.018 * noise(q * 2.3, 5), line = (k) => { const t = t0 - sweep * smooth(k) + 2 * Math.sin(k * 4 + q), a = edgeAt(t0) + mix(back, over, k), p = outward(f, polar(a, t)), n = slope(f, p); return add(p, n, mix(0.115, 0.014, smooth(k * 1.02) ** 1.5) + 0.018 * Math.sin(Math.PI * k)); }, R = 7, C = 2;
  const own = []; for (let i = 0; i <= R; i += 1) { const k = i / R, p = line(k), t = unit(sub(line(Math.min(1, k + 0.02)), line(Math.max(0, k - 0.02)))), o = slope(f, p), b = unit(cross(t, o)), n = unit(cross(b, t)), w = w0 * Math.sin(Math.PI * clamp01(0.24 + 0.74 * k)) ** 0.75; for (let j = 0; j <= C; j += 1) { const x = (j / C) * 2 - 1, y = 1 - x * x; own.push(put(add(add(p, b, x * w), n, 0.022 * y - 0.006), unit(add(b.map((e) => e * x * 0.75), n)), t, [j * 0.5 + q * 0.37, k * 1.4], [mix(1, 0.62, x * x), k > 0.99 ? 0.25 : k > 0.8 ? 0.72 : 1, noise(q * 1.7, 9)])); } }
  for (let i = 0; i < R; i += 1) for (let j = 0; j < C; j += 1) { const a = own[i * (C + 1) + j], b = a + 1, c = a + C + 1, d = c + 1; index.push(a, b, c, b, d, c); }
});
let turned = 0; for (let i = 0; i < index.length; i += 3) { const [a, b, c] = index.slice(i, i + 3), g = (k, l) => l.slice(k * 3, k * 3 + 3), q = cross(sub(g(b, at), g(a, at)), sub(g(c, at), g(a, at))), n = add(add(g(a, normal), g(b, normal)), g(c, normal)); if (dot(q, n) < 0) { index[i + 1] = c; index[i + 2] = b; turned += 1; } } void turned; void TAU;
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), s8 = (v) => clamp(Math.round(v * 127), -127, 127), b8 = (v) => Math.round(255 * clamp01(v)), FAR = 2.6;
const file = await writeLists('rangoli_hair_b.bin', { far: FAR, wraps: 30 }, [['at', Int16Array.from(at, (v) => i16(v, FAR))], ['normal', Int8Array.from(normal, s8)], ['along', Int8Array.from(along, s8)], ['uv', Int16Array.from(uv, (v) => i16(v, 30))], ['look', Uint8Array.from(look, b8)], ['hold', Uint8Array.from(hold, b8)], ['index', Uint16Array.from(index)]]);
console.log(`rangoli_hair_b.bin ${(file.length / 1024).toFixed(0)} KB: ${at.length / 3} corners, ${index.length / 3} triangles`);
