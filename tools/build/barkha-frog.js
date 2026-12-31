#!/usr/bin/env node
/**
 * The bullfrog of "Sunny day and rainy day", worked out from numbers: a round soft body, a wide mouth, eyes on top, a throat that can swell, long hind legs with
 * webbed toes. The body is one net; each part of a leg is a net of its own along +z from its joint, so that it can fold as closely as a frog's leg does.
 *
 *   node tools/build/barkha-frog.js      writes app/assets/textures/barkha_frog.bin
 *
 * One unit is a tenth of a metre; it sits on y = 0 and looks along +z. app/src/builders/barkha-mendhak.js brings it to life.
 */
import { writeLists } from './barkha-file.js';
import { clamp, clamp01, egg, limb, melt, mix, noise, ramp, slope, smooth } from './barkha-form.js';
import { openness, right, surface, thin } from './barkha-net.js';

const abs = Math.abs;
/** Belly, back, head, lips, the bows over the eyes. */
const body = (X, y, z) => {
  const x = abs(X); let d = egg(x, y, z, [0, 0.50, -0.26], [0.60, 0.44, 0.70]); d = melt(d, egg(x, y, z, [0, 0.66, 0.14], [0.56, 0.46, 0.56]), 0.30); /* rump */ d = melt(d, egg(x, y, z, [0, 0.40, -0.74], [0.36, 0.30, 0.34]), 0.30);
  /* head: broad and flat, a short round nose */ d = melt(d, egg(x, y, z, [0, 0.93, 0.50], [0.57, 0.33, 0.50]), 0.24); d = melt(d, egg(x, y, z, [0, 0.89, 0.80], [0.40, 0.235, 0.32]), 0.20); /* cheeks at the corners of the mouth, that make it smile */ d = melt(d, egg(x, y, z, [0.40, 0.89, 0.55], [0.17, 0.15, 0.22]), 0.12);
  /* the soft throat */ d = melt(d, egg(x, y, z, [0, 0.66, 0.62], [0.40, 0.25, 0.36]), 0.14); /* domes of the eyes */ d = melt(d, egg(x, y, z, [0.335, 1.15, 0.44], [0.185, 0.175, 0.20]), 0.10);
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
const OLIVE = [0.118, 0.142, 0.022], MOSS = [0.050, 0.066, 0.012], GOLD = [0.30, 0.255, 0.050], CREAM = [0.62, 0.53, 0.25], DARK = [0.030, 0.036, 0.010], lay = (a, b, k) => a.map((v, i) => mix(v, b[i], clamp01(k)));
/** Back olive with darker spots and a pale line down the middle; sides golden; belly and throat cream. */
const hueOf = (p, n, kind) => { const [x, y, z] = p, spots = smooth((noise(x * 3.1 + 9, y * 3.1, z * 3.1 + (kind ? 30 : 0)) - 0.52) / 0.12), up = kind ? n[1] : ramp(0.42, 0.86, y + 0.25 * n[1] - (z > 0.3 ? 0.10 : 0)); let c = lay(CREAM, GOLD, ramp(-0.2, 0.35, up)); c = lay(c, OLIVE, ramp(0.25, 0.75, up)); c = lay(c, MOSS, 0.85 * spots * ramp(0.3, 0.8, up)); if (!kind) { c = lay(c, GOLD, 0.8 * Math.exp(-((x / 0.045) ** 2)) * ramp(0.7, 1.0, y) * ramp(1.05, 0.8, z)); c = lay(c, DARK, 0.75 * Math.exp(-((len2(x, y, z) / 0.10) ** 2))); } return c.map((v) => v * (0.92 + 0.16 * noise(x * 14, y * 14, z * 14))); };
/** Behind the eye a frog has a round ear. */
const len2 = (x, y, z) => { const r = Math.hypot(abs(x) - 0.47, y - 0.93, z - 0.20); return abs(r - 0.075) < 0.035 ? abs(r - 0.075) * 2 : 9; };

const at = [], normal = [], hue = [], bone = [], look = [], index = [], names = ['body']; const lay1 = (f, raw, count, b, kind, side = 1) => { const m = thin(f, raw, count, 0.06, 0.02, 0.8), from = at.length / 3; for (const p of m.at) { const n = slope(f, p, 0.012), o = smooth(openness(f, p, n, 0.28)); at.push(p[0] * side, p[1], p[2]); normal.push(n[0] * side, n[1], n[2]); hue.push(...hueOf(p, n, kind)); bone.push(b); /* how far a corner goes with the swelling throat; how open it lies */ const puff = kind ? 0 : Math.exp(-(((p[0]) / 0.40) ** 2 + ((p[1] - 0.60) / 0.24) ** 2 + ((p[2] - 0.72) / 0.36) ** 2)) * ramp(0.90, 0.74, p[1]); look.push(puff, mix(0.45, 1, o)); } for (const k of m.list) index.push(from + k); };
lay1(body, surface(body, [-0.86, -0.02, -1.22], [0.86, 1.46, 1.24], 0.040), 1750, 0, 0);
for (const side of [1, -1]) for (const [n, q] of Object.entries(PARTS)) { names.push(`${n}${side > 0 ? 'L' : 'R'}`); lay1(q.f, surface(q.f, q.low, q.high, q.h ?? 0.032), q.near, names.length - 1, n === 'foot' || n === 'hand' ? 2 : 1, side); } right(at, normal, index);
const i16 = (v, s) => clamp(Math.round((v / s) * 32767), -32767, 32767), b8 = (v) => Math.round(255 * clamp01(v)), F = 1.6, root = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const file = await writeLists('barkha_frog.bin', { far: F, bones: names, long: Object.fromEntries(Object.entries(PARTS).map(([n, q]) => [n, q.long])) }, [['at', Int16Array.from(at, (v) => i16(v, F))], ['normal', Int8Array.from(normal, (v) => clamp(Math.round(v * 127), -127, 127))], ['hue', Uint8Array.from(hue, (v) => b8(root(v)))], ['bone', Uint8Array.from(bone)], ['look', Uint8Array.from(look, b8)], ['index', Uint16Array.from(index)]]);
console.log(`barkha_frog.bin: ${at.length / 3} corners, ${index.length / 3} triangles, ${(file.length / 1024).toFixed(0)} KB`);
