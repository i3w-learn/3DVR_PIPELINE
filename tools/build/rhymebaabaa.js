#!/usr/bin/env node
/**
 * Lay out the rhyme "Baa Baa Black Sheep" as one small film in the sheep yard of
 * a village farm, and write its place.
 *
 *   node tools/build/rhymebaabaa.js     writes app/stages/bhedbaada.json
 *                                       and app/lessons/eng-nur-rhyme-baabaa.json
 *
 * The place and the play are app/src/builders/bhedbaada.js and its helpers (-place, -sheep, -flock,
 * -kids, -words). A step is a line of the rhyme, and the line is ACTED as it is sung.
 * (Before this it was a play on a plain blue page: baabaaplay.js, app/stages/bhedmaidan.json; both are kept.)
 *
 * THE LINES ARE SUNG. tools/build/baabaa-song.js cuts the song into the clips and
 * writes when each word is sung to tools/build/baabaa-times.json; this tool reads that file,
 * and every act goes by it. In hi, mr and or the meaning is spoken after the line, so the act is
 * played again, smaller. How long each clip is, is read off the clips themselves. So after a new
 * recording this tool is simply run again: no second of the song stands anywhere else.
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

const LESSON = 'eng-nur-rhyme-baabaa', STAGE = 'bhedbaada', LANGS = ['en', 'hi', 'mr', 'or'];
const LINE = {
  one: 'Baa, baa, black sheep, have you any wool?',
  two: 'Yes sir, yes sir, three bags full!',
  three: 'One for the master,',
  four: 'One for the dame,',
  five: 'And one for the little boy who lives down the lane.',
};
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [10, 10.5, 9.5, 6.5, 6.5, 12.02, 29.9, 15];
const run = promisify(execFile), r2 = (n) => Math.round(n * 100) / 100;
/** How long the clip of each step is in each language, in seconds. */
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const longest = (n) => Math.max(...CLIPS[n - 1]);
/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, … }, in seconds from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./baabaa-times.json', import.meta.url), 'utf8'));
/** The sung words of a step, and the meaning after them: from when to when. */
const sung = (n) => ({ words: TIMES[`s0${n}`].words, again: [r2(TIMES[`s0${n}`].songEnds + 0.45), r2(longest(n))] });

/** In step 1 the name of the rhyme is said from here on (measured in each clip). The black sheep comes out on it. */
const NAMED = { en: 2.6, hi: 4.4, mr: 4.3, or: 5.85 };

const STEPS = [
  {
    act: 'hello', say: { en: 'Hello kids! Let\'s say a rhyme: Baa Baa Black Sheep.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Baa Baa Black Sheep.' },
    at: { door: 0.5, black: 3.3, home: 7.0, shake: 7.3 }, length: 13, day: [0, 0.08], rows: ['BAA BAA', 'BLACK SHEEP'], hindi: 'काली भेड़', wordAt: NAMED,
  },
  {
    act: 'ask', say: rhymeSay(LINE.one, 'बा बा काली भेड़, क्या तुम्हारे पास ऊन है?'), ...sung(2),
    // The sheep's real "baa" (app/assets/sfx/sheep.mp3) answers when the last word is over, before the meaning is said.
    call: r2(TIMES.s02.words.at(-1)[2] + 0.12), day: [0.08, 0.4], rows: ['WOOL'], hindi: 'ऊन', wordAt: r2(TIMES.s02.words.at(-1)[1]),
  },
  { act: 'bags', say: rhymeSay(LINE.two, 'हाँ जी, हाँ जी, तीन थैले भरे!'), ...sung(3), day: [0.4, 0.8] },
  { act: 'master', say: rhymeSay(LINE.three, 'एक मालिक के लिए,'), ...sung(4), day: [0.8, 1] },
  { act: 'dame', say: rhymeSay(LINE.four, 'एक मालकिन के लिए,'), ...sung(5), day: [1, 1.08] },
  { act: 'boy', say: rhymeSay(LINE.five, 'और एक उस छोटे लड़के के लिए, जो गली में रहता है।'), ...sung(6), day: [1.08, 1.2] },
  {
    act: 'whole', length: 54.5, words: TIMES.s07.words, day: [1.2, 1.62], beat: TIMES.s07.beat, first: TIMES.s07.firstBeat, music: TIMES.s07.music, lastChord: TIMES.s07.lastChord,
    written: [{ rows: ['Baa, baa, black sheep,', 'have you any wool?'], key: ['wool'] }, { rows: ['Yes sir, yes sir,', 'three bags full!'], key: ['three', 'bags', 'full'] }, { rows: ['One for the master,'], key: ['master'] }, { rows: ['One for the dame,'], key: ['dame'] }, { rows: ['And one for the little boy', 'who lives down the lane.'], key: ['little', 'boy', 'lane'] }],
    say: {
      en: 'Now let\'s say it all together! Baa, baa, black sheep, have you any wool? Yes sir, yes sir, three bags full! One for the master, one for the dame, and one for the little boy who lives down the lane.',
      hi: 'अब सब मिलकर बोलो! Baa, baa, black sheep, have you any wool? Yes sir, yes sir, three bags full! One for the master, one for the dame, and one for the little boy who lives down the lane.',
    },
  },
  { act: 'bye', at: { hug: 2.4, alone: 14.4, leave: 17.8, home: 25.2 }, length: 29.6, day: [1.62, 2], say: { en: 'Well done, kids! Bye-bye, black sheep!', hi: 'शाबाश बच्चो! टाटा, काली भेड़!' } },
];
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what is acted when the line is over. */
const OVER = { 2: r2(TIMES.s02.words.at(-1)[2] + 2.6), 3: r2(TIMES.s03.words.at(-1)[2] + 3.2), 4: 6.9, 5: 6.4, 6: 10.6, 8: 8.4 };
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, OVER[n] ? r2(Math.max(CLIPS[n - 1][l] + 0.4, OVER[n])) : r2(CLIPS[n - 1][l])]));
/** How long a step runs: the longest clip, then the cards rise, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (i) => { const n = i + 1, need = STEPS[i].length ?? (GAME.asks[n] ? Math.max(...Object.values(yours(n))) + 1.35 + 6.2 + 4.5 : longest(n) + 1.5); return Math.max(LEAST[i], Math.ceil(need * 10) / 10); };

/* ------------------------------------------------------------------ the game */

/** Every written sentence of the game: en, hi, mr, or. They are written, never spoken. */
const GAME = {
  /** Step 2 to 6: what is asked, what is said when it is right, the three cards by their number in `names`, and which one is right. */
  asks: {
    2: { ask: ['Who says baa?', 'बा-बा कौन बोलता है?', 'बा-बा कोण म्हणतं?', 'ବା-ବା କିଏ କହେ?'], yes: ['Yes! The sheep!', 'हाँ! भेड़!', 'हो! मेंढी!', 'ହଁ! ମେଣ୍ଢା!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['How many bags?', 'कितने थैले?', 'किती पोती?', 'କେତୋଟି ଥଳି?'], yes: ['Three bags full!', 'तीन थैले भरे!', 'तीन पोती भरली!', 'ତିନୋଟି ଥଳି ଭର୍ତ୍ତି!'], cards: [3, 5, 4], right: 2 },
    4: { ask: ['What is in the bag?', 'थैले में क्या है?', 'पोत्यात काय आहे?', 'ଥଳିରେ କ\'ଣ ଅଛି?'], yes: ['Soft, warm wool!', 'नरम, गरम ऊन!', 'मऊ, उबदार लोकर!', 'ନରମ, ଉଷୁମ ପଶମ!'], cards: [6, 7, 8], right: 0 },
    5: { ask: ['What can we make from wool?', 'ऊन से क्या बनता है?', 'लोकरीपासून काय बनतं?', 'ପଶମରୁ କ\'ଣ ତିଆରି ହୁଏ?'], yes: ['A warm cap!', 'एक गरम टोपी!', 'एक उबदार टोपी!', 'ଏକ ଉଷୁମ ଟୋପି!'], cards: [10, 9, 11], right: 1 },
    6: { ask: ['Where does he live?', 'वह कहाँ रहता है?', 'तो कुठे राहतो?', 'ସେ କେଉଁଠି ରହେ?'], yes: ['Down the lane!', 'गली में!', 'गल्लीत!', 'ଗଳିରେ!'], cards: [13, 14, 12], right: 2 },
  },
  wrong: ['Hmm, look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ପୁଣି ଦେଖ!'],
  names: [
    ['Sheep', 'भेड़', 'मेंढी', 'ମେଣ୍ଢା'], ['Cow', 'गाय', 'गाय', 'ଗାଈ'], ['Hen', 'मुर्गी', 'कोंबडी', 'କୁକୁଡ଼ା'],
    ['One', 'एक', 'एक', 'ଏକ'], ['Three', 'तीन', 'तीन', 'ତିନି'], ['Five', 'पाँच', 'पाच', 'ପାଞ୍ଚ'],
    ['Wool', 'ऊन', 'लोकर', 'ପଶମ'], ['Mangoes', 'आम', 'आंबे', 'ଆମ୍ବ'], ['Books', 'किताबें', 'पुस्तकं', 'ବହି'],
    ['Cap', 'टोपी', 'टोपी', 'ଟୋପି'], ['Cup', 'कप', 'कप', 'କପ୍'], ['Leaf', 'पत्तल', 'पत्रावळ', 'ପତ୍ର ଥାଳି'],
    ['Lane', 'गली', 'गल्ली', 'ଗଳି'], ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], ['Pot', 'मटका', 'माठ', 'ମାଠିଆ'],
  ],
  /** Step 7: the animals hop when they are touched. Step 8: the sheep itself. */
  sing: ['Sing with us! Touch the sheep.', 'साथ गाओ! भेड़ों को छुओ।', 'आमच्यासोबत गा! मेंढ्यांना हात लाव.', 'ଆମ ସହ ଗାଅ! ମେଣ୍ଢାକୁ ଛୁଅଁ।'],
  pat: { ask: ['Touch the black sheep!', 'काली भेड़ को छुओ!', 'काळ्या मेंढीला हात लाव!', 'କଳା ମେଣ୍ଢାକୁ ଛୁଅଁ!'], yes: ['It loves you!', 'यह तुमसे प्यार करती है!', 'तिला तुम्ही आवडता!', 'ସେ ତୁମକୁ ଭଲ ପାଏ!'] },
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => (n === 7 ? { ask: GAME.sing[l] } : { ask: GAME.pat.ask[l], yes: GAME.pat.yes[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The sheep yard of a small farm in an Indian village, for the rhyme "Baa Baa Black Sheep". The yard, the shed, the veranda, the gate and the lane, the fields, hills and sky are all the play\'s own ' +
    '(app/src/builders/bhedbaada-place.js), because they change with the hour; the play also turns the colour and the strength of these lights through the day. WRITTEN BY tools/build/rhymebaabaa.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Only for the light on things: the sky that is seen is the play\'s.' },
  sun: { position: '-4.6 3.3 4.4', color: '#ffd2a0', intensity: 2.7, _comment: 'Over the child\'s left shoulder: every face is in the light, and each body throws a soft shadow back and to the right.' },
  light: { sky: '#c3cdec', ground: '#c9a27c', intensity: 0.85 },
  fog: { color: '#f1dcc0', near: 8, far: 60 },
  shadows: true,
  shadow: { extent: 4.8, mapSize: 2048, centre: '0.4 0.6 -4.1', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

/* ---------------------------------------------------------------- the lesson */

const file = lessonFile(LESSON), { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ say, length, ...s }, i) => ({ number: i + 1, ...s, length: lengthOf(i), yours: yours(i + 1), game: game(i + 1) })) };
const play = { id: 'blackSheepPlay', build: 'bhedbaada', contact: false, sound: 'sheep.mp3', params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Baa Baa Black Sheep", a line a step, as one small film in the sheep yard of a village farm (app/stages/bhedbaada.json, app/src/builders/bhedbaada.js). ' +
    'The lines are sung; every act goes by the second its word is sung (tools/build/baabaa-times.json). In Hindi, Marathi and Odia the meaning is spoken after the sung line and the act is played again, smaller. ' +
    'The sheep bleats once with its real voice, in step 2 after the line. Words, times and layout come from tools/build/rhymebaabaa.js: change them there. ' +
    'THE GAME, "The garland for the black sheep": after each of the steps 2 to 6 one thing is asked and three picture cards rise (look at one, point at it or tap it); the right one adds a marigold to the garland round its neck. In step 7 whoever is touched hops; in step 8 the black sheep nuzzles the child that touches it. Nobody has to play: after about seven seconds it goes on by itself.',
  objects: [play],
  steps,
};
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`app/stages/${STAGE}.json; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
