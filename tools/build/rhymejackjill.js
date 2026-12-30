#!/usr/bin/env node
/**
 * Lay out the rhyme "Jack and Jill" as a small film on a green hill above an
 * Indian village, and write its place.
 *
 *   node tools/build/rhymejackjill.js     writes app/stages/panghat.json
 *                                         and app/lessons/eng-nur-rhyme-jackjill.json
 *
 * The place and the play are app/src/builders/panghat.js and its helpers
 * (-stuff, -land, -green, -well, -far, -pail, -kids, -acts): a meadow in the first
 * sun, a brook, a hill with a trodden path and old stone steps, and on its top a
 * round stone well under a big tree; behind it the village, fields, a river and
 * blue hills. Each line is acted as it is sung:
 *
 *   1 hello     they come running through the meadow, the pail between them, and wave
 *   2 HILL      hand in hand up the stone steps, and with both arms high on to the top
 *   3 WATER     he pulls the rope, she leans on the rim: the pail comes up full
 *   4 FELL      he looks at a butterfly, slips, and slides down the grass into the hay
 *   5 TUMBLING  she runs after him, slips too, and lands beside him
 *   6 FINE      they get up, look at each other, and laugh; she puts his crown together again
 *   7           the whole rhyme twice, sung and danced
 *   8 BYE-BYE   the golden evening; together they water a small tree
 *
 * (An older play of this lesson, pahadinatak.js on the page pahadipage.json, and the one before
 * it, jackjill.js in pahadkuan.json, are still there; this lesson no longer uses them.)
 *
 * THE LINES ARE SUNG (steps 2 to 5 and 7). When each word is sung stands in
 * tools/build/jackjill-times.json, which the song's own tool writes; every act,
 * the singing mouths and how long a step runs go by that file and by the clips
 * themselves (`ffprobe`). No second of the song stands here. In Hindi, Marathi
 * and Odia the meaning is spoken after the sung line.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/. A clip is named after its step, so adding or moving a step
 * means recording again from that step on.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeSay } from '../lib/rhyme.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-jackjill';
const STAGE = 'panghat';
const LINE = {
  one: 'Jack and Jill went up the hill,',
  two: 'To fetch a pail of water.',
  three: 'Jack fell down and broke his crown,',
  four: 'And Jill came tumbling after.',
};
const LINES = [LINE.one, LINE.two, LINE.three, LINE.four];
/** Which act plays each line. */
const ACTS = ['hill', 'water', 'fell', 'tumble'];
const joined = `${LINE.one} ${LINE.two.replace(/^To/, 'to')} ${LINE.three} ${LINE.four.replace(/^And/, 'and')}`;

const SAYS = [
  { en: 'Hello kids! Let\'s say a rhyme: Jack and Jill.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Jack and Jill.' },
  rhymeSay(LINE.one, 'जैक और जिल पहाड़ी पर चढ़े,'),
  rhymeSay(LINE.two, 'एक बाल्टी पानी लाने।'),
  rhymeSay(LINE.three, 'जैक फिसलकर नीचे गिर गया,'),
  rhymeSay(LINE.four, 'और जिल भी पीछे-पीछे लुढ़कती आई।'),
  // Not a line of the rhyme: they get up and laugh, so no child is left worried.
  { en: 'Up they get! Jack and Jill are fine, and they laugh.', hi: 'दोनों उठ खड़े हुए! जैक और जिल ठीक हैं, और वे हँसते हैं।' },
  { en: `Now let's say it all together! ${joined}`, hi: `अब सब मिलकर बोलो! ${joined}` },
  { en: 'Well done, kids! Bye-bye, Jack and Jill!', hi: 'शाबाश बच्चो! टाटा, जैक और जिल!' },
];

const file = lessonFile(LESSON);
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [9.38, 13.753, 8.42, 8.44, 8, 10.62, 24.32, 11];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s07: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./jackjill-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** What is written of each line: before its own word, that word in gold, after it; and which word that is. */
const SAID = [['Jack and Jill went up the', 'HILL', ''], ['To fetch a pail of', 'WATER', ''], ['Jack', 'FELL', 'down and broke his crown,'], ['And Jill came', 'TUMBLING', 'after.']], KEY = [6, 5, 1, 3];
/** How far the mouth opens on each word of a line. */
const LOUD = [[1, 0.6, 0.85, 0.7, 0.9, 0.5, 1], [0.6, 0.85, 0.5, 0.95, 0.5, 1], [1, 0.85, 1, 0.55, 0.95, 0.6, 1], [0.6, 0.9, 0.85, 1, 0.9]];

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LINES[n].split(/\s+/).length, 0);
  if (!timed || timed.words.length < need) throw new Error(`jackjill-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const n of order) {
    const words = timed.words.slice(next, next + LOUD[n].length); next += LOUD[n].length;
    words.forEach(([, from, to], k) => notes.push([from, to, LOUD[n][k]]));
    lines.push({ act: ACTS[n], from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said: SAID[n], key: words[KEY[n]][1] });
  }
  return { notes, lines };
}
const BEAT = TIMES.s07.beat;
/** In Hindi, Marathi and Odia the meaning is spoken so long after the song has ended. */
const MEANING_AFTER = 0.45;
/** When the meaning is spoken in step `n`, by language: [from, to], or nothing. */
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 7 && HEARD[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(HEARD[n - 1][l])]]] : [])));
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what they do when the line is over. */
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[n - 1][l] + 0.35, SUNG(n) + 2.4))]));
/** How long a step runs: the longest clip and what they do after it. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...HEARD[n - 1]);
  const need = n === 1 ? clip + 3.2 : n === 7 ? clip + 1.9 : n === 8 ? clip + 6 : n === 6 ? turn + 1.35 + 4.6 + 4.5 : turn + 1.35 + 6.8 + 4.5;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the steps */

const line = (n, order) => ({ ...song(`s0${n}`, order), beat: BEAT });
/** The words over them: rows of gold, Hindi under them, and the moment they come. */
const named = (rows, hindi, wordAt) => ({ rows, hindi, wordAt });
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, times[i]]));
const seven = TIMES.s07, beat7 = (n) => r2(seven.firstBeat + n * seven.beat), key = (n) => TIMES[`s0${n}`].words[KEY[n - 2]][1];

const STEPS = [
  // The name of the rhyme is spoken from here on, read off the clips' own loudness.
  { act: 'hello', at: { name: each(2.68, 4.52, 4.4, 4.64) }, ...named(['JACK AND JILL'], 'जैक और जिल', each(2.68, 4.52, 4.4, 4.64)) },
  { act: 'hill', ...line(2, [0]), ...named(['HILL'], 'पहाड़ी', key(2)) },
  { act: 'water', ...line(3, [1]), ...named(['WATER'], 'पानी', key(3)) },
  { act: 'fell', ...line(4, [2]), ...named(['FELL'], 'गिर गया', key(4)) },
  { act: 'tumble', ...line(5, [3]), ...named(['TUMBLING'], 'लुढ़कती', key(5)) },
  { act: 'fine', at: { up: each(0.48, 0.76, 0.92, 1.08), fine: each(2.5, 3.75, 3.7, 4.44), laugh: each(3.4, 5.16, 5.45, 6.3) }, ...named(['FINE'], 'ठीक', each(2.5, 3.75, 3.7, 4.44)) },
  { act: 'together', ...line(7, [0, 1, 2, 3, 0, 1, 2, 3]), first: seven.firstBeat, at: { music: seven.music.map((m) => m.map(beat7)), chord: seven.lastChord, ends: seven.songEnds } },
  { act: 'bye', at: { bye: each(1.96, 1.56, 1.96, 2.0) }, ...named(['BYE-BYE'], 'टाटा', each(1.96, 1.56, 1.96, 2.0)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * Every written sentence of the game "Fill the pail" (app/src/builders/panghat-khel.js): en, hi, mr, or.
 * They are written, never spoken. `cards`: the three cards by their number in `names`; `right`: which of the three it is.
 */
const GAME = {
  asks: {
    2: { ask: ['Where did they go?', 'वे कहाँ गए?', 'ते कुठे गेले?', 'ସେମାନେ କୁଆଡ଼େ ଗଲେ?'], yes: ['Yes! Up the hill!', 'हाँ! पहाड़ी पर!', 'हो! टेकडीवर!', 'ହଁ! ପାହାଡ଼ ଉପରକୁ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What is in the pail?', 'बाल्टी में क्या है?', 'बादलीत काय आहे?', 'ବାଲ୍ଟିରେ କ\'ଣ ଅଛି?'], yes: ['Yes! Water!', 'हाँ! पानी!', 'हो! पाणी!', 'ହଁ! ପାଣି!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['What broke?', 'क्या टूट गया?', 'काय तुटलं?', 'କ\'ଣ ଭାଙ୍ଗିଗଲା?'], yes: ['Yes! The crown!', 'हाँ! मुकुट!', 'हो! मुकुट!', 'ହଁ! ମୁକୁଟ!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['Who came tumbling after?', 'पीछे-पीछे कौन लुढ़कती आई?', 'मागोमाग कोण घरंगळत आली?', 'ପଛେ ପଛେ କିଏ ଗଡ଼ି ଆସିଲା?'], yes: ['Yes! Jill!', 'हाँ! जिल!', 'हो! जिल!', 'ହଁ! ଜିଲ!'], cards: [10, 9, 11], right: 1 },
    6: { ask: ['How do they feel?', 'वे कैसे हैं?', 'ते कसे आहेत?', 'ସେମାନେ କେମିତି ଅଛନ୍ତି?'], yes: ['Yes! Happy!', 'हाँ! खुश!', 'हो! आनंदी!', 'ହଁ! ଖୁସି!'], cards: [12, 13, 14], right: 0 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Hill', 'पहाड़ी', 'टेकडी', 'ପାହାଡ଼'], ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], ['Bus', 'बस', 'बस', 'ବସ୍'],
    ['Water', 'पानी', 'पाणी', 'ପାଣି'], ['Sand', 'रेत', 'वाळू', 'ବାଲି'], ['Books', 'किताबें', 'पुस्तकं', 'ବହି'],
    ['Crown', 'मुकुट', 'मुकुट', 'ମୁକୁଟ'], ['Well', 'कुआँ', 'विहीर', 'କୂଅ'], ['Tree', 'पेड़', 'झाड', 'ଗଛ'],
    ['Jill', 'जिल', 'जिल', 'ଜିଲ'], ['Cat', 'बिल्ली', 'मांजर', 'ବିଲେଇ'], ['Elephant', 'हाथी', 'हत्ती', 'ହାତୀ'],
    ['Happy', 'खुश', 'आनंदी', 'ଖୁସି'], ['Angry', 'गुस्सा', 'रागावलेले', 'ରାଗ'], ['Sleepy', 'नींद में', 'झोपाळू', 'ନିଦୁଆ'],
  ],
  /** Step 7: at the end of the song. Step 8: the little tree. */
  dance: ['Touch Jack or Jill!', 'जैक या जिल को छुओ!', 'जॅक किंवा जिलला हात लाव!', 'ଜାକ କିମ୍ବା ଜିଲକୁ ଛୁଅଁ!'],
  bye: { ask: ['Touch the little tree!', 'छोटे पेड़ को छुओ!', 'छोट्या झाडाला हात लाव!', 'ଛୋଟ ଗଛକୁ ଛୁଅଁ!'], yes: ['Bye-bye! Come again!', 'टाटा! फिर आना!', 'टाटा! पुन्हा या!', 'ଟାଟା! ପୁଣି ଆସ!'] },
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => (n === 7 ? { ask: GAME.dance[l] } : { ask: GAME.bye.ask[l], yes: GAME.bye.yes[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'A green hill above an Indian village, with an old stone well on its top, for the rhyme "Jack and Jill". Hill, path, brook, well, tree, village, river, hills and sky are all the play\'s own ' +
    '(app/src/builders/panghat.js and its helpers), and so is how the light goes from morning to evening. WRITTEN BY tools/build/rhymejackjill.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, on the pail and on wet stone: the sky that is seen is the play\'s.' },
  sun: { position: '-5.4 4.4 3.4', color: '#ffd9a4', intensity: 3.2, _comment: 'The low sun of the morning, from the left and a little from the child\'s side, so that faces and the slope of the hill are in it.' },
  light: { sky: '#bcd0f4', ground: '#b5a878', intensity: 0.9 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0.4 0.9 -3.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), ...s, game: game(i + 1) })) };
const play = { id: 'jackjillPlay', build: 'panghat', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Jack and Jill", a line a step, as one small film on a green hill above an Indian village (app/stages/panghat.json, app/src/builders/panghat.js). ' +
    'Jack and Jill come running through the meadow with an old tin pail between them; they climb the stone steps hand in hand (HILL); he pulls the rope, she leans on the rim of the well, and the pail comes up full (WATER); he looks at a butterfly, slips on a wet stone and slides down the grass into the hay, and his crown of leaves and flowers breaks (FELL); she slips too and tumbles after him (TUMBLING); they look at each other and laugh: nobody is hurt (FINE); then the whole rhyme twice, sung and danced; and in the golden evening they water a small tree and wave. ' +
    'The lines are sung: when each word is sung stands in tools/build/jackjill-times.json, and every act and the singing mouths go by that file. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'THE GAME, "Fill the pail": after each of the steps 2 to 6 three picture cards rise (look at one, point at it or tap it); the right one throws a splash into a glass jar and opens one more flower on the little tree at the foot of the hill. In step 7 a touched child hops, in step 8 the touched tree lets petals and gold fly. Nobody has to play: after about seven seconds it goes on by itself. ' +
    'Words, layout and times come from tools/build/rhymejackjill.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
