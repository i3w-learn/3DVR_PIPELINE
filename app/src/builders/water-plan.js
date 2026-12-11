/**
 * Where things go on the sea bed (app/stages/seabed.json), and the colour
 * each water animal's name is written in.
 *
 * Worked out in one place, for the reason the farm's plan is: the land's file
 * that stands a boulder in front of the child and the tool that sits a crab on
 * that boulder (tools/build/wateranimals.js) must agree, and two sums drift.
 * Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * The water behind every name is blue-green, so the names are the colours
 * that stand off blue: golds, oranges, reds, pinks, a green. Each is near the
 * animal's own colour where that works (an orange fish, a red crab, a pink
 * jellyfish); the grey ones (dolphin, whale) take a warm colour instead,
 * because grey letters would sink into the water. The light down here is
 * blue-green too, and it turns a lemon yellow to olive: so the yellows are
 * golds, with less green in them.
 */
export const WATER_COLOURS = {
  hello: '#ffb703',
  fish: '#f26a1b',
  turtle: '#86d13c',
  dolphin: '#ffb703',
  whale: '#ff6b6b',
  octopus: '#e255b0',
  crab: '#e8392c',
  starfish: '#ff7aa2',
  seahorse: '#ff9f1c',
  shark: '#ff8a1f',
  jellyfish: '#f79ad3',
};

/** The sea bed has no board: the animal being named swims over a boulder or sits on it, and its name hangs in the water over it. */
export function seabedPlan() {
  return {
    /** The boulder: where it stands and how high its top is. Must match the first boulder in the land's file. */
    stand: { x: 0, z: -4.3, top: 0.8 },
    /** How high over the sand the underside of a swimming animal is: clear of the boulder, with water under it. */
    swim: 1.32,
    /** The animal's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the animal and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
