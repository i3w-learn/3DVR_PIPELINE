/**
 * Where things go on the vegetable farm (app/stages/vegfarm.json), and the
 * colour each vegetable's name is written in.
 *
 * Worked out in one place, for the reason the fruit market's plan is: the
 * land's file that stands a hay bale in the lane and the tool that stands a
 * pumpkin on that bale (tools/build/vegetables.js) must agree, and two sums
 * drift. Numbers only, so the browser and the tool can both read it.
 *
 * All in the land's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Deeper than they look on a screen, as the fruit names are: the picture is
 * toned on its way out, and a mid colour comes out pale. Each is the colour
 * of the vegetable as a child would crayon it, except the cauliflower, whose
 * white would be lost against the clouds and so takes the green of its leaves.
 */
export const VEG_COLOURS = {
  hello: '#2f8f1f',
  carrot: '#e8590c',
  potato: '#9c6426',
  tomato: '#d42a20',
  onion: '#b5367a',
  cabbage: '#5a9a1c',
  cauliflower: '#1f8a70',
  brinjal: '#6a2c91',
  pumpkin: '#e07b00',
  capsicum: '#0f8a32',
  corn: '#d99a00',
};

/** The farm has no board: the vegetable being named stands on a hay bale, and its name hangs in the air over it. */
export function farmPlan() {
  return {
    /** The hay bale: where it stands and how high its top is. Must match the first bale in the land's file. */
    stand: { x: 0, z: -4.3, top: 0.88 },
    /** The most room a vegetable may take front to back. More than the bale is deep: it turns on the bale, so its long side swings over the edge anyway. */
    deep: 1.5,
    /** The vegetable's name in solid letters: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 3.62, z: -4.7, most: 0.75, widest: 5.2 },
    /** Its Hindi name on a card, between the vegetable and the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 2.82, z: -4.7, height: 0.55 },
  };
}
