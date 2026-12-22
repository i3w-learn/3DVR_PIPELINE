#!/usr/bin/env node
/**
 * Lay the "balloon ride" lesson out over the land under the balloon.
 *
 *   node tools/build/balloonride.js     rewrites app/lessons/evs-ukg-balloon-ride.json
 *
 * The child sits in the basket of a hot air balloon (app/stages/balloonsky.json)
 * and is never moved: the lesson is what they see when they look down over
 * the edge. "Hello kids! We are in a hot air balloon…" first, over open
 * grass. Then ONE thing at a time is laid on the land below, with an arrow
 * standing over it and its name over the arrow, in solid letters and in
 * Hindi, while the voice says what it is: the river, the fields, the village,
 * the road with a bus on it. Then all four together ("how tiny they look
 * from up here!"), and after that the three things up in the sky with the
 * child, one at a time: another balloon, a cloud, the sun.
 *
 * The land is thirty metres down and a thing on it is a hundred metres or
 * more away, so a name is not hung near the child: it stands over its thing,
 * out there, and is as many metres tall as it needs to be to be read from
 * the basket. Seen from the basket it is the size a name always is.
 *
 * The sun is low and to the side, so a house or a bus throws a long dark
 * shadow across the grass, on ground the child is looking down on.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (evs-ukg-balloon-ride-s03.mp3). The sentences of steps 6 to 9 are the ones
 * the lesson has always had, word for word. Step 1 is the old first line
 * with "Hello kids!" before it, and steps 2 to 5 are new.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-balloon-ride';
const STAGE = 'balloonsky';

/** The height of the land, in metres: thirty under the basket floor. The stage lays its grass at the same height. */
const LAND = -30;
/** How high the child's eyes are over the basket floor. */
const EYE = 1.2;

/**
 * A name, for each metre it hangs away from the child: how tall its letters
 * are, how thick, how tall the Hindi card under them is, the room between
 * card and letters, and the most room the letters may take from side to side.
 */
const NAME = { letter: 0.075, deep: 0.028, card: 0.07, gap: 0.016, widest: 0.5 };

/** The arrow over a thing on the land, for each metre it is away: how long it is, and the room between its tail and the name. */
const ARROW = { long: 0.085, room: 0.03 };

/** "Hello kids!": what we are in, written on the sky in front of the basket. */
const HELLO = {
  word: 'HOT AIR BALLOON', hindi: 'गरम हवा का गुब्बारा', color: '#c2185b',
  // Where the Hindi card's foot is: straight ahead, a little over the horizon. Three words, so it may be wider than a name.
  spot: [0, 4.6, -40], widest: 0.9,
  say: {
    en: 'Hello kids! We are in a hot air balloon. Look down over the edge of the basket.',
    hi: 'नमस्ते बच्चो! हम गरम हवा के गुब्बारे में हैं। टोकरी के किनारे से नीचे देखो।',
  },
};

/**
 * The four things on the land, in the order they are shown. `spot` is the
 * place on the land the arrow points at, "x z", and `over` is how high over
 * the land its tip stops: just over the water, or just over the roofs.
 */
const RIVER = {
  key: 'river', word: 'RIVER', hindi: 'नदी', color: '#0d3c8c',
  // It comes from behind the child's left shoulder and winds away to the horizon.
  points: ['-96 20', '-70 -45', '-50 -95', '-62 -150', '-36 -215', '-58 -300', '-20 -420', '-60 -600', '-30 -900'],
  width: 15,
  spot: [-51, -104], over: 1.5,
  say: { en: 'This is a river. Its water flows on and on.', hi: 'यह नदी है। इसका पानी बहता रहता है।' },
};

const FIELDS = {
  key: 'fields', word: 'FIELDS', hindi: 'खेत', color: '#1b5e20',
  // The middle of the quilt, and how big it is across and away.
  centre: [2, -92], width: 60, depth: 38,
  spot: [2, -94], over: 1.5,
  say: { en: 'These are fields. Farmers grow our food here.', hi: 'ये खेत हैं। किसान यहाँ हमारे लिए अनाज उगाते हैं।' },
};

const VILLAGE = {
  key: 'village', word: 'VILLAGE', hindi: 'गाँव', color: '#ad1457',
  // Every house is nearly twice as big as it is in life: from up here that is what lets a door and a roof be told apart.
  scale: 1.9,
  // model, x, z, and how it is turned in degrees. They stand round an open square with a tree in it.
  houses: [
    ['realverandahouse', -12, -122, 20],
    ['realthatchhouse', 10, -119, -30],
    ['realoldhouse', 27, -134, 12],
    ['realmudhouse', -20, -143, 70],
    ['realbrickshop', 3, -147, 0],
    ['realthatchhouse', 26, -156, 140],
    ['realmudhouse', -34, -128, -15],
  ],
  // The trees that stand among the houses: x, z, and how tall each is, in metres.
  trees: [[3, -134, 12], [42, -120, 11], [-6, -163, 12], [44, -148, 10], [-38, -112, 11]],
  tree: 'realmangotreefar',
  spot: [3, -134], over: 15,
  say: { en: 'This is a village. People live in these houses.', hi: 'यह गाँव है। इन घरों में लोग रहते हैं।' },
};

const ROAD = {
  key: 'road', word: 'ROAD', hindi: 'सड़क', color: '#d84315',
  // It comes from behind the child's right shoulder; it runs straight where the bus is.
  points: ['80 30', '64 -40', '53 -78', '52 -124', '60 -170', '36 -240', '52 -340', '20 -480', '50 -650', '20 -900'],
  width: 9,
  // The bus: in its own half of the road, and as much bigger than life as the houses are.
  bus: { model: 'realbus', spot: [54.6, -101], scale: 1.5, turn: 1 },
  spot: [54.6, -101], over: 5.4,
  say: { en: 'This is a road. A bus is going along it.', hi: 'यह सड़क है। इस पर एक बस जा रही है।' },
};

/** All four together: the lesson's old second line. */
const BELOW = {
  say: { en: 'Down below — a river, fields and houses. How tiny they look from up here!', hi: 'नीचे नदी, खेत और घर कितने छोटे दिख रहे हैं!' },
};

/**
 * The three things up in the sky with the child. `spot` is where the thing
 * is, "x y z"; `name` is where the foot of its name is.
 */
const SKY = [
  {
    key: 'other', word: 'BALLOON', hindi: 'गुब्बारा', color: '#6a1b9a',
    object: { model: 'realballoon', scale: '1.2 1.2 1.2' },
    // Off to the left, a little lower than we are, as the lesson has always had it.
    spot: [-13, -6, -32], name: [-13, 7.3, -32],
    say: { en: 'Look — another balloon is flying over there.', hi: 'वह देखो, एक और गुब्बारा उड़ रहा है।' },
  },
  {
    key: 'nearcloud', word: 'CLOUD', hindi: 'बादल', color: '#00695c',
    // A bank of soft white puffs, a few metres off the basket: "right beside us".
    object: { build: 'stormcloud', params: { width: 14, depth: 6, height: 4, puffs: 60, size: 5.5, top: '#ffffff', base: '#dfe6ee', opacity: 0.97, drift: 0.5, gather: 1.2, seed: 6 } },
    spot: [10, 2.4, -22], name: [10, 9.4, -22],
    say: { en: 'The clouds are right beside us.', hi: 'बादल हमारे बिल्कुल पास हैं।' },
  },
  {
    key: 'sun', word: 'SUN', hindi: 'सूरज', color: '#d42a20',
    // High in front and to the right, where the child can see it without turning round, as the lesson has always had it. (The light on the land comes from further round to the right: see the stage.)
    object: { build: 'sunglow', params: { radius: 9 } },
    spot: [134.8, 132.7, -233.5], name: [16.4, 15.8, -44.9],
    say: { en: 'And up above, the sun is shining.', hi: 'और ऊपर सूरज चमक रहा है।' },
  },
];

/**
 * How long a step stays up, in milliseconds; `content:timing` lengthens any
 * its clip outlasts, and a step the lesson always had keeps the time it had.
 */
const LENGTH = { hello: 10000, thing: 8000, below: 9000, sky: 8000 };

/**
 * The checker adds up every model the lesson places, and twice over because
 * the land has sun shadows. See `why`.
 */
const BUDGET = {
  triangles: 120000,
  drawCalls: 60,
  distinctProps: 4,
  why:
    'Under the standard caps, and written down because the checker does not see all of it. What it sees is about 52,000 triangles: seven houses of five kinds, five trees, the bus and the other balloon, with everything that throws a shadow counted twice. ' +
    'What it does not see is the land: 61 far trees drawn as one batch (742 triangles each, 45,000 in all, none drawn for shadows) and about 10,000 for the grass, hills, river, fields and road. Together about 107,000. ' +
    'A village is houses, and one house alone is not a village; each is a model of its own so that each throws its own shadow.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const ids = (list) => list.map((made) => made.id);
const degrees = (radians) => (radians * 180) / Math.PI;

/** How a thing at `x z` has to be turned to face the child, in degrees. */
const facing = (x, z) => degrees(Math.atan2(-x, -z));

/**
 * A name in the air, facing the child: the word in solid letters, and its
 * Hindi on a card under it, the card's foot at `x y z`. It is sized by how
 * far off it hangs.
 */
function name(key, { word, hindi, color, widest = NAME.widest }, [x, y, z]) {
  const far = Math.hypot(x, z);
  const turn = facing(x, z);
  const rotation = `0 ${n3(turn)} 0`;
  // The way the letters run: to the child's right.
  const along = [Math.cos((turn * Math.PI) / 180), -Math.sin((turn * Math.PI) / 180)];

  // The letters have no space among them, so three words are three sets of letters side by side.
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const GAP = 0.5;
  const words = word.split(' ');
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + GAP * (words.length - 1);
  const height = Math.min(NAME.letter * far, Math.floor(((widest * far) / perMetre) * 100) / 100);
  const card = NAME.card * far;
  let left = -(perMetre * height) / 2;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + GAP * height;
    return {
      id: `word${key}${i === words.length - 1 ? '' : `Part${i + 1}`}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: Number(n3(height)), depth: Number(n3(NAME.deep * far)), drop: Number(n3(height * 1.5)), color, float: true, shadow: false, spacing: SPACING },
      position: at(x + along[0] * middle, y + card + NAME.gap * far, z + along[1] * middle),
      rotation,
    };
  });
  return {
    made: [
      ...letters,
      {
        id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: hindi, height: Number(n3(card)), card: '#fff3b0' },
        position: at(x, y, z),
        rotation,
        arrive: 'pop',
      },
    ],
    top: y + card + NAME.gap * far + height,
  };
}

/** The arrow over a place on the land and the name over the arrow: "this one". */
function pointOut(thing) {
  const [x, z] = thing.spot;
  const far = Math.hypot(x, z);
  const tip = LAND + thing.over;
  const long = ARROW.long * far;
  const arrow = {
    id: `arrow${cap(thing.key)}`, build: 'partarrow', contact: false, castShadow: false,
    params: { length: Number(n3(long)), from: 90 },
    position: at(x, tip, z),
  };
  // The arrow nudges up and down by a part of its length; the name hangs clear of that.
  return [arrow, ...name(cap(thing.key), thing, [x, tip + long * 1.16 + ARROW.room * far, z]).made];
}

/** A model standing on the land at `x z`, `tall` metres high or `scale` times its size. */
function onLand(id, model, [x, z], { scale, tall, turn = 0 }) {
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);
  const k = scale ?? tall / size.height;
  return {
    id, model,
    scale: at(k, k, k),
    position: at(x, LAND, z),
    rotation: `0 ${n3(turn)} 0`,
    // The dark patch the lesson lays under a thing is a flat sheet on the ground, and from this far two flat sheets flicker. The sun's shadow does the job.
    contact: false,
  };
}

/** Something flat laid on the land. */
const laid = (id, build, params, [x, z] = [0, 0]) => ({
  id, build, params, position: at(x, LAND, z), contact: false, castShadow: false,
});

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];

// "Hello kids! We are in a hot air balloon.": its name on the sky, over open grass.
const hello = name('Hello', HELLO, HELLO.spot).made;
objects.push(...hello);
step(HELLO.say, LENGTH.hello, { show: ids(hello) });

// The four things on the land: what each is made of.
const river = [laid('river', 'ribbonbelow', { kind: 'river', points: RIVER.points, width: RIVER.width })];
const fields = [laid('fields', 'fieldsbelow', { width: FIELDS.width, depth: FIELDS.depth, cols: 4, rows: 3, row: 0.9, seed: 7 }, FIELDS.centre)];
const village = [
  ...VILLAGE.houses.map(([model, x, z, turn], i) => onLand(`house${i + 1}`, model, [x, z], { scale: VILLAGE.scale, turn })),
  ...VILLAGE.trees.map(([x, z, tall], i) => onLand(`villageTree${i + 1}`, VILLAGE.tree, [x, z], { tall, turn: i * 77 })),
];
const road = [
  laid('road', 'ribbonbelow', { kind: 'road', points: ROAD.points, width: ROAD.width }),
  onLand('bus', ROAD.bus.model, ROAD.bus.spot, ROAD.bus),
];
const land = [[RIVER, river], [FIELDS, fields], [VILLAGE, village], [ROAD, road]];

// "This is a river.": the one thing, alone on the land, with the arrow and its name over it.
for (const [thing, made] of land) {
  const sign = pointOut(thing);
  objects.push(...made, ...sign);
  step(thing.say, LENGTH.thing, { show: [...ids(made), ...ids(sign)] });
}

// "Down below — a river, fields and houses.": all four, and no names: the voice names them.
const below = land.flatMap(([, made]) => ids(made));
step(BELOW.say, LENGTH.below, { show: below });

// "Look — another balloon…": the land stays as it is now, and one thing in the sky is named.
for (const thing of SKY) {
  const object = { id: thing.key, ...thing.object, position: at(...thing.spot), contact: false, castShadow: false };
  const named = name(cap(thing.key), thing, thing.name).made;
  objects.push(object, ...named);
  step(thing.say, LENGTH.sky, { show: [...below, object.id, ...ids(named)] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A ride in a hot air balloon. The child sits in the basket and is never moved; the lesson is what they see over its edge. "Hello kids! We are in a hot air balloon…" first, over open grass. ' +
    'Then one thing at a time is laid on the land thirty metres below, with an arrow over it and its name over the arrow in solid letters and in Hindi, while the voice says what it is: the river, the fields, the village, the road with a bus on it. ' +
    'Then all four together, and then the three things up in the sky with the child, one at a time: another balloon, a cloud, the sun. The sun is low and to the side, so a house throws a long dark shadow across the grass. ' +
    'Steps 6 to 9 say what the lesson has always said, so their clips are the old ones (under new numbers); step 1 is the old first line with "Hello kids!", and steps 2 to 5 are new. ' +
    'Laid out by tools/build/balloonride.js on app/stages/balloonsky.json (the basket of the sky demo over a real land; the demo\'s own place is left alone): change words and places there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
