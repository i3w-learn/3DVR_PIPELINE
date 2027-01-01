#!/usr/bin/env node
/**
 * Number names, one to twenty, in an old printer's workshop: a boy and his aunt print a sheet for every number, and its English name is set letter by letter.
 *
 *   node tools/build/numbernames.js
 *     writes app/stages/chhapai.json and app/lessons/math-ukg-number-names.json
 *
 * The sheet asked for: UKG Maths "Number names 1 to 20".
 *
 * The lesson is one thing, `chhapai` (app/src/builders/chhapai.js): at the number its figure stands on the bench with so many things in a type case; each big wooden letter hops
 * onto the ledge at the moment it is said; at the last word the iron press comes down, and the sheet shows the name, the figure and as many leaves. It is hung on the ropes.
 *
 *   en  "Seventeen. S, E, V, E, N, T, E, E, N. Seventeen!"
 *   hi  "सेवनटीन। S, E, V, E, N, T, E, E, N। सेवनटीन — सत्रह!"
 *
 * WHEN each letter is said is in tools/build/numbernames-times.json, for each of the four languages, read off the recorded clips. Record a clip again and its line there must be read
 * off again.
 *
 * Words are written HERE in English and Hindi; Marathi and Odia come from raw/translations/. A clip is named after its step.
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { NUMBERS } from '../lib/tts/spoken-data.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-number-names';
const STAGE = 'chhapai';
const PLAY = 'chhapaiGhar';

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

/** Each number's Hindi word, small on its sheet. */
const HINDI = 'एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस'.split(' ');

const TIMES = JSON.parse(await fs.readFile(new URL('./numbernames-times.json', import.meta.url), 'utf8'));

const stage = {
  id: STAGE,
  _comment: "The printer's workshop of 'Number names 1 to 20'. The room and all in it are drawn by app/src/builders/chhapai.js; here is only its light. WRITTEN BY tools/build/numbernames.js: change the place there, not here.",
  sky: { hdri: 'chhapai.jpg', intensity: 0.42, _comment: 'Seen only as the shine on iron and brass and as the soft light of the room.' },
  sun: { position: '-5.4 2.95 1.5', color: '#ffd9a4', intensity: 3.3, _comment: 'The morning sun through the tall window at the left, a little before the people: SUN in app/src/builders/chhapai-dher.js is the same direction.' },
  light: { sky: '#e9dcc8', ground: '#a87c52', intensity: 0.75 },
  shadows: true,
  shadow: { extent: 2.6, mapSize: 2048, centre: '0 1.0 -1.9', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

/** After 5, 10, 15 and 20 one letter of the word is gone. `gap`: which one; three wooden letters to choose from, `right` the one that fits. */
const ROUNDS = { 5: { gap: 1, letters: ['O', 'I', 'U'], right: 1 }, 10: { gap: 2, letters: ['N', 'S', 'H'], right: 0 }, 15: { gap: 2, letters: ['V', 'X', 'F'], right: 2 }, 20: { gap: 1, letters: ['V', 'W', 'H'], right: 1 } };
/** What is written in the bubble; it is never spoken. */
const SAYS = {
  en: { ask: 'Which letter is missing?', yes: 'Yes!', wrong: 'Look once more!' },
  hi: { ask: 'कौन सा अक्षर छूट गया?', yes: 'हाँ!', wrong: 'फिर से देखो!' },
  mr: { ask: 'कोणते अक्षर राहिले?', yes: 'हो!', wrong: 'पुन्हा बघ!' },
  or: { ask: 'କେଉଁ ଅକ୍ଷର ନାହିଁ?', yes: 'ହଁ!', wrong: 'ଆଉଥରେ ଦେଖ!' },
};
/** How many seconds the small event of each number needs after its sheet has been seen (chhapai-acts.js). No step is ever shorter than its first length. */
const EVENT = { 1: 4.2, 2: 3.4, 3: 3.2, 4: 2.4, 6: 3.5, 7: 3.1, 8: 3.1, 9: 3.8, 11: 3.7, 12: 4.6, 13: 3.2, 14: 5.4, 16: 3.5, 17: 3.6, 18: 3.7, 19: 3.8 };
/** In a step with a round: from the last word to the child's turn, until the trays can be chosen, time to choose, and what is left when the right one goes by itself. */
const TURN = 2.2 + 1.35 + 5.2 + 4.8;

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
steps.forEach((s, i) => {
  const n = i, last = n > 0 && n < 21 ? Math.max(...Object.values(TIMES.numbers[n]).map((t) => t.at(-1))) : Math.max(...Object.values(TIMES.bye).map((t) => t.at(-1)));
  const need = n === 0 ? 0 : n === 21 ? last + 1.3 + 4.8 + 3 : last + (ROUNDS[n] ? TURN : 1.3 + EVENT[n]);
  s.duration = Math.max(s.duration, Math.ceil(need * 2) * 500);
});

const plan = {
  numbers: NAMES.map((name, i) => ({ name: name.toUpperCase(), hindi: HINDI[i] })),
  when: [TIMES.hello, ...NAMES.map((_, i) => TIMES.numbers[i + 1]), TIMES.bye],
  long: steps.map((s) => s.duration / 1000),
  rounds: Object.fromEntries(Object.entries(ROUNDS).map(([n, r]) => [Number(n) + 1, r])),
  says: SAYS,
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('math-ukg-number-names'),
  notes:
    'UKG Maths "Number names 1 to 20", in an old printer\'s workshop (app/stages/chhapai.json). One thing is on it, app/src/builders/chhapai.js: Munna, his aunt, a cat, an iron hand press and big wooden letters. ' +
    'Each number has three beats that follow the voice: it is said, and its figure stands on the bench with so many things in fives; it is spelled, and each wooden letter hops onto the ledge as it is named; it is said again, the press comes down and the sheet shows name, figure and leaves. ' +
    'When each letter is said, in each language, is in tools/build/numbernames-times.json. Words come from tools/build/numbernames.js: change them there.',
  objects: [{ id: PLAY, build: 'chhapai', contact: false, params: { plan: JSON.stringify(plan) }, position: at(0, 0, 0) }],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} object, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
