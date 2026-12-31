/**
 * The nine heads of "Places around us": what is each one's own (app/src/builders/nukkad*.js). The heads are told in the units of nukkad-form.js, `size` says how
 * long one unit is in metres. Chinni, her mother and her grandfather are one family; the doctor, the officer, a townsman and the boy live in the same town.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Chinni, five: the child's friend. Large eyes, round cheeks, a small chin. */
  chinni: {
    size: 0.131, tint: 0.065, seed: 7,
    head: { cheek: [0.395, -0.37, 0.415, 0.295, 0.295, 0.32], chin: [0, -0.735, 0.5, 0.19, 0.13, 0.19], eye: { ball: 0.27, up: 0.152, down: 0.098, out: 0.205 }, mouth: { w: 0.205, cy: 0.026 } },
  },
  /** Bunty, three and a half: a round face, a button nose. */
  bunty: {
    size: 0.13, tint: 0.035, seed: 27,
    head: { face: [0, -0.18, 0.05, 0.77, 0.665, 0.7], cheek: [0.4, -0.35, 0.41, 0.31, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.625, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.2, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.24, 0.81, 0.096, 0.083, 0.09], wing: [0.097, -0.266, 0.745, 0.05, 0.046, 0.064], hole: [0.047, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.205, cy: 0.026 }, brow: { y: 0.3, arch: 0.06, half: 0.034 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.275, wide: 0.17 } },
  },
  /** Her mother: a long soft oval, large calm eyes, a warm full mouth. */
  maa: {
    size: 0.1235, tint: 0.065, seed: 47,
    head: { skull: [0, 0.25, -0.21, 0.8, 0.8, 0.9], fore: [0, 0.29, 0.14, 0.675, 0.5, 0.575], face: [0, -0.27, 0.05, 0.675, 0.8, 0.68], narrow: 0.22, square: 2.2, bone: [0.4, -0.2, 0.36, 0.22, 0.17, 0.24], cheek: [0.355, -0.37, 0.395, 0.22, 0.27, 0.27], jaw: [0, -0.585, 0.19, 0.52, 0.45, 0.54], chin: [0, -0.92, 0.5, 0.195, 0.135, 0.18], muzzle: [0, -0.665, 0.555, 0.245, 0.2, 0.235],
      nose: { top: [0, 0.01, 0.66, 0.06], low: [0, -0.275, 0.845, 0.058], soft: 0.12, ball: [0, -0.312, 0.875, 0.083, 0.078, 0.09], wing: [0.094, -0.336, 0.79, 0.048, 0.049, 0.066], hole: [0.045, -0.412, 0.865, 0.021, 0.014, 0.028] },
      eye: { at: [0.318, 0, 0.53], ball: 0.228, up: 0.104, down: 0.068, out: 0.185, in: 0.17, tilt: 0.034 }, mouth: { y: -0.668, w: 0.222, cy: 0.032, upper: 1.12, lower: 1.18 }, brow: { from: 0.145, to: 0.535, y: 0.245, arch: 0.088, half: 0.024, fall: 0.02 }, hair: { high: 2, temple: 2 }, ear: { at: [0.735, -0.1, -0.12], tall: 0.25, wide: 0.145 } },
  },
  /** A man of the town (he brings the post, he sits in the bank): a broad jaw, a strong nose, thick brows. */
  babu: {
    size: 0.1285, tint: 0.145, seed: 57,
    head: { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.29, 0.05, 0.705, 0.82, 0.685], narrow: 0.17, square: 2.55, ridge: [0.19, 0.69, 0.065], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.365, -0.37, 0.39, 0.225, 0.27, 0.265], jaw: [0, -0.62, 0.19, 0.575, 0.46, 0.55], corner: [0.4, -0.64, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.96, 0.5, 0.24, 0.145, 0.19], muzzle: [0, -0.69, 0.565, 0.265, 0.21, 0.235],
      nose: { top: [0, 0.03, 0.69, 0.066], low: [0, -0.29, 0.895, 0.066], soft: 0.13, ball: [0, -0.328, 0.92, 0.1, 0.09, 0.1], wing: [0.112, -0.352, 0.825, 0.056, 0.055, 0.074], hole: [0.053, -0.438, 0.91, 0.024, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.54], ball: 0.222, up: 0.09, down: 0.062, out: 0.178, in: 0.168, tilt: 0.022, fold: 0.8 }, lash: 0.42, mouth: { y: -0.7, w: 0.225, cy: 0.028, upper: 0.85, lower: 1 }, brow: { from: 0.13, to: 0.545, y: 0.228, arch: 0.062, half: 0.043, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.285, wide: 0.168 } },
  },
  /** The officer: broad, dark, with a moustache. */
  sipahi: {
    size: 0.1285, tint: 0.175, seed: 61,
    head: { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.28, 0.05, 0.74, 0.8, 0.69], narrow: 0.17, square: 2.55, ridge: [0.19, 0.69, 0.065], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.365, -0.37, 0.39, 0.225, 0.27, 0.265], jaw: [0, -0.61, 0.19, 0.62, 0.46, 0.56], corner: [0.4, -0.64, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.96, 0.5, 0.24, 0.145, 0.19], muzzle: [0, -0.69, 0.565, 0.265, 0.21, 0.235],
      nose: { top: [0, 0.03, 0.69, 0.066], low: [0, -0.29, 0.895, 0.066], soft: 0.13, ball: [0, -0.328, 0.92, 0.1, 0.09, 0.1], wing: [0.112, -0.352, 0.825, 0.056, 0.055, 0.074], hole: [0.053, -0.438, 0.91, 0.024, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.54], ball: 0.222, up: 0.09, down: 0.062, out: 0.178, in: 0.168, tilt: 0.022, fold: 0.8 }, lash: 0.42, mouth: { y: -0.7, w: 0.225, cy: 0.028, upper: 0.85, lower: 1 }, brow: { from: 0.13, to: 0.545, y: 0.228, arch: 0.062, half: 0.05, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.285, wide: 0.168 } },
  },
  /** The doctor: a round open face. */
  daktar: {
    size: 0.1235, tint: 0.12, seed: 53,
    head: { skull: [0, 0.25, -0.21, 0.8, 0.8, 0.9], fore: [0, 0.29, 0.14, 0.675, 0.5, 0.575], face: [0, -0.27, 0.05, 0.695, 0.77, 0.68], narrow: 0.22, square: 2.2, bone: [0.4, -0.2, 0.36, 0.22, 0.17, 0.24], cheek: [0.355, -0.37, 0.395, 0.22, 0.27, 0.27], jaw: [0, -0.585, 0.19, 0.52, 0.45, 0.54], chin: [0, -0.92, 0.5, 0.195, 0.135, 0.18], muzzle: [0, -0.665, 0.555, 0.245, 0.2, 0.235],
      nose: { top: [0, 0.01, 0.66, 0.06], low: [0, -0.275, 0.845, 0.058], soft: 0.12, ball: [0, -0.302, 0.865, 0.09, 0.08, 0.09], wing: [0.094, -0.336, 0.79, 0.048, 0.049, 0.066], hole: [0.045, -0.412, 0.865, 0.021, 0.014, 0.028] },
      eye: { at: [0.318, 0, 0.53], ball: 0.228, up: 0.104, down: 0.068, out: 0.185, in: 0.17, tilt: 0.034 }, mouth: { y: -0.668, w: 0.236, cy: 0.032, upper: 1.12, lower: 1.18 }, brow: { from: 0.145, to: 0.535, y: 0.245, arch: 0.088, half: 0.03, fall: 0.02 }, hair: { high: 2, temple: 2 }, ear: { at: [0.735, -0.1, -0.12], tall: 0.25, wide: 0.145 } },
  },
  /** Guddi, seven, goes to school: a longer, finer face. */
  guddi: {
    size: 0.1295, tint: 0.085, seed: 17,
    head: { skull: [0, 0.27, -0.2, 0.835, 0.82, 0.92], fore: [0, 0.32, 0.14, 0.71, 0.52, 0.59], face: [0, -0.22, 0.05, 0.715, 0.74, 0.69], narrow: 0.2, cheek: [0.375, -0.36, 0.41, 0.26, 0.275, 0.295], jaw: [0, -0.5, 0.2, 0.57, 0.455, 0.55], chin: [0, -0.815, 0.5, 0.185, 0.135, 0.185], muzzle: [0, -0.585, 0.55, 0.255, 0.195, 0.24],
      nose: { top: [0, 0, 0.64, 0.064], low: [0, -0.235, 0.795, 0.063], ball: [0, -0.27, 0.835, 0.088, 0.08, 0.09], wing: [0.094, -0.294, 0.765, 0.049, 0.047, 0.064], hole: [0.045, -0.37, 0.83, 0.021, 0.014, 0.027] },
      eye: { ball: 0.25, up: 0.134, down: 0.084, out: 0.196, in: 0.186, tilt: 0.032 }, mouth: { y: -0.578, w: 0.212, cy: 0.026 }, brow: { y: 0.278, arch: 0.08, half: 0.027 } },
  },
  /** Monu, six, goes to school with her: large eyes under short hair. */
  monu: {
    size: 0.126, tint: 0.095, seed: 23,
    head: { skull: [0, 0.29, -0.19, 0.895, 0.86, 0.96], fore: [0, 0.35, 0.15, 0.78, 0.56, 0.61], face: [0, -0.17, 0.05, 0.785, 0.665, 0.7], narrow: 0.13, square: 2.15, cheek: [0.4, -0.355, 0.39, 0.305, 0.28, 0.305], jaw: [0, -0.41, 0.2, 0.595, 0.415, 0.53], chin: [0, -0.655, 0.525, 0.18, 0.12, 0.185], muzzle: [0, -0.5, 0.57, 0.255, 0.185, 0.245],
      nose: { top: [0, 0, 0.62, 0.064], low: [0, -0.2, 0.745, 0.058], ball: [0, -0.232, 0.79, 0.088, 0.076, 0.084], wing: [0.088, -0.254, 0.735, 0.044, 0.041, 0.058], hole: [0.043, -0.322, 0.79, 0.018, 0.0115, 0.024] },
      eye: { at: [0.352, -0.012, 0.52], ball: 0.292, up: 0.178, down: 0.122, out: 0.214, in: 0.206, tilt: 0.014 }, lash: 0.42, mouth: { y: -0.492, w: 0.198, cy: 0.036, upper: 0.95, lower: 0.95 }, brow: { from: 0.175, to: 0.535, y: 0.352, arch: 0.066, half: 0.029, fall: 0.006 }, hair: { high: 2 }, ear: { at: [0.835, -0.07, -0.1], tall: 0.268, wide: 0.165 } },
  },
  /** Grandfather: a long kind face, a big nose, hollow temples, cheeks like two apples when he laughs. */
  nana: {
    size: 0.126, tint: 0.105, seed: 77,
    head: { skull: [0, 0.25, -0.2, 0.805, 0.79, 0.91], fore: [0, 0.29, 0.15, 0.68, 0.5, 0.58], face: [0, -0.29, 0.05, 0.685, 0.82, 0.68], narrow: 0.17, square: 2.35, ridge: [0.19, 0.68, 0.058], bone: [0.415, -0.19, 0.37, 0.22, 0.16, 0.24], cheek: [0.37, -0.415, 0.38, 0.225, 0.26, 0.265], jaw: [0, -0.625, 0.18, 0.55, 0.45, 0.545], corner: [0.35, -0.72, 0.2, 0.18, 0.17, 0.22], chin: [0, -0.98, 0.5, 0.195, 0.135, 0.185], muzzle: [0, -0.7, 0.555, 0.255, 0.21, 0.23],
      nose: { top: [0, 0.02, 0.685, 0.066], low: [0, -0.31, 0.92, 0.07], soft: 0.13, ball: [0, -0.355, 0.945, 0.108, 0.097, 0.1], wing: [0.12, -0.38, 0.835, 0.059, 0.058, 0.076], hole: [0.056, -0.47, 0.93, 0.025, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.53], ball: 0.218, up: 0.084, down: 0.06, out: 0.175, in: 0.166, tilt: 0.004, fold: 0.7 }, lash: 0.4, mouth: { y: -0.715, w: 0.222, cy: 0.034, upper: 0.75, lower: 0.85 }, brow: { from: 0.14, to: 0.54, y: 0.235, arch: 0.055, half: 0.04, fall: 0.03 }, hair: { high: -3, temple: 10 }, ear: { at: [0.755, -0.15, -0.12], tall: 0.305, wide: 0.17 },
      folds: [smileFold(0.345, -0.715, 0.013, 0.11)] },
  },
};
export const NAMES = Object.keys(PEOPLE);
