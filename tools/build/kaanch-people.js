/**
 * The two people of "Blends" (app/src/builders/kaanch*.js): what is each one's own. The heads are told in the units of kaanch-form.js, `size` says how long one unit
 * is in metres. The boy is six; the old glassblower is his grandmother.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });
export const PEOPLE = {
  /** Munna, six: round cheeks, a button nose, a tuft that never lies down. */
  munna: {
    size: 0.1325, tint: 0.055, seed: 21,
    head: { face: [0, -0.195, 0.05, 0.755, 0.69, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.71, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** The old glassblower: a long life of smiling at a fire; white hair, warm eyes. */
  nani: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.25, 0.05, 0.735, 0.76, 0.68], narrow: 0.09, bone: [0.4, -0.22, 0.37, 0.22, 0.17, 0.235], cheek: [0.4, -0.4, 0.39, 0.29, 0.29, 0.305], jaw: [0, -0.56, 0.18, 0.62, 0.42, 0.54], corner: [0.37, -0.66, 0.24, 0.2, 0.18, 0.22], chin: [0, -0.85, 0.5, 0.2, 0.135, 0.18], muzzle: [0, -0.62, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.285, 0.86, 0.066], soft: 0.13, ball: [0, -0.325, 0.89, 0.1, 0.09, 0.095], wing: [0.112, -0.348, 0.8, 0.055, 0.053, 0.07], hole: [0.052, -0.43, 0.88, 0.023, 0.015, 0.03] },
      eye: { at: [0.32, 0, 0.525], ball: 0.246, up: 0.108, down: 0.076, out: 0.186, in: 0.176, tilt: 0.02, fold: 0.8, iris: 0.475 }, lash: 0.45, mouth: { y: -0.62, w: 0.215, cy: 0.06, upper: 0.82, lower: 0.95 }, brow: { from: 0.15, to: 0.51, y: 0.275, arch: 0.085, half: 0.024, fall: 0.012 }, hair: { high: 4, temple: 4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.335, -0.62, 0.007, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
