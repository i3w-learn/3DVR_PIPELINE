/**
 * Where everything stands in the backwater home yard the pets lesson is taught
 * in (app/stages/petyard.json), and what happens on each step.
 *
 * One file for the place (written by tools/build/petscare.js), the girl and
 * the things she handles (petcarelife.js), and the animals' own parts (the same
 * tool), so the three cannot drift apart. Numbers only, so the browser and the
 * tool can both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along -z,
 * on the sandy yard of a house by the backwaters. Ahead the yard runs down to
 * the water, with boats on it and palms on the far bank; the house is on the
 * left, a neighbour's on the right, and the yard wall behind.
 */

/**
 * What happens on each step of the lesson, in step order: the name of a
 * method in petcarelife.js. The tool writes the same list into the place.
 */
export const ACTS = ['hello', 'dog', 'cat', 'rabbit', 'parrot', 'fish', 'food', 'water', 'clean', 'walk', 'gentle', 'vet', 'bye'];

/** Strong colours, all different, none white: they hang against the sky over the water. */
export const PET_COLOURS = {
  title: '#c0392b',
  dog: '#8e4a12',
  cat: '#d35400',
  rabbit: '#7b3fa0',
  parrot: '#1e8a3c',
  fish: '#1c64c4',
  food: '#b03a2e',
  water: '#0b6fa4',
  clean: '#0f7f86',
  walk: '#9c3d10',
  gentle: '#c2185b',
  vet: '#2c5aa0',
};

export function petPlan() {
  const deg = (d) => (d * Math.PI) / 180;
  return {
    /** The girl's height, in metres. */
    girl: 1.12,
    /** The names: over the middle of the yard, against the sky over the water. */
    sign: { word: { x: 0, y: 2.75, z: -7.2, most: 0.62, widest: 3.9 }, hindi: { y: 2.02, height: 0.5 } },
    /** The dog's kennel, on the left of the yard (a place prop). */
    kennel: { x: -2.5, z: -4.6, turn: 35 },
    /** The bird table on the right: the parrot lands on its top. */
    birdtable: { x: 2.95, z: -3.05, top: 1.6 },
    /** The fish bowl on its stool: where it stands on each step that shows it. */
    bowl: { fish: { x: 0, z: -2.75 }, bye: { x: 1.15, z: -2.6 }, stool: 0.62, radius: 0.26 },
    /** Where the girl stands, or walks from and to, on each step: x, z, facing (radians; 0 faces the child). */
    spots: {
      hello: { x: 0.65, z: -3.35, facing: deg(-8) },
      food: { from: { x: 2.0, z: -5.0 }, x: 0.62, z: -3.55, facing: deg(-62) },
      water: { x: 0.68, z: -3.5, facing: deg(-62) },
      clean: { x: -1.25, z: -3.4, facing: deg(-105) },
      walk: { from: { x: -3.6, z: -4.35 }, to: { x: 2.0, z: -4.35 } },
      gentle: { x: -0.62, z: -3.38, facing: deg(90) },
      vet: { x: -0.85, z: -3.75, facing: deg(30) },
      bye: { x: -0.2, z: -3.55, facing: deg(0) },
    },
    /** The food bowl and the water bowl: where they are put down. */
    foodBowl: { x: 0.08, z: -3.25 },
    waterBowl: { x: 0.08, z: -3.2, radius: 0.15 },
    /** The dirt in front of the kennel that the girl sweeps away: a strip along x. */
    dirt: { x: -2.05, z: -3.85, wide: 0.9, deep: 0.35 },
    /** The walk: how fast, when she sets off, and how far the dog is from her side. */
    walk: { pace: 0.8, from: 0.8, dogOffset: 0.6 },
    /** The dog in the gentle step: side on to the child, in front of the girl. */
    gentleDog: { x: 0.28, z: -3.3, yaw: 90 },
    /** The vet: where the doctor stands, and where the dog stops in front of him. */
    vet: { x: 1.0, z: -4.25, yaw: -25, dog: { x: 0.25, z: -3.65 } },
  };
}
