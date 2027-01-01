/**
 * The boy of "Take away: frogs on the pond" (app/src/builders/talaiya*.js): Bittu, five, who wants to count frogs. His head is told in the units of
 * talaiya-form.js, `size` says how long one unit is in metres. How he is made was worked out for "My family" (kutumb-*.js) and "Sunny day and rainy day".
 */
export const PEOPLE = {
  /** A heart-shaped merry face: full cheeks high up, a small round chin, ears that stand off a little, a wide mouth. */
  bittu: {
    size: 0.129, tint: 0.055, seed: 93,
    head: { face: [0, -0.19, 0.05, 0.752, 0.69, 0.7], cheek: [0.405, -0.335, 0.42, 0.305, 0.285, 0.325], jaw: [0, -0.45, 0.2, 0.595, 0.44, 0.56], chin: [0, -0.722, 0.505, 0.185, 0.125, 0.188], muzzle: [0, -0.54, 0.545, 0.262, 0.19, 0.25],
      nose: { low: [0, -0.215, 0.77, 0.062], ball: [0, -0.248, 0.818, 0.094, 0.082, 0.09], wing: [0.096, -0.274, 0.75, 0.049, 0.046, 0.064], hole: [0.046, -0.35, 0.815, 0.020, 0.013, 0.027] },
      eye: { ball: 0.268, up: 0.153, down: 0.102, out: 0.204, tilt: 0.024 }, lash: 0.7, mouth: { y: -0.532, w: 0.216, cy: 0.032 }, brow: { y: 0.304, arch: 0.068, half: 0.032 }, ear: { at: [0.805, -0.07, -0.1], tall: 0.29, wide: 0.18 } },
  },
};
export const NAMES = Object.keys(PEOPLE);
