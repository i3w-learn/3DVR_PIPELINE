#!/usr/bin/env node
/**
 * Lay the Hindi consonants lesson (व्यंजन) out as a toy train: one letter to
 * a coach, what the letter stands for standing on the roof of the coach, and
 * its name written beside it.
 *
 *   node tools/build/vyanjan.js     rewrites app/lessons/hin-ukg-vyanjan.json
 *                                   and app/stages/vyanjanstudio.json
 *
 * ## What was wrong
 *
 * The lesson was taught on the letter beach. A consonant hung in the sky
 * between two palm trees, a quarter of the picture high, and the thing it
 * stands for lay small on a wide floor of sand far under it, in a yellow hoop
 * with a little name card: a lotus the size of a coin, a ship on the horizon.
 * Most of every picture was palm, sky and sand, and none of it was about the
 * letter.
 *
 * ## What it is now
 *
 * A page of one soft colour (app/stages/vyanjanstudio.json), a low wooden
 * table across it with a track on it, and a toy train
 * (app/src/builders/lettertrain.js):
 *
 *   "Hello kids! …"            the engine steams in from the right, pulling
 *                              a flat wagon with the word व्यंजन on a sign
 *                              on it; its driver waves, and it toots once
 *                              the greeting has been said
 *   "Now look at the ka group." the engine brings that group's coaches in as
 *                              one small train that fills the page, a letter
 *                              on the side of each, the driver waving; each
 *                              coach gives a little hop in turn. A group
 *                              that has a name (क वर्ग … प वर्ग) has it on a
 *                              small sign on a post behind the train; the
 *                              last two have none, the coaches say them
 *   "This is क."               the train, life-size now, rolls on by one
 *                              coach: the coach with क stops in front of the
 *                              child, comes into full colour and swells a
 *                              little. The rest of the train is there, washed
 *                              out to the colour of the page
 *   "क for कमल — a lotus."     a lotus comes up out of the roof of the coach
 *                              and stands on it, rocking a little, and the
 *                              word कमल pops up beside it on a small pale
 *                              sign: its क in the paint of the coach, the
 *                              rest dark
 *   "This is ख."               the lotus and its word go, the train rolls on
 *                              by one, the driver waving if a group begins,
 *                              and ख stops in front with a few small puffs
 *                              of steam by its wheels
 *
 * So there is one thing to look at in every step, in the middle of the page,
 * about half the picture high: a letter as big as the child's chest, over it
 * the thing it stands for, and beside that the word the voice says.
 *
 * ## What stands on a coach
 *
 * The child's eyes are lower than the top of a coach, so whatever stood on
 * the coach's flat lid had its foot hidden behind the lid's near edge: a yak
 * with no feet, a tomato cut at the base. Every coach now has a low roof
 * block on its lid (`ROOF`, lettertrain.js) and a thing stands on that, a
 * little nearer the child than the middle (`FRONT`), so its foot is seen.
 * A thing whose model said it badly is made of plain shapes instead
 * (app/src/builders/trainload.js): the tomato with its green star, a whole
 * coconut beside an open one, a paper kite on its string, a big clay pot
 * with a small plant (गमला is the pot), a bow with its arrow. A thin thing
 * is held up to be seen: the spoon and the plate on a small easel, the
 * umbrella in a stand, the fish in a glass bowl.
 *
 * ## The rules of the page
 *
 * Nothing is pointed at with a ring or an arrow: the coach that is meant is
 * the one in front, in colour, a little bigger than the others. Every letter
 * fits inside its pale panel with a margin and hangs from the same top line,
 * square to the child. A word (the title, a group's name, the name of a
 * thing) is written one way: dark on one small pale sign with a rim in the
 * coach's paint, facing the child, with nothing behind it but the page, its
 * first letter in the colour of the coach it belongs to. A Hindi word cannot
 * be set letter by letter, so the browser's own shaper writes it whole
 * (trainload.js). Nothing moves but the train, its driver and what it
 * carries; the child never does. A coach in front is 15 degrees to either
 * side of straight ahead; what stands on it reaches about 29 degrees above
 * the child's eyes; the word beside it ends about 40 degrees to the right.
 * The small train of a whole group is as big as the page lets it be, about
 * 49 degrees to either side: it is looked along, coach by coach, as each
 * one hops.
 *
 * ## The clock
 *
 * A coach is one thing all through its group: it waits to the right, stops
 * in front, and goes on to the left, over several steps. So the train's part
 * is scored by the seconds of the whole lesson (`clock: 'lesson'`), worked
 * out here once every step's length is known. The small train of a group
 * step is seen in that step only, and is scored by the seconds of the step.
 *
 * ## The words
 *
 * The lesson's words are written HERE, in English and Hindi, and are what
 * the lesson has always said, in the same order, so every clip still belongs
 * to its step and no step is shorter than it was. Marathi and Odia come from
 * raw/translations/. Three consonants have one step and nothing riding: ङ, ञ
 * and ण. No Hindi word begins with any of them.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { forLine } from '../lib/hindibeach.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const ID = 'hin-ukg-vyanjan';
const NEXT = 'hin-ukg-matra';
const STAGE = 'vyanjanstudio';

const r3 = (v) => Math.round(v * 1000) / 1000;

/** How long a step lasts, in thousandths of a second, before a clip's own length is known. */
const LENGTH = { hello: 7000, group: 6000, letter: 5000, thing: 5500 };

/* ---------------------------------------------------------- the colours -- */

/** The page: one soft colour all round. */
const PAGE = '#c6e4f4';
/** The paint of the coaches, in the order the letters take them. Each is dark enough to be read as a letter on a pale panel. */
const PAINTS = ['#2468d8', '#1f9d55', '#e8590c', '#7b3fc4', '#d6336c', '#0c8f8f', '#d93a2b'];
const paintAt = (n) => PAINTS[n % PAINTS.length];
const ENGINE_RED = '#e03a2f';
/** A word is written as the name of a railway station is: black on a yellow board. */
const INK = '#2a2018';
/** How dark a coach's paint is made for a letter written in it: as the letter on the coach is (lettertrain.js). */
const inkOf = (paint) => `#${paint.slice(1).match(/../g).map((h) => Math.round(parseInt(h, 16) * 0.86).toString(16).padStart(2, '0')).join('')}`;

/* ------------------------------------------------------------ the track -- */

/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0 };
/** The table and its track: how high its top is, and how far off the middle of the track is. */
const TABLE = { top: 0.14, z: -2.5, deep: 1.15, length: 26 };
/** The top of the rails (RAIL_TOP in app/src/builders/lettertrain.js). */
const RAIL = TABLE.top + 0.06;
/** A coach and the engine, as the builder draws them (COACH and ENGINE in app/src/builders/lettertrain.js). */
const COACH = { long: 1.3, tall: 0.9, floor: 0.22 };
const ENGINE = { long: 1.62 };
/** The flat roof in the middle of a coach's top, which a thing rides on (ROOF in app/src/builders/lettertrain.js). */
const ROOF = { high: 0.14, long: 1.06, deep: 0.46 };
/** From the middle of one coach to the middle of the next, and from the engine to the first coach. */
const COUPLING = 0.4;
const PITCH = COACH.long + COUPLING;
const ENGINE_GAP = ENGINE.long / 2 + COACH.long / 2 + COUPLING;
/** How much bigger the coach in front is drawn. */
const SWELL = 1.1;
/**
 * The small train of a whole group: how big it is drawn beside the life-size
 * one. A train of four coaches is drawn bigger than one of five: each fills
 * the width of the page. Its coaches are coupled closer than the big train's.
 */
const SMALL = { 5: 0.62, 4: 0.74 };
const SMALL_COUPLING = 0.22;
const TINY = 0.001;

/* ------------------------------------------------------- what rides in -- */

/**
 * The seven groups, in the order the lesson always taught them, and for each
 * consonant the one thing that rides in its coach.
 *
 * `fit` is the room a thing is given on top of its coach, metres wide and
 * tall: it is drawn as big as fits. `yaw` turns it (0: it faces the child;
 * negative: towards the child's left, the way the train is going); `pitch`
 * tips its top towards the child, for a thing that is looked at from above
 * (a flower, a bowl), because a thing in a coach is a little over the
 * child's eyes. `lift` raises it. `clip` is its own movement, played all the
 * time; `pose` is one moment of a movement, held.
 */
const FIT = { wide: 1.3, tall: 0.9 };
/** A thing made of plain shapes (app/src/builders/trainload.js). `half` and `high` say how wide and tall it is, for the word beside it. */
const made = (kind, params, more = {}) => ({ build: 'trainthing', params: { kind, ...params }, still: true, ...more });
/** The little easel a thin thing is shown on: a board `wide` by `tall`, leaning back. */
const EASEL_LEAN = 14;
const easel = (wide, tall) => made('easel', { wide, size: tall, lean: EASEL_LEAN }, { dz: -0.1, half: wide / 2, high: tall });
const GROUPS = [
  {
    name: 'क वर्ग', say: { en: 'Now look at the ka group.', hi: 'अब क वर्ग देखो।' },
    letters: [
      // A lotus is looked into from above: it is tipped towards the child.
      { char: 'क', word: 'कमल', english: 'a lotus', thing: { model: 'reallotus', pitch: 14, fit: { wide: 1.12 }, lift: 0.1, shadow: false } },
      { char: 'ख', word: 'खरगोश', english: 'a rabbit', thing: { model: 'realhare', yaw: -50, clip: 'Armature|Idle  ', grow: 1.1 } },
      // गमला is the pot: a big pot of red clay, and a small plant in it.
      { char: 'ग', word: 'गमला', english: 'a flowerpot', thing: made('gamla', { size: 0.96 }, { half: 0.4, high: 0.96 }) },
      { char: 'घ', word: 'घर', english: 'a house', thing: { model: 'realthatchhouse', yaw: -25, fit: { wide: 1.3 } } },
      { char: 'ङ' },
    ],
  },
  {
    name: 'च वर्ग', say: { en: 'Now look at the cha group.', hi: 'अब च वर्ग देखो।' },
    letters: [
      // A spoon lies flat and is thin: it is shown on a little easel, its bowl up and its face to the child.
      {
        char: 'च', word: 'चम्मच', english: 'a spoon',
        thing: { model: 'realspoon', yaw: -90, roll: -90 + EASEL_LEAN, scale: 5.5, stretch: [1, 1, 1.35], lift: 0.52, dz: 0.0, still: true, half: 0.32, high: 0.95 },
        more: [easel(0.56, 0.95)],
      },
      // Its pole stands in an umbrella stand.
      {
        char: 'छ', word: 'छाता', english: 'an umbrella',
        thing: { model: 'realumbrella', fit: { tall: 1.0, wide: 1.1 }, lift: 0.03 },
        more: [made('holder', { size: 0.3 }, { half: 0.13, high: 0.3 })],
      },
      { char: 'ज', word: 'जहाज़', english: 'a ship', thing: { model: 'ship', yaw: -78, fit: { wide: 1.45 } } },
      // The flag of India on its pole, the pole's stone foot on the roof of the coach.
      { char: 'झ', word: 'झंडा', english: 'a flag', thing: { build: 'flagpole', params: { height: 2.0, flagWidth: 1.5, wave: 0.12 }, scale: 0.41, still: true, dx: -0.27, half: 0.47, high: 0.95 } },
      { char: 'ञ' },
    ],
  },
  {
    name: 'ट वर्ग', say: { en: 'Now look at the ta group.', hi: 'अब ट वर्ग देखो।' },
    letters: [
      { char: 'ट', word: 'टमाटर', english: 'a tomato', thing: made('tomato', { size: 0.8 }, { half: 0.47, high: 0.8, still: false }) },
      { char: 'ठ', word: 'ठेला', english: 'a cart', thing: { model: 'realfruitcart', yaw: -62, fit: { wide: 1.5 } } },
      { char: 'ड', word: 'डमरू', english: 'a small drum', thing: { model: 'realdamru', fit: { tall: 0.85 } } },
      { char: 'ढ', word: 'ढोल', english: 'a drum', thing: { model: 'realdhol', yaw: 68, fit: { wide: 1.25 } } },
      { char: 'ण' },
    ],
  },
  {
    name: 'त वर्ग', say: { en: 'Now look at the tha group.', hi: 'अब त वर्ग देखो।' },
    letters: [
      // A slice: the red of it and its seeds are what a child knows a watermelon by.
      { char: 'त', word: 'तरबूज़', english: 'a watermelon', thing: { model: 'realmelonslice', fit: { wide: 1.25 } } },
      // A steel plate with its bowls on it, stood up on an easel so that the whole round of it is seen.
      {
        char: 'थ', word: 'थाली', english: 'a plate',
        thing: { model: 'realthali', pitch: 90 - EASEL_LEAN, fit: { wide: 0.86 }, lift: 0.52, dz: -0.02, still: true, half: 0.46, high: 0.95 },
        more: [easel(0.9, 0.9)],
      },
      { char: 'द', word: 'दरवाज़ा', english: 'a door', thing: { model: 'realdoor', yaw: -28, fit: { tall: 0.92 } } },
      // A bow with its arrow, made of plain thick shapes: the model of a bow was a thin dark line from the child's seat.
      { char: 'ध', word: 'धनुष', english: 'a bow', thing: made('bow', { size: 0.92 }, { half: 0.36, high: 0.92 }) },
      // Two coconuts: a whole brown one, and one broken open and white inside.
      { char: 'न', word: 'नारियल', english: 'a coconut', thing: made('coconut', { size: 0.74 }, { half: 0.68, high: 0.74, still: false }) },
    ],
  },
  {
    name: 'प वर्ग', say: { en: 'Now look at the pa group.', hi: 'अब प वर्ग देखो।' },
    letters: [
      // A kite flies: a flat paper kite on its string over the coach, the string made fast to the roof.
      { char: 'प', word: 'पतंग', english: 'a kite', thing: made('kite', { size: 0.78, high: 0.6, tilt: 12, color: '#e8125c' }, { half: 0.46, high: 0.95, dx: -0.04 }) },
      { char: 'फ', word: 'फल', english: 'fruit', thing: { model: 'realfruitbowl', pitch: 12, fit: { wide: 1.2 }, lift: 0.06 } },
      { char: 'ब', word: 'बतख', english: 'a duck', thing: { model: 'realduck', yaw: -50, pose: { clip: 'walk', at: 0 }, fit: { tall: 0.88 }, sound: 'duck.mp3' } },
      { char: 'भ', word: 'भालू', english: 'a bear', thing: { model: 'realbear', yaw: -55, clip: 'Stand_Idle_01', fit: { wide: 1.36 } } },
      // A fish swims: in a round glass bowl of water on the roof of the coach.
      {
        char: 'म', word: 'मछली', english: 'a fish',
        thing: { model: 'realclownfish', yaw: -90, clip: 'swim cycle', fit: { wide: 0.5 }, lift: 0.36, bob: { high: 0.03, every: 2.6 }, still: true, half: 0.47, high: 0.9 },
        more: [made('bowl', { size: 0.9 }, { half: 0.45, high: 0.9 })],
      },
    ],
  },
  {
    name: 'य र ल व', say: { en: 'Now look at ya ra la va.', hi: 'अब य र ल व देखो।' },
    letters: [
      { char: 'य', word: 'याक', english: 'a yak', thing: { model: 'realyak2', yaw: -55, fit: { wide: 1.3 } } },
      { char: 'र', word: 'रेल', english: 'a train', thing: { model: 'realtrain', yaw: -74, fit: { wide: 1.7 } } },
      // The model has a round of ground under the top: it is not drawn.
      { char: 'ल', word: 'लट्टू', english: 'a spinning top', thing: { model: 'realspinningtop', clip: 'Spin animation', fit: { tall: 0.85 }, grow: 1.6, hide: ['ground'], still: true, dx: -0.17, half: 0.44 } },
      // A forest is many trees: three stand together on the coach.
      {
        char: 'व', word: 'वन', english: 'a forest',
        thing: { model: 'realmangotree', fit: { tall: 0.95, wide: 1.0 }, dx: 0.04, dz: -0.06, yaw: 40, half: 0.85 },
        more: [
          { model: 'realmangotree', fit: { tall: 0.74, wide: 0.82 }, dx: -0.44, dz: 0.08, yaw: 160 },
          { model: 'realmangotree', fit: { tall: 0.68, wide: 0.74 }, dx: 0.47, dz: 0.1, yaw: 250 },
        ],
      },
    ],
  },
  {
    name: 'श ष स ह', say: { en: 'Now look at sha sha sa ha.', hi: 'अब श ष स ह देखो।' },
    letters: [
      { char: 'श', word: 'शेर', english: 'a lion', thing: { model: 'reallion', yaw: -55, pose: { clip: 'Unreal Take', at: 0 }, fit: { wide: 1.4 }, sound: 'bigroar.mp3' } },
      // A shape with six sides, solid, stood on the coach.
      { char: 'ष', word: 'षट्कोण', english: 'a hexagon', thing: { build: 'shape', params: { kind: 'hexagon', size: 0.8, color: '#f6a800' }, half: 0.5, high: 0.8 } },
      { char: 'स', word: 'सेब', english: 'an apple', thing: { model: 'realapple', fit: { tall: 0.8 } } },
      { char: 'ह', word: 'हाथी', english: 'an elephant', thing: { model: 'realelephant', yaw: -50, clip: 'Stand_01', fit: { wide: 1.45, tall: 0.95 }, sound: 'elephant.mp3' } },
    ],
  },
];

const SAY = {
  hello: { en: 'Hello kids! Let us learn the Hindi consonants.', hi: 'नमस्ते बच्चो! चलो, हिंदी के व्यंजन सीखें।' },
  letter: (c) => ({ en: `This is ${c.char}.`, hi: `यह ${c.char} है।` }),
};

const NOTES =
  'The Hindi consonants as a toy train, on a page of one soft colour (app/stages/vyanjanstudio.json): a low wooden table with a track across it, and nothing else. ' +
  '"Hello kids!": the engine steams in pulling a flat wagon with the word व्यंजन on it. Each of the seven groups opens with its coaches brought in as one small train, a letter on the side of each ("Now look at the ka group."). ' +
  'Then each consonant in two steps: the life-size train rolls on by one coach and the coach with the letter stops in front of the child, in full colour, the rest of the train washed out ("This is क."), ' +
  'and the one thing whose name begins with it comes up and stands on the roof of the coach, with its name beside it on a small pale sign, the first letter in the paint of the coach ("क for कमल"): ' +
  'कमल, खरगोश, गमला, घर · चम्मच, छाता, जहाज़, झंडा · टमाटर, ठेला, डमरू, ढोल · तरबूज़, थाली, दरवाज़ा, धनुष, नारियल · पतंग, फल, बतख, भालू, मछली · याक, रेल, लट्टू, वन · शेर, षट्कोण, सेब, हाथी. ' +
  'ङ, ञ and ण have one step and nothing riding: no Hindi word begins with them. No rings, no arrows. A driver in the engine waves as each group begins, and a coach that stops in front puffs a little steam by its wheels. Runs on into the matras. ' +
  'The train is drawn by app/src/builders/lettertrain.js, the word signs and the things made of plain shapes (tomato, coconut, kite, flowerpot, bow, easel, bowl) by app/src/builders/trainload.js; words, layout and timing all come from tools/build/vyanjan.js: change them there.';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const file = lessonFile(ID);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(ID, tables, old);

/* ------------------------------------------------------------ the steps -- */

/** Every step, in order, with the list of what it shows (filled in below, once the train is made). */
const hello = { show: [] };
step(SAY.hello, LENGTH.hello, hello);
let n = 0;
for (const group of GROUPS) {
  group.show = [];
  group.at = steps.length;
  step(group.say, LENGTH.group, { show: group.show });
  for (const letter of group.letters) {
    if (!font.glyphs[letter.char]) throw new Error(`the letter font has no "${letter.char}"`);
    letter.n = n;
    letter.paint = paintAt(n);
    letter.step = steps.length;
    letter.show = [];
    step(SAY.letter(letter), LENGTH.letter, { show: letter.show });
    if (letter.thing) {
      letter.thingStep = steps.length;
      letter.thingShow = [];
      step(forLine(letter.char, letter.word, letter.english), LENGTH.thing, { show: letter.thingShow });
    }
    n += 1;
  }
  group.ends = steps.length;
}

/** The second of the lesson at which each step begins, and the second at which it ends. */
const starts = steps.map((_, i) => steps.slice(0, i).reduce((sum, made) => sum + made.duration, 0) / 1000);
const ends = steps.reduce((sum, made) => sum + made.duration, 0) / 1000;
const startOf = (i) => (i < steps.length ? starts[i] : ends);

/* ------------------------------------------------------------ the train -- */

const objects = [];
/** A place on the track, `x` metres along it, for a part: it is at rest there. */
const on = (t, x, size = 1, more = {}) => ({ t: r3(t), at: [r3(x), RAIL, TABLE.z], yaw: 0, size, stop: true, ...more });
/** A piece of the train. */
const piece = (id, params, path, clock, scale = 1) => ({
  id, build: 'lettertrain', contact: false,
  params: { page: PAGE, ...params },
  position: at(...path[0].at), scale: at(scale, scale, scale),
  perform: { ...(clock ? { clock } : {}), exact: true, path },
});
/** Pairs of seconds, as the builder reads them. */
const windows = (pairs) => pairs.map(([from, to]) => `${r3(from)},${r3(to)}`).join(',');

/*
 * How the life-size train comes and goes. A group's train comes in already
 * moving as its first letter's step begins (it set off out of sight to the
 * right, `setOff` seconds before) and has stopped `first` seconds into the
 * step. For each letter after that it waits `wait` seconds, while the coach
 * that was in front settles, and has rolled on by one coach `next`
 * seconds into the step.
 */
const ROLL = { setOff: 1.81, from: 6, first: 2.0, wait: 0.3, next: 1.7 };
/** How long the coach in front takes to swell, and to settle again. */
const GROW = { after: 0.04, up: 0.38, down: 0.26 };

/** Where the first coach of a group's train is, as places on the track: the engine is `ENGINE_GAP` ahead of it, coach `j` is `j` coaches behind. */
function trainOf(group) {
  const first = startOf(group.letters[0].step);
  const places = [[first - ROLL.setOff, ROLL.from + ENGINE_GAP], [first + ROLL.first, 0]];
  group.letters.forEach((letter, j) => {
    const begins = startOf(letter.step);
    letter.arrives = begins + (j ? ROLL.next : ROLL.first);
    if (j) places.push([begins + ROLL.wait, -(j - 1) * PITCH], [begins + ROLL.next, -j * PITCH]);
    // It is the one in front until the step after its last begins.
    letter.leaves = startOf((letter.thingStep ?? letter.step) + 1);
  });
  return places;
}

/** The engine's own places, all through the lesson: the hello step first, then each group's train. */
const HELLO = { from: 6.6, setOff: 1.9, stops: 2.3, wagon: 2.3, sign: 0.36, post: 0.2, toots: 5.1 };
/** In the hello step the engine and its wagon stand as one thing in the middle of the page. */
HELLO.engine = -(ENGINE.long + COUPLING + HELLO.wagon) / 2 + ENGINE.long / 2;
HELLO.wagonAt = HELLO.engine + ENGINE.long / 2 + COUPLING + HELLO.wagon / 2;
// Where it has stopped it stays until its step is over: it is put at its next place only while it is out of sight.
const enginePlaces = [[-HELLO.setOff, HELLO.from + HELLO.engine], [HELLO.stops, HELLO.engine], [starts[1], HELLO.engine]];
const engineBright = [[-60, starts[1] + 1]];
/** When the driver waves: through the greeting, once the engine has stopped, and each time it brings a group's train in. */
const engineWaves = [[HELLO.stops - 0.4, starts[1] - 0.25]];

for (const group of GROUPS) {
  const places = trainOf(group);
  for (const [t, x] of places) enginePlaces.push([t, x - ENGINE_GAP]);
  enginePlaces.push([startOf(group.ends) + (group.ends < steps.length ? 0 : 3600), places[places.length - 1][1] - ENGINE_GAP]);
  const first = startOf(group.letters[0].step);
  // The engine is in colour while it brings the train in, and calm once the first coach has stopped.
  engineBright.push([first - 4, first + ROLL.first - 0.7]);
  engineWaves.push([first - 0.3, first + ROLL.first - 0.2]);

  group.letters.forEach((letter, j) => {
    const here = j * PITCH;
    const path = places.map(([t, x]) => on(t, x + here));
    // In front: it swells a little once it has stopped, and settles as the next step begins.
    path.push(on(letter.arrives + GROW.after, 0), on(letter.arrives + GROW.after + GROW.up, 0, SWELL));
    if (letter.leaves < ends) path.push(on(letter.leaves, 0, SWELL), on(letter.leaves + GROW.down, 0));
    else path.push(on(ends + 3600, 0, SWELL));
    path.sort((a, b) => a.t - b.t);
    const id = `coach${letter.n + 1}`;
    letter.coach = id;
    objects.push(piece(id, {
      kind: 'coach', char: letter.char, color: letter.paint,
      // In colour from a little before it stops (the first of a train: from when it comes into sight) until the next step begins.
      bright: windows([[j ? startOf(letter.step) + ROLL.wait : first - 4, letter.leaves]]),
    }, path, 'lesson'));
  });
}
// Once the voice has greeted the class the engine toots, with a little hop.
const enginePath = enginePlaces.map(([t, x]) => on(t, x));
enginePath.push(on(HELLO.toots, HELLO.engine, 1, { arc: 0.06 }), on(HELLO.toots + 0.32, HELLO.engine));
enginePath.sort((a, b) => a.t - b.t);
const engine = piece('engine', { kind: 'engine', color: ENGINE_RED, bright: windows(engineBright), waves: windows(engineWaves) }, enginePath, 'lesson');
engine.sound = 'trainhorn.mp3';
engine.perform.calls = HELLO.toots;
objects.unshift(engine);

/* ------------------------------------------------------------- the signs -- */

/**
 * Every word in the lesson is written on the one kind of sign
 * (`trainword`, app/src/builders/trainload.js): pale, round-cornered, dark
 * letters. `tall` is how tall its letters may be and `wide` how long the word
 * may be: the sign is as big as its word.
 */
const sign = (id, text, { tall, wide, lead = '', rim = '#5b4636', anchor = 'centre', post = 0 }) => ({
  id, build: 'trainword', contact: false, castShadow: false,
  params: { text, lead, ink: INK, rim, tall, wide, anchor, post },
});
/** How tall a sign is, for letters `tall` (trainword draws it so). */
const signTall = (tall) => tall * 2.05;

/* ------------------------------------------------- the hello step's sign -- */

const helloPlaces = (x) => [on(-HELLO.setOff, HELLO.from + x), on(HELLO.stops, x)];
const SIGN_FOOT = RAIL + COACH.floor + 0.1;
/** The title's sign stands on the wagon on two short posts: this is the height of its middle. */
HELLO.signAt = SIGN_FOOT + HELLO.post + signTall(HELLO.sign) / 2;
objects.push(
  piece('titleWagon', { kind: 'wagon', long: HELLO.wagon, color: PAINTS[0] }, helloPlaces(HELLO.wagonAt), 'lesson'),
  {
    ...sign('title', 'व्यंजन', { tall: HELLO.sign, wide: 2.0, post: HELLO.post, rim: PAINTS[0] }),
    position: at(HELLO.from + HELLO.wagonAt, HELLO.signAt, TABLE.z),
    perform: { clock: 'lesson', exact: true, path: helloPlaces(HELLO.wagonAt).map((place) => ({ ...place, at: [place.at[0], HELLO.signAt, TABLE.z] })) },
  },
);
hello.show.push('engine', 'titleWagon', 'title');

/* ------------------------------------------- the small train of a group -- */

/**
 * The small train comes in from the right as the step begins and has stopped
 * `stops` seconds into it; then each coach hops in its turn, and all the
 * while the driver waves. The whole of it, engine and coaches, stands in the
 * middle of the page.
 */
const ROW = { from: 6.4, setOff: 1.3, stops: 2.1, hop: 0.11, hopAt: 2.6, hopEvery: 0.5, hopFor: 0.34 };
/** The board with the group's name, on its posts behind the track: how tall its letters are, how high its middle is, where it stands, when it comes up. */
const BOARD = { tall: 0.21, y: 1.78, z: TABLE.z - 0.42, comes: 1.9 };
const rowEngines = new Map();
for (const [g, group] of GROUPS.entries()) {
  const many = group.letters.length;
  const small = SMALL[many];
  if (!small) throw new Error(`no size for a small train of ${many} coaches`);
  const pitch = (COACH.long + SMALL_COUPLING) * small;
  const gap = (ENGINE.long / 2 + COACH.long / 2 + SMALL_COUPLING) * small;
  // From the front of the engine to the back of the last coach: half of that is to either side of the middle.
  const whole = (ENGINE.long / 2) * small + gap + (many - 1) * pitch + (COACH.long / 2) * small;
  const engineAt = -whole / 2 + (ENGINE.long / 2) * small;
  const xOf = (i) => engineAt + gap + i * pitch;
  const begins = startOf(group.at), over = startOf(group.at + 1);
  // One small engine for the groups of five and one for the groups of four: each is a different size and stops in a different place.
  if (!rowEngines.has(many)) {
    const id = `rowEngine${many}`;
    const made = piece(id, { kind: 'engine', color: ENGINE_RED }, [on(-ROW.setOff, engineAt + ROW.from), on(ROW.stops, engineAt)], null, small);
    made.waves = [];
    rowEngines.set(many, made);
    objects.push(made);
  }
  const rowEngine = rowEngines.get(many);
  rowEngine.waves.push([begins + 0.2, over - 0.25]);
  group.show.push(rowEngine.id);
  group.letters.forEach((letter, i) => {
    const id = `row${letter.n + 1}`;
    const hop = ROW.hopAt + i * ROW.hopEvery;
    objects.push(piece(id, { kind: 'coach', char: letter.char, color: letter.paint }, [
      on(-ROW.setOff, xOf(i) + ROW.from), on(ROW.stops, xOf(i)),
      on(hop, xOf(i), 1, { arc: ROW.hop }), on(hop + ROW.hopFor, xOf(i)),
    ], null, small));
    group.show.push(id);
  });
  // The name of a group (क वर्ग) on a small board behind the track, as the name of a station is: it comes up once the train has stopped.
  // The last two groups have no name but their letters, and those are on the coaches: no board says them again.
  if (!group.name.includes('वर्ग')) continue;
  const board = {
    ...sign(`board${g + 1}`, group.name, { tall: BOARD.tall, wide: 1.4, post: BOARD.y - signTall(BOARD.tall) / 2 - TABLE.top - 0.02, rim: group.letters[0].paint, lead: inkOf(group.letters[0].paint) }),
    position: at(0, BOARD.y, BOARD.z),
    perform: { exact: true, path: [[0, TINY], [BOARD.comes, TINY], [BOARD.comes + 0.3, 1.08], [BOARD.comes + 0.46, 1]].map(([t, size]) => ({ t, at: [0, BOARD.y, BOARD.z], yaw: 0, size, stop: true })) },
  };
  objects.push(board);
  group.show.push(board.id);
}
for (const made of rowEngines.values()) { made.params.waves = windows(made.waves); delete made.waves; }

/* ------------------------------------------------------- what rides in -- */

/** The height a thing on the coach in front stands at: the top of the swollen coach's flat roof. */
const DECK = RAIL + (COACH.floor + COACH.tall + ROOF.high) * SWELL;
/** A little nearer the child than the middle of the coach: what stands near the front edge of the roof shows all of its foot to a child who looks up at it. */
const FRONT = 0.06;
/** How it comes up on the roof of the coach, growing as it comes, and goes again. */
const POP = { after: 0.3, up: 0.48, settle: 0.2, down: 0.26, deep: 0.14, over: 1.1 };
const ROCK = { swing: 4, every: 1.5 };
/** How long after its step begins a thing makes its own noise: after the voice, in every language. */
const SOUND_AFTER = 3.6;
/**
 * The word, on its sign beside the thing, to the child's right of it: how
 * tall its letters may be, how long it may be, how far its near edge is from
 * the thing, how high its middle is over the roof (the same for every word),
 * and when it comes.
 */
const WORD = { tall: 0.3, wide: 1.0, clear: 0.1, least: 0.56, y: 0.5, after: 0.55, z: TABLE.z + 0.12 };

function rider(id, spec, comes, goes) {
  const { model, build, params, yaw = 0, pitch = 0, roll = 0, lift = 0, dx = 0, dz = 0 } = spec;
  let scale = spec.scale ?? 1;
  /** How far it reaches to either side of the middle of the coach, and how tall it is: for the word beside it. */
  let half = spec.half, high = spec.high;
  if (model) {
    const made = library[model];
    if (!made) throw new Error(`${model} is not in the library`);
    const turned = (Math.abs(Math.cos((yaw * Math.PI) / 180)) * made.width) + (Math.abs(Math.sin((yaw * Math.PI) / 180)) * made.depth);
    if (!spec.scale) {
      const room = { ...FIT, ...spec.fit };
      // `grow`: for a model whose own measure is of it stretched out (a hare mid-leap, a top with its string).
      scale = r3(Math.min(room.tall / made.height, room.wide / turned) * (spec.grow ?? 1));
    }
    half ??= (turned * scale) / 2 + Math.abs(dx);
    high ??= made.height * scale;
  }
  const top = [r3(dx), r3(DECK + lift), r3(TABLE.z + FRONT + dz)];
  const inside = [top[0], r3(DECK + lift - POP.deep), top[2]];
  const place = (t, where, size, turn = 0) => ({ t: r3(t), at: where, yaw: yaw + turn, pitch, roll, size, stop: true });
  const path = [place(comes - 30, inside, TINY), place(comes + POP.after, inside, TINY)];
  const up = comes + POP.after + POP.up;
  path.push(place(up, top, POP.over), place(up + POP.settle, top, 1));
  const last = goes >= ends;
  const until = last ? ends + 3600 : goes;
  if (!spec.still) {
    // Rocking a very little from side to side while it rides, and square again before it goes.
    const from = up + POP.settle, room = Math.min(until, from + 40) - from - 0.2;
    const swings = Math.max(0, Math.floor(room / ROCK.every));
    for (let k = 0; k < swings; k += 1) path.push(place(from + (k + 0.5) * (room / swings), top, 1, (k % 2 ? -1 : 1) * ROCK.swing));
  }
  path.push(place(until, top, 1));
  if (!last) path.push(place(goes + POP.down, inside, TINY));
  const perform = { clock: 'lesson', exact: true, path };
  if (spec.bob) perform.bob = spec.bob;
  if (spec.hide) perform.hide = spec.hide;
  if (spec.clip) { perform.moves = { live: { clip: spec.clip } }; perform.play = [{ t: 0, move: 'live' }]; }
  if (spec.pose) { perform.moves = { live: { clip: spec.pose.clip, from: spec.pose.at, to: spec.pose.at } }; perform.play = [{ t: 0, move: 'live' }]; }
  // Its own noise, once the voice has said what it is.
  if (spec.sound) perform.calls = r3(comes + SOUND_AFTER);
  // `stretch`: a thin thing (a spoon) drawn wider than it is, so that its shape can be seen from the child's seat.
  const [sx, sy, sz] = spec.stretch ?? [1, 1, 1];
  return {
    id, ...(model ? { model } : { build, params }), contact: false,
    // `shadow: false`: a thing that hangs out over the front of its coach (a lotus, its leaves spread) would throw its shadow down the letter.
    ...(spec.shadow === false ? { castShadow: false } : {}),
    ...(spec.sound ? { sound: spec.sound } : {}),
    position: at(...inside), rotation: at(pitch, yaw, roll), scale: at(scale * sx, scale * sy, scale * sz),
    perform,
    half, high: (high ?? 0.9) + lift,
  };
}

/** The word beside what rides on the coach: its first letter in the paint of the coach, the rest dark. */
function word(id, letter, riders, comes, goes) {
  const half = Math.max(...riders.map((one) => one.half ?? 0));
  const x = Math.max(WORD.least, half + WORD.clear);
  const y = DECK + WORD.y;
  const where = [r3(x), r3(y), WORD.z];
  const place = (t, size) => ({ t: r3(t), at: where, yaw: 0, size, stop: true });
  const from = comes + WORD.after;
  const path = [place(comes - 30, TINY), place(from, TINY), place(from + 0.26, 1.08), place(from + 0.4, 1)];
  if (goes >= ends) path.push(place(ends + 3600, 1));
  else path.push(place(goes, 1), place(goes + 0.2, TINY));
  return {
    ...sign(id, letter.word, { tall: WORD.tall, wide: WORD.wide, lead: inkOf(letter.paint), rim: letter.paint, anchor: 'left' }),
    position: at(...where),
    perform: { clock: 'lesson', exact: true, path },
  };
}

for (const group of GROUPS) {
  const train = ['engine', ...group.letters.map((letter) => letter.coach)];
  let before = [];
  for (const letter of group.letters) {
    // The thing of the coach before is still going as this step begins.
    letter.show.push(...train, ...before);
    before = [];
    if (!letter.thing) continue;
    const comes = startOf(letter.thingStep), goes = startOf(letter.thingStep + 1);
    const riders = [letter.thing, ...(letter.more ?? [])].map((spec, k) => rider(`thing${letter.n + 1}${k ? `_${k + 1}` : ''}`, spec, comes, goes));
    const named = word(`word${letter.n + 1}`, letter, riders, comes, goes);
    for (const one of riders) { delete one.half; delete one.high; }
    objects.push(...riders, named);
    const shown = [...riders.map((one) => one.id), named.id];
    letter.thingShow.push(...train, ...shown);
    // Only inside the group: the step after a group's last thing is another train.
    if (letter.thingStep + 1 < group.ends) before = shown;
  }
}

/* ------------------------------------------------------------- the page -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the Hindi consonants are taught on (tools/build/vyanjan.js): one soft colour all round, overhead and underfoot, and across it a low table of light wood with a toy track. ' +
    'The lesson runs a toy train of letters along the track. It was the letter beach, where a letter hung small between two palms over a wide floor of sand. ' +
    'Written by tools/build/vyanjan.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-5 9 8', color: '#fff4e2', intensity: 2.1,
    _comment: "To the left of the child and behind them: the side of the train the child sees is in the light, and its shadow falls back and to the right.",
  },
  light: { sky: '#f4fbff', ground: '#ffe2b8', intensity: 0.35 },
  shadows: true,
  shadow: { extent: 12, mapSize: 3072, centre: at(0, 0, TABLE.z), contact: 0.3, _comment: 'The train is the only thing that throws a shadow, and the part of it the child looks at is a few metres wide.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#2c5f7e', strength: 0.3 } },
    { build: 'lettertrack', position: at(0, 0, TABLE.z), contact: false, params: { length: TABLE.length, top: TABLE.top, deep: TABLE.deep } },
  ],
};

/* ----------------------------------------------------------- the budget -- */

/** What the checker will count: every model placed, and again for its shadow. */
const placed = objects.filter((o) => o.model).reduce((sum, o) => sum + library[o.model].triangles, 0);
const meshes = objects.filter((o) => o.model).reduce((sum, o) => sum + library[o.model].meshes, 0);
const heaviest = Math.max(...GROUPS.flatMap((group) => group.letters).map((letter) => [letter.thing, ...(letter.more ?? [])].filter((s) => s?.model).reduce((sum, s) => sum + library[s.model].triangles, 0)));
const BUDGET = {
  triangles: Math.ceil((placed * 2) / 10000) * 10000 + 10000,
  drawCalls: Math.ceil((meshes + 2) / 10) * 10 + 10,
  why:
    `Thirty consonants each have one thing that rides on their coach, and the checker counts all of them as if they were on the page at once (${placed.toLocaleString()} triangles, and as many again for their shadows). ` +
    `They never are: a step shows the one thing of the coach in front, ${heaviest.toLocaleString()} triangles at the most, and the train itself is a few plain painted blocks.`,
};

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: NEXT,
  notes: NOTES,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps, ${ends} s; ${placed.toLocaleString()} triangles of models placed`);
