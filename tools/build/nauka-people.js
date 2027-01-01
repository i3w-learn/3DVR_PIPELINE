/**
 * The boy of "Three-letter words": what is his own (app/src/builders/nauka*.js). The heads are told in the units of nauka-form.js, `size` says how
 * long one unit is in metres.
 *
 * They are drawn rounder and simpler than life, with large eyes that lie low and far apart, small noses and corners of the mouth that go up by themselves.
 */
export const PEOPLE = {
  /** The boatman's boy, six: a round open face browned by the sun, large eyes, a small nose, cheeks that laugh. */
  majhi: {
    size: 0.146, tint: 0.045, seed: 71,
    head: { skull: [0, 0.29, -0.19, 0.895, 0.86, 0.96], fore: [0, 0.35, 0.15, 0.78, 0.56, 0.61], face: [0, -0.17, 0.05, 0.785, 0.665, 0.7], narrow: 0.13, square: 2.15, cheek: [0.395, -0.36, 0.39, 0.29, 0.275, 0.3], jaw: [0, -0.43, 0.2, 0.585, 0.425, 0.53], chin: [0, -0.68, 0.525, 0.18, 0.12, 0.185], muzzle: [0, -0.5, 0.57, 0.255, 0.185, 0.245],
      nose: { top: [0, 0, 0.62, 0.064], low: [0, -0.2, 0.745, 0.058], ball: [0, -0.232, 0.79, 0.088, 0.076, 0.084], wing: [0.088, -0.254, 0.735, 0.044, 0.041, 0.058], hole: [0.043, -0.322, 0.79, 0.018, 0.0115, 0.024] },
      eye: { at: [0.352, -0.012, 0.52], ball: 0.292, up: 0.172, down: 0.118, out: 0.214, in: 0.206, tilt: 0.014 }, lash: 0.42, mouth: { y: -0.497, w: 0.21, cy: 0.036, upper: 0.95, lower: 0.95 }, brow: { from: 0.175, to: 0.535, y: 0.352, arch: 0.066, half: 0.029, fall: 0.006 }, hair: { high: 2 }, ear: { at: [0.835, -0.07, -0.1], tall: 0.285, wide: 0.175 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
