/**
 * The four of "Sort by colour": what is each one's own (app/src/builders/dhulai*.js). The heads are told in the units of dhulai-form.js, `size` says how
 * long one unit is in metres. Gudiya is five, Chhotu three and a half, Nani is their grandmother; the mistri comes with his tools and mends the tap.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Gudiya, five: the child's friend. Large eyes, round cheeks, a small chin. */
  gudiya: {
    size: 0.131, tint: 0.065, seed: 7,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** Chhotu, three and a half: a round face, a button nose. */
  chhotu: {
    size: 0.13, tint: 0.035, seed: 27,
    head: { face: [0, -0.18, 0.05, 0.77, 0.665, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** Their mistri: a broad jaw, a strong nose, thick brows. */
  mistri: {
    size: 0.1285, tint: 0.145, seed: 57,
    head: { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.29, 0.05, 0.705, 0.82, 0.685], narrow: 0.17, square: 2.55, ridge: [0.19, 0.69, 0.065], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.365, -0.37, 0.39, 0.225, 0.27, 0.265], jaw: [0, -0.62, 0.19, 0.575, 0.46, 0.55], corner: [0.4, -0.64, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.96, 0.5, 0.24, 0.145, 0.19], muzzle: [0, -0.69, 0.565, 0.265, 0.21, 0.235],
      nose: { top: [0, 0.03, 0.69, 0.066], low: [0, -0.29, 0.895, 0.066], soft: 0.13, ball: [0, -0.328, 0.92, 0.1, 0.09, 0.1], wing: [0.112, -0.352, 0.825, 0.056, 0.055, 0.074], hole: [0.053, -0.438, 0.91, 0.024, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.54], ball: 0.222, up: 0.09, down: 0.062, out: 0.178, in: 0.168, tilt: 0.022, fold: 0.8 }, lash: 0.42, mouth: { y: -0.7, w: 0.225, cy: 0.028, upper: 0.85, lower: 1 }, brow: { from: 0.13, to: 0.545, y: 0.228, arch: 0.062, half: 0.043, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.285, wide: 0.168 } },
  },
  /** Grandmother: small, round and soft; a face that has laughed a great deal. */
  nani: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.26, 0.05, 0.7, 0.78, 0.68], narrow: 0.13, bone: [0.4, -0.2, 0.37, 0.21, 0.15, 0.23], cheek: [0.395, -0.42, 0.385, 0.285, 0.285, 0.305], jaw: [0, -0.59, 0.18, 0.58, 0.425, 0.54], corner: [0.36, -0.7, 0.24, 0.19, 0.17, 0.22], chin: [0, -0.905, 0.5, 0.185, 0.125, 0.18], muzzle: [0, -0.655, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.265, 0.825, 0.066], soft: 0.14, ball: [0, -0.305, 0.86, 0.094, 0.084, 0.09], wing: [0.1, -0.328, 0.785, 0.05, 0.047, 0.064], hole: [0.047, -0.402, 0.85, 0.019, 0.012, 0.025] },
      eye: { at: [0.32, 0, 0.525], ball: 0.222, up: 0.088, down: 0.062, out: 0.178, in: 0.168, tilt: 0.008, fold: 0.7 }, lash: 0.45, mouth: { y: -0.64, w: 0.235, cy: 0.052, upper: 0.85, lower: 0.95 }, brow: { from: 0.15, to: 0.51, y: 0.245, arch: 0.07, half: 0.021, fall: 0.03 }, hair: { high: -7, temple: -4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.345, -0.64, 0.006, 0.12)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
