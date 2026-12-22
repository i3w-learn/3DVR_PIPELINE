#!/usr/bin/env node
/**
 * Lay the "up and down" lesson out on the park lawn.
 *
 *   node tools/build/updown.js     rewrites app/lessons/math-nur-up-down.json
 *
 * One of the opposites (see tools/build/bigsmall.js, which was the first, and
 * tools/lib/lawn.js, which they share). "Hello kids!", then a kite UP in the
 * sky, a ball DOWN on the grass, and the two together; then a pigeon up on a
 * bird house and a pigeon down on the lawn, so the child sees that up and
 * down are about where a thing is and not about kites.
 *
 * The word hangs where the thing is: UP is high, over the kite, and DOWN is
 * low, just over the ball. The child looks up for one and down for the other,
 * which is the lesson done with the head.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`);
 * Marathi and Odia come from raw/translations/. A clip is named after its
 * step (math-nur-up-down-s03.mp3), so adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SIZE_COLOURS, lawnPlan } from '../../app/src/builders/size-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'math-nur-up-down';
const plan = lawnPlan();

/** The two words, both written the same size, each always in its own colour. */
const WORDS = {
  up: { word: 'UP', hindi: 'ऊपर', color: SIZE_COLOURS.first, style: 'even' },
  down: { word: 'DOWN', hindi: 'नीचे', color: SIZE_COLOURS.second, style: 'even' },
};

/** The title over the lawn at the start and the end. */
const TITLE = { words: ['up', 'down'], hindi: 'ऊपर और नीचे' };

/** A kite swings a little way to each side, as one does on its string; a ball on the grass turns right round. */
const SWING = { period: 7, swing: 18 };
const SPIN = 14;

/**
 * The things, and how tall each is, in metres. All are bigger than life, to
 * be seen from a school bench: the pigeon is three times its size.
 *
 * The two pigeons are one bird in two places, each looking about as a
 * pigeon does (`clip` is the model's own movement), and turned to face one
 * another.
 */
const THINGS = {
  kite: { model: 'realdiamondkite', tall: 1.8, face: 15, turn: SWING },
  ball: { model: 'realsoccerball', tall: 0.85, face: 20, turn: SPIN },
  birdhouse: { model: 'realbirdtable', tall: 2.4, face: 20 },
  pigeonUp: { model: 'realpigeon2', tall: 1, face: 60, clip: 'Animation' },
  pigeonDown: { model: 'realpigeon2', tall: 1, face: -60, clip: 'Animation' },
};

/**
 * Where things are. `sky` is how high the foot of a thing in the air is. A
 * thing that is up is far back, where the child sees it and its word without
 * craning; a thing that is down is near, where the child looks down on it.
 */
const SKY = 1.8;
const SPOTS = {
  hello: { up: { x: -2.7, y: 1.3, z: -5.8 }, down: { x: 2.1, z: -4.2 } },
  alone: { up: { x: 0, y: SKY, z: -5.6 }, down: { x: 0, z: -3.9 } },
  both: { up: { x: -1.9, y: SKY, z: -5.6 }, down: { x: 1.7, z: -4.0 } },
  birds: { house: { x: -1.7, z: -5.2 }, down: { x: 1.6, z: -3.8 } },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 6500, one: 6000, both: 7000, bye: 10500 };

/** As for big and small: the checker counts everything placed at once and twice over, and the park needs eight models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 8,
  why:
    'The checker counts everything the lesson places at once, and twice over because the park has sun shadows; a step shows at most a kite and a ball, or a bird house and two pigeons. ' +
    'Eight models stand in the park (mango tree, big old tree, bench, fence, park shelter, sunflower, marigold, daisies) where a place is allowed four: a park that is one kind of tree on bare grass is a field. ' +
    'The eight together are under 6 MB, and this one park serves all the opposites lessons.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

/** A thing in the air: it stands on nothing, so it has no dark patch under it; its own sun shadow falls far off on the lawn. */
const inAir = (id, name, spot) => thing(id, name, spot, { contact: false });

/** A thing standing on top of another: on its `top`, and the same way off. */
function onTop(id, name, under) {
  const [x, , z] = under.position.split(' ').map(Number);
  return thing(id, name, { x, y: under.top, z }, { contact: false });
}

// Everything the lesson places.
const heading = title('Title', TITLE);

// The kite and the ball together under the title.
const kiteHello = inAir('kiteHello', 'kite', SPOTS.hello.up);
const ballHello = thing('ballHello', 'ball', SPOTS.hello.down);

// Each alone in the middle: the kite high and far, the ball low and near.
const kite = inAir('kite', 'kite', SPOTS.alone.up);
const kiteWord = label('Kite', 'up', kite);
const ball = thing('ball', 'ball', SPOTS.alone.down);
const ballWord = label('Ball', 'down', ball);

// The two together, a word by each.
const kiteToo = inAir('kiteToo', 'kite', SPOTS.both.up);
const kiteTooWord = label('KiteToo', 'up', kiteToo);
const ballToo = thing('ballToo', 'ball', SPOTS.both.down);
const ballTooWord = label('BallToo', 'down', ballToo);

// Two pigeons: one up on the bird house, one down on the lawn.
const birdhouse = thing('birdhouse', 'birdhouse', SPOTS.birds.house);
const pigeonUp = onTop('pigeonUp', 'pigeonUp', birdhouse);
const pigeonUpWord = label('PigeonUp', 'up', pigeonUp);
const pigeonDown = thing('pigeonDown', 'pigeonDown', SPOTS.birds.down);
const pigeonDownWord = label('PigeonDown', 'down', pigeonDown);

const placed = [
  ...heading, kiteHello, ballHello,
  kite, ...kiteWord, ball, ...ballWord,
  kiteToo, ...kiteTooWord, ballToo, ...ballTooWord,
  birdhouse, pigeonUp, ...pigeonUpWord, pigeonDown, ...pigeonDownWord,
];
const objects = strip(placed);

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, with a kite up and a ball down.
step(
  { en: 'Hello kids! Today we will learn up and down.', hi: 'नमस्ते बच्चो! आज हम ऊपर और नीचे सीखेंगे।' },
  LENGTH.hello, { show: ids([...heading, kiteHello, ballHello]) },
);

// One thing up, alone.
step(
  { en: 'The kite is up in the sky.', hi: 'पतंग ऊपर आसमान में है।' },
  LENGTH.one, { show: ids([kite, ...kiteWord]) },
);

// One thing down, alone.
step(
  { en: 'The ball is down on the grass.', hi: 'गेंद नीचे घास पर है।' },
  LENGTH.one, { show: ids([ball, ...ballWord]) },
);

// The two together, each by its word.
step(
  { en: 'The kite is up. The ball is down.', hi: 'पतंग ऊपर है। गेंद नीचे है।' },
  LENGTH.both, { show: ids([kiteToo, ...kiteTooWord, ballToo, ...ballTooWord]) },
);

// Two things of one kind: the pigeon up on the bird house first…
step(
  { en: 'This pigeon is up.', hi: 'यह कबूतर ऊपर है।' },
  LENGTH.one, { show: ids([birdhouse, pigeonUp, ...pigeonUpWord]) },
);

// …then the pigeon down on the lawn.
step(
  { en: 'And this pigeon is down.', hi: 'और यह कबूतर नीचे है।' },
  LENGTH.both, { show: ids([birdhouse, pigeonUp, ...pigeonUpWord, pigeonDown, ...pigeonDownWord]) },
);

// The end: the title again, and the child is sent looking up and looking down.
step(
  { en: 'Up, and down. Now look up. What is up? Now look down. What is down?', hi: 'ऊपर, और नीचे। अब ऊपर देखो। ऊपर क्या है? अब नीचे देखो। नीचे क्या है?' },
  LENGTH.bye, { show: ids([...heading, kiteHello, ballHello]) },
);

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'sizepark',
  // The opposites run on, one lesson into the next, as the letters do on the beach.
  next: 'math-nur-one-many',
  notes:
    'Up and down on the park lawn. "Hello kids!" first, under the two words. Then a kite up in the sky (UP), a ball down on the grass (DOWN), and the two together; ' +
    'then a pigeon up on a bird house, and a pigeon down on the lawn; then the title again, and the child is told to look up and to look down. ' +
    'UP is always orange and hangs high; DOWN is always purple and hangs low. A thing in the air throws its sun shadow far off on the lawn, which is how the child sees it is up. ' +
    'Everything is bigger than life (the pigeon three times), or it could not be seen. ' +
    'Words and layout both come from tools/build/updown.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
