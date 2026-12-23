#!/usr/bin/env node
/**
 * Lay out "Animals of the desert and the snow" (LKG GK).
 *
 *   node tools/build/desertsnow.js     writes app/stages/desertsnow.json and
 *                                      app/lessons/gk-lkg-desert-snow-animals.json
 *
 * Two lands in one lesson, and nothing of one in the other. Both are drawn by
 * one builder, `snowsand` (app/src/builders/snowsand.js), on a plain page:
 *
 *   the DESERT   a warm sand-yellow page, a big hot sun, one smooth golden
 *                dune with one cactus and one flat rock
 *   the SNOW     a cold pale-blue page, a small pale sun in a woolly cap,
 *                falling snow, a white snow bank with one block of ice, a
 *                strip of blue water and one grey crag
 *
 * There is one ribbon of ground along the bottom of the picture and the
 * animal of the moment stands on it, two and a half metres from the child and
 * about as tall as they are. Each animal does what its sentence says while it
 * is said: the camel walks on past a dry bowl, the fox sleeps till night, the
 * lizard dashes, the snake slides into the shade; the polar bear's fur fluffs
 * up, the penguin cannot fly and swims, the yak's hair sways on the slope,
 * the snow leopard sits high on the crag, the goat climbs it in three hops.
 * Between the two the sand slides out and the snow slides in. The last step
 * cuts the page in two, a land and its animals on each side.
 *
 * The nine animals are built by `snowsand` from round shapes, all in one
 * manner. None is a library model: the library's are photograph-like, small
 * and several are not the animal meant (a red fox, a brown farm goat).
 *
 * The child is not moved. All that this file places is the name of each
 * step: the word in solid letters with its Hindi on a card under it, always
 * in the one place (top middle, clear of everything), always the same size.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (gk-lkg-desert-snow-animals-s03.mp3).
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, STAGES_DIR, lessonFile } from '../lib/paths.js';
import { lessonText, round } from '../lib/score.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-desert-snow-animals';
const STAGE = 'desertsnow';

/** The child's eyes. */
const EYE = 1.25;

const font = await loadFont();
const tables = await loadTables();

/* ------------------------------------------------------------- the land -- */

const STAGE_FILE = {
  id: STAGE,
  _comment:
    'The two lands of the desert-and-snow animals lesson (gk-lkg-desert-snow-animals), on a plain page. `snowsand` (app/src/builders/snowsand.js) draws all of it: ' +
    'the page, one ribbon of ground along the bottom, the sun, and the nine animals. The desert is a warm sand-yellow page with a golden dune, one cactus and one flat rock; ' +
    'the snow is a cold pale-blue page with a white snow bank, one block of ice, a strip of blue water and one grey crag. Which is seen depends on the step, and so does what the animals do. ' +
    'The child is not moved: the animal of the moment is two and a half metres off and about as tall as they are. ' +
    'The sun is high, in front and a little to the left, so the front of everything is lit and a short shadow falls under and behind it. ' +
    'WRITTEN BY tools/build/desertsnow.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.5, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '-4 10 6.5', color: '#fff3e0', intensity: 1.1 },
  light: { sky: '#fff6e8', ground: '#ffe6c4', intensity: 0.7, _comment: 'Soft and warm: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: at(0, 0, -3), contact: 0.26, contactLift: 0.014, _comment: 'The ribbon and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: [
    {
      build: 'snowsand', position: at(0, 0, 0), contact: false,
      _comment: 'The page, the ribbon of sand or snow, the sun, and the nine animals: everything that is seen but the names.',
    },
  ],
};

/* ------------------------------------------------------------ the names -- */

/**
 * A name: the word in solid letters, and its Hindi on a card under it.
 *
 * Every name stands in the one place: top middle, over the tallest animal's
 * head (the camel's) and no higher than a child looks without tipping their
 * head back. Every name has letters of the one height: the height at which
 * the longest of them (MOUNTAIN GOAT) fits between the sun on the left and
 * the crag on the right. The letters drop a hand's width into place and then
 * stand still.
 */
const NAME = { x: 0, z: -3.3, foot: 2.37, card: 0.32, lift: 0.07, most: 0.28, widest: 3.45 };
/** The room between two words of a name, in letter heights. */
const GAP = 0.45;
const wide = (text) => 1 / letterHeight(font, text, Infinity, 1); // metres wide for each metre of height
const across = (name) => name.split(' ').reduce((sum, text) => sum + wide(text), 0) + GAP * (name.split(' ').length - 1);
const NAMES = ['DESERT', 'CAMEL', 'DESERT FOX', 'LIZARD', 'SNAKE', 'SNOW', 'POLAR BEAR', 'PENGUIN', 'YAK', 'SNOW LEOPARD', 'MOUNTAIN GOAT', 'HOT AND COLD'];
const LETTER = Math.min(NAME.most, Math.floor((NAME.widest / Math.max(...NAMES.map(across))) * 100) / 100);

/** Ink for the names: warm in the desert, cold in the snow; each is read on its own page, and the warm one on the night's dark page too. */
const INK = { warm: '#d9480f', cold: '#1d5fd0', and: '#5b6472' };
const CARD = '#fffaf0';

function sign(key, word, hindi, colors) {
  const parts = word.split(' ');
  let left = NAME.x - (across(word) * LETTER) / 2;
  const letters = parts.map((text, i) => {
    const width = wide(text) * LETTER;
    const middle = left + width / 2;
    left += width + GAP * LETTER;
    return {
      id: parts.length > 1 ? `word${key}${i + 1}` : `word${key}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: text, height: LETTER, depth: round(LETTER * 0.3), drop: 0.4, color: colors[i % colors.length], float: false, shadow: false, spacing: SPACING },
      position: at(middle, NAME.foot + NAME.card + NAME.lift, NAME.z),
    };
  });
  return [
    ...letters,
    {
      id: `hindi${key}`, build: 'glyph', contact: false, castShadow: false,
      params: { char: hindi, height: NAME.card, card: CARD },
      position: at(NAME.x, NAME.foot, NAME.z),
      arrive: 'pop',
    },
  ];
}

/* ------------------------------------------------------------ the steps -- */

const STEPS = [
  {
    key: 'Desert', word: 'DESERT', hindi: 'रेगिस्तान', ink: [INK.warm], length: 10500,
    say: { en: 'Hello kids! This is a hot desert. Let us meet the animals that live here.', hi: 'नमस्ते बच्चो! यह गरम रेगिस्तान है। चलो, यहाँ रहने वाले जानवरों से मिलें।' },
  },
  {
    key: 'Camel', word: 'CAMEL', hindi: 'ऊँट', ink: [INK.warm],
    say: { en: 'This is a camel. It can walk for many days without water.', hi: 'यह ऊँट है। यह बिना पानी पिए कई दिन चल सकता है।' },
  },
  {
    key: 'Fox', word: 'DESERT FOX', hindi: 'लोमड़ी', ink: [INK.warm],
    say: { en: 'This is a desert fox. It sleeps in the day and comes out at night.', hi: 'यह रेगिस्तानी लोमड़ी है। यह दिन में सोती है और रात को बाहर आती है।' },
  },
  {
    key: 'Lizard', word: 'LIZARD', hindi: 'छिपकली', ink: [INK.warm],
    say: { en: 'This is a lizard. It runs very fast on the hot sand.', hi: 'यह छिपकली है। यह गरम रेत पर बहुत तेज़ दौड़ती है।' },
  },
  {
    key: 'Snake', word: 'SNAKE', hindi: 'साँप', ink: [INK.warm],
    say: { en: 'This is a snake. It hides near the rocks to stay cool.', hi: 'यह साँप है। यह ठंडक के लिए चट्टानों के पास छिपता है।' },
  },
  {
    key: 'Snow', word: 'SNOW', hindi: 'बर्फ़', ink: [INK.cold], length: 9500,
    say: { en: 'Now we are in the cold snow. Brr! Let us meet the animals that live here.', hi: 'अब हम ठंडी बर्फ़ में हैं। ब्रर्र! चलो, यहाँ रहने वाले जानवरों से मिलें।' },
  },
  {
    key: 'Polarbear', word: 'POLAR BEAR', hindi: 'ध्रुवीय भालू', ink: [INK.cold],
    say: { en: 'This is a polar bear. Its thick white fur keeps it warm.', hi: 'यह ध्रुवीय भालू है। इसका घना सफ़ेद फ़र इसे गरम रखता है।' },
  },
  {
    key: 'Penguin', word: 'PENGUIN', hindi: 'पेंगुइन', ink: [INK.cold],
    say: { en: 'This is a penguin. It cannot fly, but it swims very well.', hi: 'यह पेंगुइन है। यह उड़ नहीं सकता, पर बहुत अच्छा तैरता है।' },
  },
  {
    key: 'Yak', word: 'YAK', hindi: 'याक', ink: [INK.cold],
    say: { en: 'This is a yak. Its long hair keeps it warm in the mountains.', hi: 'यह याक है। इसके लंबे बाल इसे पहाड़ों में गरम रखते हैं।' },
  },
  {
    key: 'Snowleopard', word: 'SNOW LEOPARD', hindi: 'हिम तेंदुआ', ink: [INK.cold],
    say: { en: 'This is a snow leopard. It lives high up in the snowy mountains.', hi: 'यह हिम तेंदुआ है। यह ऊँचे बर्फ़ीले पहाड़ों में रहता है।' },
  },
  {
    key: 'Goat', word: 'MOUNTAIN GOAT', hindi: 'पहाड़ी बकरी', ink: [INK.cold],
    say: { en: 'This is a mountain goat. It climbs the steep rocks.', hi: 'यह पहाड़ी बकरी है। यह खड़ी चट्टानों पर चढ़ती है।' },
  },
  {
    key: 'Bye', word: 'HOT AND COLD', hindi: 'गरम और ठंडा', ink: [INK.warm, INK.and, INK.cold],
    say: { en: 'Some animals live in the hot desert. Some animals live in the cold snow.', hi: 'कुछ जानवर गरम रेगिस्तान में रहते हैं। कुछ जानवर ठंडी बर्फ़ में रहते हैं।' },
  },
];
if (STEPS.some((one, i) => one.word !== NAMES[i])) throw new Error('the names measured are not the names of the steps');

/** How long a step stays up, in milliseconds, unless it says otherwise; `content:timing` lengthens any its clip outlasts. */
const LENGTH = 9000;

/* ----------------------------------------------------------------- write -- */

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

for (const one of STEPS) {
  const name = sign(one.key, one.word, one.hindi, one.ink);
  objects.push(...name);
  step(one.say, one.length ?? LENGTH, { show: name.map((thing) => thing.id) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Animals of the hot desert and of the cold snow, on a plain page with one ribbon of ground along the bottom (sheet topic "Animals of snow and desert"). The child is not moved. ' +
    'Everything but the names is drawn by `snowsand` (app/src/builders/snowsand.js), and each animal does what its sentence says while it is said: ' +
    'step 1, the hot sun comes up over the golden dune and the four desert animals look over it; step 2, the camel walks a long slow way across, past a dry bowl, and does not stop; ' +
    'step 3, the desert fox sleeps in the shade of the rock, night comes with a moon and stars, and it wakes with its big ears up and trots out; ' +
    'step 4, the lizard dashes over the hot sand in quick bursts, lifting its feet; step 5, the snake slides into the cool shade under the rock and peeps out; ' +
    'step 6, the sand slides away and the snow slides in, the sun turns pale and shivers in a woolly cap, and the five snow animals look out; ' +
    'step 7, the polar bear\'s thick fur fluffs up, snow lands on it and it glows warm; step 8, the penguin flaps and cannot fly, then dives into the water and swims fast; ' +
    'step 9, the yak stands on the slope in the falling snow with its long hair swaying; step 10, the snow leopard leaps up the crag and sits high on top; ' +
    'step 11, the mountain goat climbs the crag in three sure hops; step 12, the page is cut in two, the desert and its four animals on the left and the snow and its five on the right, each lit as its sentence is said. ' +
    'No desert animal is ever in the snow and no snow animal in the desert. Each step has one name in one place: the word in solid letters with its Hindi on a card under it. ' +
    'Words, names and the stage all come from tools/build/desertsnow.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(STAGES_DIR, `${STAGE}.json`), `${JSON.stringify(STAGE_FILE, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`app/stages/${STAGE}.json, ${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}; letters ${LETTER} m`);
