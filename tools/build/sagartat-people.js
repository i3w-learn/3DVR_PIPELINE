/**
 * The two children of "Counting back to zero": what is each one's own (app/src/builders/sagartat*.js). The heads are told in the units of sagartat-form.js,
 * `size` says how long one unit is in metres. They are sister and brother: the same warm skin, the same brown eyes, the same round tip of the nose.
 * How they are made was worked out for "My family" (kutumb-*.js).
 */
export const PEOPLE = {
  /** Tara, five and a half: large eyes, round cheeks, a small pointed chin. */
  tara: {
    size: 0.1305, tint: 0.05, seed: 57,
    head: { face: [0, -0.2, 0.05, 0.742, 0.71, 0.7], cheek: [0.39, -0.365, 0.42, 0.29, 0.29, 0.32], jaw: [0, -0.47, 0.2, 0.59, 0.455, 0.56], chin: [0, -0.752, 0.505, 0.18, 0.13, 0.19], eye: { ball: 0.272, up: 0.155, down: 0.1, out: 0.208, tilt: 0.032 }, mouth: { w: 0.208, cy: 0.028 }, brow: { y: 0.298, arch: 0.082 } },
  },
  /** Chintu, four: a round face, a button nose, hair that never lies down. */
  chintu: {
    size: 0.1295, tint: 0.075, seed: 71,
    head: { face: [0, -0.18, 0.05, 0.775, 0.665, 0.7], cheek: [0.405, -0.35, 0.41, 0.315, 0.3, 0.325], jaw: [0, -0.43, 0.2, 0.63, 0.43, 0.56], chin: [0, -0.685, 0.5, 0.205, 0.125, 0.185], muzzle: [0, -0.52, 0.545, 0.265, 0.19, 0.25],
      nose: { low: [0, -0.205, 0.765, 0.063], ball: [0, -0.236, 0.812, 0.1, 0.085, 0.09], wing: [0.1, -0.262, 0.745, 0.051, 0.046, 0.064], hole: [0.048, -0.338, 0.81, 0.021, 0.013, 0.027] },
      eye: { ball: 0.265, up: 0.15, down: 0.1 }, lash: 0.7, mouth: { y: -0.515, w: 0.212, cy: 0.028 }, brow: { y: 0.3, arch: 0.056, half: 0.036 }, ear: { at: [0.815, -0.06, -0.1], tall: 0.285, wide: 0.175 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
