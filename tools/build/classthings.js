#!/usr/bin/env node
/**
 * Lay "Things in our classroom" out in a village school in the morning sun (खड़िया, a piece of chalk).
 *
 *   node tools/build/classthings.js   writes app/stages/khadiya.json
 *                                     and app/lessons/eng-nur-classroom-things.json
 *
 * Twelve things, one at a time, each so near that one wants to touch it: first alone at its name, then it does what its sentence says. The teacher writes on the blackboard, writes A, B, C with the
 * chalk and wipes them away; girl and boy lay books on the desk; the boy sits down on the bench and takes a book out of his bag; the girl opens her book, writes, rubs out; the clock tells the right
 * time; a ball of paper flies into the bin; the fan goes round. At the end all twelve answer to their names.
 *
 * What happens is app/src/builders/khadiya.js and its helpers. The words that are hung, WHEN each thing is said in each language, and every sentence of the small game (GAME) are here.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi and Odia come from raw/translations/. A clip is named after its step (eng-nur-classroom-things-s04.mp3): adding or
 * moving a step means recording again from that step on.
 *
 * (Two older places of this lesson are still in the app: app/stages/kakshamanch.json with kakshanatak.js, and app/stages/gaonshala.json with classthings.js and classthings-plan.js.)
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-nur-classroom-things', STAGE = 'khadiya', LANGS = ['en', 'hi', 'mr', 'or'];

/** The steps, in order: what happens, the name that is hung, how long it lasts at least, what is said. */
const STEPS = [
  { act: 'hello', word: 'CLASSROOM', hindi: 'कक्षा', length: 8500, say: { en: 'Hello kids! This is our classroom. Let\'s see the things in it!', hi: 'नमस्ते बच्चो! यह हमारी कक्षा है। चलो इसकी चीज़ें देखें!' } },
  { act: 'blackboard', word: 'BLACKBOARD', hindi: 'श्यामपट्ट', length: 10500, say: { en: 'This is the blackboard. The teacher writes on it.', hi: 'यह श्यामपट्ट है। टीचर इस पर लिखती हैं।' } },
  { act: 'chalk', word: 'CHALK', hindi: 'चॉक', length: 9500, say: { en: 'This is chalk. The teacher writes A, B, C with the chalk.', hi: 'यह चॉक है। टीचर चॉक से A, B, C लिखती हैं।' } },
  { act: 'duster', word: 'DUSTER', hindi: 'डस्टर', length: 9000, say: { en: 'This is a duster. It wipes the blackboard clean.', hi: 'यह डस्टर है। यह श्यामपट्ट को साफ़ करता है।' } },
  { act: 'desk', word: 'DESK', hindi: 'डेस्क', length: 10500, say: { en: 'This is a desk. We keep our books on the desk.', hi: 'यह डेस्क है। हम अपनी किताबें डेस्क पर रखते हैं।' } },
  { act: 'bench', word: 'BENCH', hindi: 'बेंच', length: 8000, say: { en: 'This is a bench. The boy sits on the bench.', hi: 'यह बेंच है। लड़का बेंच पर बैठता है।' } },
  { act: 'bag', word: 'SCHOOL\u00a0BAG', hindi: 'बस्ता', length: 9000, say: { en: 'This is a school bag. The boy takes out his book.', hi: 'यह बस्ता है। लड़का अपनी किताब निकालता है।' } },
  { act: 'book', word: 'BOOK', hindi: 'किताब', length: 11000, say: { en: 'This is a book. The girl opens her book.', hi: 'यह किताब है। लड़की अपनी किताब खोलती है।' } },
  { act: 'pencil', word: 'PENCIL', hindi: 'पेंसिल', length: 8500, say: { en: 'This is a pencil. She writes with her pencil.', hi: 'यह पेंसिल है। वह पेंसिल से लिखती है।' } },
  { act: 'eraser', word: 'ERASER', hindi: 'रबड़', length: 8500, say: { en: 'This is an eraser. It rubs out the pencil marks.', hi: 'यह रबड़ है। यह पेंसिल के निशान मिटाता है।' } },
  { act: 'clockStep', word: 'CLOCK', hindi: 'घड़ी', length: 10500, say: { en: 'This is a clock. Tick, tock! It tells us the time.', hi: 'यह घड़ी है। टिक, टिक! यह हमें समय बताती है।' } },
  { act: 'dustbin', word: 'DUSTBIN', hindi: 'कूड़ेदान', length: 11500, say: { en: 'This is a dustbin. The girl throws paper in the dustbin.', hi: 'यह कूड़ेदान है। लड़की कागज़ कूड़ेदान में डालती है।' } },
  { act: 'fan', word: 'FAN', hindi: 'पंखा', length: 10000, say: { en: 'This is a fan. Whirr! The fan goes round and round.', hi: 'यह पंखा है। सर्र! पंखा गोल-गोल घूमता है।' } },
  {
    act: 'bye', word: 'CLASSROOM', hindi: 'कक्षा', length: 15000,
    say: {
      en: 'Blackboard, chalk, duster, desk, bench, bag, book, pencil, eraser, clock, dustbin and fan. Bye bye, kids!',
      hi: 'श्यामपट्ट, चॉक, डस्टर, डेस्क, बेंच, बस्ता, किताब, पेंसिल, रबड़, घड़ी, कूड़ेदान और पंखा। बाय-बाय, बच्चो!',
    },
  },
];

/**
 * When things are said, in seconds from the start of the step's clip, in each
 * language (read off the clips with loudness.py and their spectrograms; the
 * last step's names with findclip.mjs). `word` is when the name is said and
 * hung. The rest is what each act waits for:
 *
 *   hello       `things` "the things in it"
 *   blackboard  `walk` "the teacher"; `write` "writes on it"
 *   chalk       `walk` "the teacher"; `abc` the three letters
 *   duster      `wipe` "it wipes the blackboard"
 *   desk        `books` when each of the three goes down, from "our books" on
 *   bench       `sit` "sits"
 *   bag         `zip` the bag is opened; `out` "takes out his book"
 *   book        `open` "opens"
 *   pencil      `write` "writes"
 *   eraser      `rub` "rubs out"
 *   clock       `tick` the two ticks; `time` "tells us the time"
 *   dustbin     `throw` "throws paper"; `bin` "in the dustbin"
 *   fan         `whirr`; `round` "round and round"
 *   bye         `names` the twelve; `bye` "Bye bye"
 */
const WHEN = {
  hello: { en: { word: 2.1, things: 3.3 }, hi: { word: 2.5, things: 4.1 }, mr: { word: 2.45, things: 4.4 }, or: { word: 3.1, things: 5.2 } },
  blackboard: { en: { word: 0.95, walk: 1.95, write: 2.45 }, hi: { word: 0.5, walk: 2.2, write: 2.95 }, mr: { word: 0.42, walk: 1.88, write: 2.6 }, or: { word: 0.7, walk: 1.8, write: 3.1 } },
  chalk: {
    en: { word: 0.85, walk: 1.72, abc: [2.62, 3.22, 3.7] }, hi: { word: 0.5, walk: 1.35, abc: [2.52, 3.05, 3.35] },
    mr: { word: 0.42, walk: 1.75, abc: [2.9, 3.25, 3.78] }, or: { word: 0.7, walk: 1.25, abc: [2.48, 2.72, 3.0] },
  },
  duster: { en: { word: 0.98, wipe: 2.05 }, hi: { word: 0.55, wipe: 2.2 }, mr: { word: 0.4, wipe: 2.2 }, or: { word: 0.65, wipe: 2.35 } },
  desk: {
    en: { word: 0.92, books: [2.1, 2.6, 3.1] }, hi: { word: 0.5, books: [2.2, 2.7, 3.25] },
    mr: { word: 0.42, books: [2.55, 3.1, 3.65] }, or: { word: 0.7, books: [2.2, 2.85, 3.45] },
  },
  bench: { en: { word: 1.1, sit: 2.3 }, hi: { word: 0.5, sit: 2.75 }, mr: { word: 0.42, sit: 2.6 }, or: { word: 0.65, sit: 2.75 } },
  bag: { en: { word: 1.0, zip: 1.75, out: 2.45 }, hi: { word: 0.48, zip: 2.0, out: 2.8 }, mr: { word: 0.42, zip: 2.4, out: 3.35 }, or: { word: 0.7, zip: 2.0, out: 2.7 } },
  book: { en: { word: 0.98, open: 2.12 }, hi: { word: 0.55, open: 2.75 }, mr: { word: 0.4, open: 3.3 }, or: { word: 0.65, open: 2.65 } },
  pencil: { en: { word: 0.88, write: 2.12 }, hi: { word: 0.55, write: 2.35 }, mr: { word: 0.42, write: 2.5 }, or: { word: 0.68, write: 2.6 } },
  eraser: { en: { word: 1.1, rub: 3.05 }, hi: { word: 0.45, rub: 2.4 }, mr: { word: 0.42, rub: 3.0 }, or: { word: 0.62, rub: 2.9 } },
  clockStep: { en: { word: 0.88, tick: [1.62, 2.05], time: 3.0 }, hi: { word: 0.52, tick: [1.3, 1.93], time: 2.9 }, mr: { word: 0.45, tick: [1.68, 2.25], time: 3.5 }, or: { word: 0.72, tick: [1.23, 1.58], time: 2.5 } },
  dustbin: { en: { word: 0.95, throw: 2.27, bin: 3.35 }, hi: { word: 0.55, throw: 2.1, bin: 3.3 }, mr: { word: 0.4, throw: 2.42, bin: 3.85 }, or: { word: 0.65, throw: 2.33, bin: 3.9 } },
  fan: { en: { word: 0.95, whirr: 1.5, round: 3.3 }, hi: { word: 0.55, whirr: 2.15, round: 3.5 }, mr: { word: 0.55, whirr: 1.8, round: 3.8 }, or: { word: 0.78, whirr: 1.52, round: 3.08 } },
  bye: {
    en: { word: 8.0, names: [0.42, 1.18, 1.8, 2.28, 2.8, 3.4, 3.88, 4.38, 5.1, 5.97, 6.55, 7.47], bye: 8.03 },
    hi: { word: 8.9, names: [0.3, 1.2, 1.85, 2.68, 3.27, 3.98, 4.47, 5.12, 5.83, 6.67, 7.25, 8.33], bye: 8.95 },
    mr: { word: 11.0, names: [0.23, 0.97, 1.77, 2.67, 3.52, 4.28, 5.2, 6.0, 6.97, 7.95, 9.05, 10.15], bye: 11.1 },
    or: { word: 11.5, names: [0.33, 1.48, 2.12, 2.95, 3.75, 4.6, 5.58, 6.55, 7.58, 8.5, 9.22, 10.72], bye: 11.57 },
  },
};

/** What is on the cards, by its place on the sheet of photographs (app/assets/textures/khadiya_cards.webp, tools/build/khadiya-cards.js). */
const CARDS = ['duster', 'book', 'bag', 'bin', 'fan', 'pencil', 'eraser', 'clock', 'floor'];
const NAMES = {
  en: ['Duster', 'Book', 'Bag', 'Dustbin', 'Fan', 'Pencil', 'Eraser', 'Clock', 'Floor'],
  hi: ['डस्टर', 'किताब', 'बस्ता', 'कूड़ेदान', 'पंखा', 'पेंसिल', 'रबड़', 'घड़ी', 'ज़मीन'],
  mr: ['डस्टर', 'पुस्तक', 'दप्तर', 'कचरापेटी', 'पंखा', 'पेन्सिल', 'खोडरबर', 'घड्याळ', 'जमीन'],
  or: ['ଡଷ୍ଟର', 'ବହି', 'ବ୍ୟାଗ', 'ଅଳିଆ ଡବା', 'ପଙ୍ଖା', 'ପେନସିଲ', 'ରବର', 'ଘଣ୍ଟା', 'ଚଟାଣ'],
};
/** After five of the steps one small thing is asked; it is written, never spoken. `after`: [a moment of the step, how many seconds later] it is the child's turn. */
const GAME = {
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  4: { after: ['wipe', 5.0], cards: ['duster', 'book', 'bag'], right: 0, ask: { en: 'What cleans the board?', hi: 'बोर्ड कौन साफ़ करता है?', mr: 'फळा कशाने पुसतात?', or: 'ବୋର୍ଡ କିଏ ସଫା କରେ?' }, yes: { en: 'Yes! The duster!', hi: 'हाँ! डस्टर!', mr: 'हो! डस्टर!', or: 'ହଁ! ଡଷ୍ଟର!' } },
  7: { after: ['out', 2.8], cards: ['bin', 'bag', 'fan'], right: 1, ask: { en: 'Where was the book?', hi: 'किताब कहाँ थी?', mr: 'पुस्तक कुठे होते?', or: 'ବହି କେଉଁଠି ଥିଲା?' }, yes: { en: 'Yes! In the bag!', hi: 'हाँ! बस्ते में!', mr: 'हो! दप्तरात!', or: 'ହଁ! ବ୍ୟାଗରେ!' } },
  9: { after: ['write', 5.4], cards: ['eraser', 'clock', 'pencil'], right: 2, ask: { en: 'What do we write with?', hi: 'हम किससे लिखते हैं?', mr: 'आपण कशाने लिहितो?', or: 'ଆମେ କେଉଁଥିରେ ଲେଖୁ?' }, yes: { en: 'Yes! The pencil!', hi: 'हाँ! पेंसिल से!', mr: 'हो! पेन्सिलने!', or: 'ହଁ! ପେନସିଲରେ!' } },
  11: { after: ['time', 3.0], cards: ['clock', 'bin', 'book'], right: 0, ask: { en: 'What tells the time?', hi: 'समय कौन बताता है?', mr: 'वेळ कोण सांगते?', or: 'ସମୟ କିଏ କହେ?' }, yes: { en: 'Yes! The clock!', hi: 'हाँ! घड़ी!', mr: 'हो! घड्याळ!', or: 'ହଁ! ଘଣ୍ଟା!' } },
  12: { after: ['bin', 2.2], cards: ['floor', 'bin', 'bag'], right: 1, ask: { en: 'Where does paper go?', hi: 'कागज़ कहाँ डालते हैं?', mr: 'कागद कुठे टाकतात?', or: 'କାଗଜ କେଉଁଠି ପକାଉ?' }, yes: { en: 'Yes! In the dustbin!', hi: 'हाँ! कूड़ेदान में!', mr: 'हो! कचरापेटीत!', or: 'ହଁ! ଅଳିଆ ଡବାରେ!' } },
};
const LEAST = STEPS.map((s) => s.length), yoursOf = (n) => { const [w, more] = GAME[n].after; return Object.fromEntries(LANGS.map((l) => [l, WHEN[STEPS[n - 1].act][l][w] + more])); };
const gameOf = (n) => { const g = GAME[n]; return { cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: NAMES[l] }])) }; };
/** A step with a game lasts so long that in every language ten seconds are left for it. */
for (const [i, s] of STEPS.entries()) if (GAME[i + 1]) s.length = Math.max(s.length, Math.ceil((Math.max(...Object.values(yoursOf(i + 1))) + 10.4) * 10) * 100);
/** The same times, asked the other way round: first the moment, then the language. */
const byMoment = (all) => Object.fromEntries(Object.keys(all.en).map((m) => [m, Object.fromEntries(LANGS.map((l) => [l, all[l][m]]))]));
/** `act`: how long the play itself has, before the cards. */
const plan = { steps: STEPS.map(({ act, word, hindi, length }, i) => ({ word, hindi, length: length / 1000, act: LEAST[i] / 1000, at: byMoment(WHEN[act]), ...(GAME[i + 1] ? { yours: yoursOf(i + 1), game: gameOf(i + 1) } : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'The school room of "Things in our classroom". All that is seen is the lesson\'s own (app/src/builders/khadiya.js and its helpers), which also turns the light and puts it back when it ends. WRITTEN BY tools/build/classthings.js: change the place there, not here.',
  sky: { hdri: 'muskaan.jpg', intensity: 0.45, _comment: 'Only for the shine in brass, paint and eyes.' },
  sun: { position: '-8 3 3', color: '#ffd494', intensity: 3, _comment: 'Low, through the windows of the left wall. Set by the play.' },
  light: { sky: '#e8ecf2', ground: '#e6cda6', intensity: 1.15 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 2048, centre: '0 0.9 -1.9', contact: 0 },
  start: { position: '0 1.15 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); old.steps.forEach((s, i) => { s.duration = STEPS[i].length; });
const { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const i of STEPS.keys()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'khadiya', build: 'khadiya', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const { length, say } of STEPS) add(say, length, { show: [play.id] });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('eng-nur-classroom-things'),
  notes: 'Twelve things of a village school room in the morning sun (app/stages/khadiya.json, app/src/builders/khadiya.js), each alone and near at its name and then in use by a teacher in a cotton sari, a girl and a boy: blackboard, chalk (A, B, C at their sounds), duster, desk, bench, school bag, book, pencil, eraser, clock, dustbin, fan. Words and times come from tools/build/classthings.js: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old.steps[i]; if (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
