#!/usr/bin/env node
/**
 * Lay out "Types of houses" (UKG EVS).
 *
 *   node tools/build/housetypes.js     writes app/stages/gharyatra.json and
 *                                      app/lessons/evs-ukg-types-of-houses.json
 *
 * A walk past eight houses. On one plain page, on one low oval stand, a boy
 * with a small backpack goes from house to house. Each house stands big in
 * front of the child as it is named, and is then made again out of what the
 * voice says it is made of, or does what the voice says it does:
 *
 *   HUT          two hands pat the mud wall; bundles of straw land as its roof
 *   PUCCA HOUSE  red bricks stack, cement runs between them; the boy pushes
 *                it with all his might and it does not stir
 *   FLATS        four floors come down one on another; a family waves from each
 *   HOUSEBOAT    glides in, bobs, its window opens and a family waves
 *   IGLOO        blocks of ice stack into a dome in falling snow
 *   TENT         cloth unrolls over poles; folded up, a man carries it on his
 *                back to another place and it goes up again
 *   STILT HOUSE  its poles grow tall; the water rises and stays below it
 *   TREE HOUSE   comes down among the branches; the boy climbs up to it
 *
 * On the first step the eight peep up small beside him, on the last they stand
 * in two rows and he asks the child about their own house.
 *
 * Everything seen is `gharsair` (app/src/builders/gharsair.js), with its houses
 * (gharghar.js) and its people (gharfolk.js); the second at which each word is
 * said in each language is in gharsair.js too. HERE are the words, where the
 * names hang, and the page.
 *
 * The words are in English and Hindi (`say`); Marathi and Odia come from
 * raw/translations/. A clip is named after its step
 * (evs-ukg-types-of-houses-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'evs-ukg-types-of-houses';
const STAGE = 'gharyatra';

/** One page, one colour for every name. */
const PAGE = '#bfe4e6', INK = '#b23a24';

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    act: 'hello', key: 'Houses', word: 'HOUSES', hindi: 'घर',
    say: { en: 'Hello kids! People live in many kinds of houses. Let us go and see them.', hi: 'नमस्ते बच्चो! लोग कई तरह के घरों में रहते हैं। चलो, उन्हें देखने चलें।' },
  },
  {
    act: 'hut', key: 'Hut', word: 'HUT', hindi: 'झोपड़ी',
    say: { en: 'This is a hut. It is made of mud and straw.', hi: 'यह झोपड़ी है। यह मिट्टी और घास-फूस से बनी है।' },
  },
  {
    // Longer than its clip asks: in Odia "It is strong" comes late, and the push and the thumbs up follow it.
    act: 'pucca', key: 'Pucca', word: 'PUCCA HOUSE', hindi: 'पक्का घर', length: 10500,
    say: { en: 'This is a pucca house. It is made of bricks and cement. It is strong.', hi: 'यह पक्का घर है। यह ईंट और सीमेंट से बना है। यह मज़बूत है।' },
  },
  {
    act: 'flats', key: 'Flats', word: 'FLATS', hindi: 'फ़्लैट',
    say: { en: 'These are flats. Many families live here, one above the other.', hi: 'ये फ़्लैट हैं। इनमें बहुत से परिवार एक के ऊपर एक रहते हैं।' },
  },
  {
    act: 'boat', key: 'Boat', word: 'HOUSEBOAT', hindi: 'हाउसबोट', x: -1.17, // the longest name: further in, or its H is on the rim of a headset's lens
    say: { en: 'This is a houseboat. It floats on the water, and people live in it.', hi: 'यह हाउसबोट है। यह पानी पर तैरती है, और लोग इसमें रहते हैं।' },
  },
  {
    act: 'igloo', key: 'Igloo', word: 'IGLOO', hindi: 'इग्लू',
    say: { en: 'This is an igloo. It is made of blocks of ice and snow.', hi: 'यह इग्लू है। यह बर्फ़ के टुकड़ों से बना है।' },
  },
  {
    act: 'tent', key: 'Tent', word: 'TENT', hindi: 'तंबू',
    say: { en: 'This is a tent. It is made of cloth. People can carry it from place to place.', hi: 'यह तंबू है। यह कपड़े से बना है। लोग इसे एक जगह से दूसरी जगह ले जा सकते हैं।' },
  },
  {
    act: 'stilt', key: 'Stilt', word: 'STILT HOUSE', hindi: 'खंभों पर घर',
    say: { en: 'This is a stilt house. It stands on tall poles, so the water stays below it.', hi: 'यह खंभों पर बना घर है। यह ऊँचे खंभों पर खड़ा है, ताकि पानी नीचे ही रहे।' },
  },
  {
    act: 'tree', key: 'Tree', word: 'TREE HOUSE', hindi: 'पेड़ घर',
    say: { en: 'This is a tree house. It is built high up in a tree.', hi: 'यह पेड़ घर है। यह एक पेड़ पर ऊँचाई पर बना है।' },
  },
  {
    act: 'all', key: 'Houses', word: 'HOUSES', hindi: 'घर',
    say: { en: 'There are many kinds of houses. What kind of house do you live in?', hi: 'घर कई तरह के होते हैं। तुम किस तरह के घर में रहते हो?' },
  },
];
const ACTS = STEPS.map((step) => step.act);

/** The least each step stays up, in milliseconds. A step is never made shorter than it was. */
const LENGTH = 9000;

/* ------------------------------------------------------------ the place -- */

const STAGE_FILE = {
  id: STAGE,
  _comment:
    'The page of the types-of-houses lesson (evs-ukg-types-of-houses): one soft colour all round, one low oval stand close to the child and a pale round of light behind it. ' +
    'The stand, the eight houses, the boy who walks past them and what happens on each step are `gharsair` (app/src/builders/gharsair.js); `acts` is what happens, in step order. ' +
    'WRITTEN BY tools/build/housetypes.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Kept only for its light: the page hides it.' },
  sun: { position: '-4.5 8 6.5', color: '#fff3e0', intensity: 1.15, _comment: 'In front of the houses, above and to the left: every face is lit, and shadows fall back and to the right.' },
  light: { sky: '#fffaf2', ground: '#f3dcb4', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 7, mapSize: 3072, centre: '0 0 -2.9', contact: 0, _comment: 'The box is the stand and no more, so a shadow is drawn sharp.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, floor: 0.1 }, _comment: 'The page. Its floor is as good as none: the stand has its own top for shadows, and the round of light reaches below it.' },
    { build: 'gharsair', position: '0 0 0', contact: false, params: { acts: ACTS.join(' ') } },
  ],
};

/* ------------------------------------------------------------ the names -- */

const font = await loadFont();
const tables = await loadTables();

/** Where a name hangs: over the boy, at the left, always. A name of two words has them one under the other. */
const NAME = { x: -1.5, z: -3.0, tall: 0.31, line: 0.45, foot: 2.32, card: 0.33, cardFoot: 1.92 };

/** How wide a Hindi card is for each metre of its height: as wide as its words and a margin. */
const cardWide = (text) => {
  let n = 0;
  for (const c of text) n += /[\u093e\u093f\u0940\u0949\u094b\u094c]/.test(c) ? 0.55 : /[\u0900-\u0903\u093a-\u094f\u0951-\u0957\u0962\u0963]/.test(c) ? 0 : c === ' ' ? 0.6 : 1;
  return 0.36 * n + 0.7;
};

function name(key, word, hindi, x = NAME.x) {
  const sign = signs(font, { word: { x, y: NAME.foot, z: NAME.z, most: NAME.tall, widest: 9 }, hindi: { y: NAME.cardFoot, height: NAME.card } });
  const words = word.split(' ');
  const lines = words.map((one, i) => sign(`${key}${i + 1}`, one, hindi, INK, { y: (words.length - 1 - i) * NAME.line }));
  const card = lines.at(-1).at(-1);
  card.id = `hindi${key}`;
  card.params.char = ` ${hindi} `;
  card.params.width = Math.round(NAME.card * cardWide(hindi) * 100) / 100;
  card.params.card = '#fff6e0';
  const letters = lines.map((line) => line[0]);
  // Thin and still: a name that bobs or shows thick sides is hard to read.
  for (const one of letters) Object.assign(one.params, { depth: 0.035, float: false, drop: 0 });
  return [...letters, card];
}

/* ---------------------------------------------------------------- write -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

for (const one of STEPS) {
  const names = name(one.key, one.word, one.hindi, one.x);
  for (const thing of names) if (!objects.some((o) => o.id === thing.id)) objects.push(thing);
  step(one.say, one.length ?? LENGTH, { show: names.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'A walk past eight houses on one plain page. A boy with a small backpack waves hello and eight small houses peep up beside him; then he goes from one to the next. ' +
    'Each stands big in front of the child as it is named and is then made again from what the voice names, at the word: the HUT (two hands pat its mud wall, bundles of straw land as its roof), ' +
    'the PUCCA HOUSE (bricks stack, cement runs between them, the boy pushes it and it does not stir), the FLATS (four floors, a family waving from each, lit from the bottom up), ' +
    'the HOUSEBOAT (it glides in and bobs, its window opens, a pot steams), the IGLOO (blocks of ice stack in falling snow, a child in a fur hood looks out), ' +
    'the TENT (cloth unrolls over poles; it is folded, carried on a man\'s back to another place and put up again), the STILT HOUSE (its poles grow tall, the water rises and stays below it) ' +
    'and the TREE HOUSE (it comes down among the branches and the boy climbs up). Last, all eight stand in two rows, each hops in turn, and he holds out his hand: what kind of house do you live in? ' +
    'Words, the names\' places and the stage come from tools/build/housetypes.js; everything seen, and the second of each word in each language, from app/src/builders/gharsair.js.',
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(STAGE_FILE, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
