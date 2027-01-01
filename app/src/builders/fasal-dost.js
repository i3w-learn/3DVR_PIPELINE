/**
 * How the three friends hold themselves in "The Little Red Hen": lying, asleep, on the side with the
 * belly to the sun, sitting, walking, running, digging, eating; and the duck afloat, asleep, on her
 * tail, on land. Each is a set of numbers over `REST` of its animal (fasal-chaupaya.js,
 * fasal-battakh.js), made for an animal whose feet are at 0 and that looks along +z; so any two can be
 * mixed (`blend`). Where they are and when is the story's (fasal-karya.js).
 *
 * Registers nothing.
 */
import { REST as FOUR } from './fasal-chaupaya.js';
import { REST as DUCK } from './fasal-battakh.js';
import { TAU, clamp01, mix, smooth } from './fasal-stuff.js';

const four = (o) => ({ ...FOUR, ...o, tail: { ...FOUR.tail, ...o.tail } });
/** A paw: across, up, ahead, tipped, outward pull, turned, rolled, leg stretched. */
const at = (x, y, z, tip = 0, pole = 0, yaw = 0, roll = 0, long = 1) => [x, y, z, tip, pole, yaw, roll, long];

/** The four paws of one that stands. */
const stands = (kind) => { const [w, front, back] = kind === 'dog' ? [0.095, 0.21, -0.37] : [0.08, 0.18, -0.31]; return [at(w, 0, front), at(-w, 0, front), at(w, 0, back), at(-w, 0, back)]; };
/** The cat, on whatever she lies on. */
export const CAT = {
  /** On her belly, her paws before her, her head up. `side`: over which side her soft belly hangs. */
  lie: (side = 0) => four({ up: -0.238, pitch: -0.05, slack: 1, lean: side, fold: 1, roll: -0.16 * side, neck: -0.12, paws: [at(0.08, 0, 0.4), at(-0.08, 0, 0.42), at(0.175, 0, 0.03, -1.15), at(-0.175, 0, 0.03, -1.15)], tail: { up: -0.42, side: 0.4, curl: 0.02, bend: 0.22 } }),
  /** Asleep: her chin on her paws, her ears soft. */
  sleep: (side = 0) => { const p = CAT.lie(side); return { ...p, pitch: 0.2, up: -0.25, fore: 0.02, neck: 0.95, nod: 0.02, sleep: 1, ears: [0.45, 0.45], paws: [at(0.085, 0, 0.5), at(-0.085, 0, 0.49), p.paws[2], p.paws[3]] }; },
  /** On her side, her belly to us, all paws loose in the air. `s`: 1 her belly to her left. */
  side: (s = 1) => four({ up: -0.27, roll: -1.75 * s, slack: 0.5, neck: -0.05, tilt: 1.15 * s, turn: -0.35 * s, nod: 0.1, paws: [at(0.36 * s, 0.17, 0.3, 0.9), at(0.4 * s, 0.32, 0.24, 1.1), at(0.38 * s, 0.15, -0.24, 0.8), at(0.4 * s, 0.33, -0.16, 1.0)], tail: { up: 0.2, side: 0.6 * s, curl: 0.1, bend: 0.3 * s } }),
  sit: () => four({ up: -0.17, fore: -0.02, pitch: -0.5, fold: 0.6, slack: 0.4, neck: 0.1, paws: [at(0.07, 0, 0.17), at(-0.07, 0, 0.17), at(0.15, 0, -0.1, -0.5), at(-0.15, 0, -0.1, -0.5)], tail: { up: -0.5, side: 0.9, curl: 0.05, bend: 0.32 } }),
  /** Her nose to the ground, where there is something good. */
  eat: () => four({ paws: stands('cat'), pitch: 0.2, up: -0.03, neck: 1.0, nod: 0.42, tail: { up: 0.5, curl: 0.2 } }),
};
/** The dog under his tree. */
export const DOG = {
  lie: () => four({ up: -0.285, pitch: -0.06, slack: 1, fold: 1, neck: -0.12, paws: [at(0.115, 0, 0.47), at(-0.115, 0, 0.5), at(0.195, 0, 0.02, -1.15), at(-0.195, 0, 0.02, -1.15)], tail: { up: -0.42, side: -0.35, curl: 0.02, bend: -0.2 } }),
  sleep: () => { const p = DOG.lie(); return { ...p, pitch: 0.24, up: -0.3, fore: 0.02, neck: 1.0, nod: 0.02, sleep: 1, paws: [at(0.1, 0, 0.62), at(-0.1, 0, 0.6), p.paws[2], p.paws[3]] }; },
  /** Asleep, and one paw drawn over his nose. */
  hide: () => { const p = DOG.sleep(); return { ...p, tilt: 0.1, paws: [at(0.015, 0.2, 0.78, 0.95, 1.2, -0.5, 0.35, 1.06), p.paws[1], p.paws[2], p.paws[3]] }; },
  /** On his back, his belly to us and to the sun, all four in the air. */
  back: () => four({ up: -0.3, roll: 1.75, slack: 0.4, neck: -0.05, tilt: -1.15, turn: 0.45, nod: 0.1, paws: [at(-0.42, 0.34, 0.26, 1.0), at(-0.38, 0.18, 0.34, 0.9), at(-0.42, 0.36, -0.2, 1.0), at(-0.4, 0.17, -0.3, 0.8)], tail: { up: 0.1, side: -0.5, curl: 0.05, bend: -0.2 } }),
  sit: () => four({ up: -0.2, fore: -0.02, pitch: -0.48, fold: 0.6, slack: 0.3, neck: 0.1, paws: [at(0.085, 0, 0.2), at(-0.085, 0, 0.2), at(0.17, 0, -0.12, -0.5), at(-0.17, 0, -0.12, -0.5)], tail: { up: -0.55, side: 0, curl: 0.12 } }),
  eat: () => four({ paws: stands('dog'), pitch: 0.24, up: -0.04, neck: 1.0, nod: 0.4, tail: { up: 0.7, curl: 0.2 } }),
};
/** On four legs along a way: `gone` metres, `k` how fast (0 stands, 1 runs), `size` of its step. */
export function go(kind, gone, k, step = 0.86) {
  const dog = kind === 'dog', a = (gone / step) * TAU, w = dog ? 0.095 : 0.08, front = dog ? 0.21 : 0.18, back = dog ? -0.37 : -0.31, run = smooth((k - 0.45) / 0.4), leg = (x, z, off) => { const p = (((a + off) / TAU) % 1 + 1) % 1, stands = p < 0.5, q = stands ? p * 2 : p * 2 - 1, s = Math.min(0.27, step * 0.42) * clamp01(k * 2.5); return at(x, stands ? 0 : (0.05 + 0.07 * run) * clamp01(k * 3) * Math.sin(Math.PI * q), z + s * (stands ? 0.5 - q : smooth(q) - 0.5), stands ? 0 : 0.8 * clamp01(k * 3) * Math.sin(Math.PI * q)); };
  return four({ up: 0.045 * run * Math.max(0, Math.sin(a)) + 0.008 * Math.sin(2 * a) * clamp01(k * 3), pitch: 0.09 * run * Math.cos(a), arch: 0.16 * run * Math.sin(a), neck: 0.05 * Math.sin(2 * a) * clamp01(k * 2) + 0.1 * run, paws: [/* one order of steps, fast or slow: a paw never has to catch up */ leg(w, front, 0), leg(-w, front, 1.15), leg(w, back, 2.9), leg(-w, back, 4.05)], tail: { up: mix(0.3, 0.05, run), curl: 0.14, wave: 0.6, beat: a } });
}
/** The dog digs: both front paws in turn, earth flies behind him. */
export const dig = (beat) => { const s = Math.sin(beat), c = Math.cos(beat), p = (o, k) => at(o * 0.07, 0.05 * Math.max(0, k), 0.27 + 0.07 * (o > 0 ? c : -c), 0.5); return four({ pitch: 0.2, up: -0.05 + 0.01 * Math.abs(s), neck: 0.5, nod: 0.3, paws: [p(1, s), p(-1, -s), at(0.11, 0, -0.36), at(-0.11, 0, -0.36)], tail: { up: 0.75, curl: 0.12, wave: 1.2, beat: beat * 1.3 } }); };

/* her feet are always said, so that one way to stand can be mixed with another */
const duck = (o) => ({ ...DUCK, feet: [[0.085, 0, -0.03, 0], [-0.085, 0, -0.03, 0]], ...structuredClone(o) });
export const BIRD = {
  /** Low in the water; her feet go with her. */
  swim: () => duck({ loose: 1, feet: [[0.07, 0.03, -0.06, 0.5], [-0.07, 0.03, 0.02, 0.5]] }),
  /** Asleep: her beak on her breast. */
  sleep: () => ({ ...BIRD.swim(), neck: 0.5, nod: 0.12, long: -0.5, sleep: 1 }),
  /** Tail up, head under. */
  dive: () => ({ ...BIRD.swim(), pitch: 1.7, level: 0.2, up: 0.02, feet: [[0.07, 0.0, -0.16, 0.9], [-0.07, 0.0, -0.1, 0.6]] }),
  stand: () => duck({}),
  eat: () => duck({ pitch: 0.42, up: -0.02, neck: 0.85, nod: 0.5, long: 0.6, tail: { up: 0.25, side: 0 } }),
};
/** The duck on land: she waddles. */
export function waddle(gone, k, step = 0.2) { const a = (gone / step) * TAU, f = (o) => { const p = (((a + (o > 0 ? 0 : Math.PI)) / TAU) % 1 + 1) % 1, st = p < 0.5, q = st ? p * 2 : p * 2 - 1; return [o * 0.075, st ? 0 : 0.05 * clamp01(k * 3) * Math.sin(Math.PI * q), 0.03 + 0.09 * clamp01(k * 3) * (st ? 0.5 - q : q - 0.5), st ? 0 : 0.7 * Math.sin(Math.PI * q) * clamp01(k * 3)]; }; return duck({ roll: 0.11 * clamp01(k * 3) * Math.sin(a), pitch: 0.12 * k, neck: 0.12 * k, feet: [f(1), f(-1)], tail: { up: 0.1, side: 0.3 * clamp01(k * 3) * Math.sin(a) } }); }
