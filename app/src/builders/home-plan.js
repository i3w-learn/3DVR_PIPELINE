/**
 * Where things go in the home yard (app/stages/homeyard.json), and the colour
 * each name is written in.
 *
 * Worked out in one place, for the reason the farm's plan is: the three tools
 * that stand a person in the yard or point at a part of the house
 * (tools/build/myself.js, bodyparts.js, houseparts.js) must agree with the
 * place's own file about where the house is, and two sums drift. Numbers
 * only, so the browser and the tools can both read it.
 *
 * All in the place's own space: the child sits at 0 0 0 and looks along -z.
 */

/**
 * Strong, and no two alike in one lesson: a name is read against the sky,
 * where a pale or a grey colour is lost. None is yellow: the thatch of the
 * roof is yellow, and so is the card the Hindi name is written on.
 */
export const HOME_COLOURS = {
  // Me and my family.
  meena: '#e8590c',
  mother: '#c2185b',
  father: '#1565c0',
  brother: '#12863a',
  home: '#7b2fb5',
  // The parts of the body, head to foot.
  body: '#c2185b',
  head: '#1565c0',
  hair: '#6d4c2f',
  eyes: '#12863a',
  ears: '#7b2fb5',
  nose: '#e8590c',
  mouth: '#d42a20',
  hands: '#00857a',
  tummy: '#c2185b',
  legs: '#1565c0',
  feet: '#9c6426',
  // The parts of the house.
  house: '#c2185b',
  walls: '#1565c0',
  roof: '#9c4a12',
  door: '#12863a',
  window: '#7b2fb5',
  steps: '#00857a',
};

/** The one colour of every arrow and ring that points at a part: red, which nothing else in the yard is. */
export const POINTER = '#e8200c';

/**
 * The yard has no board and no stand. A person stands on the floor in the
 * middle of it, in the sun, with the white wall of the house behind them;
 * the house itself is the thing the house lesson is about. A name hangs in
 * the air, over the ridge of the roof, so the sky is behind its letters.
 */
export function homePlan() {
  return {
    /**
     * Where a person stands: the middle of the yard, two and a half metres
     * from the child, on the ground. No nearer, or the teacher's screen, which
     * has the words of the lesson along its foot, cuts off the person's feet.
     */
    stand: { x: 0, z: -2.5, top: 0 },
    /** The name in solid letters, in the sky over the roof: the height of their feet, the tallest they may be and the widest the word may be. */
    word: { y: 4.28, z: -5, most: 0.72, widest: 5.2 },
    /** The Hindi name on a card under the word: the height of the card's foot, and how tall it is. */
    hindi: { y: 3.55, z: -5, height: 0.55 },
    /**
     * The body lesson's three places for the child whose body it is. For
     * the whole body, the legs and the feet the child stands `far`, where the
     * feet are still in view. For the hands and the tummy, `mid`. For the
     * parts of the face, which are small, `near`: a metre away.
     */
    body: { far: -2.5, mid: -1.9, near: -1 },
    /**
     * The house, as the place's file stands it: where its middle is, how far
     * it is turned (degrees, as A-Frame turns: negative is towards the
     * child's left) and how much it is grown. A tool that points at the door
     * works out where the door is from these.
     */
    house: { model: 'realthatchhouse', x: 1, z: -7, turn: -18, scale: 1.1 },
  };
}
