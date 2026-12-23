#!/usr/bin/env node
/**
 * Lay the "how a plant grows" lesson out on its own plain page.
 *
 *   node tools/build/germination.js     rewrites app/lessons/evs-ukg-germination.json
 *                                       and app/stages/growstudio.json
 *
 * The place is the page of the lesson before it (the parts of a plant,
 * app/stages/plantstudio.json): one pale blue all round, and one thing on it,
 * a block of earth cut open on the side that faces the child. Here the block
 * is taller and stands on a low pale stand, so that the ground line is just
 * over the child's eyes and what happens under the soil is as big and as
 * clear as what happens over it.
 *
 * It was a flower garden with trees, a bench and a rock in it, and in the
 * middle a bank with a stone-coloured bean on it as big as a thumbnail; each
 * stage stood ready when its step began, under a word up near the top of the
 * picture, with a red arrow. Nothing grew. Now ONE seed is sown by a girl, in
 * front of the class, and grows in one place from the first step to the last:
 * app/src/builders/growshow.js plays it, each thing at the word that names it,
 * in each of the four languages.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). They are
 * the words the lesson has always said, in the same order, so the clips
 * recorded for them (evs-ukg-germination-s01.mp3 …) still belong to them.
 * Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'evs-ukg-germination';
const STAGE = 'growstudio';

/** The page, the earth and the turf: the same as in the lesson before. */
const PAGE = '#cfe6f7', EARTH = '#96592e', GRASS = '#6fc54a';
const EYE = { x: 0, y: 1.25, z: 0.2 };

/**
 * The block of earth: where the middle of its cut face is, how wide, how high
 * and how deep it is, and how high the stand under it is. The ground line is
 * at `stand + high`. `bare` is the soil with no turf on it, right of the middle.
 */
const BED = { x: -0.13, z: -1.8, wide: 3.1, high: 1.08, deep: 0.7, stand: 0.37, bare: [-0.74, 0.06] };
const GROUND = BED.stand + BED.high;
/** The seed's own place: on the ground line, just in front of the cut. */
const SEED = [-0.45, GROUND, BED.z + 0.04];
/** The sun, over the words. */
const SUN = [0.68, 2.44];

/**
 * The words: all in one place, beside the plant, in letters of one height,
 * each with its Hindi on a card under it, as in the lesson before.
 */
const NAME = { at: [0.75, 1.84], z: BED.z + 0.12, tall: 0.14, card: 0.2, gap: 0.045 };
const CARD = '#fff8e2';

const STEPS = [
  {
    length: 8000,
    say: { en: 'Hello kids! Let us see how a seed grows into a plant.', hi: 'नमस्ते बच्चो! चलो देखें, बीज से पौधा कैसे बनता है।' },
  },
  {
    word: 'SEED', hindi: 'बीज', color: '#8a4a12', length: 9000,
    say: { en: 'This is a seed. We sow it in the soil and give it water.', hi: 'यह बीज है। हम इसे मिट्टी में बोते हैं और पानी देते हैं।' },
  },
  {
    word: 'ROOT', hindi: 'जड़', color: '#c2185b', length: 9500,
    say: { en: 'The seed drinks water and swells. A tiny root comes out and grows down.', hi: 'बीज पानी पीकर फूलता है। उसमें से एक छोटी जड़ नीचे की ओर निकलती है।' },
  },
  {
    word: 'SHOOT', hindi: 'अंकुर', color: '#e8590c', length: 9000,
    say: { en: 'Now a shoot grows upward and peeps out of the soil.', hi: 'अब एक अंकुर ऊपर की ओर बढ़ता है और मिट्टी से बाहर झाँकता है।' },
  },
  {
    word: 'SEEDLING', hindi: 'नन्हा पौधा', color: '#1565c0', length: 9000,
    say: { en: 'Two little leaves open on the shoot. This is a seedling.', hi: 'अंकुर में दो नन्ही पत्तियाँ खुलती हैं। यह नन्हा पौधा है।' },
  },
  {
    word: 'PLANT', hindi: 'पौधा', color: '#12863a', length: 9000,
    say: { en: 'With sunlight and water, it grows into a big plant.', hi: 'धूप और पानी पाकर यह बड़ा पौधा बन जाता है।' },
  },
  {
    word: 'GERMINATION', hindi: 'अंकुरण', color: '#7b2fb5', length: 9500,
    say: { en: 'A seed growing into a plant is called germination. Try sowing a seed yourself!', hi: 'बीज से पौधा बनने को अंकुरण कहते हैं। तुम भी एक बीज बोकर देखो!' },
  },
];

const font = await loadFont();
const tables = await loadTables();
const r3 = (v) => Number(n3(v));

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page a seed is grown on: the pale blue page of the lesson before it (plantstudio.json) and one thing on it, a block of earth on a low pale stand, cut open on the side that faces the child (the `growbed` builder in growthings.js). ' +
    'The top of the cut is the ground line, just over the child\'s eyes: turf at both ends, bare soil in the middle, where the seed is sown. Two metres from the child. WRITTEN BY tools/build/germination.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.75 },
  sun: { position: '-6.5 9 7.5', color: '#fff6e6', intensity: 2.1, _comment: 'As in plantstudio.json: to the child\'s left and a little behind them.' },
  light: { sky: '#f4faff', ground: '#bcd9ee', intensity: 0.3 },
  shadows: true,
  shadow: { extent: 9, mapSize: 2048, centre: at(0, 0, BED.z), contact: 0.3, contactLift: 0.012 },
  start: { position: at(EYE.x, EYE.y, EYE.z), facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3d5f7a', strength: 0.45 } },
    {
      build: 'growbed', position: at(BED.x, 0, BED.z), contact: false, castShadow: false,
      params: { wide: BED.wide, high: BED.high, deep: BED.deep, stand: BED.stand, from: BED.bare[0], to: BED.bare[1], earth: EARTH, grass: GRASS },
    },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);
const key = (word) => word[0] + word.slice(1).toLowerCase();

const show = {
  id: 'growshow', build: 'growshow', contact: false, castShadow: false,
  params: {
    page: PAGE, earth: EARTH,
    names: STEPS.map((each, i) => each.word && `${i + 1} ${key(each.word)}`).filter(Boolean).join(', '),
    sunAt: `${n3(SUN[0] - SEED[0])} ${n3(SUN[1] - SEED[1])}`,
  },
  position: at(...SEED),
};
const objects = [show];

for (const each of STEPS) {
  const shown = [];
  if (each.word) {
    const [x, mid] = NAME.at;
    shown.push(
      {
        id: `word${key(each.word)}`, build: 'letter3d', contact: false, castShadow: false,
        params: { char: each.word, height: NAME.tall, depth: 0.035, drop: 0, color: each.color, float: false, shadow: false, spacing: SPACING },
        position: at(x, mid + NAME.gap / 2, NAME.z),
      },
      {
        id: `hindi${key(each.word)}`, build: 'glyph', contact: false, castShadow: false,
        params: { char: each.hindi, height: NAME.card, card: CARD },
        position: at(x, mid - NAME.gap / 2 - NAME.card, NAME.z),
      },
    );
  }
  objects.push(...shown);
  step(each.say, each.length, { show: [show, ...shown].map((one) => one.id) });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  next: 'evs-ukg-flowers',
  notes:
    'How a seed grows into a plant, seen in one place, on the plain pale page of the lesson before it. A block of earth stands two metres from the child, cut open so that they see under the soil. ' +
    'ONE seed with a small sleeping face is shown close, sown by a girl in a pink frock, and watered from a smiling can; it drinks in two gulps, wakes and swells; a root comes out and grows down; a bent shoot climbs, breaks the ground and stands up; two leaves open; ' +
    'then in the sun and with water it grows, without a cut, into a tall plant with pairs of leaves, wide roots and a yellow flower. The last step lights four small pictures of the story one after another, and the girl holds out a seed to the class. ' +
    'Each act comes at its word in each of the four languages (the times are in app/src/builders/growshow.js; its things are in growthings.js). The words stand in one place, in solid letters with the Hindi on a card under them. ' +
    'Every step keeps the sentence it has always had. Words, layout and the place all come from tools/build/germination.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
for (const { word } of STEPS) if (word) console.log(`  ${word}: ${r3(NAME.tall / letterHeight(font, word, Infinity, 1))} m wide`);
