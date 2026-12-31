/**
 * The two on the roof in "Sun, moon and earth": what is each one's own (app/src/builders/antriksh*.js). The heads are told in the units of antriksh-form.js,
 * `size` says how long one unit is in metres. Tara is six; Nana is her mother's father. They have the same brown eyes and the same round tip of the nose.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Tara, six: a heart-shaped face, wide-awake eyes, a small pointed chin. */
  tara: {
    size: 0.1295, tint: 0.075, seed: 107,
    head: { skull: [0, 0.27, -0.2, 0.85, 0.84, 0.94], fore: [0, 0.33, 0.14, 0.735, 0.54, 0.6], face: [0, -0.21, 0.05, 0.73, 0.71, 0.69], narrow: 0.215, cheek: [0.392, -0.345, 0.41, 0.275, 0.285, 0.305], jaw: [0, -0.475, 0.2, 0.57, 0.45, 0.55], chin: [0, -0.775, 0.505, 0.165, 0.125, 0.185], muzzle: [0, -0.56, 0.548, 0.255, 0.195, 0.245],
      nose: { top: [0, 0, 0.634, 0.063], low: [0, -0.22, 0.782, 0.062], ball: [0, -0.252, 0.825, 0.088, 0.079, 0.088], wing: [0.092, -0.277, 0.756, 0.049, 0.046, 0.063], hole: [0.044, -0.352, 0.82, 0.021, 0.014, 0.027] },
      eye: { at: [0.336, 0, 0.52], ball: 0.268, up: 0.153, down: 0.096, out: 0.207, tilt: 0.034 }, mouth: { y: -0.552, w: 0.2, cy: 0.028 }, brow: { y: 0.298, arch: 0.088, half: 0.028 } },
  },
  /** Nana: a long kind face with a high brow, a strong nose, thick white hair and moustache. */
  nana: {
    size: 0.1265, tint: 0.125, seed: 117,
    head: { skull: [0, 0.26, -0.2, 0.815, 0.8, 0.92], fore: [0, 0.31, 0.15, 0.69, 0.52, 0.585], face: [0, -0.28, 0.05, 0.695, 0.81, 0.68], narrow: 0.18, square: 2.45, ridge: [0.19, 0.685, 0.058], bone: [0.42, -0.185, 0.37, 0.225, 0.165, 0.245], cheek: [0.375, -0.4, 0.385, 0.232, 0.262, 0.268], jaw: [0, -0.61, 0.18, 0.565, 0.45, 0.545], corner: [0.37, -0.69, 0.18, 0.185, 0.18, 0.225], chin: [0, -0.96, 0.505, 0.21, 0.138, 0.187], muzzle: [0, -0.69, 0.556, 0.256, 0.21, 0.23],
      nose: { top: [0, 0.03, 0.695, 0.064], low: [0, -0.29, 0.915, 0.067], soft: 0.13, ball: [0, -0.335, 0.935, 0.102, 0.093, 0.098], wing: [0.115, -0.36, 0.832, 0.057, 0.056, 0.074], hole: [0.054, -0.447, 0.92, 0.025, 0.016, 0.032] },
      eye: { at: [0.323, 0, 0.53], ball: 0.222, up: 0.092, down: 0.062, out: 0.178, in: 0.167, tilt: 0.01, fold: 0.7 }, lash: 0.4, mouth: { y: -0.705, w: 0.226, cy: 0.036, upper: 0.78, lower: 0.9 }, brow: { from: 0.14, to: 0.54, y: 0.238, arch: 0.062, half: 0.038, fall: 0.026 }, hair: { high: 2, temple: 6 }, ear: { at: [0.76, -0.14, -0.12], tall: 0.295, wide: 0.165 },
      folds: [smileFold(0.345, -0.705, 0.013, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
