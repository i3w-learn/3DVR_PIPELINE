/**
 * The two heads of "Our teeth": what is each one's own (app/src/builders/muskaan*.js). The heads are told in the units of muskaan-form.js, `size` says how
 * long one unit is in metres. Pari, a girl of six, and the dentist.
 */

export const PEOPLE = {
  /** Pari, six: the child's friend; one of her upper milk teeth is out. Large eyes, round cheeks, a small chin. */
  pari: {
    size: 0.131, tint: 0.065, seed: 7,
    head: { child: 1, cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** The doctor: a round open face, young and warm; a soft short nose, the mouth close under it, large calm eyes. */
  daktar: {
    size: 0.1265, tint: 0.055, seed: 61,
    head: { skull: [0, 0.26, -0.2, 0.82, 0.81, 0.91], fore: [0, 0.31, 0.14, 0.7, 0.51, 0.585], face: [0, -0.225, 0.05, 0.715, 0.745, 0.69], narrow: 0.19, cheek: [0.375, -0.345, 0.41, 0.265, 0.275, 0.295], jaw: [0, -0.5, 0.2, 0.575, 0.445, 0.55], chin: [0, -0.8, 0.5, 0.195, 0.135, 0.185], muzzle: [0, -0.565, 0.55, 0.258, 0.19, 0.238],
      nose: { top: [0, 0, 0.635, 0.064], low: [0, -0.222, 0.775, 0.066], soft: 0.13, ball: [0, -0.262, 0.812, 0.094, 0.083, 0.088], wing: [0.096, -0.286, 0.75, 0.05, 0.047, 0.063], hole: [0.045, -0.36, 0.81, 0.018, 0.011, 0.024] },
      eye: { at: [0.33, 0, 0.53], ball: 0.25, up: 0.132, down: 0.082, out: 0.196, in: 0.186, tilt: 0.03 }, mouth: { y: -0.54, w: 0.224, cy: 0.03, upper: 1.0, lower: 1.08 }, brow: { from: 0.15, to: 0.53, y: 0.275, arch: 0.08, half: 0.026 }, hair: { high: 2, temple: 2 }, ear: { at: [0.765, -0.075, -0.12], tall: 0.25, wide: 0.148 } },
  },
  /** Moti, the little tooth: the same eyes and mouth as people have, on a crown of porcelain that stands on its two roots. */
  moti: {
    size: 0.2, tint: 0, seed: 5,
    head: { tooth: 1, cheek: [0.5, -0.38, 0.6, 0.24, 0.22, 0.22], chin: [0, -0.86, 0.5, 0.2, 0.13, 0.19], muzzle: [0, -0.52, 0.58, 0.27, 0.2, 0.2], hollow: [0.31, 0, 2.4, 0.1, 0.1, 0.1], nose: { ball: [0, -0.256, 0.6, 0.02, 0.02, 0.02] },
      eye: { at: [0.33, 0.02, 0.56], ball: 0.262, up: 0.152, down: 0.105, out: 0.2, in: 0.196, fold: 0.7 }, lash: 0.55, mouth: { y: -0.49, w: 0.2, cy: 0.028, upper: 0.8, lower: 0.9 }, brow: { y: 0.33, arch: 0.07, half: 0.026 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
