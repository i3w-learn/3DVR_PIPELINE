/**
 * The two of "Tens and ones": what is each one's own (app/src/builders/baans*.js). The heads are told in the units of baans-form.js, `size` says how
 * long one unit is in metres. All have the same brown eyes, the same round tip of the nose and the same warm skin: one family.
 *
 * Grown-ups are not big children: their faces are longer, their eyes smaller, their noses have a bridge, their cheeks lie lower and flatter.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Kanu, six: round cheeks, a button nose, brows a little high. */
  kanu: {
    size: 0.13, tint: 0.035, seed: 27,
    head: { face: [0, -0.18, 0.05, 0.77, 0.665, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { at: [0.33, 0, 0.545], ball: 0.226, out: 0.17, in: 0.166, up: 0.116, down: 0.08, fold: 0.62 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** Grandfather: a broad brown face, high cheek bones, a wide nose, deep-set laughing eyes. */
  dada: {
    size: 0.127, tint: 0.085, seed: 117,
    head: { skull: [0, 0.25, -0.2, 0.805, 0.79, 0.91], fore: [0, 0.29, 0.15, 0.68, 0.5, 0.58], face: [0, -0.28, 0.05, 0.715, 0.8, 0.685], narrow: 0.17, square: 2.35, ridge: [0.19, 0.68, 0.058], bone: [0.44, -0.18, 0.37, 0.235, 0.165, 0.245], cheek: [0.385, -0.4, 0.385, 0.235, 0.26, 0.275], jaw: [0, -0.61, 0.18, 0.58, 0.45, 0.545], corner: [0.35, -0.72, 0.2, 0.18, 0.17, 0.22], chin: [0, -0.95, 0.5, 0.225, 0.14, 0.19], muzzle: [0, -0.7, 0.555, 0.255, 0.21, 0.23],
      nose: { top: [0, 0.02, 0.685, 0.066], low: [0, -0.31, 0.92, 0.07], soft: 0.13, ball: [0, -0.335, 0.93, 0.115, 0.095, 0.1], wing: [0.128, -0.36, 0.825, 0.062, 0.058, 0.076], hole: [0.058, -0.45, 0.915, 0.025, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.53], ball: 0.218, up: 0.084, down: 0.06, out: 0.175, in: 0.166, tilt: 0.004, fold: 0.7 }, lash: 0.4, mouth: { y: -0.715, w: 0.222, cy: 0.034, upper: 0.75, lower: 0.85 }, brow: { from: 0.14, to: 0.54, y: 0.235, arch: 0.055, half: 0.04, fall: 0.03 }, hair: { high: -3, temple: 10 }, ear: { at: [0.755, -0.15, -0.12], tall: 0.305, wide: 0.17 },
      folds: [smileFold(0.345, -0.715, 0.013, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
