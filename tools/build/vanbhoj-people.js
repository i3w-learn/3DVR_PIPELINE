/**
 * The two of "Describing words": what is each one's own (app/src/builders/vanbhoj*.js). The heads are told in the units of vanbhoj-form.js, `size` says how
 * long one unit is in metres. All have the same brown eyes, the same round tip of the nose and the same warm skin: one family.
 *
 * Grown-ups are not big children: their faces are longer, their eyes smaller, their noses have a bridge, their cheeks lie lower and flatter.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** The girl, six: a round warm face, a wide smile, a small button of a nose, thick straight brows. */
  guddi: {
    size: 0.13, tint: 0.07, seed: 127,
    head: { face: [0, -0.19, 0.05, 0.765, 0.68, 0.7], cheek: [0.405, -0.36, 0.41, 0.3, 0.29, 0.315], jaw: [0, -0.45, 0.2, 0.6, 0.43, 0.555], chin: [0, -0.715, 0.5, 0.175, 0.125, 0.185],
      nose: { low: [0, -0.215, 0.77, 0.06], ball: [0, -0.245, 0.815, 0.09, 0.078, 0.086], wing: [0.092, -0.27, 0.748, 0.047, 0.044, 0.062], hole: [0.044, -0.345, 0.812, 0.02, 0.013, 0.026] },
      eye: { ball: 0.264, up: 0.148, down: 0.094, out: 0.206, tilt: 0.03 }, mouth: { y: -0.53, w: 0.222, cy: 0.034 }, brow: { y: 0.292, arch: 0.066, half: 0.031 } },
  },
  /** Grandmother: small, round and soft; a face that has laughed a great deal. */
  nani: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.26, 0.05, 0.7, 0.78, 0.68], narrow: 0.13, bone: [0.4, -0.2, 0.37, 0.21, 0.15, 0.23], cheek: [0.385, -0.44, 0.375, 0.255, 0.27, 0.285], jaw: [0, -0.59, 0.18, 0.58, 0.425, 0.54], corner: [0.36, -0.7, 0.24, 0.19, 0.17, 0.22], chin: [0, -0.905, 0.5, 0.185, 0.125, 0.18], muzzle: [0, -0.655, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.285, 0.86, 0.066], soft: 0.13, ball: [0, -0.325, 0.89, 0.1, 0.09, 0.095], wing: [0.112, -0.348, 0.8, 0.055, 0.053, 0.07], hole: [0.052, -0.43, 0.88, 0.023, 0.015, 0.03] },
      eye: { at: [0.32, 0, 0.525], ball: 0.222, up: 0.088, down: 0.062, out: 0.178, in: 0.168, tilt: 0.008, fold: 0.7 }, lash: 0.45, mouth: { y: -0.655, w: 0.22, cy: 0.036, upper: 0.78, lower: 0.85 }, brow: { from: 0.15, to: 0.51, y: 0.245, arch: 0.07, half: 0.021, fall: 0.03 }, hair: { high: 4, temple: 4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.335, -0.655, 0.012, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
