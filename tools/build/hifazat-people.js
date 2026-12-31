/**
 * The three of "Safe at home": what is each one's own (app/src/builders/hifazat*.js). The heads are told in the units of hifazat-form.js, `size` says how
 * long one unit is in metres. All have the same warm brown eyes, the same round tip of the nose and the same warm skin: one family.
 *
 * They are drawn rounder and simpler than life, with large eyes that lie low and far apart, small noses and corners of the mouth that go up by themselves.
 */
export const PEOPLE = {
  /** The boy, five: the hero. A great round head, very large eyes, a button nose, cheeks like two buns. */
  beta: {
    size: 0.149, tint: 0.012, seed: 23,
    head: { skull: [0, 0.29, -0.19, 0.895, 0.86, 0.96], fore: [0, 0.35, 0.15, 0.78, 0.56, 0.61], face: [0, -0.17, 0.05, 0.785, 0.665, 0.7], narrow: 0.13, square: 2.15, cheek: [0.4, -0.355, 0.39, 0.305, 0.28, 0.305], jaw: [0, -0.41, 0.2, 0.595, 0.415, 0.53], chin: [0, -0.655, 0.525, 0.18, 0.12, 0.185], muzzle: [0, -0.5, 0.57, 0.255, 0.185, 0.245],
      nose: { top: [0, 0, 0.62, 0.064], low: [0, -0.2, 0.745, 0.058], ball: [0, -0.232, 0.79, 0.088, 0.076, 0.084], wing: [0.088, -0.254, 0.735, 0.044, 0.041, 0.058], hole: [0.043, -0.322, 0.79, 0.018, 0.0115, 0.024] },
      eye: { at: [0.352, -0.012, 0.52], ball: 0.292, up: 0.178, down: 0.122, out: 0.214, in: 0.206, tilt: 0.014 }, lash: 0.42, mouth: { y: -0.492, w: 0.198, cy: 0.036, upper: 0.95, lower: 0.95 }, brow: { from: 0.175, to: 0.535, y: 0.352, arch: 0.066, half: 0.029, fall: 0.006 }, hair: { high: 2 }, ear: { at: [0.835, -0.07, -0.1], tall: 0.268, wide: 0.165 } },
  },
  /** Mummy: a soft round oval, large kind eyes, a warm full mouth. */
  mummy: {
    size: 0.138, tint: 0.022, seed: 43,
    head: { skull: [0, 0.26, -0.2, 0.825, 0.82, 0.92], fore: [0, 0.31, 0.14, 0.7, 0.52, 0.585], face: [0, -0.24, 0.05, 0.7, 0.755, 0.69], narrow: 0.19, square: 2.15, cheek: [0.37, -0.37, 0.4, 0.258, 0.27, 0.285], jaw: [0, -0.5, 0.2, 0.515, 0.44, 0.53], chin: [0, -0.81, 0.515, 0.175, 0.128, 0.18], muzzle: [0, -0.6, 0.55, 0.25, 0.195, 0.24],
      nose: { top: [0, 0, 0.645, 0.06], low: [0, -0.245, 0.8, 0.056], ball: [0, -0.28, 0.838, 0.08, 0.073, 0.082], wing: [0.087, -0.302, 0.768, 0.044, 0.044, 0.06], hole: [0.042, -0.374, 0.83, 0.0185, 0.012, 0.025] },
      eye: { at: [0.333, 0, 0.525], ball: 0.262, up: 0.143, down: 0.092, out: 0.204, in: 0.19, tilt: 0.026 }, lash: 0.72, mouth: { y: -0.592, w: 0.222, cy: 0.042, upper: 1.05, lower: 1.1 }, brow: { from: 0.165, to: 0.54, y: 0.302, arch: 0.082, half: 0.023, fall: 0.008 }, hair: { high: -3, temple: -1 }, ear: { at: [0.76, -0.09, -0.12], tall: 0.245, wide: 0.145 } },
  },
  /** Papa: a broad friendly face, thick soft brows, a moustache. */
  papa: {
    size: 0.141, tint: 0.075, seed: 53,
    head: { skull: [0, 0.26, -0.2, 0.845, 0.815, 0.93], fore: [0, 0.31, 0.15, 0.72, 0.52, 0.59], face: [0, -0.26, 0.05, 0.735, 0.775, 0.69], narrow: 0.14, square: 2.35, cheek: [0.38, -0.375, 0.395, 0.265, 0.275, 0.29], jaw: [0, -0.555, 0.19, 0.61, 0.46, 0.555], corner: [0.37, -0.6, 0.12, 0.2, 0.2, 0.24], chin: [0, -0.885, 0.5, 0.225, 0.14, 0.185], muzzle: [0, -0.635, 0.555, 0.26, 0.2, 0.235],
      nose: { top: [0, 0.02, 0.665, 0.064], low: [0, -0.265, 0.845, 0.064], ball: [0, -0.3, 0.88, 0.1, 0.088, 0.096], wing: [0.108, -0.324, 0.8, 0.053, 0.051, 0.07], hole: [0.051, -0.405, 0.87, 0.021, 0.014, 0.028] },
      eye: { at: [0.338, 0, 0.535], ball: 0.25, up: 0.127, down: 0.084, out: 0.196, in: 0.184, tilt: 0.016 }, lash: 0.45, mouth: { y: -0.648, w: 0.222, cy: 0.042, upper: 0.85, lower: 1 }, brow: { from: 0.155, to: 0.545, y: 0.285, arch: 0.062, half: 0.038, fall: 0.006 }, hair: { high: 0, temple: 3 }, ear: { at: [0.785, -0.1, -0.12], tall: 0.27, wide: 0.165 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
