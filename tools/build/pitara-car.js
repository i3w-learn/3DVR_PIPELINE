#!/usr/bin/env node
/**
 * The body of the tin car in "My toys": pressed in one piece from round shapes, like the wind-up cars of an old tin toy shop.
 *
 *   node tools/build/pitara-car.js     writes app/assets/textures/pitara_car.bin
 *
 * Its windows, doors and lines are printed on it by app/src/builders/pitara-motor.js. In units of ten centimetres; +z is where it drives to.
 */
import { b8, cut, egg, i16, len, limb, melt, openness, pillow, ramp, s8, slope, smooth, surface, thin, writeLists } from './pitara-form.js';

/** Wheels: how far ahead and behind, how far to the side, how large. */
export const WHEEL = { z: [1.00, -1.02], x: 0.70, r: 0.365 };
export function car(X, y, z) {
  const x = Math.abs(X), nose = ramp(0.7, 1.75, z), back = ramp(-0.8, -1.75, z);
  let d = pillow(x / (1 - 0.13 * nose - 0.09 * back), y + 0.10 * nose * ramp(0.7, 1.1, y), z, [0, 0.66, 0], [0.735, 0.345, 1.70], 3.6);
  d = melt(d, limb(x, y, z, [0, 0.78, 0.4], [0, 0.72, 1.46], 0.34, 0.24), 0.20); /* bonnet */ d = melt(d, limb(x, y, z, [0, 0.80, -0.7], [0, 0.74, -1.42], 0.36, 0.26), 0.20); /* boot */
  // Four full wings over the wheels.
  d = melt(d, egg(x, y, z, [0.60, 0.60, 1.02], [0.225, 0.40, 0.62]), 0.13); d = melt(d, egg(x, y, z, [0.60, 0.58, -1.02], [0.225, 0.40, 0.66]), 0.13);
  // The cabin with a round roof; its glass leans.
  const lean = z > 0 ? 0.42 : 0.34, zz = z + 0.16, q = zz * (1 + lean * ramp(0.85, 1.55, y) * 0.62); d = melt(d, pillow(x * (1 + 0.16 * ramp(0.9, 1.5, y)), y, q, [0, 1.06, 0], [0.625, 0.44, 0.90], 3.4), 0.10);
  // Room for the wheels, and an open floor.
  for (const w of WHEEL.z) d = cut(d, Math.max(len(y - WHEEL.r, z - w) - 0.435, 0.40 - x), 0.03); d = cut(d, y - 0.30, 0.03); return d;
}
const f = car, raw = surface(f, [-1.0, 0.15, -1.95], [1.0, 1.7, 1.95], 0.034), g = thin(f, raw, 3000, 0.16), at = [], normal = [], shade = [];
for (const p of g.at) { const n = slope(f, p, 0.008); at.push(...p.map((v) => v / 10)); normal.push(...n); shade.push(smooth(openness(f, p, n, 1.6))); }
const file = await writeLists('pitara_car.bin', { far: 0.2, wheel: WHEEL }, [['at', Int16Array.from(at, i16(0.2))], ['normal', Int8Array.from(normal, s8)], ['shade', Uint8Array.from(shade, b8)], ['index', Uint16Array.from(g.list)]]);
console.log(`pitara_car.bin ${(file.length / 1024).toFixed(0)} KB: ${g.at.length} corners, ${g.list.length / 3} triangles`);
