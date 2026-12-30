#!/usr/bin/env node
/**
 * Lay out the rhyme "Humpty Dumpty" as a small film in the court of an old red
 * fort, and write its place.
 *
 *   node tools/build/rhymehumpty.js     writes app/stages/kila.json
 *                                       and app/lessons/eng-lkg-rhyme-humpty.json
 *
 * The place and the play are app/src/builders/kila.js and its helpers (kila-*.js): the inner court of a red sandstone
 * fort on a clear golden morning, with a carved gate, a tree, a heap of straw, and close to the child a low old wall
 * with three worn steps. Humpty is a real egg with a living face; a boy and a girl are his friends. Each line is acted
 * as it is sung:
 *
 *   1 hello      he comes up the steps, dusts the wall, bows; the children wave
 *   2 WALL       up he hops and sits, his legs swing on the beat
 *   3 FALL       a butterfly lands on his nose; he leans back, and over he goes into the straw; crack!
 *   4 HORSES     the king's horses come in through the gate and stand round him
 *   5 MEN        three of the king's men march in with a drum
 *   6 TOGETHER   they try to put the piece back; it will not hold
 *   7 HUG        a hug, a bandage with a bow, and he smiles
 *   8            the whole rhyme twice, with a dance in a ring between
 *   9 BYE BYE    the evening, lamps in the niches; he sits safe on the low step
 *
 * THE LINES ARE SUNG (steps 2 to 6 and 8). When each word is sung stands in tools/build/humpty-times.json, which the
 * song's own tool writes; every act, the singing mouths and how long a step runs go by that file and by the clips
 * themselves (`ffprobe`). No second of the song stands here. In Hindi, Marathi and Odia the meaning is spoken after the
 * sung line.
 *
 * THE GAME ("Light the fort lamps", kila-khel.js): after each of the steps 2 to 7 three picture cards rise; the right
 * one lights one of six small lamps in the wall, and in step 9 all six burn. It waits about seven seconds and then
 * answers by itself. Its texts are GAME below: written, never spoken.
 *
 * The words are written HERE, in English and Hindi; Marathi and Odia come from raw/translations/. A clip is named after
 * its step, so adding or moving a step means recording again from that step on.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeSay } from '../lib/rhyme.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-lkg-rhyme-humpty';
const STAGE = 'kila';
const LINE = {
  one: 'Humpty Dumpty sat on a wall,',
  two: 'Humpty Dumpty had a great fall.',
  horses: "All the king's horses",
  men: "and all the king's men",
  four: "Couldn't put Humpty together again.",
  kind: 'But his friends gave him a big hug and a bandage, and Humpty smiled again!',
};
/** Hindi says "kings" and "could not": the voice stumbles over an apostrophe. */
const sayKings = (line, meaning) => ({ en: line, hi: `${line.replace(/'/g, '').replace('Couldnt', 'Could not')} — ${meaning}` });

const SAYS = [
  { en: 'Hello kids! Let\'s say a rhyme: Humpty Dumpty.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Humpty Dumpty.' },
  rhymeSay(LINE.one, 'हम्प्टी डम्प्टी दीवार पर बैठा,'),
  rhymeSay(LINE.two, 'हम्प्टी डम्प्टी धड़ाम से गिरा।'),
  sayKings(LINE.horses, 'राजा के सारे घोड़े'),
  sayKings(LINE.men, 'और राजा के सारे सिपाही'),
  sayKings(LINE.four, 'हम्प्टी को फिर से जोड़ न पाए।'),
  { en: LINE.kind, hi: 'पर उसके दोस्तों ने उसे प्यार से गले लगाया, पट्टी बाँधी, और हम्प्टी फिर मुस्कुराया!' },
  {
    en: "Now let's say it all together! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the king's horses and all the king's men couldn't put Humpty together again.",
    hi: 'अब सब मिलकर बोलो! Humpty Dumpty sat on a wall, Humpty Dumpty had a great fall. All the kings horses and all the kings men could not put Humpty together again.',
  },
  { en: 'Well done, kids! Bye bye, Humpty!', hi: 'शाबाश बच्चो! टाटा, हम्प्टी!' },
];

const file = lessonFile(LESSON);
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [8.76, 8, 8, 7.68, 8.3, 8.5, 13.4, 24.94, 13.5];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s08: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./humpty-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** Until a sung clip lies in its place (the spoken one is shorter than the song), it is taken to be the song and four seconds of meaning. */
const WAITS = LEAST.map((_, i) => SUNG(i + 1) > 0 && Math.min(...HEARD[i]) < SUNG(i + 1) - 0.25 || (SUNG(i + 1) > 0 && HEARD[i][0] < SUNG(i + 1) - 0.25));
const CLIPS = HEARD.map((list, i) => (WAITS[i] ? list.map((_, l) => SUNG(i + 1) + (l && i !== 7 ? 4 : 0)) : list));
/** The six short lines of the song: which act plays each, what is written of it (before its own word, that word in gold, after it), which word that is, how far the mouth opens on each word. */
const LINES = [
  { act: 'wall', said: ['Humpty Dumpty sat on a', 'WALL', ''], key: 5, loud: [0.8, 0.8, 0.95, 0.75, 0.6, 1] },
  { act: 'fall', said: ['Humpty Dumpty had a great', 'FALL', ''], key: 5, loud: [0.8, 0.8, 0.8, 0.6, 0.9, 1] },
  { act: 'horses', said: ["All the king's", 'HORSES', ''], key: 3, loud: [1, 0.6, 0.7, 0.95] },
  { act: 'men', said: ["and all the king's", 'MEN', ''], key: 4, loud: [0.7, 1, 0.6, 0.7, 0.95] },
  { act: 'together', said: ["Couldn't put Humpty", 'TOGETHER', 'again'], key: 3, loud: [0.75, 0.75, 0.8, 0.95, 1] },
];

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LINES[n].loud.length, 0);
  if (!timed || timed.words.length < need) throw new Error(`humpty-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
  const notes = [], lines = []; let next = 0;
  for (const n of order) {
    const { act, said, key, loud } = LINES[n], words = timed.words.slice(next, next + loud.length); next += loud.length;
    words.forEach(([, from, to], k) => notes.push([from, to, loud[k]]));
    lines.push({ act, from: words[0][1], to: words.at(-1)[2], words: words.map(([, from, to]) => [from, to]), said, key: words[key][1] });
  }
  return { notes, lines };
}
/** In Hindi, Marathi and Odia the meaning is spoken so long after the song has ended. */
const MEANING_AFTER = 0.45;
/** When the meaning is spoken in step `n`, by language: [from, to], or nothing. */
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 8 && CLIPS[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(CLIPS[n - 1][l])]]] : [])));

/** How long the act of a step goes on after its line is over, before the cards rise. Seconds. */
const TELLS = [0, 0, 1.6, 5.4, 6.2, 5.6, 6.4, 3.4, 0, 0];
/** From when it is the child's turn in step `n`, for each language: after its clip, and after the act. */
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(CLIPS[n - 1][l] + 0.35, (SUNG(n) || CLIPS[n - 1][l]) + TELLS[n]))]));
/** How long a step runs: the longest clip, then the cards, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...CLIPS[n - 1]);
  const need = n === 1 ? clip + 3.4 : n === 8 ? clip + 2 : n === 9 ? clip + 7 : turn + 1.35 + 6.8 + 4.2;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the steps */

const BEAT = TIMES.s08.beat;
const line = (n, order) => ({ ...song(`s0${n}`, order), beat: BEAT });
/** The words over them: one or two rows of gold, Hindi under them, and the moment they come. */
const named = (rows, hindi, wordAt) => ({ rows, hindi, wordAt });
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, times[i]]));
const eight = TIMES.s08, beat8 = (n) => r2(eight.firstBeat + n * eight.beat), keyOf = (n, k) => TIMES[`s0${n}`].words[LINES[k].key][1];
const FRIENDS = [[0.9, 1.0, 1.1, 1.45], [2.1, 2.4, 2.6, 3.05], [3.2, 3.8, 3.9, 5.05], [4.05, 4.9, 5.65, 6.4], [4.6, 5.7, 6.3, 7.2]].map((t) => each(...t));

/** The piece of shell is taken up on "put", pressed on for "together", and falls on "again"; then the second one. */
const tries = () => { const w = TIMES.s06.words.map(([, from]) => from); return { one: w[1], press: r2(w[3] - 0.1), drop: r2(w[4] + 0.25), two: r2(w[4] + 1.35), set: r2(w[4] + 2.75), slide: r2(w[4] + 3.6) }; };

const STEPS = [
  // The name of the rhyme is spoken from here on, read off the clips' own loudness.
  { act: 'hello', at: { name: each(2.9, 3.55, 4.8, 4.75) }, ...named(['HUMPTY', 'DUMPTY'], 'हम्प्टी डम्प्टी', each(2.9, 3.55, 4.8, 4.75)) },
  { act: 'wall', ...line(2, [0]), ...named(['WALL'], 'दीवार', keyOf(2, 0)) },
  { act: 'fall', ...line(3, [1]), ...named(['FALL'], 'गिरना', keyOf(3, 1)) },
  // The first horse sniffs him and blows the straw off his head; the second calls once, when the longest of the four clips is over: never over the song or a word.
  { act: 'horses', ...line(4, [2]), ...named(['HORSES'], 'घोड़े', keyOf(4, 2)), at: { sniff: 2.75, blow: 4.3, neigh: r2(Math.max(...CLIPS[3]) + 0.3) } },
  { act: 'men', ...line(5, [3]), ...named(['MEN'], 'सिपाही', keyOf(5, 3)), at: { stop: r2(TIMES.s05.words[0][1] + 0.31 + 3 * BEAT) } },
  { act: 'together', ...line(6, [4]), ...named(['TOGETHER'], 'जोड़ना', keyOf(6, 4)), at: tries() },
  // When each part of the kind line is spoken: his friends, the hug, the bandage, "and Humpty", smiled.
  { act: 'hug', at: { friends: FRIENDS[0], hug: FRIENDS[1], bandage: FRIENDS[2], he: FRIENDS[3], smiled: FRIENDS[4] }, ...named(['HUG'], 'गले लगाना', FRIENDS[1]) },
  { act: 'all', ...line(8, [0, 1, 2, 3, 4, 0, 1, 2, 3, 4]), first: eight.firstBeat, at: { music: eight.music.map((m) => m.map(beat8)), chord: eight.lastChord, ends: eight.songEnds } },
  { act: 'bye', at: { bye: each(2.55, 2.25, 2.4, 1.6) }, ...named(['BYE BYE'], 'टाटा', each(2.55, 2.25, 2.4, 1.6)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * Every written sentence of the game "Light the fort lamps" (app/src/builders/kila-khel.js): en, hi, mr, or.
 * They are written, never spoken. `cards`: the three cards by their number in `names`; `right`: which of the three it is.
 */
const GAME = {
  asks: {
    2: { ask: ['Where does Humpty sit?', 'हम्प्टी कहाँ बैठा है?', 'हम्प्टी कुठे बसला आहे?', 'ହମ୍ପଟି କେଉଁଠି ବସିଛି?'], yes: ['Yes! On the wall!', 'हाँ! दीवार पर!', 'हो! भिंतीवर!', 'ହଁ! କାନ୍ଥ ଉପରେ!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What did Humpty do?', 'हम्प्टी ने क्या किया?', 'हम्प्टीने काय केलं?', 'ହମ୍ପଟି କ\'ଣ କଲା?'], yes: ['Yes! He had a fall!', 'हाँ! वह गिर गया!', 'हो! तो पडला!', 'ହଁ! ସେ ପଡ଼ିଗଲା!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['Who came running?', 'दौड़कर कौन आया?', 'धावत कोण आलं?', 'କିଏ ଦୌଡ଼ି ଆସିଲା?'], yes: ['Yes! The horses!', 'हाँ! घोड़े!', 'हो! घोडे!', 'ହଁ! ଘୋଡ଼ା!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['Who came next?', 'फिर कौन आया?', 'मग कोण आलं?', 'ତା\'ପରେ କିଏ ଆସିଲା?'], yes: ["Yes! The king's men!", 'हाँ! राजा के सिपाही!', 'हो! राजाचे शिपाई!', 'ହଁ! ରାଜାଙ୍କ ସିପାହୀ!'], cards: [10, 9, 11], right: 1 },
    6: { ask: ['What is Humpty?', 'हम्प्टी क्या है?', 'हम्प्टी काय आहे?', 'ହମ୍ପଟି କ\'ଣ?'], yes: ['Yes! He is an egg!', 'हाँ! वह अंडा है!', 'हो! तो अंडं आहे!', 'ହଁ! ସେ ଗୋଟିଏ ଅଣ୍ଡା!'], cards: [12, 13, 14], right: 0 },
    7: { ask: ['What helps when we are sad?', 'उदास हों तो क्या अच्छा लगता है?', 'वाईट वाटलं तर काय बरं वाटतं?', 'ମନ ଦୁଃଖ ହେଲେ କ\'ଣ ଭଲ ଲାଗେ?'], yes: ['Yes! A hug!', 'हाँ! गले लगाना!', 'हो! मिठी!', 'ହଁ! କୁଣ୍ଢେଇବା!'], cards: [16, 17, 15], right: 2 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Wall', 'दीवार', 'भिंत', 'କାନ୍ଥ'], ['Tree', 'पेड़', 'झाड', 'ଗଛ'], ['Boat', 'नाव', 'नाव', 'ଡଙ୍ଗା'],
    ['Fall', 'गिरा', 'पडला', 'ପଡ଼ିଲା'], ['Fly', 'उड़ा', 'उडाला', 'ଉଡ଼ିଲା'], ['Swim', 'तैरा', 'पोहला', 'ପହଁରିଲା'],
    ['Horses', 'घोड़े', 'घोडे', 'ଘୋଡ଼ା'], ['Ducks', 'बत्तखें', 'बदकं', 'ବତକ'], ['Snails', 'घोंघे', 'गोगलगाई', 'ଗେଣ୍ଡା'],
    ["King's men", 'सिपाही', 'शिपाई', 'ସିପାହୀ'], ['Fish', 'मछलियाँ', 'मासे', 'ମାଛ'], ['Penguins', 'पेंगुइन', 'पेंग्विन', 'ପେଙ୍ଗୁଇନ୍'],
    ['Egg', 'अंडा', 'अंडं', 'ଅଣ୍ଡା'], ['Ball', 'गेंद', 'चेंडू', 'ବଲ୍'], ['Pot', 'मटका', 'मडकं', 'ମାଠିଆ'],
    ['Hug', 'गले लगाना', 'मिठी', 'କୁଣ୍ଢେଇବା'], ['Shoe', 'जूता', 'बूट', 'ଜୋତା'], ['Spoon', 'चम्मच', 'चमचा', 'ଚାମଚ'],
  ],
  /** Step 8: whoever is touched hops or claps. Step 9: a touched lamp gives a little gold. */
  dance: ['Dance with us! Touch a friend.', 'हमारे साथ नाचो! किसी दोस्त को छुओ।', 'आमच्यासोबत नाच! मित्राला हात लाव.', 'ଆମ ସହ ନାଚ! ଜଣେ ସାଙ୍ଗକୁ ଛୁଅଁ।'],
  bye: ['Touch a lamp. Good night!', 'दीये को छुओ। शुभ रात्रि!', 'दिव्याला हात लाव. शुभ रात्री!', 'ଦୀପକୁ ଛୁଅଁ। ଶୁଭ ରାତ୍ରି!'],
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => ({ ask: (n === 8 ? GAME.dance : GAME.bye)[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The inner court of an old red sandstone fort on a clear golden morning, for the rhyme "Humpty Dumpty". The fort, the court, the low wall, the tree, the sky and everybody in it are all the play\'s own ' +
    '(app/src/builders/kila.js and its helpers), and so is how the light goes from morning to evening. WRITTEN BY tools/build/rhymehumpty.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.32, _comment: 'Only for a little shine in eyes, brass and polished leather: the sky that is seen is the play\'s.' },
  sun: { position: '-4.7 4.1 3.0', color: '#ffd9a2', intensity: 2.35, _comment: 'The morning sun, high and from the child\'s left, so that faces are clear and every carved edge has its shade.' },
  light: { sky: '#a9c3ee', ground: '#b0764e', intensity: 0.62 },
  fog: { color: '#e9d2b4', near: 12, far: 90 },
  shadows: true,
  shadow: { extent: 3.4, mapSize: 2048, centre: '0.1 0.7 -2.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(CLIPS[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), ...s, game: game(i + 1) })) };
const play = { id: 'humptyPlay', build: 'kila', contact: false, sound: 'horse.mp3', params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Humpty Dumpty", a line a step, as one small film in the court of an old red fort on a golden morning (app/stages/kila.json, app/src/builders/kila.js). Humpty is a real egg with a living face, a velvet waistcoat and a silk bow; a boy and a girl are his friends. ' +
    'He comes up the steps, dusts the wall and bows (Hello); hops up and sits, his legs swinging on the beat (WALL); a butterfly lands on his nose, he leans back and tumbles into the straw, and looks out with a crack in his shell (FALL); the king\'s horses come in through the gate (HORSES), and three of his men with a drum (MEN); ' +
    'they try to put the piece back and it will not hold (TOGETHER). A kind ending in every language: a hug, a bandage with a bow, and he smiles again (HUG). Then the whole rhyme twice with a dance in a ring between, and bye bye in the evening, Humpty safe on the low step. Nobody is hurt and nothing runs out. ' +
    'The lines are sung: when each word is sung stands in tools/build/humpty-times.json, and every act and the singing mouths go by that file. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'THE GAME, "Light the fort lamps": after each of the steps 2 to 7 three picture cards rise (look at one, point at it or tap it); the right one lights one of six small lamps in the wall, and in step 9 all six burn. Nobody has to play: after about seven seconds it goes on by itself. ' +
    'Words, layout and times come from tools/build/rhymehumpty.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
const waits = WAITS.flatMap((w, i) => (w ? [i + 1] : []));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json${waits.length ? `; the sung clips of steps ${waits.join(', ')} are not here yet: song + 4 s is taken` : ''}`);
