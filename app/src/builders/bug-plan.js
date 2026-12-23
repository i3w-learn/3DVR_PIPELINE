/**
 * The sums the insects lesson shares between the tool that lays it out
 * (tools/build/insects.js) and the builder that draws it (bugkit.js).
 *
 * A grass blade bends under a grasshopper that lands on it, and under a
 * ladybird that climbs it. The blade is drawn by the browser and the insect
 * is moved by the lesson's score, so both must agree, to the centimetre and
 * the hundredth of a second, on where each part of the blade is at each
 * moment. Two sums drift; this is the one.
 *
 * Numbers only, so the browser and the tool can both read it.
 */

const clamp01 = (k) => (k < 0 ? 0 : k > 1 ? 1 : k);
const ease = (k) => { const c = clamp01(k); return c * c * (3 - 2 * c); };
const DEG = Math.PI / 180;

/** "0:12 6.2:12 7:72" as [[0, 12], [6.2, 12], [7, 72]]: at each second, a number. */
export function keyed(text) {
  return String(text ?? '').trim().split(/\s+/).filter(Boolean).map((one) => one.split(':').map(Number));
}

/** The number a keyed list gives at second `t`: it eases from each to the next, and holds the first and the last. */
export function keyedAt(keys, t) {
  if (!keys.length) return 0;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i + 1 < keys.length; i += 1) {
    const [a, from] = keys[i], [b, to] = keys[i + 1];
    if (t <= b) return from + (to - from) * ease((t - a) / Math.max(1e-6, b - a));
  }
  return keys[keys.length - 1][1];
}

/** A blade is drawn in this many straight parts, each leaning a little more than the one under it: a curve. */
export const BLADE_PARTS = 9;

/**
 * How far from upright part `i` of a blade leans (0 is the part at its foot)
 * when the blade is bent `lean` degrees: little at the foot, where it is
 * stiff, and more than `lean` at its tip. Degrees, towards +x.
 */
export function partLean(i, lean) {
  return lean * (0.25 + (1.1 * (i + 0.5)) / BLADE_PARTS);
}

/**
 * Where a place `along` metres up a blade `tall` metres long is, the blade
 * bent `lean` degrees: [across, up, slope], the first two in metres from the
 * blade's foot and the last how far from upright the blade leans just there.
 */
export function onBlade(along, lean, tall) {
  const part = tall / BLADE_PARTS;
  let x = 0, y = 0, left = Math.max(0, Math.min(along, tall)), slope = partLean(0, lean);
  for (let i = 0; i < BLADE_PARTS && left > 0; i += 1) {
    slope = partLean(i, lean);
    const go = Math.min(part, left);
    x += go * Math.sin(slope * DEG);
    y += go * Math.cos(slope * DEG);
    left -= go;
  }
  return [x, y, slope];
}
