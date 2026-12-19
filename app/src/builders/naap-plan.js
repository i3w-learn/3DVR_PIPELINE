/**
 * Where everything stands in the market row (app/stages/naapbazaar.json),
 * the place the measurement lesson is taught in, when each thing happens,
 * and the colour each word is written in.
 *
 * One file for the place (written by tools/build/measurement.js), the people
 * and the things they measure with (naaplife.js) and the names hung in the
 * air (the same tool), so the three cannot drift apart. Numbers only, so the
 * browser and the tool can both read it.
 *
 * All in the place's own space: the child stands at 0 0 0 and looks along -z,
 * across the paved front of a carpenter's shop and a grocer's shop:
 *
 *   on the left, near:   a low wooden table: the girl measures it with
 *                        hand spans, and later fills a jug on it, cup by cup
 *   in the middle:       a striped durrie: the boy walks it, step by step
 *   in the middle, back: the carpenter's plank on two trestles: Didi lays a
 *                        metre ruler along it
 *   on the right:        the grocer's counter with a hanging balance on it:
 *                        a melon against a feather, then against apples
 */

/** Strong and all different; none white, grey or sky blue, since they hang against the sky. */
export const NAAP_COLOURS = {
  title: '#6a2c91',
  span: '#d6336c',
  steps: '#e8590c',
  ruler: '#1c64c4',
  balance: '#0f7f86',
  weigh: '#2b8a3e',
  cups: '#7048e8',
};

/** What the people do on each step of the lesson, in step order: the name of a method in naaplife.js. */
export const ACTS = ['hello', 'span', 'steps', 'ruler', 'balance', 'weigh', 'cups', 'bye'];

/**
 * When things happen, in seconds from the start of their step. The voice is
 * written to the same beat; if a recorded line runs slower or faster, change
 * these, not the words.
 */
// Measured from the recorded English clips (Whisper word times, 2026-12-19). A cup
// takes 1.45 s to pour, so the cups run a little behind the quick count.
export const BEAT = {
  /** The first hand span lands, and one more every `every` seconds: "One, two, three, four, five." */
  span: { first: 3.65, every: 0.46, count: 5 },
  /** He sets off, and a step lands every `every` seconds: "One, two … six." */
  steps: { off: 2.25, every: 0.5, count: 6 },
  /** The ruler is laid on the plank, her finger runs along it, and "one metre" comes up. */
  ruler: { lay: [3.9, 4.8], run: [5.1, 6.1], metre: 6.2 },
  /** The melon goes on its pan; the beam tips. */
  balance: { pick: 1.0, onPan: 2.2, tip: [3.4, 4.5] },
  /** The apples go on, one every `every` seconds: "One, two, three, four." */
  weigh: { first: 3.05, every: 0.75, count: 4 },
  /** A cup is poured every `every` seconds: "One, two, three, four." */
  cups: { first: 2.6, every: 1.45, count: 4 },
};

export function naapPlan() {
  /** The low table on the left: its middle, how high its top is, how long (along x) and how deep. */
  const table = { x: -1.3, z: -2.45, top: 0.5, long: 1.0, deep: 0.42 };
  /** One hand span of the girl's, in metres: the table is five long. (A little long for a child's hand, so it can be seen from the child's seat.) */
  const span = table.long / BEAT.span.count;

  /** The jug on the table, and the four cups of water beside it, in a row. */
  const jug = { x: table.x + 0.3, z: table.z - 0.02, high: 0.24, r: 0.085 };
  const cups = [0, 1, 2, 3].map((i) => ({ x: table.x - 0.42 + i * 0.12, z: table.z + 0.06 }));

  /** The durrie in the middle, long across the view, and the six steps along it. */
  const durrie = { x: -0.2, z: -3.05, long: 1.8, deep: 1.25 };
  const step = durrie.long / BEAT.steps.count;
  const walkFrom = durrie.x - durrie.long / 2;

  /** The carpenter's plank on its two trestles, behind the durrie, and the metre ruler laid on it. */
  const plank = { x: 0, z: -4.05, top: 0.8, long: 1.4, wide: 0.26, thick: 0.06 };
  /** The ruler is stood on its edge against the plank's front, its marks to the child: from a seat, a ruler lying flat is seen edge-on. */
  const ruler = { long: 1.0, wide: 0.085 };

  /** The grocer's counter on the right, and the hanging balance standing on it. */
  const counter = { x: 2.35, z: -2.85, top: 0.8, long: 1.75, deep: 0.5 };
  const balance = { x: 2.38, z: counter.z - 0.03, post: 0.78, arm: 0.4, hang: 0.38, pan: 0.16, most: 0.24 };
  /** Where the melon waits, and the basket of apples. */
  const melon = { x: 1.72, z: counter.z - 0.05, size: 0.3 };
  const basket = { x: 3.03, z: counter.z - 0.02 };
  const apple = 0.115;

  /** Who is here, and how tall. */
  const people = { girl: 1.12, boy: 1.18, didi: 1.54 };

  /** Where each stands (`facing` in radians: 0 looks at the child). */
  const spots = {
    hello: { girl: { x: -0.75, z: -2.35 }, boy: { x: 0.0, z: -2.5 }, didi: { x: 0.8, z: -2.7 } },
    span: { girl: { x: table.x, z: table.z - table.deep / 2 - 0.3 } },
    steps: { boy: { from: walkFrom, z: durrie.z } },
    ruler: { didi: { x: plank.x, z: plank.z - plank.wide / 2 - 0.3 } },
    balance: { didi: { x: 2.0, z: counter.z - counter.deep / 2 - 0.27 } },
    weigh: { didi: { x: 2.76, z: counter.z - counter.deep / 2 - 0.27 } },
    cups: { girl: { x: table.x - 0.1, z: table.z - table.deep / 2 - 0.3 } },
    bye: {
      row: [
        { who: 'girl', x: -0.7, z: -2.3 },
        { who: 'didi', x: 0.0, z: -2.55 },
        { who: 'boy', x: 0.7, z: -2.3 },
      ],
    },
  };

  /** A name in the air, over where its scene is: the word in solid letters, its Hindi on a card under it. */
  const signs = {
    middle: { stand: { x: 0 }, word: { y: 2.45, z: -4.6, most: 0.46, widest: 2.6 }, hindi: { y: 1.97, z: -4.6, height: 0.36 } },
    table: { stand: { x: -1.3 }, word: { y: 1.95, z: -3.1, most: 0.34, widest: 1.5 }, hindi: { y: 1.58, z: -3.1, height: 0.3 } },
    durrie: { stand: { x: 0 }, word: { y: 2.3, z: -3.9, most: 0.4, widest: 1.8 }, hindi: { y: 1.88, z: -3.9, height: 0.32 } },
    plank: { stand: { x: 0 }, word: { y: 2.4, z: -4.6, most: 0.42, widest: 2.0 }, hindi: { y: 1.95, z: -4.6, height: 0.34 } },
    counter: { stand: { x: 2.38 }, word: { y: 2.3, z: -2.95, most: 0.34, widest: 1.6 }, hindi: { y: 1.93, z: -2.95, height: 0.3 } },
  };

  return { table, span, jug, cups, durrie, step, walkFrom, plank, ruler, counter, balance, melon, basket, apple, people, spots, signs };
}
