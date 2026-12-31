/**
 * The two children of "First, second, third: the race": what is each one's own (app/src/builders/hod*.js). The heads are told in the units of hod-form.js,
 * `size` says how long one unit is in metres. They are friends from one village.
 * How they are made was worked out for "My family" (kutumb-*.js).
 */
export const PEOPLE = {
  /** Gauri, five and a half, who starts the race: a round open face, large eyes, two plaits. */
  gauri: {
    size: 0.1305, tint: 0.09, seed: 83,
    head: { face: [0, -0.2, 0.05, 0.765, 0.69, 0.7], cheek: [0.40, -0.355, 0.42, 0.305, 0.295, 0.325], jaw: [0, -0.455, 0.2, 0.605, 0.44, 0.56], chin: [0, -0.752, 0.505, 0.18, 0.13, 0.19], eye: { ball: 0.268, up: 0.152, down: 0.1, out: 0.206, tilt: 0.022 }, mouth: { w: 0.222, cy: 0.032 }, brow: { y: 0.305, arch: 0.074 } },
  },
  /** Veeru, four, who waits at the finish with the ribbons: a button nose, hair that never lies down. */
  veeru: {
    size: 0.1295, tint: 0.13, seed: 39,
    head: { face: [0, -0.19, 0.05, 0.755, 0.685, 0.7], cheek: [0.395, -0.355, 0.41, 0.30, 0.30, 0.32], jaw: [0, -0.43, 0.2, 0.63, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.205, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.205, 0.765, 0.063], ball: [0, -0.236, 0.812, 0.1, 0.085, 0.09], wing: [0.1, -0.262, 0.745, 0.051, 0.046, 0.064], hole: [0.048, -0.338, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.265, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.52, w: 0.225, cy: 0.032 }, brow: { y: 0.308, arch: 0.062, half: 0.036 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.285, wide: 0.175 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
