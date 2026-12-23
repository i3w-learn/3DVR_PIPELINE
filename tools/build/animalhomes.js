#!/usr/bin/env node
/**
 * Lay the "who lives where" lesson out: six animals, each at its own home.
 *
 *   node tools/build/animalhomes.js     rewrites app/stages/basera.json
 *                                       and app/lessons/evs-lkg-animal-habitats.json
 *
 * The sheet's topic is "Animals and their homes: dog in kennel, bird in nest,
 * lion in den, fish in water". An animal is shown where it belongs, with its
 * home beside it, and it is SEEN to go home while the voice says where it
 * lives:
 *
 *   hello     the village house in its yard ("we live in a house"), a dog
 *             trotting in and a cow
 *   SPARROW   on a leafy bough, its nest a hop away   NEST   it hops along and settles in it; three young ones put their heads up
 *   DOG       on the grass, its kennel beside it      KENNEL it walks in, turns round and looks out of the door
 *   BEE       in the air by a bough                   HIVE   it flies in at the hive's door, two more after it, and looks out
 *   LION      on dry leaves, a cave behind it         DEN    it stands in the mouth of the cave
 *   COW       alone on the grass                      SHED   it walks in under the roof and stands in the straw at its manger
 *   FISH      three in a pond cut through             WATER  they swim its length and back
 *
 * Only ONE name is up at a time: the animal's over the animal, then the
 * home's over the home. When the animal is home a warm light comes up in the
 * doorway behind it.
 *
 * ## Homes made to order
 *
 * The homes are built for this lesson (app/src/builders/basera.js), bright
 * and open, because a home from the library is a thing to look at from
 * outside: a kennel of dark worn wood, a barn with its doors shut, a cave
 * with a mine's timber frame, a hive with no way in, a pond seen from above
 * as dark water with scraps of orange in it. Each stands in its own bare
 * place, with no second house or fence behind it, and animal and home
 * together fill about half of what the child sees.
 *
 * ## Four places in one land
 *
 * A lion does not live in a village yard, nor a fish. The land (basera,
 * "a place to roost") is four places hundreds of metres apart, far past the
 * fog, so nothing of one is seen from another: the yard, a meadow (the
 * bough, and to either side of it the kennel and the shed), the dry leaves
 * of a jungle, and grass for the pond. Each step says which the child
 * is in (`stand`); from one place to the next the view goes dark and comes
 * back (app/src/behaviours/travel.js). The child never turns: every place is
 * laid out in front of them.
 *
 * ## The words
 *
 * There is no voice for a new sentence. The eleven lines the lesson always
 * had are said as they were, in the same order. The fish has one line more,
 * which was recorded for the water animals lesson ("This is a fish. The fish
 * swims in the water."), word for word in all four languages;
 * tools/build/carry-clips.js copies that recording to this lesson's clip
 * name. English and Hindi are written HERE (`say`); Marathi and Odia come
 * from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-lkg-animal-habitats';
const STAGE = 'basera';

/**
 * How far to the right each place is put. The lesson begins in the yard.
 * The kennel and the shed are in the same meadow as the bough, sixteen metres
 * to either side of it: far enough that the view goes dark on the way from
 * one to the next (travel.js), so each animal and its home is a picture of
 * its own, and none is seen from another because a step shows only its own.
 */
const PLACE = { yard: 0, tree: 300, kennel: 316, shed: 284, jungle: 600, pond: 900 };

/** Where in the yard the lesson begins, for "Hello kids!": in front of the house. Every other step is in the middle of its place. */
const HELLO = { x: -8.4, z: 1 };

/** The height of a seated child's eyes. */
const EYE = 1.25;

/** The card a Hindi word is written on, the same pale yellow in every lesson. */
const CARD = '#fff3b0';

/** The colour of each pair's two names: dark enough to read against the sky, the trees and the rocks. */
const COLOUR = { title: '#c2185b', sparrow: '#b3470f', dog: '#b85c00', bee: '#a8590a', lion: '#c2410c', cow: '#1565c0', fish: '#0b5cad' };

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();

const round = (v, places = 3) => Number(v.toFixed(places));
const rad = (degrees) => (degrees * Math.PI) / 180;

/** A spot in a place, as a lesson file writes it and as a part's path does. */
const spot = (place, x, y, z) => at(PLACE[place] + x, y, z);
const point = (place, x, y, z) => [round(PLACE[place] + x), round(y), round(z)];

/** `far` metres out of the front of a thing that stands at `x z` turned `yaw` degrees (0 faces the child). */
const ahead = ([x, z], yaw, far) => [x + far * Math.sin(rad(yaw)), z + far * Math.cos(rad(yaw))];

/** How much a model is grown to stand `tall` metres high. */
const grown = (model, tall) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return round(tall / library[model].height);
};

/* ---------------------------------------------------------------- stage -- */

/** A model stood in a place as part of that place. */
const prop = (place, model, x, z, { tall, yaw = 0, y = 0, ...more } = {}) => {
  const k = tall ? grown(model, tall) : 1;
  return { model, position: spot(place, x, y, z), rotation: `0 ${yaw} 0`, scale: at(k, k, k), ...more };
};

/** Grass that rises a little a long way off, round a place. */
const grassRound = (place, seed) => ({
  build: 'dunes', contact: false, castShadow: false, position: spot(place, 0, 0, 0),
  params: { texture: 'grass', radius: 115, inner: 32, height: 6, repeat: 38, arc: 360, facing: 0, seed, matte: true },
});

/** Mango trees a long way off, all round a place. */
const treesRound = (place, seed, count = 30) => ({
  build: 'treeline', contact: false, castShadow: false, position: spot(place, 0, 0, 0),
  params: { model: 'realmangotreefar', count, inner: 36, outer: 72, arc: 360, facing: 0, height: 10, seed },
});

/** The wooden fence of the yard: along the back and down both sides. */
const FENCE = { back: -18.9, left: -15.95, right: 10.15, front: 7, panel: 2.9 };
const fence = [];
for (let x = FENCE.left + FENCE.panel / 2; x < FENCE.right; x += FENCE.panel) fence.push(prop('yard', 'realfence', x, FENCE.back, { contact: false }));
for (let z = FENCE.back + FENCE.panel / 2; z < FENCE.front; z += FENCE.panel) {
  fence.push(prop('yard', 'realfence', FENCE.left, z, { yaw: 90, contact: false }));
  fence.push(prop('yard', 'realfence', FENCE.right, z, { yaw: 90, contact: false }));
}

/** The house of the yard: on the left of it, turned a little towards the middle. */
const HOUSE = { at: [-8.8, -12.2], yaw: 20 };

/** The pond, cut through and seen from the side: where its middle is, and how big the slice is. */
const POND = { x: 0, z: -3.2, width: 3.8, height: 1.75, depth: 1 };

const props = [
  // ------------------------------------------------------------ the yard
  grassRound('yard', 19),
  {
    build: 'path', contact: false, castShadow: false, position: spot('yard', (FENCE.left + FENCE.right) / 2, 0, (FENCE.back + FENCE.front) / 2),
    params: { length: FENCE.front - FENCE.back, width: FENCE.right - FENCE.left, kerb: 0, surface: 'plaster', tint: '#d2a97e', repeat: 26 },
    _comment: 'The beaten earth of the yard: pale, so that an animal and its shadow are clear on it.',
  },
  treesRound('yard', 43),
  {
    build: 'grassfield', contact: false, castShadow: false, position: spot('yard', 0, 0, 0),
    params: { count: 150, inner: 10.2, outer: 36, height: 0.34, seed: 37, avoid: ['-3 -6 13.4', '-9.5 -12.5 9.5', '4 -12.5 9.5', '-9.5 1 9.5', '4 1 9.5'] },
  },
  ...fence,
  prop('yard', 'realthatchhouse', HOUSE.at[0], HOUSE.at[1], { yaw: HOUSE.yaw, _comment: 'The house the yard belongs to ("we live in a house"). The lesson begins in front of it; the dog trots out from its door.' }),
  prop('yard', 'realbananaplant', -13.6, -15.6, { yaw: 40, contact: false }),
  prop('yard', 'realmangotree', -20, -22, { yaw: 150, tall: 7.4, contact: false, _comment: 'Behind the house and to the left: no tree stands where a name is written.' }),

  // ------------------------------------------------------------ the bough
  grassRound('tree', 41),
  { ...treesRound('tree', 7, 26), params: { ...treesRound('tree', 7, 26).params, inner: 48, outer: 80 }, _comment: 'Further off than round the other places: the kennel and the shed stand sixteen metres from the middle, and no tree is to come close to either.' },
  {
    build: 'grassfield', contact: false, castShadow: false, position: spot('tree', 0, 0, 0),
    params: { count: 130, inner: 5, outer: 30, height: 0.34, seed: 11, avoid: ['16 -3.5 5', '-16 -5 6.5'] },
    _comment: 'No tufts where the kennel and the shed stand, nor where the dog and the cow walk.',
  },

  // ------------------------------------------------------------ the rocks
  {
    build: 'dunes', contact: false, castShadow: false, position: spot('jungle', 0, 0, 0),
    params: { texture: 'dryleaves', radius: 115, inner: 30, height: 7, repeat: 40, arc: 360, facing: 0, seed: 5, matte: true },
    _comment: 'Fallen dry leaves underfoot, as in the Gir jungle in the dry season: the lion\'s country.',
  },
  {
    build: 'treeline', contact: false, castShadow: false, position: spot('jungle', 0, 0, 0),
    params: { model: 'realjungletreefar', count: 18, inner: 44, outer: 76, arc: 230, facing: 180, height: 13, seed: 3 },
    _comment: 'The jungle is behind the child and to both sides. In front, where the names are written, the trees are placed one by one (below).',
  },
  prop('jungle', 'realjungletreefar', -27, -30, { yaw: 80, contact: false }),
  prop('jungle', 'realjungletreefar', 44, -30, { yaw: 200, contact: false }),
  prop('jungle', 'realjungletreefar', 34, -12, { yaw: 20, contact: false }),
  prop('jungle', 'realbigjungletree', -15, -22, { yaw: 30, contact: false }),

  // ------------------------------------------------------------ the pond
  grassRound('pond', 29),
  { ...treesRound('pond', 13, 20), params: { ...treesRound('pond', 13, 20).params, arc: 230, facing: 180 }, _comment: 'No trees beyond the pond: the fish, the water and their names are seen against plain grass and sky.' },
  {
    build: 'grassfield', contact: false, castShadow: false, position: spot('pond', 0, 0, 0),
    params: { count: 130, inner: 4, outer: 30, height: 0.34, seed: 53, avoid: [`${POND.x} ${POND.z} ${POND.width / 2 + 2.2}`] },
  },
];

const stage = {
  id: STAGE,
  _comment:
    'Four places where animals live, for the "who lives where" lesson: a village yard with its house and fence (where the lesson says hello), ' +
    'bare grass under the sky (the sparrow and its nest on a bough, the bee and its hive, the dog and its kennel, the cow and its shed: the lesson brings each home with its animal), the dry leaves of a jungle (the lion and its den), and bare grass again for the pond (the fish). ' +
    'They are hundreds of metres apart and far past the fog, so nothing of one is seen from another. ' +
    'The lesson puts the child in one of them for each step (`stand`); from one to the next the view goes dark and comes back. ' +
    'One sky and one sun for all four: the sun is low on the child\'s left and a little behind them, so the side of an animal they see is the lit side and its shadow falls away to the right. ' +
    'WRITTEN BY tools/build/animalhomes.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116, _comment: 'Turned so the sun in the sky picture stands where the light comes from.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 38 },
  sun: { position: '-11.8 11.7 7', color: '#fff3e0', intensity: 1.5 },
  light: { sky: '#eef3f5', ground: '#b9ad94', intensity: 0.8, _comment: 'Plenty of light from the sky and back up off the ground: a shadow is soft and shows what stands in it.' },
  fog: { color: '#d6dfe4', near: 32, far: 112 },
  shadows: true,
  shadow: { extent: 16, mapSize: 4096, centre: '0 0 -6', contactLift: 0.02, _comment: 'From behind the child to the shed, the furthest thing an animal walks to.' },
  start: { position: at(HELLO.x, EYE, HELLO.z), facing: 0 },
  props,
};

/* --------------------------------------------------------------- lesson -- */

/** A model in the lesson, `tall` metres high, standing at `x y z` of a place and turned `yaw`. */
const thing = (id, place, model, tall, [x, y, z], yaw, more = {}) => {
  const k = grown(model, tall);
  return { id, model, position: spot(place, x, y, z), rotation: `0 ${round(yaw)} 0`, scale: at(k, k, k), ...more };
};

/** Something built to order (app/src/builders/basera.js), standing at `x y z` of a place and turned `yaw`. */
const made = (id, place, build, [x, y, z], yaw, params = {}, more = {}) => ({
  id, build, contact: false, params, position: spot(place, x, y, z), rotation: `0 ${round(yaw, 1)} 0`, ...more,
});

/** How far a thing at `x z` must be turned to face a child at `from`. */
const facing = (x, z, from = [0, 0]) => round(Math.atan2(from[0] - x, from[1] - z) / rad(1), 1);

/**
 * How big a name is, for each metre it is away: every name in the lesson
 * then looks the same size to the child, the far SHED as the near NEST.
 * The letters are shallow and stand square to the way the child looks, so a
 * name is flat and level in the picture and never shows its own edge.
 */
const NAME = { letters: 0.09, card: 0.058, lift: 0.014, deep: 0.1 };

/**
 * A name in solid letters with its Hindi on a card under it, in a place.
 * `foot` is the foot of the card. `size` makes one name a little smaller
 * than the rule (a home's name that would stand too high); `widest` keeps a
 * long word in its room.
 */
function sign(key, place, word, hindi, color, { x, foot, z, size = 1, widest = Infinity, wait = 0, from = [0, 0] }) {
  const far = Math.hypot(x - from[0], z - from[1]);
  const height = Math.floor(letterHeight(font, word, NAME.letters * far * size, widest) * 100) / 100;
  const k = height / (NAME.letters * far);
  const card = round(NAME.card * far * k, 2);
  const lift = round(NAME.lift * far * k, 2);
  return [
    {
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height, depth: Math.max(0.02, round(height * NAME.deep, 2)), drop: 2, color, float: false, shadow: false, spacing: SPACING, ...(wait ? { wait } : {}) },
      position: spot(place, x, foot + card + lift, z),
    },
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: card, card: CARD },
      position: spot(place, x, foot, z),
      arrive: 'pop',
    },
  ];
}

/** A warm light that comes up in a doorway `wait` seconds into its step: somebody is home. */
const glow = (id, place, [x, y, z], yaw, width, height, wait, most = 0.7) => made(id, place, 'doorglow', [x, y, z], yaw, { width, height, wait, most }, { castShadow: false });

/** The pieces of each animal's own movement that its part uses. */
const MOVES = {
  dog: { walk: { clip: 'Animation', speed: 1.15 }, stand: { clip: 'Animation', from: 0, to: 0 } },
  cow: { walk: { clip: 'Armature|CombinedAnim|Base Layer.003', speed: 1 }, stand: { clip: 'Armature|CombinedAnim|Base Layer.001', speed: 1 } },
  lion: { look: { clip: 'Unreal Take', speed: 0.8 } },
  fish: { swim: { clip: 'Scene', speed: 1 } },
};

/* ---- hello: the yard --------------------------------------------------- */

const TITLE = { ahead: 7, foot: 3.3, widest: 6.4, most: 0.6, gap: 0.5 };
const heading = (() => {
  const words = ['ANIMAL', 'HOMES'];
  const wide = (text) => 1 / letterHeight(font, text, Infinity, 1);
  const perMetre = words.reduce((sum, text) => sum + wide(text), 0) + TITLE.gap;
  const height = Math.min(TITLE.most, Math.floor((TITLE.widest / perMetre) * 100) / 100);
  const card = round(height * (NAME.card / NAME.letters), 2);
  let left = -(perMetre * height) / 2;
  const z = HELLO.z - TITLE.ahead;
  const letters = words.map((text, i) => {
    const width = wide(text) * height;
    const middle = left + width / 2;
    left += width + TITLE.gap * height;
    return {
      id: `wordTitle${i + 1}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height, depth: round(height * NAME.deep, 2), drop: 2, color: COLOUR.title, float: false, shadow: false, spacing: SPACING },
      position: spot('yard', HELLO.x + middle, TITLE.foot + card + 0.1, z),
    };
  });
  return [
    ...letters,
    { id: 'hindiTitle', build: 'glyph', contact: false, castShadow: false, params: { char: 'जानवरों के घर', height: card, card: CARD }, position: spot('yard', HELLO.x, TITLE.foot, z), arrive: 'pop' },
  ];
})();

const DOG_TALL = 0.85;
const COW_TALL = 1.45;

// The dog trots out from the door of the house and stops, looking across the yard; the cow stands and looks about.
const helloDog = (() => {
  const door = ahead(HOUSE.at, HOUSE.yaw, library.realthatchhouse.depth / 2 + 0.9);
  const stop = [HELLO.x - 1.75, HELLO.z - 4.1];
  const p = ([x, z]) => point('yard', x, 0, z);
  return thing('helloDog', 'yard', 'realdog', DOG_TALL, [door[0], 0, door[1]], HOUSE.yaw, {
    perform: {
      moves: MOVES.dog,
      play: [{ t: 0, move: 'walk' }, { t: 4.3, move: 'stand', fade: 0.3 }],
      path: [{ t: 0, at: p(door) }, { t: 3.8, at: p([stop[0] - 0.15, stop[1] - 0.45]) }, { t: 4.4, at: p(stop), yaw: 40, stop: true }],
      exact: true,
    },
  });
})();
const helloCow = thing('helloCow', 'yard', 'zebu', COW_TALL, [HELLO.x + 2.9, 0, HELLO.z - 5.2], -52, { clip: MOVES.cow.stand.clip });

/* ---- the dog and its kennel -------------------------------------------- */

/** The kennel: cream with a red roof, in the open meadow, its door a little turned so the roof and a wall are seen. */
const KENNEL = { at: [-0.45, -4.05], yaw: 13, width: 1.45, depth: 1.9, wall: 1.2, rise: 0.7 };
const DOG = { at: [1.5, -3.1], yaw: -50 };
const kennel = made('kennel', 'kennel', 'petkennel', [KENNEL.at[0], 0, KENNEL.at[1]], KENNEL.yaw, { width: KENNEL.width, depth: KENNEL.depth, wall: KENNEL.wall, rise: KENNEL.rise }, { contact: true });

// "This is a dog.": it walks in from the right and stands.
const dog = thing('dog', 'kennel', 'realdog', DOG_TALL, [4.3, 0, -3.4], -90, {
  perform: {
    moves: MOVES.dog,
    play: [{ t: 0, move: 'walk' }, { t: 2.3, move: 'stand', fade: 0.3 }],
    path: [{ t: 0, at: point('kennel', 4.3, 0, -3.4) }, { t: 1.9, at: point('kennel', DOG.at[0] + 0.45, 0, DOG.at[1] - 0.1) }, { t: 2.4, at: point('kennel', DOG.at[0], 0, DOG.at[1]), yaw: DOG.yaw, stop: true }],
    exact: true,
  },
});

// "The dog lives in a kennel.": it walks round to the door, goes in, turns round inside and puts its head out.
const dogHome = (() => {
  const door = ahead(KENNEL.at, KENNEL.yaw, KENNEL.depth / 2 + 1.15);
  const inside = ahead(KENNEL.at, KENNEL.yaw, 0);
  // Home: it stands in the doorway, its head and front legs out in the sun.
  const out = ahead(KENNEL.at, KENNEL.yaw, KENNEL.depth / 2 - 0.15);
  const p = ([x, z]) => point('kennel', x, 0, z);
  return thing('dogHome', 'kennel', 'realdog', DOG_TALL, [DOG.at[0], 0, DOG.at[1]], DOG.yaw, {
    perform: {
      moves: MOVES.dog,
      play: [{ t: 0, move: 'stand' }, { t: 0.4, move: 'walk', fade: 0.2 }, { t: 3.7, move: 'stand', fade: 0.3 }, { t: 4.6, move: 'walk', fade: 0.2 }, { t: 5.3, move: 'stand', fade: 0.3 }],
      path: [
        { t: 0, at: p(DOG.at), yaw: DOG.yaw, stop: true },
        { t: 0.4, at: p(DOG.at), yaw: DOG.yaw, stop: true },
        { t: 2, at: p(door) },
        { t: 3.7, at: p(inside), yaw: KENNEL.yaw + 180, size: 1, stop: true },
        // It turns round in the dark, drawn small for that moment: it is longer than the kennel is wide.
        { t: 4.15, at: p(inside), yaw: KENNEL.yaw + 90, size: 0.6, stop: true },
        { t: 4.6, at: p(inside), yaw: KENNEL.yaw, size: 1, stop: true },
        { t: 5.3, at: p(out), yaw: KENNEL.yaw, size: 1, stop: true },
      ],
      exact: true,
    },
  });
})();
const kennelGlow = (() => {
  const [x, z] = ahead(KENNEL.at, KENNEL.yaw, -KENNEL.depth / 2 + 0.2);
  return glow('kennelGlow', 'kennel', [x, 0.05, z], KENNEL.yaw, 1.5, 1.5, 4.8, 0.8);
})();

const dogSign = sign('Dog', 'kennel', 'DOG', 'कुत्ता', COLOUR.dog, { x: DOG.at[0], foot: DOG_TALL + 0.3, z: DOG.at[1] - 0.1 });
// Over the front of the roof, where the ridge is nearest the child and so highest in their view.
const kennelSign = (() => {
  const [x, z] = ahead(KENNEL.at, KENNEL.yaw, KENNEL.depth / 2);
  return sign('Kennel', 'kennel', 'KENNEL', 'कुत्ताघर', COLOUR.dog, { x, foot: KENNEL.wall + KENNEL.rise + 0.4, z });
})();

/* ---- the cow and its shed ---------------------------------------------- */

/** The shed: open at the front, thatched, straw underfoot, in the open meadow. It is there when the cow goes home: while the cow is named, the cow has the meadow to itself. */
const SHED = { at: [0.2, -5.5], yaw: -4, width: 4.2, depth: 2.7, eave: 1.95, ridge: 2.8 };
const COW = { at: [-0.45, -3.3], yaw: 62 };
const shed = made('shed', 'shed', 'cowshed', [SHED.at[0], 0, SHED.at[1]], SHED.yaw, { width: SHED.width, depth: SHED.depth, eave: SHED.eave, ridge: SHED.ridge }, { contact: true, castShadow: false, arrive: 'fade', _comment: 'It throws no shadow: the cow under its roof stays in the light, and no dark patch lies beside it.' });

// "This is a cow.": it walks in from the left and stands.
const cow = thing('cow', 'shed', 'zebu', COW_TALL, [-5.2, 0, -3.9], 85, {
  perform: {
    moves: MOVES.cow,
    play: [{ t: 0, move: 'walk' }, { t: 3.3, move: 'stand', fade: 0.4 }],
    path: [{ t: 0, at: point('shed', -5.2, 0, -3.9) }, { t: 2.8, at: point('shed', COW.at[0] - 0.6, 0, COW.at[1] - 0.1) }, { t: 3.4, at: point('shed', COW.at[0], 0, COW.at[1]), yaw: COW.yaw, stop: true }],
    exact: true,
  },
});

// "The cow lives in a shed.": it walks round and in under the roof, turns and stands in the straw at its manger, seen from the side.
const cowHome = (() => {
  const p = (x, z) => point('shed', x, 0, z);
  const [sx, sz] = SHED.at;
  return thing('cowHome', 'shed', 'zebu', COW_TALL, [COW.at[0], 0, COW.at[1]], COW.yaw, {
    perform: {
      moves: MOVES.cow,
      play: [{ t: 0, move: 'stand' }, { t: 0.4, move: 'walk', fade: 0.3 }, { t: 5.3, move: 'stand', fade: 0.4 }],
      path: [
        { t: 0, at: p(...COW.at), yaw: COW.yaw, stop: true },
        { t: 0.4, at: p(...COW.at), yaw: COW.yaw, stop: true },
        { t: 1.7, at: p(sx + 0.9, sz + 2) },
        { t: 3.1, at: p(sx + 1.2, sz + 0.75) },
        { t: 4.3, at: p(sx + 0.85, sz - 0.1) },
        { t: 5.3, at: p(sx + 0.1, sz - 0.05), yaw: -82, stop: true },
      ],
    },
  });
})();
const shedGlow = glow('shedGlow', 'shed', [SHED.at[0], 0.1, SHED.at[1] - SHED.depth / 2 + 0.2], SHED.yaw, 4, 2.3, 4.8, 0.55);

// Well over the horns, which stand higher than the back.
const cowSign = sign('Cow', 'shed', 'COW', 'गाय', COLOUR.cow, { x: COW.at[0] + 0.1, foot: COW_TALL + 0.7, z: COW.at[1] - 0.1 });
const shedSign = sign('Shed', 'shed', 'SHED', 'गौशाला', COLOUR.cow, { x: SHED.at[0], foot: SHED.ridge + 0.46, z: SHED.at[1], size: 0.78 });

/* ---- the sparrow and its nest ------------------------------------------ */

/** The colour the bark is warmed to: a living tree, brown in the sun, not a burnt one. */
const BARK = '#6b3d1c';

/**
 * The bough the nest is on: a trunk on the child's left and one level limb
 * across in front of them, a little below their eyes, with bunches of fresh
 * leaves at the top of the trunk and at the limb's tip. Each point is
 * "x y z thickness"; the top of the limb is its y and its thickness together.
 */
const LIMB = { z: -1.9, top: 0.92 };
const boughNest = {
  id: 'boughNest', build: 'oldbough', contact: false, castShadow: false, position: spot('tree', 0, 0, 0),
  params: {
    limbs: [
      '-1.75 -0.15 -2.45 0.2, -1.7 0.45 -2.4 0.17, -1.62 0.9 -2.36 0.14, -1.66 1.5 -2.42 0.1, -1.85 2.1 -2.55 0.06, -1.98 2.6 -2.63 0.025',
      `-1.62 0.82 -2.36 0.12, -1.1 0.83 -2.1 0.1, -0.5 0.835 ${LIMB.z} 0.085, 0.3 0.84 ${LIMB.z} 0.08, 0.95 0.86 ${LIMB.z} 0.062, 1.45 0.95 ${LIMB.z - 0.05} 0.04, 1.8 1.1 ${LIMB.z - 0.1} 0.014`,
      '-1.1 0.83 -2.1 0.05, -1.34 1.2 -2.3 0.032, -1.4 1.5 -2.4 0.012',
      '-1.66 1.5 -2.42 0.06, -2.1 1.85 -2.6 0.04, -2.35 2.1 -2.7 0.015',
    ].join(' | '),
    warm: BARK,
    seed: 5,
  },
};
// The bunches are kept to the trunk's side and the limb's tip: the names of the bird and of its nest have clear sky.
const leavesNest = made('leavesNest', 'tree', 'leafclump', [0, 0, 0], 0, {
  clumps: '-1.98 2.72 -2.63 0.6, -2.45 2.15 -2.72 0.42, -1.62 2.2 -2.5 0.36, -1.42 1.56 -2.4 0.24, 1.86 1.18 -2.02 0.25',
  seed: 7,
}, { castShadow: false });

const NEST = { x: -0.42, tall: 0.42 };
const SPARROW = { x: 0.66, tall: 0.45 };
// The nest lies along the limb, sunk a little on to it.
const nest = thing('nest', 'tree', 'realnest', NEST.tall, [NEST.x, LIMB.top - 0.03, LIMB.z], 90, { contact: false });

/** A hop: gathers, springs and lands. `yaw` -90 looks at the child, 180 along the limb to the left. */
const hop = (t, x, y, yaw, arc) => ({ t, at: point('tree', x, y, LIMB.z), yaw, stop: true, squash: 0.88, ...(arc ? { arc } : {}) });

// "This is a sparrow.": it hops twice along the limb and looks at the child.
const sparrow = thing('sparrow', 'tree', 'realsparrow2', SPARROW.tall, [SPARROW.x + 0.5, LIMB.top, LIMB.z], -150, {
  contact: false,
  perform: {
    path: [
      hop(0, SPARROW.x + 0.5, LIMB.top, -150), hop(0.7, SPARROW.x + 0.5, LIMB.top, -150, 0.12), hop(1.05, SPARROW.x + 0.25, LIMB.top, -150),
      hop(1.6, SPARROW.x + 0.25, LIMB.top, -150, 0.12), hop(1.95, SPARROW.x, LIMB.top, -120),
      hop(3.6, SPARROW.x, LIMB.top, -120), hop(3.9, SPARROW.x, LIMB.top, -60),
    ],
    exact: true, stretch: 0.15,
  },
});

/** Where a bird sits in the cup of the nest. */
const CUP = LIMB.top + NEST.tall * 0.32;
/** Where the mother settles: on the right of the cup, her three young ones on the left of her. */
const SETTLE = NEST.x + 0.36;

// "The sparrow lives in a nest.": three hops along the limb, the last into the nest, where it settles.
const sparrowHome = thing('sparrowHome', 'tree', 'realsparrow2', SPARROW.tall, [SPARROW.x, LIMB.top, LIMB.z], -60, {
  contact: false, castShadow: false,
  perform: {
    path: [
      hop(0, SPARROW.x, LIMB.top, -60), hop(0.5, SPARROW.x, LIMB.top, -170, 0.14), hop(0.9, SPARROW.x - 0.28, LIMB.top, -170),
      hop(1.3, SPARROW.x - 0.28, LIMB.top, -170, 0.14), hop(1.7, SPARROW.x - 0.52, LIMB.top, -170),
      hop(2.2, SPARROW.x - 0.52, LIMB.top, -170, 0.3), hop(2.75, SETTLE, CUP + 0.05, -170),
      hop(3.6, SETTLE, CUP + 0.05, -170), hop(4, SETTLE, CUP + 0.02, -165),
    ],
    exact: true, stretch: 0.15,
  },
});

// Her three young ones put their heads up out of the nest to greet her, one after another.
const chicks = [[-0.44, 4.3], [-0.27, 4.65], [-0.1, 5]].map(([dx, t], i) => {
  const x = NEST.x + dx, low = CUP - 0.22, up = CUP + 0.07;
  const here = (y) => point('tree', x, y, LIMB.z + 0.05);
  // Each looks along the nest to where she sits, so its beak is seen from the side.
  return thing(`chick${i + 1}`, 'tree', 'realsparrow2', 0.2, [x, low, LIMB.z + 0.05], 0, {
    contact: false, castShadow: false,
    perform: {
      path: [
        { t: 0, at: here(low), size: 0.01, stop: true },
        { t, at: here(low), size: 0.01, stop: true },
        { t: t + 0.3, at: here(up + 0.03), size: 1, stop: true },
        { t: t + 0.5, at: here(up), size: 1, stop: true, squash: 0.9 },
        { t: t + 1.1, at: here(up + 0.03), size: 1, stop: true },
        { t: t + 1.7, at: here(up), size: 1, stop: true, squash: 0.9 },
      ],
      loop: [t + 0.5, t + 1.7], exact: true,
    },
  });
});

const sparrowSign = sign('Sparrow', 'tree', 'SPARROW', 'गौरैया', COLOUR.sparrow, { x: SPARROW.x + 0.06, foot: LIMB.top + SPARROW.tall + 0.14, z: LIMB.z });
const nestSign = sign('Nest', 'tree', 'NEST', 'घोंसला', COLOUR.sparrow, { x: NEST.x, foot: CUP + SPARROW.tall + 0.14, z: LIMB.z });

/* ---- the bee and its hive ---------------------------------------------- */

/** The bough the hive hangs from: its limb is over the child's eyes and stops short. The hive's name stands over the limb, and the bee and its name have the open sky on the right. */
const HANG = { x: -0.7, z: -2.1, limb: 1.64, thick: 0.08, tall: 0.94, stalk: 0.08 };
const boughHive = {
  id: 'boughHive', build: 'oldbough', contact: false, castShadow: false, position: spot('tree', 0, 0, 0),
  params: {
    limbs: [
      '-2.15 -0.15 -2.65 0.2, -2.1 0.6 -2.6 0.17, -2 1.3 -2.55 0.14, -2.04 1.9 -2.6 0.1, -2.2 2.4 -2.7 0.06, -2.3 2.8 -2.75 0.025',
      `-2 1.5 -2.55 0.12, -1.4 ${HANG.limb - 0.02} -2.3 0.1, ${HANG.x} ${HANG.limb} ${HANG.z} ${HANG.thick}, -0.2 ${HANG.limb + 0.03} ${HANG.z} 0.05, 0.15 ${HANG.limb + 0.1} ${HANG.z - 0.05} 0.028, 0.36 ${HANG.limb + 0.22} ${HANG.z - 0.1} 0.012`,
      '-2.04 1.9 -2.6 0.05, -2.5 2.15 -2.75 0.035, -2.75 2.35 -2.8 0.012',
    ].join(' | '),
    warm: BARK,
    seed: 9,
  },
};
const leavesHive = made('leavesHive', 'tree', 'leafclump', [0, 0, 0], 0, {
  clumps: '-2.32 2.8 -2.76 0.55, -2.8 2.38 -2.82 0.4, -1.95 2.42 -2.62 0.3, 0.3 1.97 -2.2 0.22',
  seed: 12,
}, { castShadow: false });

/** The foot of the hive: it hangs by its stalk from the underside of the limb, its door turned to the child. */
const HIVE_FOOT = HANG.limb - HANG.thick + 0.02 - HANG.stalk - HANG.tall;
const HIVE_YAW = facing(HANG.x, HANG.z);
const hive = made('hive', 'tree', 'skephive', [HANG.x, HIVE_FOOT, HANG.z], HIVE_YAW, { tall: HANG.tall, stalk: HANG.stalk });
/** The middle of the hive's round door, a spot in the air just outside it, and where a bee sits to look out of it. */
const DOOR = (() => {
  const tube = HANG.tall / (7 * 1.72 + 0.28);
  const high = HIVE_FOOT + tube * (1 + 2 * 1.72 - 0.86);
  const [x, z] = ahead([HANG.x, HANG.z], HIVE_YAW, HANG.tall * 0.44);
  const [ox, oz] = ahead([HANG.x, HANG.z], HIVE_YAW, HANG.tall * 0.44 + 0.34);
  const [px, pz] = ahead([HANG.x, HANG.z], HIVE_YAW, HANG.tall * 0.44 - 0.07);
  return { at: [x, high, z], out: [ox, high + 0.02, oz], peek: [px, high - 0.01, pz] };
})();

/** The bee: round, yellow and brown, as long as a child's forearm so that it is seen. Where it hangs in the air. */
const BEE = { long: 0.52, at: [1, 1.0, -1.9] };
const aBee = (id, [x, y, z], yaw, more) => made(id, 'tree', 'buzzbee', [x, y, z], yaw, { size: BEE.long }, more);
/** A bee hanging in the air: it drifts round a small ring and never quite stops. */
const hover = (place, [x, y, z], ring, seconds, yaw) => {
  const path = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    path.push({ t: round((seconds * i) / 8, 2), at: point(place, x + Math.cos(a) * ring, y + Math.sin(a * 2) * ring * 0.5, z + Math.sin(a) * ring * 0.6), yaw });
  }
  return { path, loop: [0, seconds] };
};

// "This is a bee.": it hangs in the air in front of the child, its face half turned to them.
/** How wide the ring is that the hanging bee drifts round. */
const DRIFT = 0.08;
const bee = aBee('bee', [BEE.at[0] + DRIFT, BEE.at[1], BEE.at[2]], -58, { perform: hover('tree', BEE.at, DRIFT, 3, -58) });

/** A bee's flight in at the door: to the air outside it, then in, growing small as it goes into the dark. */
const goIn = (t) => [
  { t, at: point('tree', ...DOOR.out), yaw: HIVE_YAW + 180, size: 0.8, stop: true },
  { t: t + 0.45, at: point('tree', ...DOOR.at), yaw: HIVE_YAW + 180, size: 0.34, stop: true },
  { t: t + 0.6, at: point('tree', DOOR.at[0], DOOR.at[1], DOOR.at[2] - 0.05), yaw: HIVE_YAW + 180, size: 0.01, stop: true },
];

// "The bee lives in a hive.": it flies across to the hive and in at the door, two more go in after it, and then it looks out of its own door.
const beeHome = aBee('beeHome', [BEE.at[0] + DRIFT, BEE.at[1], BEE.at[2]], -58, {
  perform: {
    path: [
      // From where the ring of the step before leaves it.
      { t: 0, at: point('tree', BEE.at[0] + DRIFT, BEE.at[1], BEE.at[2]), yaw: -58, size: 1, stop: true },
      { t: 0.5, at: point('tree', BEE.at[0], BEE.at[1] + 0.05, BEE.at[2]), yaw: -80, size: 1 },
      { t: 1.6, at: point('tree', 0.2, 1.08, -1.85), yaw: -100, size: 0.9 },
      ...goIn(2.4),
      { t: 5, at: point('tree', DOOR.at[0], DOOR.at[1], DOOR.at[2] - 0.05), yaw: HIVE_YAW, size: 0.01, stop: true },
      { t: 5.4, at: point('tree', ...DOOR.peek), yaw: HIVE_YAW, size: 0.7, stop: true },
    ],
    exact: true,
  },
});
/** Another bee: it hangs in the air on the right of the hive, then goes in at second `t`. */
const follower = (id, [x, y, z], t) => aBee(id, [x, y, z], -70, {
  castShadow: false,
  perform: {
    path: [
      { t: 0, at: point('tree', x, y, z), yaw: -70, size: 0.8, stop: true },
      { t: t * 0.5, at: point('tree', x + 0.07, y + 0.06, z), yaw: -70, size: 0.8, stop: true },
      { t: t - 0.9, at: point('tree', x, y, z), yaw: -80, size: 0.8, stop: true },
      ...goIn(t),
    ],
    exact: true,
  },
});
const hiveBees = [follower('beeTwo', [0.72, 1.48, -1.95], 3.3), follower('beeThree', [1.05, 0.8, -1.85], 4.2)];
const hiveGlow = glow('hiveGlow', 'tree', [DOOR.at[0], DOOR.at[1] - 0.26, DOOR.at[2] - 0.02], HIVE_YAW, 0.52, 0.52, 5, 0.9);

const beeSign = sign('Bee', 'tree', 'BEE', 'मधुमक्खी', COLOUR.bee, { x: BEE.at[0], foot: BEE.at[1] + 0.42, z: BEE.at[2] - 0.15 });
const hiveSign = sign('Hive', 'tree', 'HIVE', 'छत्ता', COLOUR.bee, { x: HANG.x, foot: HANG.limb + HANG.thick + 0.1, z: HANG.z });

/* ---- the lion and its den ---------------------------------------------- */

/** The den: a cave in sandy rocks, in the middle of the view, its dark mouth towards the child. */
const DEN = { at: [0, -5.2], yaw: 0, size: 0.9, top: 3.25 };
const den = made('den', 'jungle', 'rockden', [DEN.at[0], 0, DEN.at[1]], DEN.yaw, {}, { scale: at(DEN.size, DEN.size, DEN.size), contact: true });

const LION_TALL = 1.3;
const LION = { at: [2.1, -3.7], yaw: -58 };
// "This is a lion.": it stands on the dry leaves, the cave behind it.
const lion = thing('lion', 'jungle', 'reallion', LION_TALL, [LION.at[0], 0, LION.at[1]], LION.yaw, { arrive: 'fade', clip: MOVES.lion.look.clip });

// "The lion lives in a den.": it stands in the mouth of the cave, half out of the dark, and looks out.
const lionHome = (() => {
  const [x, z] = ahead(DEN.at, DEN.yaw, 1.15 * DEN.size);
  return thing('lionHome', 'jungle', 'reallion', LION_TALL, [x, 0, z], DEN.yaw - 6, { arrive: 'fade', clip: MOVES.lion.look.clip });
})();
const denGlow = glow('denGlow', 'jungle', [DEN.at[0], 0.05, DEN.at[1] + 0.42 * DEN.size], DEN.yaw, 2.6 * DEN.size, 2.4 * DEN.size, 4.6, 0.6);

const lionSign = sign('Lion', 'jungle', 'LION', 'शेर', COLOUR.lion, { x: LION.at[0], foot: LION_TALL + 0.25, z: LION.at[1] - 0.1 });
const denSign = sign('Den', 'jungle', 'DEN', 'माँद', COLOUR.lion, { x: DEN.at[0] - 0.2, foot: DEN.top * DEN.size + 0.14, z: DEN.at[1] - 0.45, size: 0.84 });

/* ---- the fish and its water -------------------------------------------- */

/** The pond, cut through: the fish in it are seen whole, from the side, against pale water. */
const pond = made('pond', 'pond', 'pondslice', [POND.x, 0, POND.z], 0, { width: POND.width, height: POND.height, depth: POND.depth }, { contact: false, castShadow: false });
/** The three swim as a little shoal: together to the right, round, and back, so no fish is ever in front of another. */
const FISH = { reach: 0.88, one: 3.4, turn: 0.7, lead: 1 };
/**
 * One of the shoal: always side-on to the child but for the moment it turns,
 * when it looks straight at them. `tall` is how big it is, `high` how far up
 * the water it swims, `back` how far behind the cut face, and `dx` its own
 * place in the shoal, left or right of the middle.
 */
const swimmer = (id, tall, high, back, dx) => {
  const a = FISH.reach, z = POND.z + POND.depth / 2 - back;
  const { one, turn, lead } = FISH;
  const all = 2 * (one + turn);
  // Its round: along to the right, turn, back to the left, turn.
  const marks = [
    { t: 0, x: -a, yaw: 90 }, { t: one, x: a, yaw: 90 }, { t: one + turn, x: a, yaw: -90 },
    { t: 2 * one + turn, x: -a, yaw: -90 }, { t: all, x: -a, yaw: 90 },
  ];
  const whereAt = (t) => {
    const i = marks.findIndex((m, n) => n < marks.length - 1 && t >= m.t && t <= marks[n + 1].t);
    const from = marks[i], to = marks[i + 1], k = (t - from.t) / (to.t - from.t);
    return { x: from.x + (to.x - from.x) * k, yaw: from.yaw + (to.yaw - from.yaw) * k };
  };
  const first = whereAt(lead);
  const stops = [{ t: 0, ...first }];
  for (const m of marks.slice(0, -1)) if (m.t > lead) stops.push({ ...m, t: m.t - lead });
  for (const m of marks.slice(0, -1)) if (m.t <= lead) stops.push({ ...m, t: m.t + all - lead });
  stops.push({ t: all, ...first });
  const path = stops.map((m) => ({ t: round(m.t, 2), at: point('pond', POND.x + dx + m.x, high, z), yaw: round(m.yaw, 1) }));
  return thing(id, 'pond', 'realgoldfish', tall, [POND.x + dx + first.x, high, z], first.yaw, {
    contact: false, castShadow: false,
    perform: { moves: MOVES.fish, play: [{ t: 0, move: 'swim' }], path, loop: [0, round(all, 2)], exact: true },
  });
};
const fishes = [swimmer('fish', 0.62, 0.4, 0.3, -0.51), swimmer('fishTwo', 0.66, 1.06, 0.6, -0.01), swimmer('fishThree', 0.56, 0.42, 0.42, 0.54)];
const lotus = thing('lotus', 'pond', 'reallotus', 0.22, [POND.x - 0.25, POND.height - 0.03, POND.z - 0.2], 40, { contact: false, castShadow: false });

const fishSign = sign('Fish', 'pond', 'FISH', 'मछली', COLOUR.fish, { x: -0.98, foot: POND.height + 0.3, z: POND.z });
/** The second on which "the water" is said, in every language: its name comes in then. */
const WATER_SAID = 1.8;
const waterSign = sign('Water', 'pond', 'WATER', 'पानी', COLOUR.fish, { x: 0.78, foot: POND.height + 0.3, z: POND.z, wait: WATER_SAID });
// The card under it waits as the letters do: it is no size at all until then.
{
  const card = waterSign[1];
  const [x, y, z] = card.position.split(' ').map(Number);
  delete card.arrive;
  card.perform = { path: [{ t: 0, at: [x, y, z], size: 0.001, stop: true }, { t: WATER_SAID, at: [x, y, z], size: 0.001, stop: true }, { t: WATER_SAID + 0.3, at: [x, y, z], size: 1, stop: true }], exact: true };
}

/* ---- the steps ---------------------------------------------------------- */

/** How long a step stays up, in milliseconds; a step is never shorter than it was. */
const LENGTH = { hello: 11500, animal: 6000, home: 8000, fish: 8500 };

/** Each pair: where it is, and what is seen while its animal is named and while its home is. */
const PAIRS = [
  {
    place: 'tree', both: [boughNest, leavesNest, nest],
    animal: [sparrow, ...sparrowSign], home: [sparrowHome, ...chicks, ...nestSign],
    is: { en: 'This is a sparrow.', hi: 'यह गौरैया है।' },
    lives: { en: 'The sparrow lives in a nest.', hi: 'गौरैया घोंसले में रहती है।' },
  },
  {
    place: 'kennel', both: [kennel],
    animal: [dog, ...dogSign], home: [dogHome, kennelGlow, ...kennelSign],
    is: { en: 'This is a dog.', hi: 'यह कुत्ता है।' },
    lives: { en: 'The dog lives in a kennel.', hi: 'कुत्ता कुत्ताघर में रहता है।' },
  },
  {
    place: 'tree', both: [boughHive, leavesHive, hive],
    animal: [bee, ...beeSign], home: [beeHome, ...hiveBees, hiveGlow, ...hiveSign],
    is: { en: 'This is a bee.', hi: 'यह मधुमक्खी है।' },
    lives: { en: 'The bee lives in a hive.', hi: 'मधुमक्खी छत्ते में रहती है।' },
  },
  {
    place: 'jungle', both: [den],
    animal: [lion, ...lionSign], home: [lionHome, denGlow, ...denSign],
    is: { en: 'This is a lion.', hi: 'यह शेर है।' },
    lives: { en: 'The lion lives in a den.', hi: 'शेर माँद में रहता है।' },
  },
  {
    place: 'shed', both: [],
    animal: [cow, ...cowSign], home: [shed, cowHome, shedGlow, ...shedSign],
    is: { en: 'This is a cow.', hi: 'यह गाय है।' },
    lives: { en: 'The cow lives in a shed.', hi: 'गाय गौशाला में रहती है।' },
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => list.map((one) => { placed.set(one.id, one); return one.id; });
/** Where the child is for a step: the middle of its place, counted from where the lesson begins (in front of the house). */
const stand = (place) => ({ stand: at(PLACE[place] - HELLO.x, 0, -HELLO.z) });

step(
  { en: 'Hello kids! We live in a house. Animals have homes too. Let us see who lives where.', hi: 'नमस्ते बच्चो! हम घर में रहते हैं। जानवरों के भी घर होते हैं। देखो, कौन कहाँ रहता है।' },
  LENGTH.hello,
  { show: keep([...heading, helloDog, helloCow]) },
);
for (const pair of PAIRS) {
  step(pair.is, LENGTH.animal, { ...stand(pair.place), show: keep([...pair.both, ...pair.animal]) });
  step(pair.lives, LENGTH.home, { ...stand(pair.place), show: keep([...pair.both, ...pair.home]) });
}
step(
  { en: 'This is a fish. The fish swims in the water.', hi: 'यह मछली है। मछली पानी में तैरती है।' },
  LENGTH.fish,
  { ...stand('pond'), show: keep([pond, lotus, ...fishes, ...fishSign, ...waterSign]) },
);

/** What the checker is told, and why. */
const BUDGET = {
  triangles: 300000,
  drawCalls: 150,
  distinctProps: 6,
  why:
    'Four places and the animals of twelve steps are in the land, and the checker adds them all up as if they were seen at once, and twice over for the sun\'s shadows ' +
    '(278,887 triangles, 132 draw calls, 6 models in the land). They never are: the places are hundreds of metres apart, past the fog, and a step shows one animal and its home. ' +
    'The homes themselves are built, a few thousand triangles each, and cost less than the library models they took the place of.',
};

const objects = [...placed.values()];
const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  ...(old.next ? { next: old.next } : {}),
  notes:
    'Who lives where. "Hello kids!" in a village yard, the house in front. Then each animal where it belongs, its home there beside it: the animal\'s name over it in solid letters and in Hindi, ' +
    'and on the next line it goes home and the home\'s name stands over that (SPARROW and NEST on a bough, DOG and KENNEL in the yard, BEE and HIVE on a bough, LION and DEN among dry rocks, COW and SHED in the yard). ' +
    'Last a fish leaps and swims in a pond (FISH, then WATER): its one line was recorded for the water animals lesson. ' +
    'The child is put in a place for each step (`stand`); between places the view goes dark and comes back. The sparrow and the bee are a few times life size, to be seen. ' +
    'Words, layout and the land (app/stages/basera.json) all come from tools/build/animalhomes.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};

const stageOut = stageFile(STAGE);
await fs.writeFile(stageOut, `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageOut)}: ${props.length} things`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
