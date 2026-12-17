/**
 * Where things stand in the dinosaur park (app/stages/dinopark.json), and when
 * its small surprises happen.
 *
 * Read by the tool that writes the place and the lesson (tools/build/dinopark.js)
 * and by the builders that draw what is not a model (dinopark.js), so that the
 * nest, the eggs in it and the baby that climbs out of one of them agree.
 *
 * All in the place's own metres: the child sits at 0 0 0 and looks along -z,
 * behind a low wooden rail. Nothing ever crosses the rail.
 */

/** Deep colours against a pale sky, each near the animal's own. */
export const DINO_COLOURS = {
  hello: '#b3261e', volcano: '#d9480f', triceratops: '#7a4a21', stegosaurus: '#2f7d32', parasaur: '#1f4e8c', apatosaurus: '#4a5568',
  trex: '#a61e4d', pachy: '#c2410c', raptor: '#0f6e6e', pteranodon: '#8a3ffc', bones: '#8a5a1c',
};

export function dinoPlan() {
  return {
    /** The low rail in front of the child. */
    rail: -5.2,
    /** The nest on the child's own side of the rail: the one secret that is near. */
    nest: { x: -1.55, z: -3.15, grow: 3.1, floor: 0.27 },
    /** The three eggs in it: right of the middle, towards the child, how tall, how far each leans. The last is the one that hatches. */
    eggs: [[-0.2, -0.13, 0.34, 14], [0.2, -0.17, 0.32, -12], [0.03, 0.15, 0.37, 4]],
    /** A rain puddle on the other side, that shivers when something very heavy walks. */
    puddle: { x: 1.75, z: -3.3, radius: 0.5, stretch: 1.6 },
    /** The big volcano's mouth. */
    crater: { x: 40, y: 43.8, z: -112, mouth: 5.5 },
    /** Where the bones lie, on the far side of the rail. */
    dig: { x: 1.1, z: -7.1 },
    /** The step the Apatosaurus walks in, and the seconds of its footfalls: the puddle and the eggs feel each. */
    heavy: { step: 6, thumps: Array.from({ length: 10 }, (_, i) => 0.25 + i * 1.06) },
    /** The egg that hatches: on the last step, after the voice has finished. A crack in it grows as the lesson goes on: [step, how much of it there is]. */
    hatch: { step: 11, shakes: 8.6, opens: 10, cracks: [[1, 0], [4, 0.16], [6, 0.34], [8, 0.55], [10, 0.78], [11, 0.85]] },
    /** When each step's eggs stir, in seconds: late, when the voice has stopped and a child looks about. */
    stir: [0, 13.6, 14.5, 8, 7.4, 6.4, 0, 9, 8.4, 8.6, 11, 4],
  };
}
