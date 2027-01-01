#!/usr/bin/env node
/**
 * Lay out the Hindi poem "मछली जल की रानी है" as a small film in an old village
 * pond, seen half above and half under the water, and write its place.
 *
 *   node tools/build/kavitamachhli.js     writes app/stages/jalrani.json
 *                                         and app/lessons/hin-nur-kavita-machhli.json
 *
 * The place and the play are app/src/builders/jalrani.js and its helpers: worn
 * stone steps that go down into clear water, lotus, reeds, an old tree, a white
 * pavilion on the far bank; under the water sand, stones and dancing light. Two
 * children sit on the steps with their feet in the water, and before them swims
 * the queen, a great golden fish. Each line is acted as it is sung:
 *
 *   1 hello   they run down the steps and dip their feet; she comes out of the lotus
 *   2 मछली    a crown of drops and sun lands on her head; she swims her proud round
 *   3 पानी    she breathes in, and leaps out of the water for joy
 *   4 डर      a finger comes near: she starts, and hides among the stems
 *   5 बाहर    lifted out she grows pale; at once she is put back, and all is well
 *   6 घर      she is at home; she kisses his finger, and the lotus opens
 *   7         the whole poem twice, sung and danced
 *   8 टाटा    evening, lamps on the water, and one last small leap
 *
 * (An older play of this lesson, machhlirani.js on the page talab.json, is still
 * there; this lesson no longer uses it.)
 *
 * THE LINES ARE SUNG (steps 2 to 5 and 7), in Hindi in every language. When each
 * word is sung stands in tools/build/machhli-times.json, which the song's own tool
 * writes; every act, the singing mouths and how long a step runs go by that file
 * and by the clips themselves (`ffprobe`). In English, Marathi and Odia the
 * meaning is spoken after the sung line.
 *
 * THE GAME ("Open the lotus flowers", jalrani-khel.js): after each of the steps 2 to 6 three picture cards rise; the
 * right one opens one of five great lotus buds. It waits about seven seconds and then answers by itself. Its texts are
 * GAME below: written, never spoken.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from
 * raw/translations/ (keyed by the English). A clip is named after its step.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'hin-nur-kavita-machhli';
const STAGE = 'jalrani';

/** The poem: as it is printed, and as the English voice says it. */
const LINE = {
  one: { hi: 'मछली जल की रानी है,', roman: 'Machhli jal ki rani hai,', means: 'the fish is the queen of the water.' },
  two: { hi: 'जीवन उसका पानी है।', roman: 'Jeevan uska paani hai.', means: 'water is her life.' },
  three: { hi: 'हाथ लगाओ डर जाएगी,', roman: 'Haath lagaao, dar jaayegi,', means: 'touch her, and she gets scared.' },
  four: { hi: 'बाहर निकालो मर जाएगी।', roman: 'Baahar nikaalo, mar jaayegi.', means: 'take her out, and she cannot live.' },
};
const LINES = [LINE.one, LINE.two, LINE.three, LINE.four];
/** Which act plays each line. */
const ACTS = ['queen', 'water', 'fear', 'out'];
const lineSay = (l) => ({ hi: l.hi, en: `${l.roman.replace(/[,.]$/, '')} — ${l.means}` });

const SAYS = [
  { hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: मछली जल की रानी है।', en: 'Hello kids! Let\'s say a Hindi poem: Machhli jal ki rani hai — the fish is the queen of the water.' },
  ...LINES.map(lineSay),
  { hi: 'इसलिए मछली को पानी में ही रहने दो। पानी ही उसका घर है।', en: 'So let the fish stay in the water. Water is her home.' },
  {
    hi: `अब सब मिलकर बोलो! ${LINES.map((l) => l.hi).join(' ')}`,
    en: 'Now let\'s say it all together! Machhli jal ki rani hai, jeevan uska paani hai. Haath lagaao, dar jaayegi, baahar nikaalo, mar jaayegi.',
  },
  { hi: 'शाबाश बच्चो! टाटा, मछली रानी!', en: 'Well done, kids! Bye-bye, fish queen!' },
];

const file = lessonFile(LESSON);
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [13, 7.2, 6.58, 7.58, 8, 12.16, 18.62, 7.2];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s07: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./machhli-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** Which word of each line the scene is about, and how far a mouth opens on each word. */
const KEY = [3, 2, 2, 0], LOUD = [[0.9, 0.75, 0.5, 1, 0.8], [0.85, 0.7, 1, 0.8], [0.9, 0.95, 1, 0.9], [0.9, 0.85, 1, 0.9]];

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LOUD[n].length, 0);
  if (!timed || timed.words.length !== need) throw new Error(`machhli-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const n of order) {
    const words = timed.words.slice(next, next + LOUD[n].length); next += LOUD[n].length;
    words.forEach(([, from, to], k) => notes.push([from, to, LOUD[n][k]]));
    lines.push({ act: ACTS[n], from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said: LINES[n].hi, key: words[KEY[n]][1] });
  }
  return { notes, lines };
}
/** After the song has ended the meaning is spoken in English, Marathi and Odia. */
const MEANING_AFTER = 0.3;
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 7 && HEARD[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(HEARD[n - 1][l])]]] : [])));
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what they do when the line is over. */
const AFTER = [0, 0, 2.6, 3.4, 4.4, 5.0, 2.2];
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(HEARD[n - 1][l] + 0.35, SUNG(n) + (AFTER[n] ?? 0)))]));
/** How long a step runs: the longest clip and what they do after it. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...HEARD[n - 1]);
  const need = n === 1 ? clip + 3.4 : n === 7 ? clip + 2.2 : n === 8 ? clip + 6 : turn + 1.35 + 6.8 + 3.6;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the steps */

const line = (n, order) => ({ ...song(`s0${n}`, order), beat: TIMES.s07.beat });
/** The word over them: Hindi and large, English small under it, and the moment it comes. */
const named = (word, small, wordAt) => ({ word, small, wordAt });
const each = (en, hi, mr, or) => ({ en, hi, mr, or });
const seven = TIMES.s07, beat7 = (n) => r2(seven.firstBeat + n * seven.beat), sung = (n, k) => TIMES[`s0${n}`].words[k][1];

const STEPS = [
  // When the voice says the name of the poem was read off the loudness of each clip.
  { act: 'hello', at: { name: each(3.3, 4.65, 5.25, 4.55) }, ...named('मछली रानी', 'The fish queen', each(3.3, 4.65, 5.25, 4.55)) },
  { act: 'queen', ...line(2, [0]), ...named('मछली', 'Fish', sung(2, 0)) },
  { act: 'water', ...line(3, [1]), ...named('पानी', 'Water', sung(3, 2)) },
  { act: 'fear', ...line(4, [2]), ...named('डर', 'Scared', sung(4, 2)) },
  { act: 'out', ...line(5, [3]), ...named('बाहर', 'Out', sung(5, 0)) },
  { act: 'home', at: { stay: each(1.3, 1.7, 1.2, 1.4), life: each(3.1, 3.55, 3.15, 3.25), home: each(3.8, 4.5, 4.2, 4.0) }, ...named('घर', 'Home', each(3.8, 4.5, 4.2, 4.0)) },
  { act: 'together', ...line(7, [0, 1, 2, 3, 0, 1, 2, 3]), at: { first: seven.firstBeat, music: seven.music.map((m) => m.map(beat7)), chord: seven.lastChord, ends: seven.songEnds } },
  { act: 'bye', at: { bye: each(1.8, 1.6, 1.95, 1.8) }, ...named('टाटा', 'Bye-bye', each(1.8, 1.6, 1.95, 1.8)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * Everything the lotus game (jalrani-khel.js) writes, in the order of LANGS; it is written, never spoken. `cards` are
 * the numbers of the pictures on textures/jalrani_cards.jpg (tools/build/jalrani-cards.js), `names` what stands under
 * each, `right` the place of the right one in the row.
 */
const GAME = {
  asks: {
    2: { ask: ['Who is the queen of the water?', 'जल की रानी कौन है?', 'पाण्याची राणी कोण?', 'ପାଣିର ରାଣୀ କିଏ?'], yes: ['Yes! The fish!', 'हाँ! मछली!', 'हो! मासा!', 'ହଁ! ମାଛ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What does a fish need?', 'मछली को क्या चाहिए?', 'माशाला काय हवं?', 'ମାଛକୁ କ\'ଣ ଦରକାର?'], yes: ['Yes! Water!', 'हाँ! पानी!', 'हो! पाणी!', 'ହଁ! ପାଣି!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['How did she feel?', 'मछली को कैसा लगा?', 'माशाला कसं वाटलं?', 'ମାଛକୁ କେମିତି ଲାଗିଲା?'], yes: ['Yes! She was scared!', 'हाँ! वह डर गई!', 'हो! ती घाबरली!', 'ହଁ! ସେ ଡରିଗଲା!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['Where must she not go?', 'मछली को कहाँ नहीं जाना?', 'माशाने कुठे जायचं नाही?', 'ମାଛ କେଉଁଠିକି ଯିବ ନାହିଁ?'], yes: ['Yes! Not out of the water!', 'हाँ! पानी से बाहर नहीं!', 'हो! पाण्याबाहेर नाही!', 'ହଁ! ପାଣି ବାହାରକୁ ନୁହେଁ!'], cards: [10, 9, 11], right: 1 },
    6: { ask: ['Where is her home?', 'मछली का घर कहाँ है?', 'माशाचं घर कुठे आहे?', 'ମାଛର ଘର କେଉଁଠି?'], yes: ['Yes! In the pond!', 'हाँ! तालाब में!', 'हो! तळ्यात!', 'ହଁ! ପୋଖରୀରେ!'], cards: [12, 13, 14], right: 0 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Fish', 'मछली', 'मासा', 'ମାଛ'], ['Cat', 'बिल्ली', 'मांजर', 'ବିଲେଇ'], ['Hen', 'मुर्गी', 'कोंबडी', 'କୁକୁଡ଼ା'],
    ['Water', 'पानी', 'पाणी', 'ପାଣି'], ['Milk', 'दूध', 'दूध', 'କ୍ଷୀର'], ['Sand', 'रेत', 'वाळू', 'ବାଲି'],
    ['Scared', 'डर गई', 'घाबरली', 'ଡରିଗଲା'], ['Sleepy', 'नींद आई', 'झोप आली', 'ନିଦ ଲାଗିଲା'], ['Angry', 'गुस्सा', 'राग आला', 'ରାଗିଲା'],
    ['Outside', 'बाहर', 'बाहेर', 'ବାହାରେ'], ['Lotus', 'कमल', 'कमळ', 'ପଦ୍ମ'], ['Friends', 'दोस्त', 'मित्र', 'ସାଙ୍ଗ'],
    ['Pond', 'तालाब', 'तळं', 'ପୋଖରୀ'], ['Nest', 'घोंसला', 'घरटं', 'ବସା'], ['House', 'मकान', 'झोपडी', 'କୁଡ଼ିଆ'],
  ],
  /** Step 7: whoever is touched hops, turns or splashes. Step 8: a touched lamp sends up a little gold. */
  dance: ['Dance with us! Touch a friend.', 'हमारे साथ नाचो! किसी दोस्त को छुओ।', 'आमच्यासोबत नाच! मित्राला हात लाव.', 'ଆମ ସହ ନାଚ! ଜଣେ ସାଙ୍ଗକୁ ଛୁଅଁ।'],
  bye: ['Touch a lamp. Good night!', 'दीये को छुओ। शुभ रात्रि!', 'दिव्याला हात लाव. शुभ रात्री!', 'ଦୀପକୁ ଛୁଅଁ। ଶୁଭ ରାତ୍ରି!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => ({ ask: (n === 7 ? GAME.dance : GAME.bye)[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'An old village pond with worn stone steps, for the poem "मछली जल की रानी है", seen half above and half under the water. Water, steps, lotus, reeds, tree, pavilion and sky are all the play\'s own ' +
    '(app/src/builders/jalrani.js and its helpers), and so is how the light goes from morning to evening. WRITTEN BY tools/build/kavitamachhli.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, _comment: 'Only for the shine in eyes, on scales, gold and wet stone: the sky that is seen is the play\'s.' },
  sun: { position: '-4.6 5.2 3.8', color: '#ffe0b0', intensity: 3.4, _comment: 'The sun of a clear morning, from the left, high enough to go down into the water, and a little from the child\'s side, so that faces are in it.' },
  light: { sky: '#c3d6f4', ground: '#a8b490', intensity: 0.9 },
  shadows: true,
  shadow: { extent: 3.1, mapSize: 2048, centre: '0.1 1.1 -2.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(HEARD[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), game: game(i + 1), ...s })) };
const play = { id: 'machhliPlay', build: 'jalrani', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The Hindi poem "मछली जल की रानी है", a line a step, as one small film in an old village pond seen half above and half under the water (app/stages/jalrani.json, app/src/builders/jalrani.js). ' +
    'Two children sit on worn stone steps with their feet in the water, and before them swims the queen, a great golden fish. A crown of drops and sun lands on her head (मछली); she breathes in and leaps for joy (पानी); a finger comes near and she hides among the lotus stems (डर); lifted out she grows pale, and at once she is put back (बाहर); she is at home and the lotus opens (घर); then the whole poem twice, sung and danced; and in the evening, among small lamps, she leaps once more. She is never shown dead. ' +
    'The lines are sung in Hindi in every language: when each word is sung stands in tools/build/machhli-times.json, and every act and the singing mouths go by that file. In English, Marathi and Odia the meaning is spoken after the sung line. ' +
    'Words, layout and times come from tools/build/kavitamachhli.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
