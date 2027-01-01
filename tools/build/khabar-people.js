/**
 * The three heads of "How we send news and talk": what is each one's own (app/src/builders/khabar*.js). The heads are told in the units of khabar-form.js, `size` says how
 * long one unit is in metres. Mithi, six, has lost her first tooth; Nani is her grandmother in the hills; the postman carries the letter between them.
 */
/** Where a fold of age runs: from beside the nose down past the corner of the mouth. */
const smileFold = (x, y, r = 0.02, k = 0.1) => ({ a: [0.165, y + 0.2, 0.86], b: [x, y - 0.02, 0.8], r, k });

export const PEOPLE = {
  /** Mithi, six: large bright eyes, round cheeks; one of her two upper front teeth is gone (`gone`). */
  mithi: {
    size: 0.131, tint: 0.055, seed: 37,
    head: { skull: [0, 0.27, -0.2, 0.835, 0.82, 0.92], fore: [0, 0.32, 0.14, 0.71, 0.52, 0.59], face: [0, -0.2, 0.05, 0.735, 0.715, 0.695], narrow: 0.2, cheek: [0.388, -0.365, 0.412, 0.28, 0.286, 0.308], jaw: [0, -0.5, 0.2, 0.57, 0.455, 0.55], chin: [0, -0.815, 0.5, 0.185, 0.135, 0.185], muzzle: [0, -0.585, 0.55, 0.255, 0.195, 0.24],
      nose: { top: [0, 0, 0.64, 0.064], low: [0, -0.235, 0.795, 0.063], ball: [0, -0.27, 0.835, 0.088, 0.08, 0.09], wing: [0.094, -0.294, 0.765, 0.049, 0.047, 0.064], hole: [0.045, -0.37, 0.83, 0.021, 0.014, 0.027] },
      eye: { ball: 0.264, up: 0.148, down: 0.092, out: 0.202, in: 0.19, tilt: 0.026 }, mouth: { y: -0.57, w: 0.216, cy: 0.026, gone: 1 }, brow: { y: 0.278, arch: 0.08, half: 0.027 } },
  },
  /** Nani: a soft round old face, apple cheeks, white hair, a bindi. */
  nani: {
    size: 0.121, tint: 0.045, seed: 67,
    head: { skull: [0, 0.24, -0.21, 0.8, 0.775, 0.89], fore: [0, 0.28, 0.14, 0.68, 0.49, 0.57], face: [0, -0.26, 0.05, 0.7, 0.78, 0.68], narrow: 0.13, bone: [0.4, -0.2, 0.37, 0.21, 0.15, 0.23], cheek: [0.385, -0.44, 0.375, 0.255, 0.27, 0.285], jaw: [0, -0.59, 0.18, 0.58, 0.425, 0.54], corner: [0.36, -0.7, 0.24, 0.19, 0.17, 0.22], chin: [0, -0.905, 0.5, 0.185, 0.125, 0.18], muzzle: [0, -0.655, 0.55, 0.245, 0.195, 0.23],
      nose: { top: [0, 0, 0.655, 0.063], low: [0, -0.285, 0.86, 0.066], soft: 0.13, ball: [0, -0.325, 0.89, 0.1, 0.09, 0.095], wing: [0.112, -0.348, 0.8, 0.055, 0.053, 0.07], hole: [0.052, -0.43, 0.88, 0.023, 0.015, 0.03] },
      eye: { at: [0.32, 0, 0.525], ball: 0.222, up: 0.088, down: 0.062, out: 0.178, in: 0.168, tilt: 0.008, fold: 0.7 }, lash: 0.45, mouth: { y: -0.655, w: 0.22, cy: 0.036, upper: 0.78, lower: 0.85, full: 1 }, brow: { from: 0.15, to: 0.51, y: 0.245, arch: 0.07, half: 0.021, fall: 0.03 }, hair: { high: 4, temple: 4 }, ear: { at: [0.745, -0.13, -0.12], tall: 0.28, wide: 0.15 },
      folds: [smileFold(0.335, -0.655, 0.012, 0.11)] },
  },
  /** The postman: a broad jaw, a strong nose, a cap. */
  dakiya: {
    size: 0.1285, tint: 0.145, seed: 57,
    head: { skull: [0, 0.25, -0.2, 0.825, 0.8, 0.92], fore: [0, 0.29, 0.15, 0.7, 0.5, 0.58], face: [0, -0.29, 0.05, 0.705, 0.82, 0.685], narrow: 0.17, square: 2.55, ridge: [0.19, 0.69, 0.065], bone: [0.42, -0.19, 0.36, 0.23, 0.17, 0.25], cheek: [0.365, -0.37, 0.39, 0.225, 0.27, 0.265], jaw: [0, -0.62, 0.19, 0.575, 0.46, 0.55], corner: [0.4, -0.64, 0.1, 0.2, 0.22, 0.25], chin: [0, -0.96, 0.5, 0.24, 0.145, 0.19], muzzle: [0, -0.69, 0.565, 0.265, 0.21, 0.235],
      nose: { top: [0, 0.03, 0.69, 0.066], low: [0, -0.29, 0.895, 0.066], soft: 0.13, ball: [0, -0.328, 0.92, 0.1, 0.09, 0.1], wing: [0.112, -0.352, 0.825, 0.056, 0.055, 0.074], hole: [0.053, -0.438, 0.91, 0.024, 0.016, 0.032] },
      eye: { at: [0.322, 0, 0.54], ball: 0.222, up: 0.09, down: 0.062, out: 0.178, in: 0.168, tilt: 0.022, fold: 0.8 }, lash: 0.42, mouth: { y: -0.7, w: 0.225, cy: 0.028, upper: 0.85, lower: 1 }, brow: { from: 0.13, to: 0.545, y: 0.228, arch: 0.062, half: 0.043, fall: 0.012 }, hair: { high: 3, temple: 7 }, ear: { at: [0.76, -0.12, -0.12], tall: 0.285, wide: 0.168 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
