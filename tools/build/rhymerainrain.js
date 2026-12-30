#!/usr/bin/env node
/**
 * Lay out the rhyme "Rain Rain Go Away" as a small film in the yard of a
 * village house in the rains, and write its place.
 *
 *   node tools/build/rhymerainrain.js     writes app/stages/sawan.json
 *                                         and app/lessons/eng-nur-rhyme-rainrain.json
 *
 * The place and the play are app/src/builders/sawan.js and its helpers (-place,
 * -house, -green, -sky, -rain, -shine, -props, -kids, -acts, -khel): the front of a small house with a tiled
 * roof and a deep veranda, an open yard of red earth and grass, a tree with a
 * swing, hills that go away behind the rain. Little Johnny and his big sister sit on the edge of the
 * veranda. Each line is acted as it is sung:
 *
 *   1 hello     they wave; he holds a hand under the water from the roof
 *   2 RAIN      he shoos the great cloud with one hand, she with both; it rains harder
 *   3 DAY       they beckon, and point far over the hills
 *   4 PLAY      the ball rolls out into the wet yard; he looks at it, and sighs
 *   5 GO AWAY   both stand and call with both arms; the cloud thins, a first ray
 *   6 SUN       out he runs, splash!
 *   7           the whole rhyme with a rain dance between its two verses
 *   8 BYE-BYE   the evening; the small far cloud
 *
 * THE LINES ARE SUNG (steps 2 to 5 and 7). When each word is sung stands in
 * tools/build/rainrain-times.json, which the song's own tool writes; every act,
 * the singing mouths and how long a step runs go by that file and by the clips
 * themselves (`ffprobe`). No second of the song stands here. In Hindi, Marathi
 * and Odia the meaning is spoken after the sung line.
 *
 * THE GAME ("Collect the colours of the rainbow", sawan-khel.js): after each of the steps 2 to 5 one of the two asks a
 * small thing and three picture cards rise; the right one draws one more colour of a rainbow over the hills, and in step 6
 * it stands whole. Then a puddle that is touched splashes, and in step 8 the cloud waves back. Its texts are GAME below. It
 * waits about seven seconds and then answers by itself.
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

const LESSON = 'eng-nur-rhyme-rainrain';
const STAGE = 'sawan';
const LINE = {
  one: 'Rain, rain, go away,',
  two: 'Come again another day.',
  three: 'Little Johnny wants to play.',
  four: 'Rain, rain, go away!',
};
const LINES = [LINE.one, LINE.two, LINE.three, LINE.four];
/** Which act plays each line. */
const ACTS = ['shoo', 'day', 'play', 'away'];
/** The whole rhyme, said through after a greeting. */
const whole = (greeting) => `${greeting} ${LINE.one} ${LINE.two.replace(/^Come/, 'come')} ${LINE.three} ${LINE.four}`;

const SAYS = [
  { en: 'Hello kids! Let\'s say a rhyme: Rain Rain Go Away.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Rain Rain Go Away.' },
  rhymeSay(LINE.one, 'बारिश, बारिश, चली जाओ,'),
  rhymeSay(LINE.two, 'किसी और दिन फिर आना।'),
  rhymeSay(LINE.three, 'छोटा जॉनी खेलना चाहता है।'),
  rhymeSay(LINE.four, 'बारिश, बारिश, चली जाओ!'),
  { en: 'The rain has gone and the sun is out! Now Johnny runs out to play.', hi: 'बारिश चली गई, धूप निकल आई! अब जॉनी बाहर खेलने दौड़ता है।' },
  { en: whole('Now let\'s say it all together!'), hi: whole('अब सब मिलकर बोलो!') },
  { en: 'Well done, kids! Bye-bye, rain!', hi: 'शाबाश बच्चो! टाटा, बारिश!' },
];

const file = lessonFile(LESSON);
const LANGS = ['en', 'hi', 'mr', 'or'];
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [10, 7, 7, 7, 8.5, 13.4, 19.36, 8];
const run = promisify(execFile);
/** How long the clip of step `n` (1 is the first) is in each language, in seconds. */
const HEARD = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const r2 = (n) => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ the song */

/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, …, s07: { …, beat, firstBeat, music, lastChord } }, from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./rainrain-times.json', import.meta.url), 'utf8'));
const SUNG = (n) => TIMES[`s0${n}`]?.songEnds ?? 0;
/** Until a sung clip lies in its place (the spoken one is shorter than the song), it is taken to be the song and five seconds of meaning. */
const WAITS = LEAST.map((_, i) => SUNG(i + 1) > 0 && Math.min(...HEARD[i]) < SUNG(i + 1) - 0.25);
const CLIPS = HEARD.map((list, i) => (WAITS[i] ? list.map((_, l) => SUNG(i + 1) + (l ? 5 : 0)) : list));
/** What is written of each line: before its own word, that word in gold, after it; and which word that is. */
const SAID = [['', 'RAIN', 'rain, go away,'], ['Come again another', 'DAY', ''], ['Little Johnny wants to', 'PLAY', ''], ['Rain, rain,', 'GO AWAY!', '']], KEY = [0, 3, 4, 2];
/** How far the mouth opens on each word of a line. */
const LOUD = [[0.9, 0.8, 0.75, 1], [0.7, 0.8, 0.8, 1], [0.65, 0.95, 0.75, 0.6, 1], [0.95, 0.85, 0.8, 1]];

/** The song of one clip; `order` says which lines it sings, in turn. */
function song(clip, order) {
  const timed = TIMES[clip], need = order.reduce((sum, n) => sum + LINES[n].split(/\s+/).length, 0);
  if (!timed || timed.words.length < need) throw new Error(`rainrain-times.json: ${clip} needs ${need} sung words, has ${timed?.words.length ?? 0}`);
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
const meaning = (n) => Object.fromEntries(LANGS.flatMap((lang, l) => (SUNG(n) && n !== 7 && CLIPS[n - 1][l] > SUNG(n) + MEANING_AFTER + 0.4 ? [[lang, [r2(SUNG(n) + MEANING_AFTER), r2(CLIPS[n - 1][l])]]] : [])));

/** From when it is the child's turn in step `n`, for each language: after its clip, and after what they do when the line is over. */
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, r2(Math.max(CLIPS[n - 1][l] + 0.35, SUNG(n) + 2.4))]));
/** How long a step runs: the longest clip, then the cards, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (n) => {
  const turn = Math.max(...Object.values(yours(n))), clip = Math.max(...CLIPS[n - 1]);
  const need = n === 1 ? clip + 3.6 : n === 7 ? clip + 1.6 : n === 8 ? clip + 6 : n === 6 ? clip + 9 : turn + 1.35 + 6.8 + 4.5;
  return Math.max(LEAST[n - 1], Math.ceil(need * 10) / 10);
};

/* ----------------------------------------------------------------- the steps */

const line = (n, order) => ({ ...song(`s0${n}`, order), beat: BEAT });
/** The words over them: one or two rows of gold, Hindi under them, and the moment they come. */
const named = (rows, hindi, wordAt) => ({ rows, hindi, wordAt });
const each = (...times) => Object.fromEntries(LANGS.map((lang, i) => [lang, times[i]]));
const seven = TIMES.s07, beat7 = (n) => r2(seven.firstBeat + n * seven.beat);

const STEPS = [
  // The name of the rhyme is spoken from here on, read off the clips' own loudness.
  { act: 'hello', at: { name: each(2.4, 4.2, 5.15, 4.7) }, ...named(['RAIN RAIN', 'GO AWAY'], 'बारिश, बारिश, चली जाओ', each(2.4, 4.2, 5.15, 4.7)) },
  { act: 'shoo', ...line(2, [0]), ...named(['RAIN'], 'बारिश', TIMES.s02.words[KEY[0]][1]) },
  { act: 'day', ...line(3, [1]), ...named(['DAY'], 'दिन', TIMES.s03.words[KEY[1]][1]) },
  { act: 'play', ...line(4, [2]), ...named(['PLAY'], 'खेलना', TIMES.s04.words[KEY[2]][1]) },
  { act: 'away', ...line(5, [3]), ...named(['GO AWAY'], 'चली जाओ', TIMES.s05.words[KEY[3]][1]) },
  { act: 'sun', at: { gone: each(0.3, 0.3, 0.2, 0.3), sun: each(1.75, 1.65, 1.6, 1.4), runs: each(3.1, 3.4, 3.1, 3.4) }, ...named(['SUN'], 'धूप', each(1.75, 1.65, 1.6, 1.4)) },
  { act: 'together', ...line(7, [0, 1, 2, 3, 0, 1, 2, 3]), first: seven.firstBeat, at: { music: seven.music.map((m) => m.map(beat7)), chord: seven.lastChord, ends: seven.songEnds } },
  { act: 'bye', at: { bye: each(1.95, 2.2, 2.05, 3.25) }, ...named(['BYE-BYE'], 'टाटा', each(1.95, 2.2, 2.05, 3.25)) },
];

/* ------------------------------------------------------------------ the game */

/**
 * Every written sentence of the game "Collect the colours of the rainbow" (app/src/builders/sawan-khel.js): en, hi, mr, or.
 * They are written, never spoken. `cards`: the three cards by their number in `names`; `right`: which of the three it is.
 */
const GAME = {
  asks: {
    2: { ask: ['What falls from the cloud?', 'बादल से क्या गिरता है?', 'ढगातून काय पडतं?', 'ମେଘରୁ କ\'ଣ ପଡ଼େ?'], yes: ['Yes! Rain!', 'हाँ! बारिश!', 'हो! पाऊस!', 'ହଁ! ବର୍ଷା!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['What keeps us dry?', 'बारिश से हमें क्या बचाता है?', 'पावसापासून काय वाचवतं?', 'ବର୍ଷାରୁ ଆମକୁ କ\'ଣ ବଞ୍ଚାଏ?'], yes: ['Yes! An umbrella!', 'हाँ! छाता!', 'हो! छत्री!', 'ହଁ! ଛତା!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['What does Johnny want?', 'जॉनी क्या चाहता है?', 'जॉनीला काय करायचं आहे?', 'ଜନି କ\'ଣ ଚାହେଁ?'], yes: ['Yes! He wants to play!', 'हाँ! वह खेलना चाहता है!', 'हो! त्याला खेळायचं आहे!', 'ହଁ! ସେ ଖେଳିବାକୁ ଚାହେଁ!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['What comes after the rain?', 'बारिश के बाद क्या आता है?', 'पावसानंतर काय येतं?', 'ବର୍ଷା ପରେ କ\'ଣ ଆସେ?'], yes: ['Yes! The sun!', 'हाँ! सूरज!', 'हो! सूर्य!', 'ହଁ! ସୂର୍ଯ୍ୟ!'], cards: [10, 9, 11], right: 1 },
  },
  wrong: ['Not this one. Try again!', 'यह नहीं। फिर से देखो!', 'हे नाही. पुन्हा बघ!', 'ଏହା ନୁହେଁ। ପୁଣି ଦେଖ!'],
  names: [
    ['Rain', 'बारिश', 'पाऊस', 'ବର୍ଷା'], ['Mangoes', 'आम', 'आंबे', 'ଆମ୍ବ'], ['Shoes', 'जूते', 'बूट', 'ଜୋତା'],
    ['Umbrella', 'छाता', 'छत्री', 'ଛତା'], ['Ball', 'गेंद', 'चेंडू', 'ବଲ୍'], ['Spoon', 'चम्मच', 'चमचा', 'ଚାମଚ'],
    ['To play', 'खेलना', 'खेळायचं', 'ଖେଳିବା'], ['To sleep', 'सोना', 'झोपायचं', 'ଶୋଇବା'], ['To bathe', 'नहाना', 'आंघोळ', 'ଗାଧୋଇବା'],
    ['Sun', 'सूरज', 'सूर्य', 'ସୂର୍ଯ୍ୟ'], ['Moon', 'चाँद', 'चंद्र', 'ଜହ୍ନ'], ['Cake', 'केक', 'केक', 'କେକ୍'],
  ],
  /** Step 6: the bow stands whole; then the puddles. Step 7: the puddles in the dance. Step 8: the cloud. */
  sun: { yes: ['Look! A rainbow!', 'देखो! इंद्रधनुष!', 'बघ! इंद्रधनुष्य!', 'ଦେଖ! ଇନ୍ଦ୍ରଧନୁ!'], ask: ['Touch the water. Splash!', 'पानी को छुओ। छपाक!', 'पाण्याला हात लाव. छपाक!', 'ପାଣିକୁ ଛୁଅଁ। ଛପାକ୍!'] },
  dance: ['Dance with us! Touch the water.', 'हमारे साथ नाचो! पानी को छुओ।', 'आमच्यासोबत नाच! पाण्याला हात लाव.', 'ଆମ ସହ ନାଚ! ପାଣିକୁ ଛୁଅଁ।'],
  bye: { ask: ['Touch the cloud. Bye-bye!', 'बादल को छुओ। टाटा!', 'ढगाला हात लाव. टाटा!', 'ମେଘକୁ ଛୁଅଁ। ଟାଟା!'], yes: ['The cloud says bye-bye too!', 'बादल भी कहता है, टाटा!', 'ढगही म्हणतो, टाटा!', 'ମେଘ ବି କହେ, ଟାଟା!'] },
};
function game(n) {
  const said = (make) => Object.fromEntries(LANGS.map((lang, l) => [lang, make(l)])), a = GAME.asks[n]; if (n === 1) return undefined;
  if (a) return { right: a.right, cards: a.cards, ...said((l) => ({ ask: a.ask[l], yes: a.yes[l], wrong: GAME.wrong[l], names: GAME.names.map((w) => w[l]) })) };
  return said((l) => (n === 6 ? { ask: GAME.sun.ask[l], yes: GAME.sun.yes[l] } : n === 7 ? { ask: GAME.dance[l] } : { ask: GAME.bye.ask[l], yes: GAME.bye.yes[l] }));
}

/* ----------------------------------------------------------------- the place */

const stage = {
  id: STAGE,
  _comment:
    'The yard of a small village house in the rains, for the rhyme "Rain Rain Go Away". The house, the yard and its water, the trees, the hills, the sky and the rain are all the play\'s own ' +
    '(app/src/builders/sawan.js and its helpers), and so is how the light changes with the weather. WRITTEN BY tools/build/rhymerainrain.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.3, _comment: 'Only for a little shine in eyes and on wet things: the sky that is seen is the play\'s.' },
  sun: { position: '3.4 4.6 3.6', color: '#e6ebf4', intensity: 1.5, _comment: 'The light that comes through the cloud, from the open side of the yard and a little from the child\'s side, so that faces are clear.' },
  light: { sky: '#b4c2d8', ground: '#7a6452', intensity: 1.0 },
  fog: { color: '#8f9ca8', near: 9, far: 75 },
  shadows: true,
  shadow: { extent: 3.9, mapSize: 2048, centre: '0.7 0.8 -2.9', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const tables = await loadTables();
const { steps, add: step } = stepsFor(LESSON, tables, null);
const plan = { steps: STEPS.map((s, i) => ({ number: i + 1, length: lengthOf(i + 1), yours: yours(i + 1), clip: Object.fromEntries(LANGS.map((lang, l) => [lang, r2(CLIPS[i][l])])), sung: SUNG(i + 1), means: meaning(i + 1), ...s, game: game(i + 1) })) };
const play = { id: 'rainPlay', build: 'sawan', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
SAYS.forEach((say, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Rain Rain Go Away", a line a step, as one small film in the yard of a village house in the rains (app/stages/sawan.json, app/src/builders/sawan.js). Little Johnny, five, and his big sister sit on the edge of the veranda under a tiled roof from which the water runs; the great dark cloud answers what they do. ' +
    'He shoos it with one hand and she with both, and it only rains harder (RAIN); they beckon and point far over the hills (DAY); his ball rolls out into the wet yard (PLAY); they stand and call with both arms, and it thins (GO AWAY); the sun, and a jump into the puddle (SUN); the whole rhyme with a rain dance between its two verses; and bye-bye to the small far cloud. ' +
    'The lines are sung: when each word is sung stands in tools/build/rainrain-times.json, and every act and the singing mouths go by that file. In Hindi, Marathi and Odia the meaning is spoken after the sung line. ' +
    'THE GAME, "Collect the colours of the rainbow": after each of the steps 2 to 5 three picture cards rise (look at one, point at it or tap it); the right one draws one more colour of a rainbow over the hills, and in step 6 it stands whole. In steps 6 and 7 a touched puddle splashes, in step 8 the touched cloud waves back. Nobody has to play: after about seven seconds it goes on by itself. ' +
    'Words, layout and times come from tools/build/rhymerainrain.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
const waits = WAITS.flatMap((w, i) => (w ? [i + 1] : []));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json${waits.length ? `; the sung clips of steps ${waits.join(', ')} are not here yet: song + 5 s is taken` : ''}`);
