/**
 * The two children of "This and that": what is each one's own (app/src/builders/kinara*.js). The heads are told in the units of kinara-form.js, `size` says how
 * long one unit is in metres; `scale`: the whole child is made so much larger or smaller at the end; `cut`: whose body and clothes (kinara-body.js).
 */
export const PEOPLE = {
  /** Mahi, six: the big sister. A slim lively face, warm brown, two plaits with ribbons, a frock and leggings to below the knee. */
  mahi: {
    size: 0.129, tint: 0.095, seed: 163, scale: 1.05, cut: 'minu',
    head: { face: [0, -0.19, 0.05, 0.740, 0.692, 0.7], cheek: [0.390, -0.362, 0.410, 0.300, 0.292, 0.322], jaw: [0, -0.462, 0.2, 0.580, 0.445, 0.555], chin: [0, -0.738, 0.5, 0.168, 0.13, 0.187],
      nose: { ball: [0, -0.256, 0.822, 0.089, 0.076, 0.086] }, eye: { at: [0.330, 0, 0.53], ball: 0.27, up: 0.150, down: 0.095, out: 0.210, tilt: 0.038, iris: 0.55 }, mouth: { w: 0.222, cy: 0.045 }, brow: { y: 0.300, arch: 0.086, half: 0.025 } },
  },
  /** Bittu, three and a half: her brother. The roundest cheeks, a button nose, his brows a little high. */
  bittu: {
    size: 0.130, tint: 0.060, seed: 127, scale: 0.955, cut: 'bholu',
    head: { face: [0, -0.18, 0.05, 0.775, 0.665, 0.7], cheek: [0.405, -0.35, 0.41, 0.322, 0.308, 0.333], jaw: [0, -0.43, 0.2, 0.63, 0.43, 0.56], chin: [0, -0.68, 0.5, 0.205, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.21, 0.765, 0.062], ball: [0, -0.238, 0.815, 0.1, 0.085, 0.092], wing: [0.099, -0.266, 0.745, 0.051, 0.046, 0.064], hole: [0.048, -0.342, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.148, down: 0.1, iris: 0.55 }, lash: 0.7, mouth: { y: -0.512, w: 0.208, cy: 0.04 }, brow: { y: 0.310, arch: 0.058, half: 0.034 }, ear: { at: [0.82, -0.06, -0.1], tall: 0.285, wide: 0.175 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
