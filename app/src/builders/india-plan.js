/**
 * Where things stand in the three places of the India lessons, and the
 * colour each name is written in:
 *
 *   paradePlan()    app/stages/paradeground.json   the national symbols   (tools/build/symbols.js)
 *   chaupalPlan()   app/stages/chaupal.json        the people of India    (tools/build/culture.js)
 *   countryPlan()   app/stages/countryside.json    the states of India    (tools/build/states.js)
 *
 * All three have the shape of the park lawn's plan (app/src/builders/size-plan.js),
 * so the same kit (tools/lib/lawn.js) stands the things and hangs the words.
 * Numbers only, so the browser and the tools can both read it. The child sits
 * at 0 0 0 and looks along -z.
 */

/**
 * Strong, and no two that follow one another alike. None is saffron, white
 * or green in the national symbols lesson: those three are the flag's, and
 * the flag is over the ground the whole time.
 */
export const SYMBOL_COLOURS = {
  title: '#1a3a9c',
  flag: '#1a3a9c',
  tiger: '#c2410c',
  peacock: '#0b6fb8',
  lotus: '#c2185b',
  mango: '#b8860b',
  banyan: '#e8590c',
  jaihind: '#1a3a9c',
};

export const CULTURE_COLOURS = {
  title: '#c2185b',
  namaste: '#e8590c',
  turban: '#1565c0',
  saree: '#12863a',
  tabla: '#7b2fb5',
  rangoli: '#c2185b',
  diya: '#e8590c',
  one: '#1565c0',
};

export const STATE_COLOURS = {
  title: '#1565c0',
  rajasthan: '#c2410c',
  gujarat: '#7b2fb5',
  maharashtra: '#b8860b',
  kerala: '#e8590c',
  odisha: '#0b6fb8',
  bengal: '#c2185b',
  assam: '#5d4037',
  punjab: '#12863a',
  yours: '#1565c0',
};

/**
 * A name over a thing, in solid letters, with its Hindi on a card between the
 * thing and the letters. `letters` and `card` are how tall each is, `gap` the
 * air between the thing's top and the card's foot, `lift` the air between the
 * card and the letters, `widest` the most room the word may take, and `back`
 * how far behind the thing they hang.
 */
const NAME = { letters: 0.6, card: 0.46, gap: 0.24, lift: 0.13, widest: 4.4, back: 0.3 };

/**
 * The parade ground. The flag flies over the middle of it the whole lesson,
 * on a tall mast ten metres off: its cloth hangs between 25 and 35 degrees
 * above the child's eye, and everything else (a thing on the ground, the
 * name over it) stays under 22, so nothing is ever in front of the flag.
 */
export function paradePlan() {
  return {
    /** The mast, as the place's file stands it. */
    flag: { x: 0, z: -10, height: 8, width: 3.3 },
    /** One thing alone on the ground in front of the child. */
    alone: { x: 0, z: -3.7 },
    /** The banyan, which is a great tree: to the left and well back, where the whole of it is seen and the flag is clear of it. */
    banyan: { x: -7.2, z: -14.5, label: { x: -3.6, z: -7.4, top: 1.7 } },
    word: {
      name: NAME,
      /** Under the flag and before the banyan, which are far off: written larger, to be read as easily. */
      far: { letters: 0.95, card: 0.68, gap: 0.3, lift: 0.18, widest: 6.4, back: 0 },
    },
    /** The lesson's title, low over the middle of the ground so that the flag is clear above it. */
    title: { y: 2.75, z: -6.6, gap: 0.42, widest: 7.6, letters: { name: 0.8, far: 0.8 }, card: { y: 1.95, height: 0.6 } },
    /** The first step's heading, NATIONAL over SYMBOLS: the height of each line's feet, the tallest its letters may be and the widest a line may run, and the Hindi card under both. */
    heading: { z: -6.6, lines: [3.12, 2.0], letters: 0.76, widest: 6.4, card: { y: 1.3, height: 0.58 } },
    /** Under the flag: its own name, and at the end "JAI HIND". */
    under: { x: 0, z: -9.2, top: 2.2 },
  };
}

/**
 * The chaupal: the open place in the middle of a village, under a tree. A
 * person stands on the swept earth two and a half metres from the child, at
 * their real height; a thing that is small (a tabla, a lamp) stands on a low
 * wooden stool, much larger than life.
 */
export function chaupalPlan() {
  return {
    alone: { x: 0, z: -2.6 },
    /** Three people in a row, for the first step and the last. */
    row: [{ x: -1.25, z: -3.5 }, { x: 0, z: -3.1 }, { x: 1.25, z: -3.5 }],
    /** The low stool a small thing stands on, and the height of its top. */
    stool: { x: 0, z: -3.2, top: 0.45 },
    /** A rangoli is drawn on the floor: far enough off to be seen whole. */
    floor: { x: 0, z: -3.7 },
    /** The name of a thing that lies flat on the floor hangs behind it, with its card's foot this high: clear of the houses, against the sky. */
    flatName: 2.3,
    word: { name: NAME },
    title: { y: 3.55, z: -6.2, gap: 0.45, widest: 7.2, letters: { name: 0.74 }, card: { y: 2.75, height: 0.6 } },
  };
}

/**
 * The open country. A thing from one state stands on the earth in front of
 * the child, with a little of its own land round it where the sentence names
 * the land (sand for the desert and the beach, a field for the wheat), and
 * the state's name over it.
 */
export function countryPlan() {
  return {
    alone: { x: 0, z: -4.6 },
    /** A big animal stands further off, where the whole of it is seen. */
    back: { x: 0, z: -5.0 },
    /** A small thing on a low stool. */
    stool: { x: 0, z: -3.4, top: 0.45 },
    /** Sand laid over the earth, for Rajasthan's desert and Odisha's beach: wide enough that its edges are out at the sides of the view. `lift` clears the floor under it. */
    sand: { z: -6.5, width: 24, length: 15, lift: 0.012, tint: '#ffe2a6' },
    /** Kerala's coconut palms, well back: they are nine metres tall. And where the state's name hangs in front of them. */
    palms: [{ x: -3.4, z: -11.2, turn: 0 }, { x: 4.4, z: -13.8, turn: 150 }],
    palmsName: { x: 0, z: -7.6, top: 1.5 },
    /** Punjab's wheat: the middle of the field, its size, where the tractor stands at the near edge of it, and where the name hangs over it. */
    wheat: { x: -0.5, z: -10.6, width: 15, depth: 9, height: 1.15 },
    tractor: { x: 3.3, z: -5.5 },
    bales: [{ x: -3.5, z: -4.5, turn: 20 }, { x: -4.55, z: -5.3, turn: 75 }],
    wheatName: { x: -0.4, z: -7.4, top: 2.6 },
    /** Tall grass behind an animal that lives in it. */
    reeds: [{ x: -2.9, z: -6.9, turn: 0 }, { x: 3.1, z: -7.3, turn: 120 }, { x: -4.6, z: -5.6, turn: 240 }],
    word: {
      name: { ...NAME, letters: 0.62, widest: 4.8 },
      /** In front of the palms and over the wheat, further off: written larger. */
      far: { letters: 0.9, card: 0.64, gap: 0.3, lift: 0.17, widest: 6, back: 0 },
    },
    title: { y: 3.4, z: -6.6, gap: 0.45, widest: 7.4, letters: { name: 0.74 }, card: { y: 2.6, height: 0.6 } },
  };
}
