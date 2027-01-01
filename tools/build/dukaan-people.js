/**
 * The two of "Our money": what is each one's own (app/src/builders/dukaan*.js). The heads are told in the units of dukaan-form.js, `size` says how
 * long one unit is in metres. Both have warm brown skin, brown eyes and a round tip of the nose.
 *
 * Grown-ups are not big children: their faces are longer, their eyes smaller, their noses have a bridge, their cheeks lie lower and flatter.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** The girl, five: large eyes, round cheeks, a small chin. */
  munni: {
    size: 0.131, tint: 0.065, seed: 7,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** The shopkeeper: a broad kind face, round cheeks, a grey moustache; he has laughed a great deal. */
  chacha: {
    size: 0.127, tint: 0.085, seed: 41,
    head: { skull: [0, 0.25, -0.2, 0.83, 0.79, 0.92], fore: [0, 0.29, 0.15, 0.705, 0.5, 0.58], face: [0, -0.26, 0.05, 0.76, 0.79, 0.69], narrow: 0.09, square: 2.3, ridge: [0.2, 0.66, 0.05], bone: [0.42, -0.2, 0.38, 0.23, 0.17, 0.24], cheek: [0.405, -0.4, 0.41, 0.285, 0.285, 0.3], jaw: [0, -0.59, 0.18, 0.635, 0.43, 0.555], corner: [0.38, -0.67, 0.22, 0.205, 0.18, 0.225], chin: [0, -0.915, 0.5, 0.215, 0.14, 0.19], muzzle: [0, -0.67, 0.555, 0.265, 0.21, 0.23],
      nose: { top: [0, 0.01, 0.67, 0.066], low: [0, -0.295, 0.90, 0.072], soft: 0.14, ball: [0, -0.34, 0.935, 0.118, 0.104, 0.106], wing: [0.126, -0.365, 0.83, 0.061, 0.059, 0.076], hole: [0.058, -0.458, 0.925, 0.024, 0.015, 0.031] },
      eye: { at: [0.326, 0, 0.53], ball: 0.24, up: 0.112, down: 0.074, out: 0.188, in: 0.178, tilt: 0.012, fold: 0.75 }, lash: 0.4, mouth: { y: -0.695, w: 0.24, cy: 0.05, upper: 0.78, lower: 0.95 }, brow: { from: 0.145, to: 0.55, y: 0.262, arch: 0.082, half: 0.036, fall: 0.02 }, hair: { high: 1, temple: 6 }, ear: { at: [0.775, -0.13, -0.12], tall: 0.295, wide: 0.165 },
      folds: [smileFold(0.36, -0.69, 0.006, 0.1)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
