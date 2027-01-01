/**
 * The boy of "Top, middle, bottom; before, after, between": what is his own (app/src/builders/baramda*.js). The head is told in the units of baramda-boy-form.js,
 * `size` says how long one unit is in metres. How such a child is made was worked out for "My family" and "Sunny day and rainy day".
 */
export const PEOPLE = {
  /** Chiku, five: an open round face, wide awake eyes, a small nose that points up, hair combed to one side that will not stay there. */
  chiku: {
    size: 0.1290, tint: 0.055, seed: 133,
    head: { face: [0, -0.2, 0.05, 0.758, 0.69, 0.7], cheek: [0.4, -0.37, 0.415, 0.302, 0.292, 0.322], jaw: [0, -0.455, 0.2, 0.605, 0.445, 0.56], chin: [0, -0.722, 0.505, 0.192, 0.13, 0.19], muzzle: [0, -0.535, 0.545, 0.262, 0.195, 0.25],
      nose: { low: [0, -0.2, 0.77, 0.062], ball: [0, -0.238, 0.818, 0.094, 0.083, 0.089], wing: [0.096, -0.266, 0.748, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.816, 0.021, 0.013, 0.027] },
      eye: { ball: 0.272, up: 0.158, down: 0.102, out: 0.205, tilt: 0.03 }, lash: 0.75, mouth: { y: -0.53, w: 0.218, cy: 0.032 }, brow: { y: 0.306, arch: 0.07, half: 0.034 }, ear: { at: [0.80, -0.075, -0.1], tall: 0.225, wide: 0.138 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
