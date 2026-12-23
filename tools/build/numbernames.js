#!/usr/bin/env node
/**
 * Number names, one to twenty, on balloons: each number floats up on its own
 * balloon, and its English name is spelled under it, letter by letter.
 *
 *   node tools/build/numbernames.js
 *     writes app/stages/gintigagan.json and app/lessons/math-ukg-number-names.json
 *
 * The sheet asked for: UKG Maths "Number names 1 to 20": number and name
 * appear on balloons.
 *
 * The place (app/stages/gintigagan.json): one calm sky colour all round, and
 * nothing in it (app/src/builders/studio.js). It was number land, a busy
 * classroom, where the name was a tenth as tall as the picture.
 *
 * The lesson is one thing, `ginteenaam` (app/src/builders/ginteenaam.js): a
 * child on a low round stand holds the string; the balloon with the number is
 * in the middle, its name under it, and the balloons already named stand in
 * four rows of five at the side.
 *
 *   en  "Seventeen. S, E, V, E, N, T, E, E, N. Seventeen!"
 *   hi  "सेवनटीन। S, E, V, E, N, T, E, E, N। सेवनटीन — सत्रह!"
 *
 * WHEN each letter is said is in tools/build/numbernames-times.json, for each
 * of the four languages, read off the recorded clips. Record a clip again and
 * its line there must be read off again.
 *
 * Words are written HERE in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { NUMBERS } from '../lib/tts/spoken-data.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-number-names';
const STAGE = 'gintigagan';
const PLAY = 'gintiBalloons';

/** The page: a calm sky blue, pale enough for every balloon and letter to stand clear of. */
const PAGE = '#cfeafa';

const NAMES = 'One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen Twenty'.split(' ');
/** The English names as each script writes them, for the voice and the captions. */
const SAID = {
  hi: 'वन टू थ्री फ़ोर फ़ाइव सिक्स सेवन एट नाइन टेन इलेवन ट्वेल्व थर्टीन फ़ोर्टीन फ़िफ़्टीन सिक्सटीन सेवनटीन एटीन नाइनटीन ट्वेंटी'.split(' '),
  mr: 'वन टू थ्री फोर फाइव्ह सिक्स सेव्हन एट नाइन टेन इलेव्हन ट्वेल्व्ह थर्टीन फोर्टीन फिफ्टीन सिक्स्टीन सेव्हन्टीन एटीन नाइन्टीन ट्वेन्टी'.split(' '),
  or: 'ୱନ ଟୁ ଥ୍ରୀ ଫୋର ଫାଇଭ ସିକ୍ସ ସେଭେନ ଏଟ ନାଇନ ଟେନ ଇଲେଭେନ ଟ୍ୱେଲଭ ଥର୍ଟିନ ଫୋର୍ଟିନ ଫିଫ୍ଟିନ ସିକ୍ସଟିନ ସେଭେନଟିନ ଏଟିନ ନାଇନଟିନ ଟ୍ୱେଣ୍ଟି'.split(' '),
};
const STOP = { hi: '।', mr: '.', or: '।' };

const HELLO = {
  en: 'Hello kids! Every number has a name. Let us spell the names of the numbers, from one to twenty.',
  hi: 'नमस्ते बच्चो! हर संख्या का एक नाम होता है। चलो, एक से बीस तक संख्याओं के अंग्रेज़ी नाम की स्पेलिंग सीखें।',
};
const BYE = {
  en: 'Well done! Now you can spell the number names from one to twenty.',
  hi: 'शाबाश! अब तुम एक से बीस तक संख्याओं के नाम की स्पेलिंग जानते हो।',
};

/** The line for number n, in all four languages. */
export function sayNumber(n) {
  const name = NAMES[n - 1];
  const letters = [...name.toUpperCase()].join(', ');
  const script = { en: `${name}. ${letters}. ${name}!` };
  for (const lang of ['hi', 'mr', 'or']) {
    const w = SAID[lang][n - 1];
    script[lang] = `${w}${STOP[lang]} ${letters}${STOP[lang]} ${w} — ${NUMBERS[lang][n]}!`;
  }
  return script;
}

/** Each number's Hindi word, and the colour of its balloon and its letters: no two neighbours alike, all deep enough for a white number. */
const HINDI = 'एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस'.split(' ');
const COLOURS = [
  '#e8352b', '#2a6fdb', '#1f9a4a', '#ea6a08', '#8e3fd0',
  '#e23a8e', '#0e93ab', '#c8451c', '#4a4fd6', '#5f9410',
  '#c2264f', '#1787c9', '#e2620c', '#7a35b8', '#0f9d7c',
  '#d6307c', '#3a5fd0', '#3f9a2e', '#d93a24', '#9a3cc4',
];

const TIMES = JSON.parse(await fs.readFile(new URL('./numbernames-times.json', import.meta.url), 'utf8'));

const stage = {
  id: STAGE,
  _comment:
    'The page the number names are spelled on: one calm sky blue all round, overhead and underfoot, and nothing in it. The lesson stands one low round stand with a child on it at the side; ' +
    'each number floats in the middle on its own balloon with its name under it. Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/numbernames.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Low: it is kept for a little shine on the balloons and the letters; a bright sky washes their colours out.' },
  sun: { position: '-3.5 6 7', color: '#fff6e8', intensity: 1.25, _comment: 'In front and above, a little to the left: the face, the numbers and the letters are all in the light.' },
  light: { sky: '#fbfdff', ground: '#d5e6f2', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 3, mapSize: 2048, centre: '-2.1 0.6 -2.2', contact: 0, _comment: 'Only the child throws a shadow, on her stand.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#3f6a8a', strength: 0, floor: 0.1 } },
  ],
};

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);

add(HELLO, 12500, { show: [PLAY] });
for (let n = 1; n <= 20; n += 1) {
  const say = sayNumber(n);
  add({ en: say.en, hi: say.hi }, 6500, { show: [PLAY] });
  // Marathi and Odia follow one pattern: the tables must say the same.
  for (const lang of ['mr', 'or']) {
    if (steps.at(-1).script[lang] !== say[lang]) throw new Error(`raw/translations/${lang}.json: "${say.en}" should be "${say[lang]}"`);
  }
  // Every letter has its own second in every language, in order.
  for (const [lang, t] of Object.entries(TIMES.numbers[n])) {
    const want = NAMES[n - 1].length + (lang === 'en' ? 2 : 3);
    if (t.length !== want || t.some((v, i) => i && v <= t[i - 1])) throw new Error(`numbernames-times.json: ${n} ${lang} should be ${want} seconds, in order`);
  }
}
add(BYE, 8000, { show: [PLAY] });

const plan = {
  numbers: NAMES.map((name, i) => ({ name: name.toUpperCase(), hindi: HINDI[i], color: COLOURS[i] })),
  when: [TIMES.hello, ...NAMES.map((_, i) => TIMES.numbers[i + 1]), TIMES.bye],
  long: steps.map((s) => s.duration / 1000),
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG Maths "Number names 1 to 20", on balloons, on a plain sky page (app/stages/gintigagan.json). One thing is on it, app/src/builders/ginteenaam.js: a child on a low round stand holds the string of the balloon of the moment. ' +
    'Each number has three beats that follow the voice: it is said, and its balloon floats up to the middle; it is spelled, and each letter pops in under the balloon as it is named; it is said again, and the letters close up into the word, word and balloon bounce, and its Hindi word comes. ' +
    'Then the balloon shrinks and joins those already named, in four rows of five at the side. In the first step she floats in under a bunch of balloons, 1 gets its name, and all twenty rise; in the last a wave runs through the twenty and she jumps. ' +
    'When each letter is said, in each language, is in tools/build/numbernames-times.json. Words and colours come from tools/build/numbernames.js: change them there.',
  objects: [{ id: PLAY, build: 'ginteenaam', contact: false, params: { plan: JSON.stringify(plan) }, position: at(0, 0, 0) }],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
