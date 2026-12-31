/**
 * The five children of "Skip counting": what is each one's own (app/src/builders/osara*.js). The heads are told in the units of osara-form.js, `size` says how
 * long one unit is in metres; `scale`: the whole child is made so much smaller at the end (Aman's kurta was cut for a taller boy).
 *
 * All have warm brown skin, brown eyes, round cheeks, a small chin; and each a face of their own.
 */
export const PEOPLE = {
  /** Minu, five: she lays the table. A round face, wide cheeks, large eyes a little apart. */
  minu: {
    size: 0.131, tint: 0.085, seed: 107,
    head: { face: [0, -0.195, 0.05, 0.762, 0.685, 0.7], cheek: [0.402, -0.362, 0.412, 0.308, 0.298, 0.325], jaw: [0, -0.455, 0.2, 0.605, 0.44, 0.56], chin: [0, -0.722, 0.5, 0.18, 0.13, 0.19],
      nose: { ball: [0, -0.252, 0.822, 0.088, 0.078, 0.088] }, eye: { at: [0.335, 0, 0.53], ball: 0.27, up: 0.146, down: 0.098, out: 0.206, tilt: 0.03, iris: 0.55 }, mouth: { w: 0.208, cy: 0.04 }, brow: { y: 0.292, arch: 0.078, half: 0.025 } },
  },
  /** Bholu, four: her brother. The roundest of the three, a button nose, his brows a little high. */
  bholu: {
    size: 0.13, tint: 0.055, seed: 127,
    head: { face: [0, -0.18, 0.05, 0.775, 0.665, 0.7], cheek: [0.405, -0.35, 0.41, 0.318, 0.305, 0.33], jaw: [0, -0.43, 0.2, 0.63, 0.43, 0.56], chin: [0, -0.68, 0.5, 0.205, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.238, 0.815, 0.1, 0.085, 0.092], wing: [0.099, -0.266, 0.745, 0.051, 0.046, 0.064], hole: [0.048, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.266, up: 0.146, down: 0.1, iris: 0.55 }, lash: 0.7, mouth: { y: -0.512, w: 0.205, cy: 0.04 }, brow: { y: 0.305, arch: 0.055, half: 0.034 }, ear: { at: [0.82, -0.06, -0.1], tall: 0.285, wide: 0.175 } },
  },
  /** Aman, five and a half: the friend from next door. A longer face, deeper brown, strong brows, a broad nose, narrow laughing eyes, short curls. */
  aman: {
    size: 0.149, scale: 0.86, tint: 0.175, seed: 157,
    head: { skull: [0, 0.27, -0.2, 0.835, 0.82, 0.92], fore: [0, 0.32, 0.14, 0.71, 0.52, 0.59], face: [0, -0.21, 0.05, 0.73, 0.725, 0.695], narrow: 0.17, cheek: [0.392, -0.345, 0.42, 0.272, 0.262, 0.315], jaw: [0, -0.485, 0.2, 0.585, 0.455, 0.555], chin: [0, -0.815, 0.51, 0.225, 0.145, 0.19], muzzle: [0, -0.572, 0.55, 0.258, 0.195, 0.245],
      nose: { top: [0, 0, 0.64, 0.064], low: [0, -0.232, 0.79, 0.064], ball: [0, -0.268, 0.838, 0.108, 0.086, 0.094], wing: [0.118, -0.292, 0.762, 0.058, 0.051, 0.068], hole: [0.055, -0.369, 0.830, 0.023, 0.014, 0.028] },
      eye: { ball: 0.254, up: 0.124, down: 0.084, out: 0.206, in: 0.186, tilt: 0.050, iris: 0.55 }, lash: 0.6, mouth: { y: -0.570, w: 0.236, cy: 0.05 }, brow: { y: 0.268, arch: 0.042, half: 0.044 }, ear: { at: [0.81, -0.05, -0.1], tall: 0.30, wide: 0.19 } },
  },
  /** Tara, five and a half: a slim face, deep brown, two plaits. She wears a frock cut like Minu's. */
  tara: {
    size: 0.129, tint: 0.21, seed: 163, scale: 1.035, cut: 'minu',
    head: { face: [0, -0.19, 0.05, 0.728, 0.70, 0.7], cheek: [0.375, -0.37, 0.405, 0.285, 0.285, 0.315], jaw: [0, -0.475, 0.2, 0.560, 0.45, 0.55], chin: [0, -0.752, 0.5, 0.160, 0.13, 0.185],
      nose: { ball: [0, -0.262, 0.825, 0.092, 0.076, 0.086] }, eye: { at: [0.325, 0, 0.53], ball: 0.268, up: 0.150, down: 0.092, out: 0.212, tilt: 0.045, iris: 0.55 }, mouth: { w: 0.222, cy: 0.045 }, brow: { y: 0.300, arch: 0.088, half: 0.024 } },
  },
  /** Kabir, five: lighter brown, a round chin, spectacles, his hair parted at the side. He wears a shirt cut like Bholu's. */
  kabir: {
    size: 0.128, tint: 0.0, seed: 191, scale: 1.09, cut: 'bholu',
    head: { face: [0, -0.19, 0.05, 0.745, 0.690, 0.7], cheek: [0.385, -0.36, 0.405, 0.295, 0.290, 0.320], jaw: [0, -0.450, 0.2, 0.600, 0.44, 0.56], chin: [0, -0.715, 0.5, 0.195, 0.128, 0.187], muzzle: [0, -0.53, 0.545, 0.255, 0.19, 0.245],
      nose: { low: [0, -0.22, 0.77, 0.058], ball: [0, -0.250, 0.822, 0.092, 0.080, 0.090] }, eye: { ball: 0.262, up: 0.140, down: 0.096, iris: 0.55 }, lash: 0.6, mouth: { y: -0.530, w: 0.218, cy: 0.045 }, brow: { y: 0.300, arch: 0.050, half: 0.036 }, ear: { at: [0.81, -0.055, -0.1], tall: 0.29, wide: 0.18 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
