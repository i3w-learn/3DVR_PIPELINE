/**
 * The two of "Things in our kitchen": what is each one's own (app/src/builders/rasoighar*.js). The heads are told in the units of rasoighar-form.js, `size` says how
 * long one unit is in metres. All have the same brown eyes, the same round tip of the nose and the same warm skin: one family.
 *
 * Grown-ups are not big children: their faces are longer, their eyes smaller, their noses have a bridge, their cheeks lie lower and flatter.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** The girl, five: large eyes, round cheeks, a small chin. */
  meena: {
    size: 0.131, tint: 0.065, seed: 7,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.142, down: 0.096, out: 0.205, iris: 0.545 }, mouth: { w: 0.205, cy: 0.04 } },
  },
  /** Her grandmother: small, round and soft; a face that has laughed a great deal. */
  dadi: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.25, 0.05, 0.735, 0.76, 0.68], narrow: 0.09, bone: [0.4, -0.22, 0.37, 0.22, 0.17, 0.235], cheek: [0.4, -0.4, 0.39, 0.29, 0.29, 0.305], jaw: [0, -0.56, 0.18, 0.62, 0.42, 0.54], corner: [0.37, -0.66, 0.24, 0.2, 0.18, 0.22], chin: [0, -0.85, 0.5, 0.2, 0.135, 0.18], muzzle: [0, -0.62, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.285, 0.86, 0.066], soft: 0.13, ball: [0, -0.325, 0.89, 0.1, 0.09, 0.095], wing: [0.112, -0.348, 0.8, 0.055, 0.053, 0.07], hole: [0.052, -0.43, 0.88, 0.023, 0.015, 0.03] },
      eye: { at: [0.32, 0, 0.525], ball: 0.246, up: 0.108, down: 0.076, out: 0.186, in: 0.176, tilt: 0.02, fold: 0.8, iris: 0.475 }, lash: 0.45, mouth: { y: -0.62, w: 0.215, cy: 0.06, upper: 0.82, lower: 0.95 }, brow: { from: 0.15, to: 0.51, y: 0.275, arch: 0.085, half: 0.024, fall: 0.012 }, hair: { high: 4, temple: 4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.335, -0.62, 0.007, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
