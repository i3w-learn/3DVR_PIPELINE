#!/usr/bin/env node
/**
 * "Action words" as one flowing morning by a village pond.
 *
 *   node tools/build/actionwords.js    writes app/stages/subah.json and app/lessons/eng-ukg-action-words.json
 *
 * A boy who is late for breakfast runs along the path by the pond; his sister jumps; he walks; both clap; she waves; a duck swims and a kingfisher flies; he eats a banana and
 * falls asleep under the mango tree; she reads. The sun climbs from gold to the shade of noon. Each movement goes on as long as its word stands. The play is
 * app/src/builders/subah.js; who does what, and when: subah-natak.js; the place: subah-gaon.js.
 *
 * At the single word that ends each line ("Run!") the word itself comes in, in solid letters with its Hindi below, and does the action a little. When that word is said in each
 * language's clip is in actions-times.json, read off the loudness of the clips. If a clip is recorded again, measure it again.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are what the lesson has always said, in the same order, so the clips recorded for them
 * (eng-ukg-action-words-s01.mp3 …) still belong to them. Marathi and Odia come from raw/translations/, as they do for every lesson.
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'eng-ukg-action-words';
const STAGE = 'subah';

const tables = await loadTables();
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/actions-times.json'), 'utf8'));

/** The steps: what is done, the word, its Hindi, its colour, what is said. */
const STEPS = [
  {
    act: 'hello', word: 'ACTION WORDS', hindi: 'क्रिया शब्द', ink: '#8a2f86', length: 9000,
    say: { en: 'Hello kids! Action words tell us what someone is doing. Let\'s look!', hi: 'नमस्ते बच्चो! क्रिया शब्द बताते हैं कि कोई क्या कर रहा है। चलो देखें!' },
  },
  { act: 'run', word: 'RUN', hindi: 'दौड़ना', ink: '#d8431a', length: 9000, say: { en: 'The boy runs. Run!', hi: 'लड़का दौड़ता है। दौड़ना!' } },
  { act: 'jump', word: 'JUMP', hindi: 'कूदना', ink: '#c92568', length: 8000, say: { en: 'The girl jumps. Jump!', hi: 'लड़की कूदती है। कूदना!' } },
  { act: 'walk', word: 'WALK', hindi: 'चलना', ink: '#0c7f73', length: 16500, say: { en: 'The boy walks. Walk!', hi: 'लड़का चलता है। चलना!' } },
  { act: 'clap', word: 'CLAP', hindi: 'ताली बजाना', ink: '#e88a00', length: 7000, say: { en: 'The children clap. Clap!', hi: 'बच्चे ताली बजाते हैं। ताली बजाना!' } },
  { act: 'wave', word: 'WAVE', hindi: 'हाथ हिलाना', ink: '#2559c4', length: 16500, say: { en: 'The girl waves. Wave!', hi: 'लड़की हाथ हिलाती है। हाथ हिलाना!' } },
  { act: 'swim', word: 'SWIM', hindi: 'तैरना', ink: '#0b76a8', length: 9000, say: { en: 'The duck swims. Swim!', hi: 'बत्तख तैरती है। तैरना!' } },
  { act: 'fly', word: 'FLY', hindi: 'उड़ना', ink: '#6d3bc4', length: 21000, say: { en: 'The bird flies. Fly!', hi: 'चिड़िया उड़ती है। उड़ना!' } },
  { act: 'eat', word: 'EAT', hindi: 'खाना', ink: '#2c7f2c', length: 10000, say: { en: 'The boy eats a banana. Eat!', hi: 'लड़का केला खाता है। खाना!' } },
  { act: 'sleep', word: 'SLEEP', hindi: 'सोना', ink: '#4a55c0', length: 17000, say: { en: 'The boy sleeps. Sleep!', hi: 'लड़का सोता है। सोना!' } },
  { act: 'read', word: 'READ', hindi: 'पढ़ना', ink: '#b8322c', length: 19000, say: { en: 'The girl reads a book. Read!', hi: 'लड़की किताब पढ़ती है। पढ़ना!' } },
  {
    act: 'all', length: 32500,
    say: {
      en: 'Run, jump, walk, clap, wave, swim, fly, eat, sleep, read. These are action words!',
      hi: 'दौड़ना, कूदना, चलना, ताली बजाना, हाथ हिलाना, तैरना, उड़ना, खाना, सोना, पढ़ना। ये क्रिया शब्द हैं!',
    },
  },
];

/**
 * The questions, written and never spoken, after steps 4, 6, 8, 10 and 11: which three actions are on the cards, which is right, how many seconds after the word it is asked. Then the
 * three of the last step. The words on the cards are those of the lesson.
 */
const LANGS = ['en', 'hi', 'mr', 'or'];
const NAMES = {
  run: ['run', 'दौड़ना', 'धावणे', 'ଦୌଡ଼ିବା'], jump: ['jump', 'कूदना', 'उडी मारणे', 'ଡିଆଁ ମାରିବା'], walk: ['walk', 'चलना', 'चालणे', 'ଚାଲିବା'], clap: ['clap', 'ताली बजाना', 'टाळ्या वाजवणे', 'ତାଳି ମାରିବା'], wave: ['wave', 'हाथ हिलाना', 'हात हलवणे', 'ହାତ ହଲାଇବା'],
  swim: ['swim', 'तैरना', 'पोहणे', 'ପହଁରିବା'], fly: ['fly', 'उड़ना', 'उडणे', 'ଉଡ଼ିବା'], eat: ['eat', 'खाना', 'खाणे', 'ଖାଇବା'], sleep: ['sleep', 'सोना', 'झोपणे', 'ଶୋଇବା'], read: ['read', 'पढ़ना', 'वाचणे', 'ପଢ଼ିବା'],
};
const WRONG = ['Look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ଆଉ ଥରେ ଦେଖ!'];
const HE = ['What is he doing?', 'वह क्या कर रहा है?', 'तो काय करत आहे?', 'ସେ କ\'ଣ କରୁଛି?'], SHE = ['What is she doing?', 'वह क्या कर रही है?', 'ती काय करत आहे?', 'ସେ କ\'ଣ କରୁଛି?'];
const GAME = {
  walk: { after: 4.5, acts: ['jump', 'walk', 'swim'], right: 1, ask: HE, yes: ['Yes! He is walking.', 'हाँ! वह चल रहा है।', 'हो! तो चालत आहे.', 'ହଁ! ସେ ଚାଲୁଛି।'] },
  wave: { after: 4.2, acts: ['wave', 'run', 'eat'], right: 0, ask: SHE, yes: ['Yes! She is waving.', 'हाँ! वह हाथ हिला रही है।', 'हो! ती हात हलवत आहे.', 'ହଁ! ସେ ହାତ ହଲାଉଛି।'] },
  fly: { after: 6.9, acts: ['sleep', 'clap', 'fly'], right: 2, ask: ['What is the bird doing?', 'चिड़िया क्या कर रही है?', 'पक्षी काय करत आहे?', 'ଚଢ଼େଇ କ\'ଣ କରୁଛି?'], yes: ['Yes! The bird is flying.', 'हाँ! चिड़िया उड़ रही है।', 'हो! पक्षी उडत आहे.', 'ହଁ! ଚଢ଼େଇ ଉଡ଼ୁଛି।'] },
  sleep: { after: 4.4, acts: ['run', 'sleep', 'clap'], right: 1, ask: HE, yes: ['Yes! He is sleeping.', 'हाँ! वह सो रहा है।', 'हो! तो झोपला आहे.', 'ହଁ! ସେ ଶୋଇଛି।'] },
  read: { after: 5.6, acts: ['eat', 'walk', 'read'], right: 2, ask: SHE, yes: ['Yes! She is reading.', 'हाँ! वह पढ़ रही है।', 'हो! ती वाचत आहे.', 'ହଁ! ସେ ପଢ଼ୁଛି।'] },
};
const SHOW = [['mini', 'jump'], ['raju', 'clap'], ['duck', 'swim']], SHOW_ME = ['Show me: @!', 'दिखाओ: @!', 'दाखव: @!', 'ଦେଖାଅ: @!'], YES = ['Yes! @!', 'हाँ! @!', 'हो! @!', 'ହଁ! @!'];
const each = (fn) => Object.fromEntries(LANGS.map((lang, k) => [lang, fn(k, lang)]));
const gameOf = (s, i) => { const g = GAME[s.act]; if (g) return { yours: each((k, lang) => +(TIMES.word[lang][i - 1] + g.after).toFixed(2)), game: { acts: g.acts, right: g.right, words: each((k) => ({ ask: g.ask[k], yes: g.yes[k], wrong: WRONG[k], cards: g.acts.map((a) => NAMES[a][k]) })) } }; if (s.act !== 'all') return {}; return { yours: each((k, lang) => +(TIMES.roll[lang][10] + 2.6).toFixed(2)), show: SHOW.map(([who, a]) => ({ who, ask: each((k) => SHOW_ME[k].replace('@', NAMES[a][k])) })), says: each((k) => ({ wrong: WRONG[k], yes: SHOW.map(([, a]) => YES[k].replace('@', NAMES[a][k])) })) }; };

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'A village path beside a pond on a clear morning, for "Action words" (सुबह: morning). All that is seen is the lesson\'s own (app/src/builders/subah.js and its helpers); it also turns the sun and the light of the sky from hour to hour ' +
    'and puts them back when it ends. WRITTEN BY tools/build/actionwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe4b8', intensity: 2.9, _comment: 'Turned by the lesson from step to step.' },
  light: { sky: '#d5e6f5', ground: '#a99a68', intensity: 1.45 },
  fog: { color: '#ecebd2', near: 13, far: 120 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 1.2 -3', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 },
  props: [],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const of = (table, i) => Object.fromEntries(Object.entries(table).map(([lang, l]) => [lang, l[i]]));
const plan = { steps: STEPS.map((s, i) => ({ act: s.act, length: s.length / 1000, ...(s.word ? { word: s.word, hindi: s.hindi, ink: s.ink } : {}), ...(i > 0 && i < 11 ? { cue: of(TIMES.word, i - 1) } : {}), ...(s.act === 'hello' ? { cue: { en: 1.3, hi: 1.6, mr: 1.5, or: 1.5 } } : {}), ...(s.act === 'all' ? { roll: TIMES.roll } : {}), ...gameOf(s, i) })) };
const play = { id: 'subahPlay', build: 'subah', contact: false, castShadow: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-ukg-action-words'),
  notes:
    'Action words as one flowing morning by a village pond (app/src/builders/subah.js): a boy runs along the path, his sister jumps, he walks, both clap, she waves; a duck swims, a kingfisher flies; he eats a banana and sleeps under the mango tree; she reads. ' +
    'Each movement is true, with weight, wind-up, contact and follow-through, and goes on as long as its word stands. The sun climbs from gold to noon shade. ' +
    'At the last word of each line the word comes in, in solid letters with its Hindi below, and does the action a little; when that is, in each language, is in tools/build/actions-times.json. ' +
    'The words said are what the lesson has always said, so the clips are the old ones. Words, times and layout come from tools/build/actionwords.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
