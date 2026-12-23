#!/usr/bin/env node
/**
 * Lay the "parts of a plant" lesson out on its own plain page.
 *
 *   node tools/build/plantparts.js     rewrites app/lessons/evs-ukg-plant-parts.json
 *                                      and app/stages/plantstudio.json
 *
 * The place is a page of one pale colour with one thing on it: a bed of earth
 * cut open on the side that faces the child (app/stages/plantstudio.json).
 * ONE plant stands in the bed, two metres from the child and as tall as the
 * picture lets it be, and it is the thing being taught: its stem, leaves,
 * flowers and fruit stand in the air, and its roots hang in the earth of the
 * cut below the ground line, where a child can see them.
 *
 * The plant is made by hand (app/src/builders/plantshow.js: `handplant`), as
 * a picture book draws one: every part big, plain and turned to face the
 * child. It was a real tomato plant (a model), whose leaves were thin, dark
 * and edge-on and whose flowers were a few centimetres across; a red ring and
 * a red arrow then had to say which part was meant. Now the part that is
 * named is shown by light: it grows a little bigger and brighter and the
 * rest of the plant goes pale. Its name comes up beside it as it is said, the
 * word in solid letters and its Hindi on a card under it.
 *
 * And what the voice says is seen to happen:
 *   "It grows in the soil"            the plant comes up out of a seed
 *   "They drink water"                blue drops go in at the root tips and up
 *   "…carries water to the top"       the drops go up the stem and out to the leaves
 *   "…make food … from sunlight"      a sun comes out and its rays reach the leaves
 *   "The flower turns into a fruit"   one small flower drops its petals and a little fruit swells there
 *   "Inside the fruit are the seeds"  the fruit is shown cut open, bigger, beside itself
 *   "…needs water, sunlight and air"  a can pours at the foot of the stem, the sun shines
 *                                     on the leaves, and curls of air move them
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). They are
 * the words the lesson has always said, in the same order, so the clips
 * recorded for them (evs-ukg-plant-parts-s01.mp3 …) still belong to them.
 * Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-plant-parts';
const STAGE = 'plantstudio';

/** The one colour of the page. */
const PAGE = '#cfe6f7';
/** Where the child's eyes are. */
const EYE = { x: 0, y: 1.25, z: 0.2 };

/**
 * The bed of earth: where the middle of its cut face meets the floor (`z` is
 * the cut itself, the bed lies behind it), how wide it is, how high the
 * ground line stands and how far back it goes. Two metres from the child:
 * the plant on it then fills the picture from the caption to the top.
 */
const BED = { x: -0.05, z: -1.8, wide: 3, high: 0.9, deep: 0.9, seed: 4, earth: '#96592e', grass: '#6fc54a' };
/** The plant's foot stands this far in front of the cut, so its roots stand out of the earth. */
const PROUD = 0.045;

/**
 * The plant: how far right of the middle its stem is (a little to the left,
 * so that the plant and the name beside it are in front of the child
 * together), and how many metres one of its own units is (`PLAN` in
 * plantshow.js: the middle of its flower is 1.42 units up).
 */
const PLANT = { x: -0.35, size: 0.84 };

/** A place on the plant, in its own units, as a place on the page. */
const onPlant = (right, up) => [PLANT.x + right * PLANT.size, BED.high + up * PLANT.size];

/**
 * A name: how tall its letters are, how tall the Hindi card under it is and
 * the gap between the two, all in metres: one size for every name of the
 * lesson. `EARTH` is a name that stands on the earth of the cut: cream, where
 * a dark word would be lost. `NEED` is one of the three names of the last step.
 */
const NAME = { tall: 0.16, card: 0.2, gap: 0.045 };
const EARTH = { ...NAME, color: '#fff3d0' };
const NEED = NAME;
const CARD = '#fff8e2';

/**
 * The steps, in the order the lesson has always had. `act` is what the plant
 * does on the step (plantshow.js). `name` is where the middle of the part's
 * name stands on the page, right of the child's middle and up from the floor,
 * and `comes` the second of the step it comes up at: as the part is named.
 */
const STEPS = [
  {
    id: 'plant', act: 'grow', length: 10000,
    say: {
      en: 'Hello kids! This is a plant. It grows in the soil. Let us look at its parts.',
      hi: 'नमस्ते बच्चो! यह एक पौधा है। यह मिट्टी में उगता है। चलो इसके हिस्से देखें।',
    },
  },
  {
    id: 'roots', act: 'roots', word: 'ROOTS', hindi: 'जड़ें', length: 10500, earth: true, name: [0.6, 0.575], comes: 0.9,
    say: {
      en: 'These are the roots. Roots grow under the soil. They drink water and hold the plant firm.',
      hi: 'ये जड़ें हैं। जड़ें मिट्टी के नीचे होती हैं। वे पानी पीती हैं और पौधे को पकड़े रखती हैं।',
    },
  },
  {
    id: 'stem', act: 'stem', word: 'STEM', hindi: 'तना', color: '#1565c0', length: 10000, name: [0.6, 1.3], comes: 0.8,
    say: {
      en: 'This is the stem. The stem holds the plant up and carries water to the top.',
      hi: 'यह तना है। तना पौधे को सीधा खड़ा रखता है और पानी ऊपर पहुँचाता है।',
    },
  },
  {
    id: 'leaves', act: 'leaves', word: 'LEAVES', hindi: 'पत्तियाँ', color: '#12863a', length: 9000, name: [0.72, 1.72], comes: 0.9,
    say: {
      en: 'These are the leaves. Leaves make food for the plant from sunlight.',
      hi: 'ये पत्तियाँ हैं। पत्तियाँ धूप से पौधे का खाना बनाती हैं।',
    },
  },
  {
    id: 'flower', act: 'flower', word: 'FLOWER', hindi: 'फूल', color: '#c97a00', length: 9000, name: [0.6, 2.03], comes: 0.8,
    say: { en: 'This is the flower. The flower turns into a fruit.', hi: 'यह फूल है। फूल से फल बनता है।' },
  },
  {
    id: 'fruit', act: 'fruit', word: 'FRUIT', hindi: 'फल', color: '#d81f26', length: 9000, name: [1.03, 1.34], comes: 0.8,
    say: { en: 'This is the fruit. Inside the fruit are the seeds.', hi: 'यह फल है। फल के अंदर बीज होते हैं।' },
  },
  {
    id: 'needs', act: 'needs', length: 9000,
    say: { en: 'A plant needs water, sunlight and air to grow.', hi: 'पौधे को बढ़ने के लिए पानी, धूप और हवा चाहिए।' },
  },
];

/** The first step's two names: PLANT beside the plant as it is named, SOIL on the earth it grows in. */
const FIRST = {
  plant: { word: 'PLANT', hindi: 'पौधा', color: '#12863a', name: [0.7, 1.72], comes: 2.0 },
  soil: { word: 'SOIL', hindi: 'मिट्टी', name: [0.6, 0.575], comes: 3.8 },
};

/**
 * The sun: where it stands (up and to the child's left of the plant), how big
 * it is, and the places on the plant its long rays reach to (in the plant's
 * own units: two of its leaves). It comes out on the leaves' step, when the voice
 * says the leaves make food from sunlight, and again on the last step.
 */
const SUN = { at: [-1.15, 2.02], radius: 0.15, reach: [[-0.36, 0.86], [-0.22, 1.1]] };

/**
 * The last step: the three things a plant needs, each where it does its work
 * and each with its word, coming as it is said: water, sunlight, air.
 * The can stands to the right of the fruit and pours past it onto the earth
 * at the foot of the stem (`lands`, in the plant's units). The air is two
 * curls that come at the leaves from the right, and the leaves move in it.
 */
const NEEDS = {
  water: { word: 'WATER', hindi: 'पानी', color: '#1565c0', name: [1.02, 1.3], comes: 1.0, can: { at: [0.4, 1.2], size: 0.22 }, lands: [0.11, 0.01] },
  sun: { word: 'SUN', hindi: 'धूप', color: '#c97a00', name: [-1.15, 1.5], comes: 2.2 },
  air: { word: 'AIR', hindi: 'हवा', color: '#00756b', name: [1.19, 2.0], comes: 3.3, curls: { at: [0.36, 2.03], size: 0.62 } },
};
/** On the leaves' step: the second the sun comes out. */
const SUNNY = 3;

const font = await loadFont();
const tables = await loadTables();
const ids = (things) => things.map((one) => one.id);
const r3 = (v) => Number(n3(v));

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page the parts of a plant are taught on: one pale sky blue all round, overhead and underfoot, and one thing on it, a bed of earth cut open on the side that faces the child (the `earthslice` builder), ' +
    'so that they look at the earth inside it: clean brown earth with no stones, under a lip of turf. The top edge of the cut is the ground line: the lesson stands one plant on it, with its roots in the earth below the line and its stem, leaves, flowers and fruit in the air above it. ' +
    'It stands two metres from the child, so the plant fills the picture. ' +
    'Drawn by app/src/builders/studio.js and plantshow.js. WRITTEN BY tools/build/plantparts.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: {
    position: '-6.5 9 7.5', color: '#fff6e6', intensity: 2.1,
    _comment: 'To the child\'s left and a little behind them: the cut face of the bed and the side of the plant the child sees are in the light.',
  },
  light: { sky: '#f4faff', ground: '#bcd9ee', intensity: 0.3 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: at(0, 0, BED.z), contact: 0.3, contactLift: 0.012, _comment: 'Everything stands within a few metres of the child, so the shadow picture is stretched over a small box and its edges are sharp.' },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d5f7a', strength: 0.45 } },
    {
      build: 'earthslice', position: at(BED.x, 0, BED.z), contact: false, castShadow: false,
      _comment: 'The bed of earth, cut open towards the child. The ground line is a little under a seated child\'s eye, so the roots below it and the plant above it are both in front of them. It throws no shadow: on a plain floor that is a patch a child cannot name.',
      params: { wide: BED.wide, high: BED.high, deep: BED.deep, seed: BED.seed, earth: BED.earth, grass: BED.grass },
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** The foot of the stem: on the ground line, just in front of the cut. */
const foot = [PLANT.x, BED.high, BED.z + PROUD];
/** Names, and the sun, air and can, stand this far forward: just in front of the plant. */
const NAME_Z = foot[2] + 0.12;

/** How wide a word is, in metres, in letters `tall` metres high. */
const wide = (text, tall) => tall / letterHeight(font, text, Infinity, 1);

/** As good as not there: a thing that has not come yet. */
const TINY = 0.001;
/** Long after any step has ended. */
const ALWAYS = 120;

/**
 * Not there until second `t` of each step that shows it; then it grows, a
 * little too big, and settles. A step's seconds begin at nothing, so shown
 * again in a later step it comes up again at the same moment.
 */
function later(object, t) {
  const here = object.position.split(' ').map(Number);
  const yaw = Number((object.rotation ?? '0 0 0').split(' ')[1]);
  const place = (when, size) => ({ t: r3(when), at: here, yaw, size, stop: true });
  const from = Math.max(0.05, t);
  return { ...object, perform: { exact: true, path: [place(0, TINY), place(from, TINY), place(from + 0.24, 1.12), place(from + 0.4, 1), place(ALWAYS, 1)] } };
}

/**
 * A name: the word in solid letters, its middle at `name[0]`, and its Hindi
 * on a card under it; `name[1]` is the height of the middle of the pair. It
 * comes up at second `comes`, square to the way the child faces: a word turned
 * towards them leans in the picture.
 */
function name(key, { word, hindi, color, name: [x, mid], comes }, { tall, card, gap, color: plain } = NAME) {
  return [
    later({
      id: `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: tall, depth: r3(Math.max(0.035, tall * 0.26)), drop: 0, color: color ?? plain, float: false, shadow: false, spacing: SPACING },
      position: at(x, mid + gap / 2, NAME_Z),
    }, comes),
    later({
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: card, card: CARD },
      position: at(x, mid - gap / 2 - card, NAME_Z),
    }, comes + 0.12),
  ];
}

/** The sun, with its long rays to the leaves coming out at second `from` of its step. */
function sun(id, comes) {
  const [x, y] = SUN.at;
  const reach = SUN.reach.map(([right, up]) => { const [px, py] = onPlant(right, up); return `${n3(px - x)} ${n3(py - y)}`; }).join(', ');
  return later({
    id, build: 'plantsun', contact: false, castShadow: false,
    params: { radius: SUN.radius, reach, from: r3(comes + 0.4) },
    // Behind the plant, so its rays end behind the leaves and do not lie over them.
    position: at(x, y, foot[2] - 0.12),
  }, comes);
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

// The plant: there from the first step to the last, and it does not move.
const plant = {
  id: 'plant', build: 'handplant', contact: false, castShadow: false,
  params: {
    size: PLANT.size, acts: STEPS.map((each) => each.act).join(','), page: PAGE, earth: BED.earth,
    water: NEEDS.water.comes + 0.2, air: NEEDS.air.comes, sun: SUNNY + 0.4,
  },
  position: at(...foot),
};
objects.push(plant);

for (const each of STEPS) {
  const shown = [];
  const Key = each.id[0].toUpperCase() + each.id.slice(1);

  if (each.word) shown.push(...name(Key, each, each.earth ? EARTH : NAME));

  if (each.id === 'plant') {
    shown.push(...name('Plant', FIRST.plant), ...name('Soil', FIRST.soil, EARTH));
  }

  if (each.id === 'leaves') shown.push(sun('sunLeaves', SUNNY));

  if (each.id === 'needs') {
    const { water, air } = NEEDS;
    {
      const [x, y] = water.can.at;
      const [lx, ly] = onPlant(...water.lands);
      shown.push(later({
        id: 'can', build: 'pourcan', contact: false, castShadow: false,
        params: { size: water.can.size, left: r3(x - lx), down: r3(y - ly), from: r3(water.comes + 0.3) },
        position: at(x, y, NAME_Z),
      }, water.comes));
      shown.push(...name('Water', water, NEED));
    }
    shown.push(sun('sunNeeds', NEEDS.sun.comes), ...name('Sun', NEEDS.sun, NEED));
    {
      const [x, y] = air.curls.at;
      shown.push(later({
        id: 'air', build: 'aircurls', contact: false, castShadow: false,
        params: { size: air.curls.size },
        position: at(x, y, NAME_Z),
      }, air.comes));
      shown.push(...name('Air', air, NEED));
    }
  }

  objects.push(...shown);
  step(each.say, each.length, { show: ids([plant, ...shown]) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: 'evs-ukg-germination',
  notes:
    'The parts of a plant, on a plain page of one pale colour with one thing on it: a bed of earth cut open towards the child, two metres from them; the top edge of the cut is the ground line. ' +
    'ONE plant, made by hand as a picture book draws one (the `handplant` builder), stands in the bed from the first step to the last and never moves: a smooth green stem, six broad leaves turned to face the child, a yellow flower of five round petals with two small ones under it, one red fruit, and pale roots in the earth of the cut where they can be seen. ' +
    '"Hello kids! This is a plant…" first: it comes up out of a seed, with PLANT beside it and SOIL on the earth. Then one part at a time. Nothing is drawn round the part: it grows a little bigger and brighter and the rest of the plant goes pale, and its name comes up beside it as it is said, ' +
    'in solid letters with its Hindi on a card under it (roots, stem, leaves, flower, fruit). What the voice says is seen: drops of water go in at the root tips and up; up the stem and out to the leaves; a sun comes out over the leaves; one small flower turns into a little fruit; the fruit is shown cut open, with its seeds. ' +
    'The last step is the whole plant with the three things it needs, each where it does its work, as it is said: a can pouring at the foot of the stem, the sun with its rays on the leaves, and curls of air that move them. ' +
    'Every step keeps the sentence it has always had. Words, layout and the place all come from tools/build/plantparts.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const [word, tall] of [['PLANT', NAME.tall], ['LEAVES', NAME.tall], ['FLOWER', NAME.tall], ['FRUIT', NAME.tall], ['STEM', NAME.tall], ['ROOTS', EARTH.tall], ['WATER', NEED.tall], ['SUN', NEED.tall], ['AIR', NEED.tall]]) {
  console.log(`  ${word}: ${n3(wide(word, tall))} m wide`);
}
