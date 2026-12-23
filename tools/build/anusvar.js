#!/usr/bin/env node
/**
 * Lay out the Hindi lesson on the two nose marks, अनुस्वार (ं) and
 * चंद्रबिंदु (ँ), on one plain page, and write its place.
 *
 *   node tools/build/anusvar.js
 *     writes app/stages/binduman.json and app/lessons/hin-ukg-anusvar-chandrabindu.json
 *
 * The lesson was in a desert village: small cards of thin letters over a mud
 * wall, and each word came with its mark already on it, so nothing was ever
 * seen to change. Now the two marks are two small friends, a red bouncing dot
 * and a golden moon with a dot in it, and every word is first shown without
 * its mark and then gets it.
 *
 *   Hello                      the child waves; the dot bounces in over its
 *                              name, the moon floats in over its own
 *   ं  "this is the anusvar"    अ alone; the dot hops and jumps onto it: अं;
 *                              the child touches her nose and it glows
 *   अंगूर पतंग बंदर शंख पंखा      the word without its mark and its thing; the
 *                              dot hops on; word and thing hop together
 *   ँ  "this is the chandrabindu"  the same with the moon: अँ
 *   चाँद ऊँट साँप बाँसुरी माँ
 *   together                   three words on shelves under each mark
 *   bye                        both marks hop side by side; the child claps
 *
 * One thing draws it all: `anusvarnatak` (app/src/builders/anusvarnatak.js).
 * WHEN each beat is said, in each language, is WHEN below, read off the
 * recorded clips. Record a clip again and its line must be read off again.
 *
 * Said in Hindi; English, Marathi and Odia say the Hindi word and what it
 * means. Marathi and Odia come from raw/translations/, keyed by the English.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeLength } from '../lib/rhyme.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'hin-ukg-anusvar-chandrabindu';
const STAGE = 'binduman';
const PLAY = 'binduPlay';

/** The two pages (app/src/builders/anusvarnatak.js draws them): the first is also the colour behind everything. */
const PAGE = '#d3efe2';

const WORDS = [
  { mark: 'dot', hi: 'अंगूर', roman: 'Angoor', english: 'grapes' },
  { mark: 'dot', hi: 'पतंग', roman: 'Patang', english: 'a kite' },
  { mark: 'dot', hi: 'बंदर', roman: 'Bandar', english: 'a monkey' },
  { mark: 'dot', hi: 'शंख', roman: 'Shankh', english: 'a conch shell' },
  { mark: 'dot', hi: 'पंखा', roman: 'Pankha', english: 'a fan' },
  { mark: 'moon', hi: 'चाँद', roman: 'Chaand', english: 'the moon' },
  { mark: 'moon', hi: 'ऊँट', roman: 'Oont', english: 'a camel' },
  { mark: 'moon', hi: 'साँप', roman: 'Saanp', english: 'a snake' },
  { mark: 'moon', hi: 'बाँसुरी', roman: 'Baansuri', english: 'a flute' },
  { mark: 'moon', hi: 'माँ', roman: 'Maa', english: 'mother' },
];

/**
 * Seconds into each clip, read off its loudness.
 *   hello    the anusvar, the chandrabindu
 *   dot      its name, "a dot", "on top", "the nose"
 *   moon     its name, "a half moon", "a dot in it", "the nose"
 *   words    what it means (in Hindi, the word itself), "see", the mark is on
 *            by ("on top"), the word again
 *   together "words with the dot", three words, "words with the moon dot", three words
 *   bye      "the dot", "the moon dot"
 */
const WHEN = {
  hello: { en: [3.95, 5.0], hi: [3.45, 4.1], mr: [5.4, 6.6], or: [6.05, 7.05] },
  dot: { en: [1.1, 2.0, 2.75, 4.95], hi: [0.6, 2.35, 2.95, 4.3], mr: [0.6, 1.75, 2.75, 4.85], or: [0.7, 1.7, 2.45, 4.2] },
  moon: { en: [1.0, 2.2, 3.1, 5.0], hi: [0.6, 1.7, 3.4, 5.2], mr: [0.6, 1.9, 3.7, 5.9], or: [0.7, 1.9, 3.6, 5.75] },
  words: {
    en: [[1.15, 2.35, 3.2, 3.95], [1.4, 2.3, 3.1, 4.5], [1.35, 2.45, 3.35, 4.2], [1.5, 2.85, 3.6, 4.3], [1.4, 2.3, 3.1, 3.8], [1.5, 2.6, 3.6, 4.5], [1.2, 2.25, 3.25, 3.95], [1.2, 2.2, 3.2, 4.0], [1.65, 2.55, 3.5, 4.3], [1.2, 2.1, 3.1, 3.9]],
    hi: [[0.4, 1.2, 2.2, 3.35], [0.4, 0.8, 1.65, 2.85], [0.4, 0.95, 1.8, 2.85], [0.4, 0.95, 1.75, 2.85], [0.4, 1.25, 2.2, 3.35], [0.4, 2.2, 3.15, 4.4], [0.4, 0.85, 1.85, 3.65], [0.4, 1.35, 2.45, 4.05], [0.4, 1.2, 2.5, 3.85], [0.4, 0.95, 1.9, 3.45]],
    mr: [[1.35, 2.9, 3.6, 4.35], [1.45, 2.6, 3.35, 4.0], [1.4, 2.45, 3.0, 3.5], [1.0, 2.7, 3.35, 4.0], [0.95, 2.05, 2.8, 3.65], [1.45, 3.4, 4.3, 5.6], [1.6, 2.6, 3.8, 5.35], [1.45, 2.45, 3.2, 3.95], [1.6, 2.4, 3.3, 4.4], [1.4, 2.3, 3.0, 3.6]],
    or: [[1.0, 1.7, 2.5, 3.5], [1.2, 2.0, 2.6, 3.2], [1.7, 2.65, 3.4, 4.25], [1.35, 2.05, 2.8, 3.55], [1.35, 2.45, 3.2, 4.1], [1.3, 2.55, 3.4, 4.5], [1.35, 1.95, 2.8, 3.5], [1.4, 2.3, 3.0, 3.75], [1.45, 2.4, 3.1, 3.85], [1.3, 2.0, 2.8, 3.8]],
  },
  together: {
    en: [0.4, 1.75, 2.25, 2.8, 3.5, 5.2, 5.85, 6.4], hi: [0.3, 1.7, 2.35, 3.1, 3.8, 5.4, 6.1, 6.75],
    mr: [0.3, 2.1, 3.0, 3.95, 4.95, 7.1, 8.0, 8.85], or: [0.3, 2.05, 2.9, 3.8, 4.5, 6.45, 7.1, 7.75],
  },
  bye: { en: [3.95, 4.8], hi: [2.35, 2.95], mr: [3.5, 4.2], or: [2.75, 4.1] },
};

const SAY = {
  hello: {
    hi: 'नमस्ते बच्चो! आज हम दो निशान सीखेंगे — अनुस्वार और चंद्रबिंदु।',
    en: 'Hello kids! Today we learn two marks in Hindi: the anusvar and the chandrabindu.',
  },
  dot: {
    hi: 'यह अनुस्वार है — अक्षर के ऊपर एक बिंदी। इसे नाक से बोलते हैं।',
    en: 'This is the anusvar: a dot on top of a letter. We say it through the nose.',
  },
  moon: {
    hi: 'यह चंद्रबिंदु है — आधा चाँद और उसमें एक बिंदी। यह भी नाक से बोलते हैं।',
    en: 'This is the chandrabindu: a half moon with a dot in it. We say this through the nose too.',
  },
  word: (w) => (w.mark === 'dot'
    ? { hi: `${w.hi}। देखो, ऊपर बिंदी है — ${w.hi}!`, en: `${w.roman} means ${w.english}. See the dot on top: ${w.roman}!` }
    : { hi: `${w.hi}। देखो, ऊपर चंद्रबिंदु है — ${w.hi}!`, en: `${w.roman} means ${w.english}. See the moon dot on top: ${w.roman}!` }),
  together: {
    hi: 'बिंदी वाले शब्द: अंगूर, पतंग, बंदर। चंद्रबिंदु वाले शब्द: चाँद, ऊँट, साँप।',
    en: 'Words with the dot: angoor, patang, bandar. Words with the moon dot: chaand, oont, saanp.',
  },
  bye: {
    hi: 'शाबाश बच्चो! अब तुम बिंदी और चंद्रबिंदु पहचानते हो।',
    en: 'Well done, kids! Now you know the dot and the moon dot.',
  },
};

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'One plain page of one soft colour, for the Hindi lesson on अनुस्वार and चंद्रबिंदु: nothing is in it but what the lesson stands there (a low stand before a pale round of light, the words, their things and one child). ' +
    'The lesson itself colours the page: soft green for the words with the dot, soft blue for the words with the moon dot. WRITTEN BY tools/build/anusvar.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: kept for a little shine on the shell and the grapes; a bright sky washes the colours out.' },
  sun: { position: '-2.6 6 5', color: '#fff6e8', intensity: 1.25, _comment: 'In front and above, a little to the left: faces and letters are in the light.' },
  light: { sky: '#fbfdff', ground: '#e3ece8', intensity: 0.62 },
  shadows: true,
  shadow: { extent: 3, mapSize: 2048, centre: '-0.2 0.6 -2.2', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, strength: 0, floor: 0.1 } },
  ],
};

/* ---------------------------------------------------------- the lesson -- */

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);

const langs = ['en', 'hi', 'mr', 'or'];
/** What each step is about and when its beats are said, in the order of the steps. */
const beats = [];
const step = (say, extra, when, more = {}) => {
  add(say, rhymeLength(say.hi, extra), { show: [PLAY] });
  const long = steps.at(-1).duration / 1000;
  for (const lang of langs) {
    const v = when[lang];
    if (!v || v.some((x, i) => i && x <= v[i - 1]) || v.at(-1) > long - 1.5) throw new Error(`WHEN: "${say.en}" ${lang} should be seconds in order, inside the step`);
  }
  beats.push({ ...more, long, at: when });
};

step(SAY.hello, 1000, WHEN.hello);
for (const mark of ['dot', 'moon']) {
  step(SAY[mark], 800, WHEN[mark]);
  WORDS.forEach((w, i) => {
    if (w.mark === mark) step(SAY.word(w), 1500, Object.fromEntries(langs.map((lang) => [lang, WHEN.words[lang][i]])), { word: w.hi });
  });
}
step(SAY.together, 2500, WHEN.together);
step(SAY.bye, 800, WHEN.bye);

const plan = {
  /** Every word that is written: with a mark, it is also known without it. */
  words: ['अं', 'अँ', 'अनुस्वार', 'चंद्रबिंदु', ...WORDS.map((w) => w.hi)],
  /** The two written only as names, their marks always on. */
  names: ['अनुस्वार', 'चंद्रबिंदु'],
  shelf: ['अंगूर', 'पतंग', 'बंदर', 'चाँद', 'ऊँट', 'साँप'],
  steps: beats,
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  link: false,
  notes:
    'The Hindi nose marks, अनुस्वार (ं) and चंद्रबिंदु (ँ), on a plain page (app/stages/binduman.json). One thing is on it, app/src/builders/anusvarnatak.js. The two marks are two small friends: a red bouncing dot and a golden moon lying on its back with a dot in it. ' +
    'Each word has three beats that follow the voice: it stands there without its mark while its thing comes in (grapes sway, a kite climbs, a monkey scratches its head, a conch turns, a fan spins; the moon smiles, a camel chews, a snake waves its head, a flute plays, a mother hugs her boy); ' +
    'the mark hops on in its true place; word and thing hop together and the child says it. Steps 2 and 8 put each mark on अ, and the child touches her nose, which glows as she hums. The words are shaped by the browser as whole strings and traced, so each mark is exactly where the font writes it. ' +
    'Words and the second of every beat in every language come from tools/build/anusvar.js: change them there.',
  objects: [{ id: PLAY, build: 'anusvarnatak', contact: false, params: { plan: JSON.stringify(plan) }, position: at(0, 0, 0) }],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
