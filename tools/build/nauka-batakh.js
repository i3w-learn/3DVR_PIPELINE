#!/usr/bin/env node
/**
 * Shapes the duck of "Three-letter words" (app/src/builders/nauka-batakh.js): round breast, folded wings with their long feathers, a curl on the tail, a broad
 * bill that smiles. She swims along z, bill to +z, y up; the water lies at y 0.08. One solid; each corner knows how far it goes with head and with tail.
 *
 *   node tools/build/nauka-batakh.js      writes app/assets/textures/nauka_batakh.bin
 */
import { cut, egg, limb, melt, mix, ramp, slope, smooth } from './nauka-form.js';
import { writeLists } from './nauka-file.js';
import { openness, right, surface, thin } from './nauka-net.js';

/** Where neck and tail turn, where the eyes lie. */
const NECK = [0, 0.34, 0.20], TAIL = [0, 0.26, -0.30], EYE = { at: [0.112, 0.712, 0.412], ball: 0.030 };
const WING = (X, y, z) => { /* one wing, laid along the body; three long feathers end over the tail */ let d = egg(X, y, z, [0.205, 0.265, -0.02], [0.060, 0.135, 0.265]); d = melt(d, egg(X, y, z, [0.180, 0.290, -0.22], [0.050, 0.095, 0.200]), 0.04); for (const [h, l, x] of [[0.335, -0.47, 0.115], [0.290, -0.445, 0.140], [0.245, -0.40, 0.158]]) d = melt(d, limb(X, y, z, [0.185, h - 0.03, -0.18], [x, h, l], 0.040, 0.014), 0.014); return d; };
function duck(x, y, z) {
  const X = Math.abs(x); let d = egg(x, y, z, [0, 0.165, -0.03], [0.232, 0.205, 0.385]); d = melt(d, egg(x, y, z, [0, 0.205, 0.215], [0.190, 0.195, 0.190]), 0.10); d = melt(d, egg(x, y, z, [0, 0.235, -0.31], [0.135, 0.105, 0.20]), 0.09);
  /* the tail: a fan, and a curl on it */ d = melt(d, egg(x, y - (-z - 0.42) * 0.42, z, [0, 0.262, -0.47], [0.088, 0.030, 0.150]), 0.045); { const pts = [[0, 0.325, -0.43], [0, 0.385, -0.50], [0, 0.425, -0.475], [0, 0.418, -0.435]]; for (let i = 0; i < 3; i += 1) d = melt(d, limb(x, y, z, pts[i], pts[i + 1], 0.020 - i * 0.004, 0.016 - i * 0.004), 0.018); }
  /* neck and head */ d = melt(d, limb(x, y, z, [0, 0.29, 0.215], [0, 0.47, 0.262], 0.130, 0.090), 0.12); d = melt(d, limb(x, y, z, [0, 0.47, 0.262], [0, 0.62, 0.310], 0.090, 0.094), 0.06); d = melt(d, egg(x, y, z, [0, 0.690, 0.350], [0.132, 0.128, 0.146]), 0.05); d = melt(d, egg(X, y, z, [0.070, 0.648, 0.400], [0.060, 0.056, 0.068]), 0.04);
  d = cut(d, egg(X, y, z, [0.142, 0.712, 0.420], [0.030, 0.027, 0.032]), 0.020);
  /* the bill: broad, lifted at its tip, a line that smiles */ const lift = 0.16 * Math.max(0, z - 0.52) ** 1.1, Y = y - lift; let b = melt(egg(x, Y, z, [0, 0.662, 0.490], [0.062, 0.044, 0.078]), egg(x, Y, z, [0, 0.632, 0.605], [0.074, 0.023, 0.092]), 0.05); let low = egg(x, Y, z, [0, 0.611, 0.575], [0.060, 0.018, 0.090]); b = Math.min(b, low); d = melt(d, b, 0.012); d = cut(d, egg(X, Y, z, [0.024, 0.672, 0.552], [0.006, 0.006, 0.012]), 0.004);
  return melt(d, WING(X, y, z), 0.012);
}
const big = 0.95, arrays = [], fine = surface(duck, [-0.34, -0.08, -0.66], [0.34, 0.90, 0.70], 0.0105); let told = '';
/* the mother, and fewer corners for the young */
for (const [name, many] of [['', 4300], ['young', 1050]]) {
  const m = thin(duck, fine, many, 0.08, 0.004, 0.6), out = { at: [], normal: [], tie: [] };
  for (const p of m.at) { const n = slope(duck, p, 0.003), [x, y, z] = p, head = smooth((y - 0.33) / 0.24) * ramp(-0.02, 0.12, z), tail = ramp(-0.26, -0.44, z), o = smooth(openness(duck, p, n, 0.05)), /* what lies under the line of the bill is the lower half: 2, it opens about its root */ Y = y - 0.16 * Math.max(0, z - 0.52) ** 1.1, jaw = z > 0.505 && Y < 0.6165 && Y > 0.56 ? smooth((z - 0.505) / 0.03) : 0, wing = jaw > 0.1 ? 1 + jaw : WING(Math.abs(x), y, z) < 0.006 ? 1 : 0; out.at.push(...p); out.normal.push(...n); out.tie.push(head, tail, wing, mix(0.5, 1, o)); }
  const A = Float32Array.from(out.at), N = Float32Array.from(out.normal), I = Uint16Array.from(m.list); right(A, N, I); arrays.push([`${name}at`, Int16Array.from(A, (v) => Math.round((v / big) * 32767))], [`${name}normal`, Int8Array.from(N, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127))], [`${name}tie`, Uint8Array.from(out.tie, (v) => Math.round(v * 120))], [`${name}index`, I]); told += ` ${name || 'mother'} ${I.length / 3} triangles`;
}
const file = await writeLists('nauka_batakh.bin', { big, eye: EYE, neck: NECK, tail: TAIL }, arrays); console.log('nauka_batakh.bin', Math.round(file.length / 1024), 'KB', told);
