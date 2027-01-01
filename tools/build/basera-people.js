/**
 * The eight of "Many kinds of houses": what is each one's own (app/src/builders/basera*.js). The heads are told in the units of basera-form.js, `size` says how
 * long one unit is in metres. All have the same brown eyes, the same round tip of the nose and the same warm skin: one family.
 *
 * Grown-ups are not big children: their faces are longer, their eyes smaller, their noses have a bridge, their cheeks lie lower and flatter.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Guddi, five: the child's friend. Large eyes, round cheeks, a small chin. */
  guddi: {
    size: 0.1305, tint: 0.055, seed: 141,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** Rani, nine: her sister; the face a little longer and finer. */
  rani: {
    size: 0.1295, tint: 0.085, seed: 17,
    head: { skull: [0, 0.27, -0.2, 0.835, 0.82, 0.92], fore: [0, 0.32, 0.14, 0.71, 0.52, 0.59], face: [0, -0.22, 0.05, 0.715, 0.74, 0.69], narrow: 0.2, cheek: [0.375, -0.36, 0.41, 0.26, 0.275, 0.295], jaw: [0, -0.5, 0.2, 0.57, 0.455, 0.55], chin: [0, -0.815, 0.5, 0.185, 0.135, 0.185], muzzle: [0, -0.585, 0.55, 0.255, 0.195, 0.24],
      nose: { top: [0, 0, 0.64, 0.064], low: [0, -0.235, 0.795, 0.063], ball: [0, -0.27, 0.835, 0.088, 0.08, 0.09], wing: [0.094, -0.294, 0.765, 0.049, 0.047, 0.064], hole: [0.045, -0.37, 0.83, 0.021, 0.014, 0.027] },
      eye: { ball: 0.25, up: 0.134, down: 0.084, out: 0.196, in: 0.186, tilt: 0.032 }, mouth: { y: -0.578, w: 0.212, cy: 0.026 }, brow: { y: 0.278, arch: 0.08, half: 0.027 } },
  },
  /** Bablu, three and a half: a round face, a button nose. */
  bablu: {
    size: 0.1295, tint: 0.075, seed: 163,
    head: { face: [0, -0.18, 0.05, 0.77, 0.665, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** The baby, nine months: more cheek than anything else. */
  baby: {
    size: 0.107, tint: 0, seed: 37,
    head: { skull: [0, 0.31, -0.2, 0.89, 0.86, 0.97], fore: [0, 0.36, 0.16, 0.78, 0.56, 0.6], face: [0, -0.15, 0.05, 0.79, 0.62, 0.7], narrow: 0.12, cheek: [0.415, -0.325, 0.4, 0.335, 0.3, 0.335], jaw: [0, -0.375, 0.2, 0.66, 0.4, 0.56], chin: [0, -0.61, 0.5, 0.17, 0.11, 0.17], muzzle: [0, -0.46, 0.545, 0.25, 0.175, 0.24],
      nose: { top: [0, 0, 0.62, 0.066], low: [0, -0.185, 0.745, 0.06], ball: [0, -0.21, 0.79, 0.088, 0.075, 0.082], wing: [0.088, -0.232, 0.735, 0.044, 0.04, 0.058], hole: [0.043, -0.3, 0.785, 0.019, 0.012, 0.024] },
      eye: { at: [0.34, 0, 0.52], ball: 0.272, up: 0.155, down: 0.106, tilt: 0.02 }, mouth: { y: -0.452, w: 0.165, cy: 0.022, upper: 1.05, lower: 0.95, teeth: 0.3 }, brow: { y: 0.315, arch: 0.05, half: 0.024, from: 0.17, to: 0.5 }, hair: { high: 4 }, ear: { at: [0.83, -0.06, -0.12], tall: 0.255, wide: 0.16 } },
  },
  /** Nanuk, the hunter in the snow: a broad warm face with high round cheeks. */
  nanuk: {
    size: 0.128, tint: 0.07, seed: 91,
    head: { skull: [0, 0.25, -0.2, 0.83, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.71, 0.5, 0.58], face: [0, -0.25, 0.05, 0.745, 0.78, 0.69], narrow: 0.12, square: 2.4, bone: [0.44, -0.2, 0.37, 0.25, 0.18, 0.26], cheek: [0.40, -0.37, 0.40, 0.265, 0.28, 0.285], jaw: [0, -0.57, 0.19, 0.6, 0.46, 0.55], chin: [0, -0.90, 0.5, 0.215, 0.14, 0.19], muzzle: [0, -0.655, 0.56, 0.26, 0.2, 0.235],
      nose: { top: [0, 0.02, 0.655, 0.064], low: [0, -0.27, 0.835, 0.064], soft: 0.13, ball: [0, -0.305, 0.865, 0.098, 0.086, 0.095], wing: [0.112, -0.33, 0.785, 0.055, 0.052, 0.07], hole: [0.053, -0.41, 0.86, 0.023, 0.015, 0.03] },
      eye: { at: [0.33, 0, 0.535], ball: 0.228, up: 0.094, down: 0.064, out: 0.188, in: 0.172, tilt: 0.04 }, lash: 0.42, mouth: { y: -0.665, w: 0.23, cy: 0.034, upper: 0.9, lower: 1 }, brow: { from: 0.14, to: 0.54, y: 0.24, arch: 0.07, half: 0.036, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.27, wide: 0.16 } },
  },
  /** Their amma: a long soft oval, large calm eyes, a warm full mouth. */
  amma: {
    size: 0.1235, tint: 0.065, seed: 47,
    head: { skull: [0, 0.25, -0.21, 0.8, 0.8, 0.9], fore: [0, 0.29, 0.14, 0.675, 0.5, 0.575], face: [0, -0.27, 0.05, 0.675, 0.8, 0.68], narrow: 0.22, square: 2.2, bone: [0.4, -0.2, 0.36, 0.22, 0.17, 0.24], cheek: [0.355, -0.37, 0.395, 0.22, 0.27, 0.27], jaw: [0, -0.585, 0.19, 0.52, 0.45, 0.54], chin: [0, -0.92, 0.5, 0.195, 0.135, 0.18], muzzle: [0, -0.665, 0.555, 0.245, 0.2, 0.235],
      nose: { top: [0, 0.01, 0.66, 0.06], low: [0, -0.275, 0.845, 0.058], soft: 0.12, ball: [0, -0.312, 0.875, 0.083, 0.078, 0.09], wing: [0.094, -0.336, 0.79, 0.048, 0.049, 0.066], hole: [0.045, -0.412, 0.865, 0.021, 0.014, 0.028] },
      eye: { at: [0.318, 0, 0.53], ball: 0.228, up: 0.104, down: 0.068, out: 0.185, in: 0.17, tilt: 0.034 }, mouth: { y: -0.668, w: 0.222, cy: 0.032, upper: 1.12, lower: 1.18 }, brow: { from: 0.145, to: 0.535, y: 0.245, arch: 0.088, half: 0.024, fall: 0.02 }, hair: { high: 2, temple: 2 }, ear: { at: [0.735, -0.1, -0.12], tall: 0.25, wide: 0.145 } },
  },
  /** Their kaka: a broad jaw, a strong nose, thick brows. */
  kaka: {
    size: 0.1285, tint: 0.145, seed: 57,
    head: { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.29, 0.05, 0.705, 0.82, 0.685], narrow: 0.17, square: 2.55, ridge: [0.19, 0.69, 0.065], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.365, -0.37, 0.39, 0.225, 0.27, 0.265], jaw: [0, -0.62, 0.19, 0.575, 0.46, 0.55], corner: [0.4, -0.64, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.96, 0.5, 0.24, 0.145, 0.19], muzzle: [0, -0.69, 0.565, 0.265, 0.21, 0.235],
      nose: { top: [0, 0.03, 0.69, 0.066], low: [0, -0.29, 0.895, 0.066], soft: 0.13, ball: [0, -0.328, 0.92, 0.1, 0.09, 0.1], wing: [0.112, -0.352, 0.825, 0.056, 0.055, 0.074], hole: [0.053, -0.438, 0.91, 0.024, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.54], ball: 0.222, up: 0.09, down: 0.062, out: 0.178, in: 0.168, tilt: 0.022, fold: 0.8 }, lash: 0.42, mouth: { y: -0.7, w: 0.225, cy: 0.028, upper: 0.85, lower: 1 }, brow: { from: 0.13, to: 0.545, y: 0.228, arch: 0.062, half: 0.043, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.285, wide: 0.168 } },
  },
  /** Grandmother: small, round and soft; a face that has laughed a great deal. */
  dadi: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.26, 0.05, 0.7, 0.78, 0.68], narrow: 0.13, bone: [0.4, -0.2, 0.37, 0.21, 0.15, 0.23], cheek: [0.385, -0.44, 0.375, 0.255, 0.27, 0.285], jaw: [0, -0.59, 0.18, 0.58, 0.425, 0.54], corner: [0.36, -0.7, 0.24, 0.19, 0.17, 0.22], chin: [0, -0.905, 0.5, 0.185, 0.125, 0.18], muzzle: [0, -0.655, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.285, 0.86, 0.066], soft: 0.13, ball: [0, -0.325, 0.89, 0.1, 0.09, 0.095], wing: [0.112, -0.348, 0.8, 0.055, 0.053, 0.07], hole: [0.052, -0.43, 0.88, 0.023, 0.015, 0.03] },
      eye: { at: [0.32, 0, 0.525], ball: 0.222, up: 0.088, down: 0.062, out: 0.178, in: 0.168, tilt: 0.008, fold: 0.7 }, lash: 0.45, mouth: { y: -0.655, w: 0.22, cy: 0.036, upper: 0.78, lower: 0.85 }, brow: { from: 0.15, to: 0.51, y: 0.245, arch: 0.07, half: 0.021, fall: 0.03 }, hair: { high: 4, temple: 4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.335, -0.655, 0.012, 0.11)] },
  },
  /** Grandfather: a long kind face, a big nose, hollow temples, cheeks like two apples when he laughs. */
  dada: {
    size: 0.126, tint: 0.105, seed: 77,
    head: { skull: [0, 0.25, -0.2, 0.805, 0.79, 0.91], fore: [0, 0.29, 0.15, 0.68, 0.5, 0.58], face: [0, -0.29, 0.05, 0.685, 0.82, 0.68], narrow: 0.17, square: 2.35, ridge: [0.19, 0.68, 0.058], bone: [0.415, -0.19, 0.37, 0.22, 0.16, 0.24], cheek: [0.37, -0.415, 0.38, 0.225, 0.26, 0.265], jaw: [0, -0.625, 0.18, 0.55, 0.45, 0.545], corner: [0.35, -0.72, 0.2, 0.18, 0.17, 0.22], chin: [0, -0.98, 0.5, 0.195, 0.135, 0.185], muzzle: [0, -0.7, 0.555, 0.255, 0.21, 0.23],
      nose: { top: [0, 0.02, 0.685, 0.066], low: [0, -0.31, 0.92, 0.07], soft: 0.13, ball: [0, -0.355, 0.945, 0.108, 0.097, 0.1], wing: [0.12, -0.38, 0.835, 0.059, 0.058, 0.076], hole: [0.056, -0.47, 0.93, 0.025, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.53], ball: 0.218, up: 0.084, down: 0.06, out: 0.175, in: 0.166, tilt: 0.004, fold: 0.7 }, lash: 0.4, mouth: { y: -0.715, w: 0.222, cy: 0.034, upper: 0.75, lower: 0.85 }, brow: { from: 0.14, to: 0.54, y: 0.235, arch: 0.055, half: 0.04, fall: 0.03 }, hair: { high: -3, temple: 10 }, ear: { at: [0.755, -0.15, -0.12], tall: 0.305, wide: 0.17 },
      folds: [smileFold(0.345, -0.715, 0.013, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
