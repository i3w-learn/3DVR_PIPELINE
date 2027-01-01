/**
 * The brother and sister of "Action words": what is each one's own (app/src/builders/subah*.js). The heads are told in the units of subah-form.js, `size` says how
 * long one unit is in metres.
 *
 * All have warm brown skin, brown eyes, round cheeks, a small chin; and each a face of their own.
 */
export const PEOPLE = {
  /** Mini, five and a half: the sister. A round face, wide cheeks, large eyes a little apart. */
  mini: {
    size: 0.131, tint: 0.085, seed: 107,
    head: { face: [0, -0.195, 0.05, 0.762, 0.685, 0.7], cheek: [0.402, -0.362, 0.412, 0.308, 0.298, 0.325], jaw: [0, -0.455, 0.2, 0.605, 0.44, 0.56], chin: [0, -0.722, 0.5, 0.18, 0.13, 0.19],
      nose: { ball: [0, -0.252, 0.822, 0.088, 0.078, 0.088] }, eye: { at: [0.335, 0, 0.53], ball: 0.27, up: 0.146, down: 0.098, out: 0.206, tilt: 0.03, iris: 0.55 }, mouth: { w: 0.208, cy: 0.04 }, brow: { y: 0.292, arch: 0.078, half: 0.025 } },
  },
  /** Raju, five: late for breakfast. The rounder of the two, a button nose, his brows a little high. */
  raju: {
    size: 0.13, tint: 0.055, seed: 127,
    head: { face: [0, -0.18, 0.05, 0.775, 0.665, 0.7], cheek: [0.405, -0.35, 0.41, 0.318, 0.305, 0.33], jaw: [0, -0.43, 0.2, 0.63, 0.43, 0.56], chin: [0, -0.68, 0.5, 0.205, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.238, 0.815, 0.1, 0.085, 0.092], wing: [0.099, -0.266, 0.745, 0.051, 0.046, 0.064], hole: [0.048, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.266, up: 0.146, down: 0.1, iris: 0.55 }, lash: 0.7, mouth: { y: -0.512, w: 0.205, cy: 0.04 }, brow: { y: 0.305, arch: 0.055, half: 0.034 }, ear: { at: [0.82, -0.06, -0.1], tall: 0.285, wide: 0.175 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
