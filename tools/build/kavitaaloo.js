#!/usr/bin/env node
/**
 * Lay out the Hindi rhyme "आलू कचालू बेटा कहाँ गए थे" as a small film in a real
 * kitchen, at the height of its worktop, and write its place.
 *
 *   node tools/build/kavitaaloo.js     writes app/stages/chauka.json
 *                                      and app/lessons/hin-nur-kavita-aloo.json
 *
 * The place and the play are app/src/builders/chauka.js and its helpers (chauka-*.js): a lime-washed kitchen late in
 * the afternoon, low gold sun through one window, a stone worktop with a little flour on it, a woven basket, a brass
 * pot and a clay jar. Aloo is a real potato with a living face and one green sprout that shows his mood; his mother is
 * a bigger one in a pink sari; three sleepy brinjals live in the basket. (It was a stand on a plain yellow page:
 * app/src/builders/aloonatak.js.) Each line is acted as it is sung:
 *
 *   1 hello      the basket trembles; a sprout comes over the rim, then two eyes; out he climbs, sits down with a plop, laughs and waves
 *   2 कहाँ?       back into the basket before she turns round! She calls, opens both hands, looks under the cloth, behind
 *                the pot, into the jar. His sprout sticks out of the basket all the time
 *   3 टोकरी       near: he sleeps between the brinjals, the cloth over his tummy; they breathe one after the other
 *   4 रोना        the brinjal beside him mutters in its sleep, leans away and throws its belly into him on the word "laat"; up he flies, turns once and sits; big tears. Nobody is hurt
 *   5 प्यार        she takes him in her arms, and he laughs
 *   6            the whole rhyme twice, each line written, with a dance before, between and after
 *   7 टाटा        good night in the basket
 *
 * THE GAME (GAME below): after each of the four lines three cards ask where he is, what he is doing and how he feels; each right card puts a marigold into his
 * mother's hair. In every step whoever is touched answers.
 *
 * THE LINES ARE SUNG (steps 2 to 6). When each word is sung stands in tools/build/aloo-times.json, which the song's own
 * tool writes (tools/build/aloo-song.js); every act, the singing mouths and how long a step runs go by that file and by
 * the clips themselves (`ffprobe`). No second of the song stands here. In English, Marathi and Odia the meaning is
 * spoken after the sung line; in Hindi the song is all.
 *
 * The words are written HERE, in Hindi and English; Marathi and Odia come from raw/translations/. A clip is named after
 * its step, so adding or moving a step means recording again from that step on.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-aloo';
const STAGE = 'chauka';

const LINE = {
  one: { hi: 'आलू कचालू बेटा कहाँ गए थे?', roman: 'Aloo kachaloo beta kahaan gaye the?', means: 'Little Potato, where had you gone?' },
  two: { hi: 'बैंगन की टोकरी में सो रहे थे।', roman: 'Baingan ki tokri mein so rahe the.', means: 'I was asleep in the basket of brinjals.' },
  three: { hi: 'बैंगन ने लात मारी, रो रहे थे।', roman: 'Baingan ne laat maari, ro rahe the.', means: 'A brinjal kicked me, and I was crying.' },
  four: { hi: 'मम्मी ने प्यार किया, हँस रहे थे।', roman: 'Mummy ne pyaar kiya, hans rahe the.', means: 'Mummy gave me a hug, and I was laughing!' },
};
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[.!]$/, '')} — ${l.means}` });
const SAYS = [
  { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: आलू कचालू।', en: 'Hello kids! Let\'s say a Hindi poem: Aloo kachaloo — Little Potato!' },
  lineSay(LINE.one), lineSay(LINE.two), lineSay(LINE.three), lineSay(LINE.four),
  {
    hi: 'अब सब मिलकर बोलो! आलू कचालू बेटा कहाँ गए थे? बैंगन की टोकरी में सो रहे थे। बैंगन ने लात मारी, रो रहे थे। मम्मी ने प्यार किया, हँस रहे थे।',
    en: 'Now let\'s say it all together! Aloo kachaloo beta kahaan gaye the? Baingan ki tokri mein so rahe the. Baingan ne laat maari, ro rahe the. Mummy ne pyaar kiya, hans rahe the.',
  },
  { hi: 'शाबाश बच्चो! टाटा, आलू कचालू!', en: 'Well done, kids! Bye-bye, Little Potato!' },
];

/* ---------------------------------------------------------------- the times */

const LANGS = ['hi', 'en', 'mr', 'or'];
/** How long each step ran before, or must at least run for its act: it never gets shorter than this. Seconds. */
const LEAST = [10.6, 11.6, 10, 10.5, 9.6, 45, 10];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;
/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s06: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./aloo-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;

/**
 * The four lines: which act plays each, what is written of it, in two rows (each: before its own word, that word, which turns to gold when it is sung, and after it), what it
 * means, which word that is, and the vowels of every word, by which the mouth moves (A long, a short, E ai, e, i, o, u).
 */
const LINES = [
  { act: 'where', said: [['आलू कचालू बेटा'], ['', 'कहाँ', 'गए थे?']], means: 'Little Potato, where had you gone?', key: 3, vowels: ['Au', 'aAu', 'eA', 'aA', 'ae', 'e'] },
  { act: 'sleep', said: [['बैंगन की', 'टोकरी'], ['में सो रहे थे।']], means: 'Asleep in the basket of brinjals.', key: 2, vowels: ['Ea', 'i', 'oai', 'e', 'o', 'ae', 'e'] },
  { act: 'kick', said: [['बैंगन ने लात मारी,'], ['', 'रो', 'रहे थे।']], means: 'A brinjal kicked me, and I cried.', key: 4, vowels: ['Ea', 'e', 'A', 'Ai', 'o', 'ae', 'e'] },
  { act: 'hug', said: [['मम्मी ने', 'प्यार', 'किया,'], ['हँस रहे थे।']], means: 'Mummy hugged me, and I laughed!', key: 2, vowels: ['ai', 'e', 'A', 'iA', 'a', 'ae', 'e'] },
];
/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LINES[n].vowels.length, 0); if (!timed || timed.words.length < need) throw new Error(`aloo-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0; for (const n of order) { const { act, said, means, key, vowels } = LINES[n], words = timed.words.slice(next, next + vowels.length); next += vowels.length; words.forEach(([, from, to], k) => notes.push([from, to, vowels[k]])); lines.push({ act, from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said, means, key: words[key][1] }); } return { notes, lines, beat: TIMES.s06.beat };
}
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, times[i]]));
const keyOf = (n) => TIMES[`s0${n}`].words[LINES[n - 2].key][1];

/**
 * When it is the child's turn in each language: when the act of the step has been told, and never before the voice has ended. The question comes then, and
 * the three cards 0.7 s later (app/src/builders/chauka-khel.js).
 */
const TOLD = { 2: 10.7, 3: 6.4, 4: 6.2, 5: 7.4 };
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(CLIPS[n - 1][l] + 0.35, TOLD[n] ?? 0))]));
/** How long a step runs. With cards: the turn, 1.35 s until one can be chosen, six and a half seconds to choose; then the right card answers by itself, and 4.5 s for the answer. */
const lengthOf = (n) => { const turn = Math.max(...Object.values(yours(n))); return Math.max(LEAST[n - 1], Math.ceil((GAME.asks[n] ? turn + 1.35 + 6.5 + 4.5 : n === 7 ? turn + 8.6 : Math.max(...CLIPS[n - 1]) + 1.2) * 10) / 10); };

const STEPS = [
  // The name of the rhyme is spoken from here on, read off the clips' own silences.
  { act: 'hello', word: ['आलू कचालू', 'Little Potato'], wordAt: each(4.62, 4.41, 4.61, 5.4) },
  { act: 'where', ...song('s02', [0]), word: ['कहाँ?', 'Where?'], wordAt: keyOf(2) },
  { act: 'sleep', ...song('s03', [1]), word: ['टोकरी', 'Basket'], wordAt: keyOf(3) },
  { act: 'kick', ...song('s04', [2]), word: ['रोना', 'Crying'], wordPlace: [-1.35, 1.7], wordAt: keyOf(4) },
  { act: 'hug', ...song('s05', [3]), word: ['प्यार', 'Love'], wordPlace: [-1.62, 1.9], wordAt: keyOf(5) },
  { act: 'all', ...song('s06', [0, 1, 2, 3, 0, 1, 2, 3]), first: TIMES.s06.firstBeat, chord: TIMES.s06.lastChord },
  { act: 'bye', word: ['टाटा', 'Bye-bye'], wordPlace: [-0.42, 1.8], wordAt: each(1.6, 1.5, 1.7, 1.6) },
];

/* ----------------------------------------------------------------- the game */

/**
 * "How does Aloo feel?": every sentence of the game, in the order of LANGS. They are written, never spoken. `cards`: which three of `names` (and of the
 * pictures on app/assets/textures/chauka_cards.jpg) rise, `right`: which of them it is. On a card the Hindi word stands great in every language.
 */
const GAME = {
  asks: {
    2: { ask: ['आलू कहाँ है?', 'Where is Aloo?', 'आलू कुठे आहे?', 'ଆଳୁ କେଉଁଠି ଅଛି?'], yes: ['हाँ! टोकरी में!', 'Yes! In the basket!', 'हो! टोपलीत!', 'ହଁ! ଟୋକେଇରେ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['आलू क्या कर रहा है?', 'What is Aloo doing?', 'आलू काय करतोय?', 'ଆଳୁ କ\'ଣ କରୁଛି?'], yes: ['हाँ! वह सो रहा है!', 'Yes! He is sleeping!', 'हो! तो झोपला आहे!', 'ହଁ! ସେ ଶୋଇଛି!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['आलू को कैसा लग रहा है?', 'How does Aloo feel?', 'आलूला कसं वाटतंय?', 'ଆଳୁକୁ କେମିତି ଲାଗୁଛି?'], yes: ['हाँ! वह उदास है।', 'Yes! He is sad.', 'हो! तो उदास आहे.', 'ହଁ! ତା\' ମନ ଦୁଃଖ।'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['अब आलू को कैसा लग रहा है?', 'How does Aloo feel now?', 'आता आलूला कसं वाटतंय?', 'ଏବେ ଆଳୁକୁ କେମିତି ଲାଗୁଛି?'], yes: ['हाँ! अब वह खुश है!', 'Yes! Now he is happy!', 'हो! आता तो खूश आहे!', 'ହଁ! ଏବେ ସେ ଖୁସି!'], cards: [6, 7, 9], right: 1 },
  },
  wrong: ['यह नहीं। फिर से देखो!', 'Not this one. Try again!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['टोकरी', 'Basket', 'टोपली', 'ଟୋକେଇ'], ['लोटा', 'Pot', 'तांब्या', 'ଲୋଟା'], ['मटका', 'Jar', 'माठ', 'ମାଠିଆ'],
    ['सोना', 'Sleeping', 'झोपणे', 'ଶୋଇବା'], ['खाना', 'Eating', 'खाणे', 'ଖାଇବା'], ['दौड़ना', 'Running', 'धावणे', 'ଦୌଡ଼ିବା'],
    ['उदास', 'Sad', 'दुःखी', 'ଦୁଃଖୀ'], ['खुश', 'Happy', 'आनंदी', 'ଖୁସି'], ['नींद', 'Sleepy', 'झोप', 'ନିଦ'], ['गुस्सा', 'Angry', 'राग', 'ରାଗ'],
  ],
  /** Step 6: whoever is touched answers. Step 7: he waves back. */
  all: ['हमारे साथ नाचो! किसी को छुओ।', 'Dance with us! Touch a friend.', 'आमच्यासोबत नाच! कोणालाही हात लाव.', 'ଆମ ସହ ନାଚ! କାହାକୁ ଛୁଅଁ।'],
  bye: ['आलू को छुओ और टाटा करो!', 'Touch Aloo and wave bye-bye!', 'आलूला हात लाव आणि टाटा कर!', 'ଆଳୁକୁ ଛୁଅଁ ଆଉ ଟାଟା କର!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => ({ ask: (n === 6 ? GAME.all : GAME.bye)[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'A lime-washed Indian home kitchen late in the afternoon, seen from the height of its stone worktop, for the rhyme "आलू कचालू बेटा कहाँ गए थे". The room, its light and everybody in it are all the play\'s own ' +
    '(app/src/builders/chauka.js and its helpers); what is far is a photograph that tools/build/chauka-room.js takes of a room of numbers. WRITTEN BY tools/build/kavitaaloo.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 1, _comment: 'Only until the kitchen\'s own light is here: chauka-place.js lights everything with the photograph of the room.' },
  sun: { position: '-6.04 2.84 4.42', color: '#ffcf98', intensity: 0.98, _comment: 'The low sun through the window at the child\'s left: the very direction in which the photograph was lit.' },
  light: { sky: '#cfd6d8', ground: '#8a6a48', intensity: 0.12 },
  shadows: true,
  shadow: { extent: 3.0, mapSize: 2048, centre: '0.3 0.8 -1.7', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(CLIPS[i][l])])), sung: SUNG(i + 1), ...s, game: game(i + 1) })) };
const play = { id: 'alooPlay', build: 'chauka', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi rhyme "आलू कचालू बेटा कहाँ गए थे", a line a step, as one small film on the worktop of a real kitchen in late sun (app/stages/chauka.json, app/src/builders/chauka.js). Aloo is a real potato with a living face, a green sprout that shows his mood and a checked blue scarf; his mother is a bigger potato in a pink cotton sari; three sleepy brinjals live in a woven basket. ' +
    'He peeps out of the basket, climbs out, sits down with a plop and laughs (Hello); she looks for him under the cloth, behind the pot and in the jar while his sprout sticks out of the basket (कहाँ?); he sleeps between the brinjals (टोकरी); one of them kicks in its sleep and he sits outside in tears (रोना); she hugs him and he laughs (प्यार); the whole rhyme twice with a dance; good night in the basket (टाटा). Nobody is hurt. ' +
    'The lines are sung: when each word is sung stands in tools/build/aloo-times.json, and every act and the singing mouths go by that file. In English, Marathi and Odia the meaning is spoken after the sung line. ' +
    'After each line three cards ask where he is, what he is doing and how he feels (written, never spoken; the right one answers by itself), and each puts a marigold into his mother\'s hair; in every step whoever is touched answers. ' +
    'Words, layout and times come from tools/build/kavitaaloo.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
