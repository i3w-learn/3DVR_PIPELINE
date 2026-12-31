#!/usr/bin/env node
/**
 * The hair of the three people of "Our clothes", worked out from numbers.
 *
 *   node tools/build/poshak-hair.js        writes app/assets/textures/poshak_hair.bin
 *
 * Each head of hair is one solid over the skull of poshak-form.js: the girl's is parted in the middle and drawn into two plaits, her brother's is short and
 * falls in locks from a whorl, mother's is parted and tied low behind in a knot with a ring of jasmine. Every corner knows which way its hairs run (`flow`)
 * and which hair it is (`strand`): the shine and the fine lines come from that. Units of poshak-form.js.
 */
import { TAU, add, clamp, clamp01, cross, dot, egg, grown, hairline, len, limb, melt, mix, noise, ramp, slope, smooth, solid, sub, unit } from './poshak-form.js';
import { writeLists } from './poshak-file.js';
import { P, normalsOf, surface, thin } from './poshak-sew.js';

const skull = solid(), arrays = [], heads = {};
/** `build`: { f, low, high, h, count, of(p, n) -> { flow, u, v, hue } } */
function head(name, { f, low, high, h, count, of, bend = (p) => p, free = false }) {
  const net = surface(f, low, high, h), n = net.at.length / 3, nn = new Float64Array(n * 3); for (let i = 0; i < n; i += 1) nn.set(slope((x, y, z) => f([x, y, z]), P(net.at, i), h * 0.35), i * 3);
  // What lies under the skin is never seen.
  const list = []; for (let i = 0; i < net.list.length; i += 3) { const t = [net.list[i], net.list[i + 1], net.list[i + 2]]; if (free || t.some((k) => { const p = P(net.at, k); return skull(...p) > -0.022 || p[1] < -0.6 || p[2] < -0.9; })) list.push(...t); }
  const low2 = thin(net.at, list, [[nn, 0.11]], count), to = new Map(), at = [], normal = [], flow = [], strand = [], hue = [], index = []; for (const i of low2.list) { if (!to.has(i)) { to.set(i, at.length / 3); const p = P(net.at, i), m = P(nn, i), q = of(p, m), g = unit(sub(q.flow, m.map((v) => v * dot(q.flow, m)))); let ao = 1; { let o = 0; for (const [d, w] of [[0.03, 0.3], [0.07, 0.4], [0.14, 0.3]]) o += w * clamp01(f(add(p, m, d)) / d); ao = mix(0.35, 1, o); } at.push(...bend(p)); normal.push(...m); flow.push(...g); strand.push(q.u, q.v); hue.push(...(q.hue ?? [0, 0, 0]), ao); } index.push(to.get(i)); }
  const s8 = (v) => clamp(Math.round(v * 127), -127, 127); arrays.push([`${name}:at`, Float32Array.from(at)], [`${name}:normal`, Int8Array.from(normal, s8)], [`${name}:flow`, Int8Array.from(flow, s8)], [`${name}:strand`, Float32Array.from(strand)], [`${name}:hue`, Uint8Array.from(hue, (v) => Math.round(clamp01(v) * 255))], [`${name}:index`, Uint16Array.from(index)]); heads[name] = { triangles: index.length / 3 }; console.log(`${name}: ${at.length / 3} corners, ${index.length / 3} triangles`);
}
/** The hair lies on the skull: `thick` of it, from the hairline on. */
const cover = (p, thick, from = -2.5, to = 9, shift = 0) => { const k = ramp(from, to, hairline(p) + shift); return skull(...p) - (-0.05 + (thick + 0.05) * k ** 0.75); };

/** The ear stays free: the hair goes round it. */
const ears = (d, p) => { const e = egg(Math.abs(p[0]), p[1], p[2], [0.86, -0.075, -0.075], [0.2, 0.19, 0.125]), k = 0.05, h = clamp01(0.5 + (0.5 * (d + e)) / k); return mix(-e, d, h) + k * h * (1 - h); };
/* ------------------------------------------------- the girl: two plaits -- */
{
  const ROOT = [0.86, -0.42, -0.42], f = (p) => { const x = Math.abs(p[0]), q = [x, p[1], p[2]], part = Math.exp(-((x / 0.075) ** 2)) * ramp(-0.1, 0.4, p[1] + 0.3 * p[2]); let d = cover(p, 0.085 - 0.026 * part + 0.012 * Math.sin(Math.atan2(p[1] - ROOT[1], p[2] - ROOT[2]) * 26) * ramp(0.05, 0.4, x) * 0.5, -2.5, 9, 16 * ramp(-0.2, -0.6, p[2]) * ramp(-0.05, -0.45, p[1])); d = melt(ears(d, p), egg(...q, ROOT, [0.14, 0.15, 0.16]), 0.16); return Math.max(d, -0.62 - p[1]); };
  const of = (p) => { const s = p[0] >= 0 ? 1 : -1, R = [ROOT[0] * s, ROOT[1], ROOT[2]], a = Math.atan2(p[1] - R[1], p[2] - R[2]); return { flow: sub(R, p), u: a * 0.9 + (s > 0 ? 0 : 11), v: len(...sub(p, R)) }; };
  head('girl', { f, low: [-1.15, -0.75, -1.3], high: [1.15, 1.35, 1.0], h: 0.045, count: 1500, of });
  // One plait, hanging from its joint: three locks laid over each other again and again, a red ribbon, and the brush below.
  const N = 8, STEP = 0.165, lock = (i, s) => [s * 0.052, -0.08 - STEP * i - (s > 0 ? STEP / 2 : 0), 0.0], END = -0.08 - STEP * N - 0.02, plait = (p) => { let d = 9; for (let i = 0; i < N; i += 1) for (const s of [-1, 1]) { const c = lock(i, s), k = 1 - 0.028 * (i + (s > 0 ? 0.5 : 0)), a = -s * 0.72, X = p[0] - c[0], Y = p[1] - c[1], Z = p[2] - 0.012 * s, x = X * Math.cos(a) + Y * Math.sin(a), y = Y * Math.cos(a) - X * Math.sin(a); d = melt(d, egg(x, y, Z, [0, 0, 0], [0.083 * k, 0.135 * k, 0.098 * k]), 0.014); } d = melt(d, limb(...p, [0, 0.12, 0], [0, -0.1, 0], 0.1, 0.085), 0.05); return melt(d, melt(egg(...p, [0, END - 0.17, 0], [0.085, 0.17, 0.08]), limb(...p, [0, END + 0.06, 0], [0, END - 0.06, 0], 0.052, 0.06), 0.05), 0.03); };
  const loop = (p) => { let d = Math.hypot(Math.hypot(p[0], p[2]) - 0.062, (p[1] - END) * 0.9) - 0.032; for (const s of [-1, 1]) { const a = s * 0.35, X = p[0] - s * 0.15, Y = p[1] - END - 0.03, Z = p[2] - 0.075, x = X * Math.cos(a) + Y * Math.sin(a), y = Y * Math.cos(a) - X * Math.sin(a), body = Math.hypot(x / 0.125, y / (0.055 + 0.42 * Math.abs(X) * 0.4), Z / 0.052) - 1, hole = Math.hypot((x - s * 0.02) / 0.075, y / 0.034, Z / 0.2) - 1; d = Math.min(d, Math.max(body * 0.05, -hole * 0.034)); d = Math.min(d, limb(...p, [s * 0.02, END - 0.01, 0.085], [s * 0.1, END - 0.2, 0.08], 0.018, 0.03)); } return Math.min(d, egg(...p, [0, END + 0.02, 0.085], [0.04, 0.045, 0.035])); };
  head('plait', { free: true, f: (p) => Math.min(plait(p), loop(p)), low: [-0.36, END - 0.42, -0.2], high: [0.36, 0.28, 0.24], h: 0.0165, count: 900, of: (p, n) => { if (loop(p) < plait(p)) return { flow: [1, 0.2, 0], u: p[0] * 4, v: p[1], hue: [0.92, 0.2, 0.3] }; const s = p[0] >= 0 ? 1 : -1, under = p[1] < END - 0.02; void n; return { flow: under ? [0.05, -1, 0] : [-s * 0.72, -0.7, 0.05], u: under ? Math.atan2(p[0], p[2]) * 0.8 : (p[0] * 0.7 - s * p[1] * 0.72) * 5 + s * 7, v: p[1] }; } });
}
/* --------------------------------------------- her brother: short locks -- */
{
  const W = unit([0.12, 1, -0.5]), X = unit(cross([0, 0, 1], W)), Z = cross(W, X), around = (p) => { const d = unit(sub(p, [0, 0.05, -0.1])); return { a: Math.atan2(dot(d, X), dot(d, Z)), t: Math.acos(clamp(dot(d, W), -1, 1)) }; };
  // Smooth and full on top, thin at its edge; over the forehead it falls to one side in five soft tips.
  const f = (p) => { const { a, t } = around(p), far = ramp(0.35, 1.1, t), fringe = ramp(0.25, 0.75, p[2]) * ramp(0.05, 0.45, p[1]), q = p[0] + 0.35 * (p[1] - 0.6), tip = 0.5 + 0.5 * Math.sin(q * 10.5 + 0.8 + 0.5 * Math.sin(q * 6)), wave = 0.5 + 0.5 * Math.sin(a * 13 + 0.9 * Math.sin(t * 2.2)), side = (1 - fringe) * far, shift = fringe * (5.4 + 2.6 * tip) + side * 1.4 * wave, thick = 0.096 + 0.05 * ramp(0.1, 0.9, p[1]) + 0.012 * fringe * tip + 0.014 * side * wave, low = ramp(-0.22, -0.72, p[1]); const d = skull(...p) - (-0.05 + (mix(thick, 0.03, low) + 0.05) * ramp(-1, mix(15, 9, low), hairline(p) + shift + 5 * low + 14 * ramp(-0.2, -0.6, p[2]) * low) ** 0.6); return Math.max(ears(d, p), -0.8 - p[1]); };
  head('boy', { f, low: [-1.15, -0.9, -1.3], high: [1.15, 1.4, 1.1], h: 0.036, count: 1900, of: (p) => { const { a, t } = around(p); return { flow: sub(p, add(W.map((v) => v * 3), [0.12, 0, 0])), u: a * 2.4 + 0.25 * Math.sin(t * 3 + 1), v: t }; } });
}
/* ----------------------------------- mother: a low knot with jasmine -- */
{
  const KNOT = [0, -0.36, -1.06], f = (p) => { const x = Math.abs(p[0]), part = Math.exp(-((x / 0.075) ** 2)) * ramp(-0.2, 0.3, p[1] + 0.2 * p[2]) * ramp(-0.75, -0.4, p[2]), a = Math.atan2(p[1] - KNOT[1], p[2] - KNOT[2]); let d = cover(p, 0.095 - 0.026 * part + 0.0035 * Math.sin(a * 22) * ramp(0.06, 0.3, x), -2.5, 9, 16 * ramp(-0.2, -0.6, p[2]) * ramp(-0.05, -0.45, p[1])); d = melt(ears(d, p), egg(...p, [0, -0.3, -0.86], [0.4, 0.26, 0.26]), 0.2); const q = sub(p, KNOT), r = len(q[0], q[1]), turn = Math.atan2(q[1], q[0]); d = melt(d, egg(...q, [0, 0, 0], [0.36, 0.345, 0.25]) - 0.016 * Math.sin(turn * 2 + r * 17), 0.05); return Math.max(d, -0.8 - p[1]); };
  const buds = Array.from({ length: 21 }, (_, i) => { const a = (i / 21) * TAU; return [0.375 * Math.cos(a), KNOT[1] + 0.36 * Math.sin(a), KNOT[2] + 0.12 + 0.02 * (i % 2)]; }), gajra = (p) => { let d = 9; for (const b of buds) d = Math.min(d, len(...sub(p, b)) - 0.064 - 0.006 * Math.cos(Math.atan2(p[1] - b[1], p[0] - b[0]) * 5)); return d; };
  head('ma', { f: (p) => Math.min(f(p), gajra(p)), low: [-1.15, -0.95, -1.45], high: [1.15, 1.35, 1.0], h: 0.042, count: 2300, bend: grown, of: (p) => { if (gajra(p) < f(p)) return { flow: [0, 1, 0], u: 0, v: 0, hue: [1, 0.97, 0.88] }; const s = p[0] >= 0 ? 1 : -1, R = [KNOT[0] + 0.12 * s, KNOT[1], KNOT[2] + 0.12], q = sub(p, KNOT); if (egg(...q, [0, 0, 0], [0.4, 0.4, 0.3]) < 0) return { flow: [-q[1], q[0], 0], u: len(q[0], q[1]) * 5, v: Math.atan2(q[1], q[0]) }; return { flow: sub(R, p), u: Math.atan2(p[1] - R[1], p[2] - R[2]) * 0.95 + (s > 0 ? 0 : 11), v: len(...sub(p, R)) }; } });
}
void normalsOf; void smooth; const file = await writeLists('poshak_hair.bin', { heads }, arrays); console.log(`poshak_hair.bin ${(file.length / 1024).toFixed(0)} KB`);
