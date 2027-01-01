/**
 * The three people of "Pets and how we care for them": what is each one's own (app/src/builders/dulaar*.js). The heads are told in the units of dulaar-form.js,
 * `size` says how long one unit is in metres. Brother and sister have the same brown eyes and the same warm skin.
 *
 * The doctor is not a big child: her face is longer, her eyes smaller, her nose has a bridge, her cheeks lie lower and flatter.
 */
export const PEOPLE = {
  /** The brother, six: round cheeks, a button nose, a tuft that never lies down. */
  bhai: {
    size: 0.1325, tint: 0.055, seed: 21,
    head: { face: [0, -0.195, 0.05, 0.755, 0.69, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.71, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** The sister, four: large eyes, round cheeks, a small chin, two plaits. */
  behen: {
    size: 0.1255, tint: 0.045, seed: 9,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** The animal doctor: a long soft oval, large calm eyes, a warm full mouth. */
  daktar: {
    size: 0.1235, tint: 0.065, seed: 43,
    head: { skull: [0, 0.25, -0.21, 0.8, 0.8, 0.9], fore: [0, 0.29, 0.14, 0.675, 0.5, 0.575], face: [0, -0.27, 0.05, 0.675, 0.8, 0.68], narrow: 0.22, square: 2.2, bone: [0.4, -0.2, 0.36, 0.22, 0.17, 0.24], cheek: [0.355, -0.37, 0.395, 0.22, 0.27, 0.27], jaw: [0, -0.585, 0.19, 0.52, 0.45, 0.54], chin: [0, -0.92, 0.5, 0.195, 0.135, 0.18], muzzle: [0, -0.665, 0.555, 0.245, 0.2, 0.235],
      nose: { top: [0, 0.01, 0.66, 0.06], low: [0, -0.275, 0.845, 0.058], soft: 0.12, ball: [0, -0.312, 0.875, 0.083, 0.078, 0.09], wing: [0.094, -0.336, 0.79, 0.048, 0.049, 0.066], hole: [0.045, -0.412, 0.865, 0.021, 0.014, 0.028] },
      eye: { at: [0.318, 0, 0.53], ball: 0.228, up: 0.104, down: 0.068, out: 0.185, in: 0.17, tilt: 0.034 }, mouth: { y: -0.668, w: 0.228, cy: 0.032, upper: 1.12, lower: 1.18 }, brow: { from: 0.145, to: 0.535, y: 0.245, arch: 0.088, half: 0.024, fall: 0.02 }, hair: { high: 2, temple: 2 }, ear: { at: [0.735, -0.1, -0.12], tall: 0.25, wide: 0.145 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
