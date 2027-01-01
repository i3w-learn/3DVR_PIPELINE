#!/usr/bin/env node
/**
 * The five frogs of "Take away: frogs on the pond", worked out from numbers: the green pond frog of the rice fields. One net for all five (each has its own
 * spots, size and green, app/src/builders/talaiya-mendhak.js), made after the bullfrog of "Sunny day and rainy day" (barkha-frog.js), but lighter, rounder, with greater eyes.
 * The body is one net; each part of a leg is a net of its own along +z from its joint, so that it can fold as closely as a frog's leg does. A second, plain net is what the
 * water shows and what throws the shadow.
 *
 *   node tools/build/talaiya-frog.js      writes app/assets/textures/talaiya_frog.bin
 *
 * It sits on y = 0 and looks along +z.
 */
import { writeLists } from './talaiya-file.js';
import { clamp, clamp01, egg, limb, melt, mix, ramp, slope, smooth } from './talaiya-form.js';
import { openness, right, surface, thin } from './talaiya-net.js';

const abs = Math.abs;
/** Belly, back, head, lips, the bows over the eyes. */
const body = (X, y, z) => {
  const x = abs(X); let d = egg(x, y, z, [0, 0.50, -0.24], [0.63, 0.46, 0.68]); d = melt(d, egg(x, y, z, [0, 0.66, 0.14], [0.56, 0.46, 0.56]), 0.30); /* rump */ d = melt(d, egg(x, y, z, [0, 0.40, -0.74], [0.36, 0.30, 0.34]), 0.30);
  /* head: broad and flat, a short round nose */ d = melt(d, egg(x, y, z, [0, 0.93, 0.50], [0.57, 0.33, 0.50]), 0.24); d = melt(d, egg(x, y, z, [0, 0.89, 0.80], [0.40, 0.235, 0.32]), 0.20); /* cheeks at the corners of the mouth, that make it smile */ d = melt(d, egg(x, y, z, [0.40, 0.89, 0.55], [0.17, 0.15, 0.22]), 0.12);
  /* the soft throat */ d = melt(d, egg(x, y, z, [0, 0.66, 0.62], [0.40, 0.25, 0.36]), 0.14); /* domes of the eyes */ d = melt(d, egg(x, y, z, [0.345, 1.165, 0.45], [0.215, 0.205, 0.225]), 0.11);
  /* two soft folds along the back */ d -= 0.028 * Math.exp(-(((x - 0.33 - 0.10 * z) / 0.06) ** 2)) * ramp(0.45, 0.8, y) * ramp(0.35, 0.05, z) * ramp(-1.0, -0.6, z); /* nostrils */ d = Math.max(d, -egg(x, y, z, [0.115, 1.045, 1.045], [0.026, 0.020, 0.034])); return d;
};
/** Along +z from the joint; +y is above or outside. */
const PARTS = {
  thigh: { long: 0.72, f: (x, y, z) => melt(egg(x, y, z, [0, 0, 0.30], [0.200, 0.235, 0.46]), limb(x, y, z, [0, 0, 0.3], [0, 0, 0.72], 0.17, 0.105), 0.14), near: 190, low: [-0.3, -0.32, -0.3], high: [0.3, 0.32, 0.95] },
  shank: { long: 0.80, f: (x, y, z) => melt(limb(x, y, z, [0, 0, 0], [0, 0, 0.80], 0.105, 0.070), egg(x, y, z, [0, 0.015, 0.28], [0.118, 0.140, 0.32]), 0.10), near: 170, low: [-0.25, -0.25, -0.2], high: [0.25, 0.25, 1.0] },
  foot: { long: 1.05, f: (x, y, z) => { let d = limb(x, y, z, [0, 0, 0], [0, -0.01, 0.40], 0.074, 0.070); for (const [a, l] of [[-0.62, 0.42], [-0.32, 0.60], [-0.03, 0.74], [0.25, 0.64], [0.54, 0.46]]) { const m = [Math.sin(a) * l * 0.55, 0.0, 0.40 + Math.cos(a) * l * 0.55], e = [Math.sin(a) * l * 1.05, -0.036, 0.40 + Math.cos(a) * l]; d = melt(d, Math.min(limb(x, y, z, [0.02 * a, -0.01, 0.38], m, 0.046, 0.034), limb(x, y, z, m, e, 0.034, 0.022), limb(x, y, z, e, e.map((v, i) => v + (i === 2 ? 0.012 : 0)), 0.038, 0.034)), 0.035); } /* the web between the toes */ const X = x, Z = z - 0.40, r = Math.hypot(X, Z), an = Math.atan2(X, Z), web = Math.max(abs(y + 0.012 + 0.02 * r) - 0.010, r - 0.44 - 0.05 * Math.cos(an * 21), abs(an) - 0.60) * 0.7; return melt(d, web, 0.018); }, near: 420, low: [-0.55, -0.16, -0.14], high: [0.55, 0.16, 1.24], h: 0.026 },
  arm: { long: 0.40, f: (x, y, z) => limb(x, y, z, [0, 0, 0], [0, 0, 0.40], 0.135, 0.090), near: 90, low: [-0.2, -0.2, -0.2], high: [0.2, 0.2, 0.55] },
  fore: { long: 0.42, f: (x, y, z) => { let d = melt(limb(x, y, z, [0, 0, 0], [0, 0, 0.42], 0.092, 0.060), egg(x, y, z, [0, 0, 0.16], [0.105, 0.105, 0.17]), 0.06); return d; }, near: 100, low: [-0.2, -0.2, -0.16], high: [0.2, 0.2, 0.56] },
  hand: { long: 0.36, f: (x, y, z) => { let d = egg(x, y, z, [0, 0, 0.03], [0.085, 0.052, 0.095]); for (const [a, l] of [[-0.95, 0.26], [-0.32, 0.36], [0.26, 0.35], [0.92, 0.27]]) { const m = [Math.sin(a) * l * 0.55, 0.012, Math.cos(a) * l * 0.55], e = [Math.sin(a) * l, -0.026, Math.cos(a) * l]; d = melt(d, Math.min(limb(x, y, z, [0, 0, 0.02], m, 0.044, 0.032), limb(x, y, z, m, e, 0.032, 0.022), egg(x, y, z, e, [0.036, 0.030, 0.036])), 0.03); } return d; }, near: 260, low: [-0.38, -0.12, -0.16], high: [0.38, 0.12, 0.46], h: 0.022 },
};
/** How far a spot lies on the back (1) or the belly (0). */
const backOf = (p, n, kind) => { const [, y, z] = p; return kind ? 0.5 + 0.5 * n[1] : ramp(0.40, 0.88, y + 0.25 * n[1] - (z > 0.3 ? 0.10 : 0)); };
const names = ['body', ...['L', 'R'].flatMap((q) => Object.keys(PARTS).map((n) => n + q))], lists = [], say = [];
for (const [key, k, bodyOf] of [['near', 0.74, 1300], ['far', 0.16, 250]]) {
  const at = [], normal = [], bone = [], look = [], back = [], index = [];
  const lay1 = (f, raw, count, b, kind, side = 1) => { const m = thin(f, raw, count, 0.06, 0.02, 0.8), from = at.length / 3; for (const p of m.at) { const n = slope(f, p, 0.012), o = smooth(openness(f, p, n, 0.28)); at.push(p[0] * side, p[1], p[2]); normal.push(n[0] * side, n[1], n[2]); bone.push(b); back.push(clamp01(backOf(p, n, kind))); /* how far a corner goes with the swelling throat; how open it lies */ const puff = kind ? 0 : Math.exp(-(((p[0]) / 0.40) ** 2 + ((p[1] - 0.60) / 0.24) ** 2 + ((p[2] - 0.72) / 0.36) ** 2)) * ramp(0.90, 0.74, p[1]); look.push(puff, mix(0.45, 1, o)); } for (const q of m.list) index.push(from + q); };
  lay1(body, surface(body, [-0.90, -0.02, -1.22], [0.90, 1.52, 1.24], 0.040), bodyOf, 0, 0);
  for (const side of [1, -1]) for (const [n, q] of Object.entries(PARTS)) lay1(q.f, surface(q.f, q.low, q.high, q.h ?? 0.032), Math.max(24, Math.round(q.near * (n === 'foot' || n === 'hand' ? (key === 'near' ? 0.72 : 0.17) : k))), names.indexOf(n + (side > 0 ? 'L' : 'R')), n === 'foot' || n === 'hand' ? 2 : 1, side);
  right(at, normal, index); const b8 = (v) => Math.round(255 * clamp01(v));
  lists.push([`${key}:at`, Int16Array.from(at, (v) => clamp(Math.round((v / 1.6) * 32767), -32767, 32767))], [`${key}:normal`, Int8Array.from(normal, (v) => clamp(Math.round(v * 127), -127, 127))], [`${key}:bone`, Uint8Array.from(bone)], [`${key}:look`, Uint8Array.from(look, b8)], [`${key}:back`, Uint8Array.from(back, b8)], [`${key}:index`, Uint16Array.from(index)]); say.push(`${key} ${index.length / 3}`);
}
const file = await writeLists('talaiya_frog.bin', { far: 1.6, bones: names, long: Object.fromEntries(Object.entries(PARTS).map(([n, q]) => [n, q.long])) }, lists);
console.log(`talaiya_frog.bin: triangles ${say.join(', ')}; ${(file.length / 1024).toFixed(0)} KB`);
