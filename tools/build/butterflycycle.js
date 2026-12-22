#!/usr/bin/env node
/**
 * Lay the butterfly life-cycle lesson out in a plant nursery.
 *
 *   node tools/build/butterflycycle.js     rewrites app/stages/paudhnursery.json
 *                                          and app/lessons/evs-ukg-butterfly-life-cycle.json
 *
 * The child stands in the middle aisle of a plant nursery: red murrum
 * underfoot, rows of potted plants down both sides under dark green shade
 * nets, walls round it, a water tank and a shed at the far end. Right in front
 * of them, in a big clay pot on the ground, stands one milkweed plant (आक),
 * drawn about seven times life size, so its leaf is as long as their arm
 * and an egg on it can be seen. The whole story happens on that one plant:
 *
 *   EGG          a monarch butterfly flies in, settles on the leaf, and leaves an egg there
 *   CATERPILLAR  the egg hatches; a tiny striped caterpillar comes out
 *   EAT          it crawls to the leaf's edge and eats bite after bite out of it
 *   GROW         it eats on round the leaf, and grows big and fat
 *   PUPA         it hangs from the twig in a J and closes a green case over itself
 *   CHANGE       the case goes dark and clear: the orange wings show through
 *   BUTTERFLY    the case splits and the butterfly climbs out
 *   FLY          it hangs and opens and closes its wings to dry them, then flies away
 *   LIFE CYCLE   the four stages round a circle with arrows, each lit as it is named
 *
 * The plant and the lives on it are drawn by app/src/builders/butterflycycle.js;
 * where its leaves, twig, egg and bites are is written once, in
 * app/src/builders/butterfly-plan.js, which this reads too, so the butterfly
 * this flies lands on the leaf that builder draws. The butterfly is the real
 * monarch model (realbutterfly2), flown by perform.js.
 *
 * The sheet asked for: UKG EVS "Life cycle of a butterfly".
 *
 * WHEN a thing happens is written here, in seconds from the start of its
 * step, to the pace of the voice; change the second, not the words. The words
 * are written here in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { EGGS, FLOWERS, HANG, HERO, PLANT, inLand, leafPoint, twigPoint } from '../../app/src/builders/butterfly-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-butterfly-life-cycle';
const STAGE = 'paudhnursery';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const s3 = (s) => at(s, s, s);
const tall = (model, metres) => metres / library[model].height;

/* ------------------------------------------------------- the place -- */

/** The aisle the child stands in runs away from them along -z; the plant rows are either side of it. */
const AISLE = { half: 1.7, far: -12.5, near: 4.5 };
const POT = { model: 'realclaypot', scale: PLANT.at[1] / library.realclaypot.height };

/** A row of potted plants along z at `x`, from `z0` to `z1`, every `gap` metres, cycling through `kinds`. */
function row(x, z0, z1, gap, kinds, seed = 0) {
  const out = [];
  let i = 0;
  for (let z = z0; z >= z1; z -= gap, i += 1) {
    const [model, high] = kinds[(i + seed) % kinds.length];
    const yaw = ((i * 67 + seed * 31) % 360);
    const jitter = (((i * 37 + seed * 13) % 7) - 3) * 0.04;
    out.push({ model: need(model), position: at(x + jitter, 0, z), rotation: `0 ${yaw} 0`, scale: s3(tall(model, high)), contact: false });
  }
  return out;
}

const PLANTS = [
  ['realpottedplant', 0.85], ['realmarigold', 0.5], ['realsnakeplant', 0.8], ['realsunflower', 1.3],
  ['realpottedplant', 0.7], ['realclaypot', 0.32], ['realmarigold', 0.45], ['realpottedplant', 1.0],
];

const props = [
  // The floor: red murrum, as a nursery's yard is, swept and packed hard.
  { build: 'path', contact: false, castShadow: false, position: '0 0 -4', params: { length: 34, width: 30, kerb: 0, surface: 'sand', tint: '#c48d68', repeat: 14 } },

  // The shade houses down both sides of the aisle.
  { build: 'shadenet', contact: false, position: at(-(AISLE.half + 2.9), 0, -4), params: { width: 5.6, length: 16, high: 2.7, every: 2.8 } },
  { build: 'shadenet', contact: false, position: at(AISLE.half + 2.9, 0, -4), params: { width: 5.6, length: 16, high: 2.7, every: 2.8 } },

  // Rows of potted plants under them: two rows a side, the nearest along the aisle.
  ...row(-(AISLE.half + 0.4), 2.5, -11.5, 1.25, PLANTS, 0),
  ...row(-(AISLE.half + 2.2), 1.9, -11.5, 1.7, PLANTS, 3),
  ...row(AISLE.half + 0.4, 2.5, -11.5, 1.25, PLANTS, 2),
  ...row(AISLE.half + 2.2, 1.9, -11.5, 1.7, PLANTS, 6),

  // The far end: a brick wall, the water tank on its stand, a shed, a wheelbarrow of earth.
  { model: need('realyardwall'), position: at(-6.8, 0, -13.5), contact: false },
  { model: need('realyardwall'), position: at(0, 0, -13.5), contact: false },
  { model: need('realyardwall'), position: at(6.8, 0, -13.5), contact: false },
  { model: need('realwatertank'), position: at(-4.6, 0, -12.2), rotation: '0 20 0', contact: false },
  { model: need('shed'), position: at(5.2, 0, -11.6), rotation: '0 -90 0', contact: false },
  { model: need('realwheelbarrow'), position: at(1.2, 0, -9.0), rotation: '0 -35 0', contact: false },

  // The side walls, beyond the shade houses.
  { model: need('realyardwall'), position: at(-9.2, 0, -9.5), rotation: '0 90 0', contact: false },
  { model: need('realyardwall'), position: at(-9.2, 0, -2.7), rotation: '0 90 0', contact: false },
  { model: need('realyardwall'), position: at(-9.2, 0, 4.1), rotation: '0 90 0', contact: false },
  { model: need('realyardwall'), position: at(9.2, 0, -9.5), rotation: '0 -90 0', contact: false },
  { model: need('realyardwall'), position: at(9.2, 0, -2.7), rotation: '0 -90 0', contact: false },
  { model: need('realyardwall'), position: at(9.2, 0, 4.1), rotation: '0 -90 0', contact: false },

  // Behind the child: a potting table with seed pots, a bucket and a watering can.
  { model: need('realyardwall'), position: at(-5.6, 0, 6.5), rotation: '0 180 0', contact: false },
  { model: need('realyardwall'), position: at(0, 0, 6.5), rotation: '0 180 0', contact: false },
  { model: need('realyardwall'), position: at(5.6, 0, 6.5), rotation: '0 180 0', contact: false },
  { model: need('realwoodtable'), position: at(-1.9, 0, 4.2), rotation: '0 90 0', contact: false },
  { model: need('realclaypot'), position: at(-1.9, 0.8, 3.8), scale: s3(0.8), contact: false },
  { model: need('realclaypot'), position: at(-1.95, 0.8, 4.3), scale: s3(0.7), contact: false },
  { model: need('realclaypot'), position: at(-1.85, 0.8, 4.75), scale: s3(0.75), contact: false },
  { model: need('realbucket'), position: at(1.8, 0, 3.6), contact: false },
  { model: need('wateringcan'), position: at(0.75, 0, -1.1), rotation: '0 -60 0', scale: s3(1.4), contact: false },

  // Over the walls: the town's upper floors and a few dark trees, far off.
  { model: need('realflatsfive'), position: '-16 -3 -30', rotation: '0 10 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '14 -3 -34', rotation: '0 -12 0', contact: false, castShadow: false },
  { model: need('realmangotreedeep'), position: '-2 0 -24', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '-30 -4 -8', rotation: '0 90 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '30 -4 -4', rotation: '0 -90 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '-10 -3 24', rotation: '0 180 0', contact: false, castShadow: false },
  { model: need('realflatsfive'), position: '14 -3 26', rotation: '0 170 0', contact: false, castShadow: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A plant nursery (paudh nursery): the middle aisle, red murrum underfoot, two rows of potted plants down each side under dark green shade nets on steel posts, a brick wall with a water tank and a shed at the far end, a potting table and a bucket behind. ' +
    'The town\'s upper floors over the walls. No green grass anywhere and no hills (Manas, 16 December 2026). Right in front of the child stands the big clay pot the lesson\'s milkweed plant grows in. ' +
    'Made for the butterfly life-cycle lesson. WRITTEN BY tools/build/butterflycycle.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, turn: 40, _comment: 'Dimmed so the sun, not the sky, lights the nursery: that is what makes a shadow dark.' },
  ground: { color: 'sand_color.jpg', normal: 'sand_normal.jpg', rough: 'sand_rough.jpg', ao: 'sand_ao.jpg', repeat: 40 },
  sun: {
    position: '-9 11 5', color: '#fff2dc', intensity: 2.4,
    _comment: 'Low on the child\'s left and a little behind: the pot, the leaves and the caterpillar throw clear dark shadows to the right and away.',
  },
  light: { sky: '#e4ebef', ground: '#b08a6a', intensity: 0.26 },
  fog: { color: '#dfe0dc', near: 30, far: 110 },
  shadows: true,
  shadow: { extent: 6, mapSize: 4096, centre: '0 0 -1.5', contactLift: 0.012, _comment: 'A small box round the plant, so the shadows of a leaf and a caterpillar are sharp.' },
  start: { position: '0 1.25 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where a name hangs: above and behind the plant, clear of its flowers from the child's eyes. */
const WHERE = {
  // Smaller than it was first (0.42 tall): this near and this high, the big letters hung over the plant like a roof.
  // A little to the left of the plant's stem: straight over it, the milkweed's purple flower head stood in front of the Hindi card.
  word: { x: -0.55, y: 2.5, z: -2.7, most: 0.32, widest: 2.5 },
  hindi: { y: 2.08, height: 0.3 },
};

/** Ink for the names. None is yellow: the card under them is. */
const INK = {
  title: '#7b2fb5', egg: '#b0661c', caterpillar: '#1f7a3a', eat: '#c2185b', grow: '#00756b',
  pupa: '#2e7d32', change: '#6a3d9a', butterfly: '#d0581a', fly: '#1c5fc0', bye: '#7b2fb5',
};

const font = await loadFont();
const tables = await loadTables();
const signOf = signs(font, WHERE);
/** A name; one of several words is held still, so its words stay level with one another and do not bob apart. */
const sign = (key, word, ...rest) => {
  const made = signOf(key, word, ...rest);
  if (word.includes(' ')) for (const one of made) if (one.build === 'letter3d') Object.assign(one.params, { float: false, depth: 0.12 });
  objects.push(...made);
  return made;
};
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

/* The plant, once per step: each draws what is happening on it in that step. */
const plantAt = at(...PLANT.at);
let plants = 0;
/** The big clay pot it grows in, on the ground right in front of the child: shown with the plant. */
const pot = { id: 'pot', model: need(POT.model), position: at(PLANT.at[0], 0, PLANT.at[2]), scale: s3(POT.scale), contact: false };
objects.push(pot);
function milkweed(params) {
  plants += 1;
  const one = { id: `plant${plants}`, build: 'milkweedlife', contact: false, position: plantAt, params };
  objects.push(one);
  return { id: [pot.id, one.id] };
}

/* ---- the butterfly ---- */

/** The monarch, about five times life size, a little less than the plant so it is not too big so near the child. */
const FLY = { model: need('realbutterfly2'), scale: 1.9 };

/**
 * The model's own animation, in pieces (found by looking at each clip moment
 * by moment): `flap` is a wing beat in flight, `slow` the same beat lazily,
 * as it sits on a flower; `closed` its wings held up together, as a butterfly
 * hangs fresh out of its case; `dry` the long slow opening and closing of a
 * butterfly drying its wings.
 */
const MOVES = {
  flap: { clip: 'metarig|2', speed: 1.4 },
  slow: { clip: 'metarig|2', speed: 0.45 },
  closed: { clip: 'metarig|!', from: 0.6, to: 0.6 },
  dry: { clip: 'metarig|!', speed: 0.8 },
};

/** A place in the land, from a point on the plant. */
const P = (p, dy = 0) => { const q = inLand(p); return [round(q[0]), round(q[1] + dy), round(q[2])]; };
/** A point on the hero leaf, in the land. */
const onLeaf = (s, w, lift = 0) => P(leafPoint(HERO, s, w, lift));

function butterfly(id, score, size = FLY.scale) {
  const used = Object.fromEntries(Object.entries(MOVES).filter(([name]) => score.play.some((p) => p.move === name)));
  const first = score.path[0].at;
  const one = {
    id, model: FLY.model, contact: false, position: at(...first), scale: s3(size),
    perform: { moves: used, ...score },
  };
  objects.push(one);
  return one;
}

const flowerTop = P(FLOWERS.at, 0.07);
const eggSpot = onLeaf(EGGS[0][0], EGGS[0][1], 0.02);
const hangTop = P(twigPoint(HANG.along));

/* ---- Step 1: hello. ---- */
{
  const label = sign('Title', 'LIFE CYCLE', 'जीवन चक्र', INK.title);
  const plant = milkweed({ scene: 'plant' });
  // The butterfly flutters round the plant and comes to the flowers to drink, over and over.
  const ring = [
    [flowerTop[0] - 0.55, flowerTop[1] + 0.35, flowerTop[2] + 0.35],
    [flowerTop[0] - 0.1, flowerTop[1] + 0.55, flowerTop[2] + 0.55],
    [flowerTop[0] + 0.55, flowerTop[1] + 0.3, flowerTop[2] + 0.2],
    [flowerTop[0] + 0.2, flowerTop[1] + 0.12, flowerTop[2] - 0.05],
  ];
  const fly = butterfly('flyHello', {
    path: [
      { t: 0, at: ring[0] }, { t: 1.6, at: ring[1] }, { t: 3.0, at: ring[2] }, { t: 4.2, at: ring[3] },
      { t: 5.0, at: flowerTop, stop: true, yaw: 200 }, { t: 7.5, at: flowerTop, stop: true, yaw: 200 },
      { t: 8.8, at: ring[0] },
    ],
    play: [{ t: 0, move: 'flap' }, { t: 4.9, move: 'slow', fade: 0.4 }, { t: 7.4, move: 'flap', fade: 0.3 }],
    loop: [0, 8.8],
    bob: { high: 0.03, every: 0.5 },
  });
  step(
    { en: 'Hello kids! Today we will see how a butterfly grows. This is its life cycle.', hi: 'नमस्ते बच्चो! आज हम देखेंगे कि तितली कैसे बड़ी होती है। इसे जीवन चक्र कहते हैं।' },
    9000,
    { show: [...ids(label), ...plant.id, fly.id] },
  );
}

/* ---- Step 2: the egg. The butterfly settles on the leaf; the egg is there when it lifts off. ---- */
{
  const label = sign('Egg', 'EGG', 'अंडा', INK.egg);
  const LAID = 3.6;
  const plant = milkweed({ scene: 'eggs', at: LAID + 0.6 });
  const above = [eggSpot[0] - 0.05, eggSpot[1] + 0.04, eggSpot[2] + 0.02];
  const fly = butterfly('flyEgg', {
    path: [
      { t: 0, at: flowerTop, yaw: 200, stop: true }, { t: 0.6, at: flowerTop, yaw: 200 },
      { t: 1.9, at: [eggSpot[0] - 0.25, eggSpot[1] + 0.3, eggSpot[2] + 0.25] },
      { t: 2.8, at: above, stop: true, yaw: 150 }, { t: LAID + 0.5, at: above, stop: true, yaw: 150 },
      { t: LAID + 1.5, at: [eggSpot[0] - 0.6, eggSpot[1] + 0.5, eggSpot[2] + 0.3] },
      { t: LAID + 3.2, at: [flowerTop[0] - 1.6, flowerTop[1] + 1.4, flowerTop[2] - 1.5] },
      { t: LAID + 5, at: [flowerTop[0] - 3, flowerTop[1] + 2.4, flowerTop[2] - 4], stop: true },
    ],
    play: [{ t: 0, move: 'slow' }, { t: 0.5, move: 'flap', fade: 0.3 }, { t: 2.8, move: 'slow', fade: 0.3 }, { t: LAID + 0.5, move: 'flap', fade: 0.2 }],
    bob: { high: 0.02, every: 0.5 },
  });
  step(
    { en: 'A butterfly lays a tiny egg on a milkweed leaf. This is an egg.', hi: 'तितली आक के पत्ते पर एक छोटा सा अंडा देती है। यह अंडा है।' },
    10000,
    { show: [...ids(label), ...plant.id, fly.id] },
  );
}

/* ---- Steps 3-9: on the plant. ---- */
const ON_PLANT = [
  {
    key: 'Caterpillar', word: 'CATERPILLAR', hindi: 'इल्ली', ink: INK.caterpillar,
    say: { en: 'Look! The egg hatches, and a tiny caterpillar comes out.', hi: 'देखो! अंडा फूटता है और एक छोटी सी इल्ली बाहर आती है।' },
    params: { scene: 'hatch', at: 1.6, over: 4, sizeTo: 0.07 }, length: 9000,
  },
  {
    key: 'Eat', word: 'EAT', hindi: 'खाना', ink: INK.eat,
    say: { en: 'The caterpillar is very hungry. It eats and eats the leaf.', hi: 'इल्ली को बहुत भूख लगी है। वह पत्ता खाती ही जाती है।' },
    params: { scene: 'eat', at: 0.5, over: 9, bitesFrom: 0, bitesTo: 6, sizeFrom: 0.07, sizeTo: 0.11 }, length: 10000,
  },
  {
    key: 'Grow', word: 'GROW', hindi: 'बढ़ना', ink: INK.grow,
    say: { en: 'It eats so much that it grows big and fat.', hi: 'वह इतना खाती है कि बड़ी और मोटी हो जाती है।' },
    params: { scene: 'grow', at: 0.3, over: 8, bitesFrom: 6, bitesTo: 15, sizeFrom: 0.11, sizeTo: 0.3 }, length: 9500,
  },
  {
    key: 'Pupa', word: 'PUPA', hindi: 'प्यूपा', ink: INK.pupa,
    say: { en: 'Now the caterpillar hangs from a twig and covers itself in a hard green case. This is a pupa.', hi: 'अब इल्ली एक टहनी से लटक जाती है और अपने ऊपर एक सख्त हरा खोल बना लेती है। यह प्यूपा है।' },
    params: { scene: 'pupa', at: 3.5, over: 4, bitesTo: 15, sizeTo: 0.3 }, length: 11000,
  },
  {
    key: 'Change', word: 'CHANGE', hindi: 'बदलाव', ink: INK.change,
    say: { en: 'Inside the pupa, the caterpillar is changing. Look, you can see the wings!', hi: 'प्यूपा के अंदर इल्ली बदल रही है। देखो, पंख दिखने लगे!' },
    params: { scene: 'change', at: 1.2, over: 5, bitesTo: 15 }, length: 9500,
  },
];
for (const part of ON_PLANT) {
  const label = sign(part.key, part.word, part.hindi, part.ink);
  const plant = milkweed(part.params);
  step(part.say, part.length, { show: [...ids(label), ...plant.id] });
}

/* ---- Step 8: out comes the butterfly. ---- */
/** Where the butterfly hangs on its empty case: just under it, head up. */
const hangAt = [hangTop[0], round(hangTop[1] - HANG.pupa * 0.95), round(hangTop[2] + 0.03)];
/** How it hangs: body upright under its case, head up, its back to the child so both wings show as they open. */
const HANGS = { yaw: 0, pitch: 80 };
{
  const SPLIT = 2.2;
  const label = sign('Butterfly', 'BUTTERFLY', 'तितली', INK.butterfly);
  const plant = milkweed({ scene: 'emerge', at: SPLIT, bitesTo: 15 });
  // It climbs out of the bottom of the case, small and crumpled, and grows to its full size as its wings fill.
  const inside = [hangTop[0], round(hangTop[1] - HANG.pupa * 0.55), hangTop[2]];
  const fly = butterfly('flyOut', {
    path: [
      { t: 0, at: inside, size: 0.01, ...HANGS, stop: true }, { t: SPLIT, at: inside, size: 0.01, ...HANGS, stop: true },
      { t: SPLIT + 1.2, at: hangAt, size: 0.45, ...HANGS, stop: true },
      { t: SPLIT + 5.5, at: hangAt, size: 1, ...HANGS, stop: true },
    ],
    play: [{ t: 0, move: 'closed' }, { t: SPLIT + 4.2, move: 'dry', fade: 0.8 }],
  });
  step(
    { en: 'The pupa opens, and out comes a butterfly!', hi: 'प्यूपा खुलता है और बाहर निकलती है एक तितली!' },
    9000,
    { show: [...ids(label), ...plant.id, fly.id] },
  );
}

/* ---- Step 9: it dries its wings, then flies away. ---- */
{
  const OFF = 5.2;
  const label = sign('Fly', 'FLY', 'उड़ना', INK.fly);
  const plant = milkweed({ scene: 'empty', bitesTo: 15 });
  const fly = butterfly('flyAway', {
    path: [
      { t: 0, at: hangAt, ...HANGS, stop: true }, { t: OFF, at: hangAt, ...HANGS, stop: true },
      { t: OFF + 0.8, at: [hangAt[0] + 0.25, hangAt[1] + 0.25, hangAt[2] + 0.35] },
      { t: OFF + 2.0, at: [hangAt[0] - 0.4, hangAt[1] + 0.7, hangAt[2] + 0.6] },
      { t: OFF + 3.4, at: [hangAt[0] - 1.6, hangAt[1] + 1.2, hangAt[2] - 0.4] },
      { t: OFF + 5.5, at: [hangAt[0] - 4, hangAt[1] + 3.5, hangAt[2] - 6], stop: true },
    ],
    play: [{ t: 0, move: 'dry' }, { t: OFF - 0.2, move: 'flap', fade: 0.3 }],
    bob: { high: 0.03, every: 0.45 },
  });
  step(
    { en: 'The butterfly dries its wings. Then it flies away!', hi: 'तितली अपने पंख सुखाती है। फिर वह उड़ जाती है!' },
    11000,
    { show: [...ids(label), ...plant.id, fly.id] },
  );
}

/* ---- Steps 10-11: the life cycle as a circle. ---- */
const RING = { x: 0, y: 1.3, z: -1.9, radius: 0.5 };
/** The butterfly's place on the ring: on the left, as if resting there. */
const ringFly = [round(RING.x - RING.radius), round(RING.y - 0.02), round(RING.z + 0.02)];
{
  const beats = [0.4, 1.2, 2.5, 3.3];
  // The names go higher here, over the circle.
  const label = sign('Cycle', 'LIFE CYCLE', 'जीवन चक्र', INK.title, { y: 0.5 });
  const ring = { id: 'ring', build: 'lifering', contact: false, castShadow: false, position: at(RING.x, RING.y, RING.z), params: { radius: RING.radius, beats: beats.join(','), round: 6.5 } };
  objects.push(ring);
  const names = [
    ['EGG', 'अंडा', [0, RING.radius + 0.24]], ['CATERPILLAR', 'इल्ली', [RING.radius + 0.06, -0.2]],
    ['PUPA', 'प्यूपा', [0, -RING.radius - 0.27]], ['BUTTERFLY', 'तितली', [-RING.radius - 0.06, -0.2]],
  ];
  const cards = names.map(([en, hi, [dx, dy]], i) => ({
    id: `stage${i + 1}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: `${en} ${hi}`, height: 0.085, card: '#fff3b0' },
    position: at(RING.x + dx, RING.y + dy, RING.z + 0.05),
  }));
  objects.push(...cards);
  const fly = butterfly('flyRing', {
    path: [{ t: 0, at: ringFly, yaw: 0, pitch: 70, stop: true }, { t: 30, at: ringFly, yaw: 0, pitch: 70, stop: true }],
    play: [{ t: 0, move: 'slow' }],
  }, 1.5);
  step(
    { en: 'Egg, caterpillar, pupa, butterfly. The butterfly lays eggs again, and it goes round and round. This is the life cycle of a butterfly.', hi: 'अंडा, इल्ली, प्यूपा, तितली। तितली फिर से अंडे देती है, और यह चक्र चलता रहता है। यही है तितली का जीवन चक्र।' },
    13000,
    { show: [...ids(label), ring.id, ...ids(cards), fly.id] },
  );

  const bye = sign('Bye', 'WELL DONE', 'शाबाश', INK.bye, { y: 0.5 });
  const ring2 = { ...ring, id: 'ring2', params: { radius: RING.radius, beats: '', round: 0.8 } };
  objects.push(ring2);
  step(
    { en: 'Well done, kids! Now you know how a butterfly grows.', hi: 'शाबाश बच्चो! अब तुम जानते हो कि तितली कैसे बड़ी होती है।' },
    8000,
    { show: [...ids(bye), ring2.id, ...ids(cards), fly.id] },
  );
}

/** The checker allows a place four different models; a nursery is known by more. */
const BUDGET = {
  triangles: 160000,
  drawCalls: 170,
  distinctProps: 16,
  why:
    'A plant nursery is its rows of potted plants of many kinds (four kinds of pot plant, marigolds, sunflowers, clay pots), the shade houses, the brick walls, a water tank, a shed, a wheelbarrow, a potting table, a bucket and a watering can, and the town over the walls. ' +
    'The plant and everything on it are drawn in code (a few thousand triangles); one butterfly is shown at a time.',
};

// Thin letters: the shared helper's depth was made for big names twenty steps off; on a name this
// small and this near, letters as deep as they are tall read as a row of slabs seen from below.
for (const o of objects) if (o.build === 'letter3d') o.params.depth = Math.min(o.params.depth, Math.max(0.04, Math.round(o.params.height * 28) / 100));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The life cycle of a butterfly on one milkweed plant (आक), drawn about seven times life size, in a big clay pot in the middle aisle of a plant nursery. "Hello kids!" first, with a monarch butterfly fluttering round the plant. ' +
    'EGG: the butterfly settles on the leaf and leaves an egg there. CATERPILLAR: the egg hatches. EAT: the caterpillar crawls to the edge and bites the leaf away. GROW: it eats on and grows big and fat. PUPA: it hangs from the twig in a J and closes a green case over itself. ' +
    'CHANGE: the case goes dark and clear and the wings show. BUTTERFLY: the case splits and it climbs out. FLY: it dries its wings and flies away. LIFE CYCLE: the four stages round a circle with arrows, each lit as it is named. ' +
    'Covers the sheet\'s UKG EVS "Life cycle of a butterfly". When each thing happens is written in tools/build/butterflycycle.js, to the pace of the voice: change it there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
