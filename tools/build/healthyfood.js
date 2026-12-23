#!/usr/bin/env node
/**
 * Lay the "which is healthy food" game out on a table at home.
 *
 *   node tools/build/healthyfood.js     rewrites app/lessons/evs-lkg-healthy-food.json
 *                                       and app/stages/foodstudio.json
 *
 * A lesson where the child answers (template `sort`). It was played on the
 * fruit seller's table in the market, then on a blue box in a blue room, then
 * at a table with a long white plate, a pale boy, green ticks in rings and a
 * burger. Now:
 *
 *   - a wall and floor of one warm cream, with a soft light on the wall, and
 *     nothing else in the room;
 *   - a table of light wood close in front of the child, and across the back
 *     of it a low wooden bench;
 *   - a steel thali leaning on the bench, with rice, sabzi and two rotis in
 *     it: an Indian meal that the game adds to;
 *   - the words HEALTHY FOOD over it all, small, with the Hindi on a card
 *     under them, in the same way of writing as every other lesson;
 *   - "Hello kids! Healthy food makes us strong.": a girl with two plaits and
 *     a wide smile stands behind the bench, the thali in front of her full
 *     (apple, tomato, carrot and dal on it, a banana and a glass of milk
 *     beside it). She waves, and at "makes us strong" holds up both arms to
 *     show how strong she is: what is said is seen;
 *   - each question: three big things in a row on the bench, the voice asks
 *     which is healthy food, and the child touches it. A healthy thing they
 *     touch glows, hops and flies to the thali at once, in their own headset,
 *     and the other healthy one rocks to say "me too". When the class has
 *     had time to answer, a golden light comes up behind each healthy thing
 *     and it hops; the thing that is NOT healthy goes pale, shrinks and slips
 *     away behind the bench; and the two healthy things fly to the thali;
 *   - so the thali fills: two things more each time. When they land the girl
 *     comes up from behind the bench, laughing, and claps; after the last two
 *     she shows her strong arms again, over the full thali.
 *
 * Two of each three are healthy and one is not: a packet of chips, a bottle
 * of cola, a lollipop. The one that is not gets no cross and nothing that
 * tells a child off (see app/src/templates/sort.js): it only goes away. No
 * tick and no ring anywhere: the light, the hop and the thali say "yes".
 *
 * The table, the bench, the thali and its meal, the girl, the lights, the
 * paling and what a touch sets going are `foodtable`; the glass of milk, the
 * carrot, the tomato, the dal, the chips and the cola are drawn (`fooddrawn`): both in
 * app/src/builders/foodlife.js.
 *
 * The question is the lesson's old one, word for word, so its recorded voice
 * is kept; no thing is named by the voice, so the things could change. The
 * words are written HERE, in English and Hindi (`say`); Marathi and Odia come
 * from raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, shelfThing } from '../lib/shelf.js';

const LESSON = 'evs-lkg-healthy-food';
const STAGE = 'foodstudio';

/** The words: the red of a tomato. */
const WORD = '#e2532a';
/** The one colour of the room: a warm cream. */
const PAGE = '#fff1d6';

/** Where the child's eyes are. Must match the stage's `start`. */
const EYE = [0, 1.25, 0.2];
const RAD = Math.PI / 180;

/**
 * The table: how high its top is, where its front and back edges are, how
 * wide it is. Its front edge is as near as a thing may be (1.2 m).
 */
const TABLE = { top: 0.66, near: -1, far: -2.75, wide: 3.7 };

/** The bench across the back of the table: where its front is, how high it is over the table, how wide. */
const BENCH = { front: -1.9, high: 0.4, wide: 3.5 };
/** The top of the bench: what the row of three stands on. A little under the child's eyes, so the three are seen from the side and whole. */
const SHELF = TABLE.top + BENCH.high;

/**
 * The thali: where its front edge touches the table, how big it is from its
 * middle, and how far it leans back (degrees) to rest on the bench. Leaning,
 * the child sees into it; lying flat on the table it was a thin silver line.
 */
const THALI = { x: 0, front: -1.1, r: 0.44, tilt: 26 };
/** The green mat the thali is on: where its near and far edges are, and how wide it is. */
const MAT = { near: -1.06, far: -1.84, wide: 2.3 };
/** What is always on the thali: x, z (the thali's own: right, and towards the child) and how big from its middle. */
const MEAL = { rice: [0, -0.21, 0.11], sabzi: [0.22, -0.13, 0.1], roti: [-0.17, 0.17, 0.13] };

const LEAN = THALI.tilt * RAD;
const MID = [THALI.x, TABLE.top + THALI.r * Math.sin(LEAN) + 0.004, THALI.front - THALI.r * Math.cos(LEAN)];
/** A place on the thali: `u` metres to the child's right of its middle and `v` metres up its slope, on its floor. */
const onThali = (u, v) => {
  const f = 0.012 * THALI.r + 0.003;
  return [MID[0] + u, MID[1] + v * Math.sin(LEAN) + f * Math.cos(LEAN), MID[2] - v * Math.cos(LEAN) + f * Math.sin(LEAN)];
};

/** The row of three: how far off it stands, and where each thing is (metres right of the middle). */
const ROW = { z: -2.22, places: [-1.17, 0, 1.17] };

/** The words: where they are, how tall the letters and the Hindi card are and how high each stands. */
const WORDS = { x: 0, z: -3.4, letter: 0.23, letterAt: 2.88, hindi: 0.23, hindiAt: 2.59, gap: 0.5 };

/** How high the foot of a name card may be over the thing in the middle of the row, to stay clear of the words. */
const NAME_TOP = 1.86;
/** How big the names are beside the app's own size for them. */
const NAMES = 0.52;

/** The girl: where she stands, how big her head is from its middle (she is as big as the food is big), and how far under the floor her feet are: she is seen from the chest up, over the bench. */
const CHILD = { x: 0, z: -3.05, head: 0.46, sunk: 0.42 };

/**
 * A question, second by second: the answer is shown at `answer` (the first
 * light and hop, and `next` seconds on the second); at `back` the thing that
 * is not healthy goes pale, shrinks and slips away; at `hop` the first
 * healthy thing sets off for the thali (`hopNext` on, the second), taking
 * `hopTakes` seconds; at `cheer` the girl comes up; and at `glad` everything
 * that has come to the thali hops for joy, one after another (`gladNext`
 * apart).
 */
const WHEN = { answer: 7.2, next: 0.45, back: 8.05, hop: 8.5, hopNext: 0.35, hopTakes: 0.85, cheer: 9.6, glad: 10.25, gladNext: 0.09 };

/**
 * The things. `healthy` says which they are. `size` is how big each is in
 * the row, in metres (far bigger than life, so each is plain from where the
 * child sits): the longest side of a downloaded thing, a drawn thing's own
 * measure. `tilt` tips a thing that lies flat up to face the child (`foot` is
 * how wide its foot is beside its top, when it is narrower there: a tipped
 * katori rests on the edge of its foot, and was floating); `yaw` turns it. `home` is where a healthy thing goes: `on` the thali (right of
 * its middle, and up its slope) or `at` a place on the table beside it, and
 * how big it is there. `name` is what the headset shows when the child
 * touches the right one.
 *
 * The milk, the carrot, the tomato, the dal, the chips and the cola are drawn
 * (`draw`).
 * `wide`, `tall` and `deep` say how big a drawn thing is for each metre of
 * its `size`.
 *
 * The thing that is not healthy stands in a different place in each row.
 */
const THINGS = {
  apple: { model: 'realapplewhole', size: 1, healthy: true, home: { on: [-0.03, -0.02], size: 0.2 }, name: { en: 'Apple', hi: 'सेब' } },
  carrot: { draw: 'carrot', size: 1.2, wide: 1, tall: 0.43, deep: 0.5, healthy: true, home: { on: [0.08, -0.26], size: 0.33 }, name: { en: 'Carrot', hi: 'गाजर' } },
  milk: { draw: 'milk', size: 0.98, wide: 0.56, tall: 1, deep: 0.56, healthy: true, home: { at: [0.7, -1.42], size: 0.36 }, name: { en: 'Milk', hi: 'दूध' } },
  banana: { model: 'realbanana', size: 1.05, tilt: 65, healthy: true, home: { at: [-0.74, -1.42], size: 0.42, tilt: 40 }, name: { en: 'Banana', hi: 'केला' } },
  tomato: { draw: 'tomato', size: 0.86, wide: 1, tall: 0.86, deep: 1, healthy: true, home: { on: [0.22, -0.08], size: 0.19 }, name: { en: 'Tomato', hi: 'टमाटर' } },
  dal: { draw: 'dal', size: 0.92, tilt: 52, wide: 1, tall: 0.33, deep: 1, foot: 0.54, healthy: true, home: { on: [-0.22, 0.13], size: 0.21 }, name: { en: 'Dal', hi: 'दाल' } },
  chips: { draw: 'chips', size: 1.05, wide: 0.74, tall: 1.08, deep: 0.4, name: { en: 'Chips', hi: 'चिप्स' } },
  cola: { draw: 'cola', size: 1.1, wide: 0.35, tall: 1, deep: 0.35, name: { en: 'Cola', hi: 'कोला' } },
  lollipop: { model: 'reallollipop', size: 1.12, yaw: 90, shadow: false, name: { en: 'Lollipop', hi: 'लॉलीपॉप' } },
};
/** The healthy six, in the order their ids on the thali are numbered. */
const HOME = ['milk', 'apple', 'dal', 'tomato', 'carrot', 'banana'];

/** The step that says hello: the girl, and the thali full. */
const HELLO = {
  length: 10500,
  /** The seconds at which she waves, shows her arms ("makes us strong") and holds her hands out over the thali; and at which the things hop, one after another. */
  waves: [0.15, 1.8], shows: [2.1, 5], gives: [5.4, 8.3], hops: [1.25, 5.9], hopNext: 0.13,
  say: {
    en: 'Hello kids! Healthy food makes us strong. Let us find the healthy food.',
    hi: 'नमस्ते बच्चो! सेहतमंद खाना हमें ताक़तवर बनाता है। चलो, सेहतमंद खाना ढूँढ़ें।',
  },
};

/** The question, asked three times, each time over a new row. It is the lesson's old line, word for word. */
const ASK = { en: 'Which of these is healthy food? Touch it.', hi: 'इनमें से सेहतमंद खाना कौन सा है? उसे छुओ।' };
const ROWS = [
  ['apple', 'chips', 'carrot'],
  ['milk', 'banana', 'cola'],
  ['lollipop', 'tomato', 'dal'],
];
const LENGTH = 12000;

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(v.toFixed(3));

/* ---------------------------------------------------------- the words -- */

/** HEALTHY FOOD: the two words side by side in solid, shallow letters, and the Hindi under them. No board and no card. */
function words(text, hindi) {
  const parts = text.split(' ');
  const wide = (word) => 1 / letterHeight(font, word, Infinity, 1);
  const across = (parts.reduce((sum, word) => sum + wide(word), 0) + WORDS.gap * (parts.length - 1)) * WORDS.letter;
  let left = -across / 2;
  const letters = parts.map((word) => {
    const width = wide(word) * WORDS.letter;
    const middle = left + width / 2;
    left += width + WORDS.gap * WORDS.letter;
    return {
      build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: WORDS.letter, depth: 0.04, drop: 0, color: WORD, float: false, shadow: false, spacing: SPACING },
      position: at(WORDS.x + middle, WORDS.letterAt, WORDS.z),
    };
  });
  const under = {
    build: 'glyph', contact: false, castShadow: false,
    params: { char: hindi, height: WORDS.hindi, bare: true, ink: '#7a3214' },
    position: at(WORDS.x, WORDS.hindiAt, WORDS.z),
  };
  return [...letters, under];
}

/* -------------------------------------------------------- the things -- */

/** How many times its own size a downloaded thing is drawn in the row. */
const rowScale = (name) => Number(shelfThing(library, 'x', THINGS[name], 0, 0, 0, { width: THINGS[name].size, height: THINGS[name].size, depth: THINGS[name].size }).scale.split(' ')[0]);

/** How deep a thing is (towards the child) when it is `size` big: what a tipped thing swings on. */
function deepOf(name, k = 1) {
  const what = THINGS[name];
  if (what.draw) return what.deep * what.size * k;
  return (what.yaw ? library[what.model].width : library[what.model].depth) * rowScale(name) * k;
}

/** How tall and how wide a thing stands in the row. */
function standsOf(name) {
  const what = THINGS[name];
  const a = (what.tilt ?? 0) * RAD;
  if (what.draw) return { tall: what.tall * what.size * Math.cos(a) + what.deep * what.size * Math.sin(a), wide: what.wide * what.size };
  const { width, height, depth } = library[what.model];
  const s = rowScale(name);
  return { tall: (depth * Math.sin(a) + height * Math.cos(a)) * s, wide: (what.yaw ? depth : width) * s };
}

/**
 * Where a thing is and how it is turned (a "pose"): in the row at place `i`,
 * or at home. `size` is how big it is beside its size in the row.
 */
function inRow(name, i) {
  const what = THINGS[name];
  const lift = (deepOf(name) / 2) * (what.foot ?? 1) * Math.sin((what.tilt ?? 0) * RAD);
  return { at: [ROW.places[i], SHELF + lift, ROW.z], pitch: what.tilt ?? 0, yaw: what.yaw ?? 0, size: 1 };
}
function atHome(name) {
  const what = THINGS[name], { home } = what;
  const size = home.size / what.size;
  if (home.on) return { at: onThali(...home.on), pitch: THALI.tilt, yaw: what.yaw ?? 0, size };
  const lift = (deepOf(name, size) / 2) * Math.sin((home.tilt ?? 0) * RAD);
  return { at: [home.at[0], TABLE.top + lift, home.at[1]], pitch: home.tilt ?? 0, yaw: what.yaw ?? 0, size };
}

/**
 * One thing of the lesson, `big` times its size in the row, standing as
 * `pose` says. Nothing here gets a ring or a dark patch under it: the owner
 * of these lessons has ruled rings out, and the sun draws each thing's
 * shadow. However it comes in is told by its part (`perform`), or it is
 * simply there: never by `arrive`, which is no size at all for a moment, and
 * in a game where everything can be touched the box a touch is tried against
 * was sometimes measured at that moment.
 */
function thing(id, name, pose, big = 1) {
  const what = THINGS[name];
  const base = what.draw
    ? { id, build: 'fooddrawn', params: { what: what.draw, size: r3(what.size * big) } }
    : { id, model: what.model, scale: at(...Array(3).fill(rowScale(name) * big)) };
  // The thin stick of the lollipop threw a shadow of dashes along the bench: it throws none.
  return { ...base, position: at(...pose.at), rotation: `${pose.pitch} ${pose.yaw} 0`, ring: 0.01, contact: false, ...(what.shadow === false ? { castShadow: false } : {}), name: what.name };
}

/** A place on a path: second `t`, standing as `pose` says, `k` times as big as the pose's own size. */
const spot = (t, pose, more = {}, k = 1) => ({ t: r3(t), at: pose.at.map(r3), yaw: pose.yaw, pitch: pose.pitch, size: r3(pose.size * k), stop: true, ...more });

/** A small hop on the spot, beginning at second `t`: it gathers, goes up `high` metres and lands softly. */
const hop = (t, pose, high, takes = 0.42) => [
  spot(t - 0.1, pose),
  spot(t, pose, { arc: high, squash: 0.88 }),
  spot(t + takes, pose, { squash: 0.88 }),
  spot(t + takes + 0.14, pose),
];

/** A thing that is at home from the first moment of its step: the pose it is drawn at is its whole size. */
const settled = (pose) => ({ ...pose, size: 1 });

/* ----------------------------------------------------------- the room -- */

/** The lights behind the healthy things of each question, and the things that are not healthy: gathered as the steps are laid out. */
const halos = [], treats = [];

/* ---------------------------------------------------------- the steps -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];

// "Hello kids!": the thali, full. Each thing hops as "healthy food" is said, one after another, and once more as the girl holds her hands out over it.
{
  const full = HOME.map((name, i) => {
    const home = atHome(name), here = settled(home);
    const path = [spot(0, here)];
    for (const t of HELLO.hops) path.push(...hop(t + HELLO.hopNext * i, here, 0.08, 0.36));
    path.push(spot(90, here));
    return { ...thing(`h${i + 1}`, name, home, home.size), perform: { exact: true, stretch: 0.2, path } };
  });
  objects.push(...full);
  step(HELLO.say, HELLO.length, { show: full.map((one) => one.id) });
}

// The questions.
const landed = [];
ROWS.forEach((names, r) => {
  // What has come to the thali already, from the questions before: it is simply there.
  const before = landed.map((name) => `c${HOME.indexOf(name) + 1}`);

  let k = 0;
  const row = [];
  names.forEach((name, i) => {
    const what = THINGS[name];
    const id = `r${r + 1}o${i + 1}`;
    const here = inRow(name, i);
    // Every thing says hello with a small hop as the row is first seen, left to right.
    const path = [spot(0, here), ...hop(0.3 + 0.16 * i, here, 0.14)];

    if (what.healthy) {
      const shown = WHEN.answer + WHEN.next * k, off = WHEN.hop + WHEN.hopNext * k;
      k += 1;
      // A happy hop as its light comes up; then to the thali, getting smaller as it goes.
      const there = atHome(name);
      path.push(
        ...hop(shown, here, 0.2),
        spot(off - 0.12, here),
        spot(off, here, { arc: 0.45, squash: 0.86 }),
        spot(off + WHEN.hopTakes, there, { squash: 0.84 }),
        spot(off + WHEN.hopTakes + 0.16, there),
        ...hop(WHEN.glad + WHEN.gladNext * HOME.indexOf(name), there, 0.07, 0.34),
        spot(90, there),
      );
      // Its light: behind its middle, a good deal bigger than it is.
      const { tall, wide } = standsOf(name);
      halos.push(r + 2, id, r3(here.at[0]), r3(SHELF + tall / 2), r3(ROW.z - 0.3), r3(Math.max(tall, wide) * 2.1), shown, off);
      landed.push(name);
    } else {
      // Not healthy: it goes pale (`foodtable`), shrinks back to the far edge of the bench, and slips away behind it. No cross.
      const back = { ...here, at: [here.at[0], here.at[1], TABLE.far + 0.2] };
      const down = { ...here, at: [here.at[0], TABLE.top - 0.9, TABLE.far - 0.45] };
      path.push(spot(WHEN.back, here), spot(WHEN.back + 0.6, back, {}, 0.55), spot(WHEN.back + 1.05, down, {}, 0.3), spot(90, down, {}, 0.3));
      treats.push(id);
    }
    const one = { ...thing(id, name, here), perform: { exact: true, stretch: 0.22, path } };
    // Where its name goes when it is touched. Over a tall thing at the side it would touch the words HEALTHY FOOD:
    // it goes a little further out. Over the thing in the middle it stays under those words (`NAME_TOP`), and is
    // not pushed to one side, over the thing that stands next to it.
    const { tall } = standsOf(name);
    if (what.healthy && !here.at[0]) one.labelAt = at(0, Math.min(SHELF + tall + 0.04, NAME_TOP), ROW.z);
    else if (what.healthy && tall > 0.85) one.labelAt = at(here.at[0] * 1.22, SHELF + tall + 0.1, ROW.z);
    row.push(one);
  });

  const answer = row.filter((one, i) => THINGS[names[i]].healthy).map((one) => one.id);
  objects.push(...row);
  step(ASK, LENGTH, { show: [...before, ...row.map((one) => one.id)], answer });
});

// What has come to the thali, for the questions after: the same thing in the same place as the one that flew there.
for (const name of landed) {
  const i = HOME.indexOf(name);
  if (!steps.some((one) => one.show.includes(`c${i + 1}`))) continue;
  const home = atHome(name), here = settled(home);
  // It hops for joy with the two that have just landed beside it.
  const path = [spot(0, here), ...hop(WHEN.glad + WHEN.gladNext * i, here, 0.07, 0.34), spot(90, here)];
  objects.push({ ...thing(`c${i + 1}`, name, home, home.size), perform: { exact: true, stretch: 0.2, path } });
}

const stage = {
  id: STAGE,
  _comment:
    'The table the healthy food game is played at (tools/build/healthyfood.js): a room of one warm cream all round, overhead and underfoot, with a soft light on the wall and nothing else in it. ' +
    'A table of light wood stands close in front of the child, a low wooden bench across the back of it, and a steel thali leaning on the bench with rice, sabzi and rotis in it; the words HEALTHY FOOD are over it, and a girl comes up behind the bench (`foodtable`, app/src/builders/foodlife.js). ' +
    'The lesson puts the things to eat on the bench and the thali. It was a table with a long white plate, a blue box in a blue room, and before that the fruit market. ' +
    'Written by tools/build/healthyfood.js: change it there and lay the lesson out again; do not edit this file.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.8 },
  sun: {
    position: '-4 9 8',
    color: '#fff3df',
    intensity: 2.0,
    _comment: 'To the left of the child and behind them: the front of everything on the table is in the light, and its shadow falls back and to the right.',
  },
  light: { sky: '#fffaf0', ground: '#ffe3bd', intensity: 0.45 },
  shadows: true,
  shadow: {
    extent: 9, mapSize: 3072, centre: '0 0 -2', contact: 0.26, contactLift: r3(SHELF + 0.005),
    _comment: 'contactLift is the height of the top of the bench. Nothing of this lesson has a dark patch or a ring under it; the sun draws the shadows.',
  },
  start: { position: at(...EYE), facing: 0 },
  names: { size: NAMES },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#9a6a3a', strength: 0.32 } },
    // The table, the bench, the thali and the girl are part of the room and not things of the lesson: in a game where
    // every thing of the lesson can be touched, a child must not be able to "answer" with the table.
    {
      id: 'foodtable', build: 'foodtable', position: '0 0 0', contact: false,
      params: {
        ...TABLE,
        bench: [BENCH.front, BENCH.high, BENCH.wide],
        mat: [MAT.near, MAT.far, MAT.wide],
        thali: [THALI.x, THALI.front, THALI.r, THALI.tilt],
        ...MEAL,
        glow: [0, 1.95, -3.75, 6, 0.8],
        child: [CHILD.x, CHILD.z, CHILD.head, CHILD.sunk],
        hello: 1, cheer: 1 + ROWS.length, cheerAt: WHEN.cheer,
        waves: HELLO.waves, shows: HELLO.shows, gives: HELLO.gives,
        treats, dimAt: WHEN.back, dimTo: 0.6,
        halos, leaveAt: WHEN.hop,
      },
    },
    ...words('HEALTHY FOOD', 'सेहतमंद खाना'),
  ],
};

const lesson = {
  id: old.id,
  template: 'sort',
  stage: STAGE,
  notes:
    'A touch-the-answer game at a table of light wood in a room of one warm cream (app/stages/foodstudio.json). ' +
    'A steel thali leans on a low bench at the back of the table, with rice, sabzi and rotis always in it. ' +
    '"Hello kids!" first: a girl with two plaits stands behind the bench, the thali full in front of her (apple, tomato, carrot and dal on it, a banana and a glass of milk beside it). She waves, and at "makes us strong" holds up both arms. ' +
    'Then three big things in a row on the bench and "Which of these is healthy food? Touch it.", three times; two of each three are healthy and one is not (chips, cola, lollipop). ' +
    'A healthy thing a child touches glows, hops and flies to the thali at once in their own headset, with its name (English and Hindi) over it for a moment, and the other healthy one rocks to invite the next touch; a touch on the thing that is not healthy only makes it shake. ' +
    `${WHEN.answer} seconds into each question a golden light comes up behind each healthy thing and it hops; then the thing that is not healthy goes pale, shrinks and slips away behind the bench (no cross), and the two healthy things fly to the thali. ` +
    'So the thali fills, two things at a time; each time the girl comes up from behind the bench, laughing, and claps, and after the last two she shows her strong arms again. No tick and no ring anywhere. ' +
    'The table, bench, thali, girl, lights and what a touch does are `foodtable`, and the milk, carrot, tomato, dal, chips and cola are drawn by `fooddrawn` (app/src/builders/foodlife.js). ' +
    'Words and layout both come from tools/build/healthyfood.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
