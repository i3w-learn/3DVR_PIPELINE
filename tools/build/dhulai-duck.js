#!/usr/bin/env node
/**
 * The yellow duckling of "Sort by colour": kneaded from numbers, one skin with bill and feet; the down on it and how it moves are in app/src/builders/dhulai-battakh.js.
 *
 *   node tools/build/dhulai-duck.js     writes app/assets/textures/dhulai_battakh.bin
 */
import { writeLists } from './dhulai-file.js';
import { clamp01, egg, limb, melt, ramp, slope } from './dhulai-form.js';
import { openness, surface, thin } from './dhulai-net.js';

const HEAD = [0, 0.232, 0.070], side = (f) => (x, y, z) => f(Math.abs(x), y, z);
const bill = side((x, y, z) => melt(melt(egg(x, y, z, [0, 0.2235, 0.134], [0.0205, 0.0105, 0.026]), egg(x, y, z, [0, 0.219, 0.156], [0.0215, 0.0058, 0.0165]), 0.012), egg(x, y, z, [0, 0.2105, 0.136], [0.0165, 0.0055, 0.024]), 0.0025));
const foot = side((x, y, z) => { let d = limb(x, y, z, [0.036, 0.055, 0.0], [0.038, 0.012, 0.006], 0.0085, 0.0062); for (const a of [-0.42, 0, 0.42]) d = melt(d, limb(x, y, z, [0.038, 0.007, 0.004], [0.038 + 0.046 * Math.sin(a), 0.0045, 0.004 + 0.046 * Math.cos(a)], 0.0052, 0.0042), 0.012); return melt(d, egg(x, y, z, [0.038, 0.0035, 0.026], [0.021, 0.0032, 0.021]), 0.01); });
const down = side((x, y, z) => { let d = melt(egg(x, y, z, [0, 0.098, -0.012], [0.080, 0.066, 0.106]), egg(x, y, z, [0, 0.108, 0.048], [0.064, 0.064, 0.056]), 0.05); d = melt(d, limb(x, y, z, [0, 0.13, 0.05], [0, 0.20, 0.062], 0.046, 0.040), 0.05); d = melt(d, egg(x, y, z, HEAD, [0.055, 0.053, 0.057]), 0.03); d = melt(d, egg(x, y, z, [0.026, 0.216, 0.092], [0.032, 0.028, 0.030]), 0.02); d = melt(d, limb(x, y, z, [0, 0.125, -0.095], [0, 0.158, -0.138], 0.030, 0.009), 0.05); /* the small wing */ return melt(d, egg(x * Math.cos(0.25) - y * Math.sin(0.25) + 0.022, y + 0.12 * (z + 0.02), z, [0.0735, 0.108, -0.022], [0.0135, 0.034, 0.056]), 0.008); });
const all = (x, y, z) => melt(melt(down(x, y, z), bill(x, y, z), 0.004), foot(x, y, z), 0.004), net = thin(all, surface(all, [-0.12, -0.004, -0.17], [0.12, 0.31, 0.19], 0.0052), 3400), A = Array.from(net.at).flat(), n = A.length / 3, F = 0.4, P = (i) => A.slice(i * 3, i * 3 + 3), at = new Int16Array(n * 3), nor = new Int8Array(n * 3), look = new Uint8Array(n * 4);
for (let i = 0; i < n; i += 1) { const p = P(i), m = slope(all, p, 0.0015), hard = clamp01(0.5 + (down(...p) - Math.min(bill(...p), foot(...p))) / 0.0022), wing = ramp(0.004, 0.0, egg(Math.abs(p[0]) * Math.cos(0.25) - p[1] * Math.sin(0.25) + 0.022, p[1] + 0.12 * (p[2] + 0.02), p[2], [0.0735, 0.108, -0.022], [0.0135, 0.034, 0.056])); p.forEach((v, q) => { at[i * 3 + q] = Math.round((v / F) * 32767); nor[i * 3 + q] = Math.round(m[q] * 127); }); look.set([hard, ramp(0.135, 0.205, p[1] + 0.5 * (p[2] - 0.05)), openness(all, p, m, 0.05), wing].map((v) => Math.round(255 * clamp01(v))), i * 4); }
const file = await writeLists('dhulai_battakh.bin', { far: F, head: HEAD, eye: { at: [0.0405, 0.243, 0.103], r: 0.0115 } }, [['index', Uint16Array.from(net.list)], ['at', at], ['normal', nor], ['look', look]]); console.log(`${n} corners, ${net.list.length / 3} triangles, ${Math.round(file.length / 1024)} KB`);
