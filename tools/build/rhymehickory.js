#!/usr/bin/env node
/**
 * Lay out the rhyme "Hickory Dickory Dock" as one small film in the sitting hall of an old Indian family house, and write its place.
 *
 *   node tools/build/rhymehickory.js    writes app/stages/ghadighar.json and app/lessons/eng-nur-rhyme-hickory.json
 *
 * The place and the play are app/src/builders/ghadighar.js and its helpers (-place, -clock, -wood, -mouse, -kids). A step is a line of the
 * rhyme, and the line is ACTED as it is sung. (Before this it was a toy clock on a plain page: ghadichuha.js, app/stages/chuhaghadi.json;
 * and before that app/stages/havelihall.json. All are kept.)
 *
 * THE LINES ARE SUNG. tools/build/hickory-song.js makes the clips and writes when each word is sung to tools/build/hickory-times.json;
 * this tool reads that file, and every act, and the pendulum, goes by it. In hi, mr and or the meaning is spoken after the line, so the
 * act is played again, smaller. How long each clip is, is read off the clips. After a new recording this tool is simply run again.
 * THE BELL is in the clips of steps 4 and 7, and a soft tick and tock on every beat: the play makes no sound of its own.
 */
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { rhymeSay } from '../lib/rhyme.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'eng-nur-rhyme-hickory', STAGE = 'ghadighar', LANGS = ['en', 'hi', 'mr', 'or'];
const LINE = {
  one: 'Hickory, dickory, dock,',
  two: 'The mouse ran up the clock.',
  three: 'The clock struck one,',
  four: 'The mouse ran down,',
  five: 'Hickory, dickory, dock.',
};
const WHOLE = 'Hickory, dickory, dock, the mouse ran up the clock. The clock struck one, the mouse ran down, hickory, dickory, dock.';
/** How long each step ran before: it never gets shorter than this. Seconds. */
const LEAST = [9.38, 6.5, 7.52, 7.58, 6.5, 6.5, 21.22, 8.14];
const run = promisify(execFile), r2 = (n) => Math.round(n * 100) / 100;
/** How long the clip of each step is in each language, in seconds. */
const CLIPS = await Promise.all(LEAST.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`)]).then(({ stdout }) => Number(stdout))))));
const longest = (n) => Math.max(...CLIPS[n - 1]);
/** When each word is sung: { s02: { songEnds, words: [[word, from, to], …] }, … }, in seconds from the start of the step. */
const TIMES = JSON.parse(await fs.readFile(new URL('./hickory-times.json', import.meta.url), 'utf8')), BEAT = TIMES.s07.beat;
/** The sung words of a step, the meaning after them (from when to when), and the beat: its first stroke falls on the line's strong word. */
const sung = (n, strong) => { const s = TIMES[`s0${n}`]; return { words: s.words, songEnds: s.songEnds, again: [r2(s.songEnds + 0.45), r2(longest(n))], beat: BEAT, first: s.words[strong][1] }; };
/** In step 1 the name of the rhyme is said from here on (measured in each clip). */
const NAMED = { en: 2.35, hi: 4.9, mr: 5.34, or: 4.42 };

const STEPS = [
  { act: 'hello', say: { en: 'Hello kids! Let\'s say a rhyme: Hickory Dickory Dock.', hi: 'नमस्ते बच्चो! आओ, एक कविता बोलें: Hickory Dickory Dock.' }, at: { nose: 1.1, out: 2.6, home: 4.6 }, day: [0, 0.02], rows: ['HICKORY', 'DICKORY', 'DOCK'], cap: 0.2, apart: 0.42, hindi: 'घड़ी और चूहा', wordAt: NAMED },
  { act: 'tick', say: rhymeSay(LINE.one, 'टिक टिक करती घड़ी,'), ...sung(2, 0), day: [0.02, 0.05], rows: ['TICK', 'TOCK'], apart: BEAT, hindi: 'टिक टिक', wordAt: TIMES.s02.words[0][1] },
  { act: 'up', say: rhymeSay(LINE.two, 'चूहा घड़ी पर ऊपर चढ़ा।'), ...sung(3, 1), day: [0.05, 0.08], rows: ['UP'], cap: 0.36, hindi: 'ऊपर', wordAt: TIMES.s03.words[3][1] },
  { act: 'one', say: rhymeSay(LINE.three, 'घड़ी ने एक बजाया,'), ...sung(4, 1), day: [0.08, 0.1], rows: ['ONE', '1'], cap: 0.3, apart: 0.2, hindi: 'एक', wordAt: TIMES.s04.words[3][1] },
  { act: 'down', say: rhymeSay(LINE.four, 'चूहा नीचे भागा,'), ...sung(5, 1), day: [0.1, 0.14], rows: ['DOWN'], cap: 0.3, hindi: 'नीचे', wordAt: TIMES.s05.words[3][1] },
  { act: 'tock', say: rhymeSay(LINE.five, 'टिक टिक करती घड़ी।'), ...sung(6, 0), day: [0.14, 0.2], rows: ['TICK', 'TOCK'], apart: BEAT, hindi: 'टिक टिक', wordAt: TIMES.s06.words[0][1] },
  { act: 'whole', say: { en: `Now let's say it all together! ${WHOLE}`, hi: `अब सब मिलकर बोलो! ${WHOLE}` }, words: TIMES.s07.words, beat: BEAT, first: TIMES.s07.firstBeat, music: TIMES.s07.music, lastChord: TIMES.s07.lastChord, day: [0.2, 0.8],
    written: [{ rows: ['Hickory,', 'dickory, dock,'], key: ['dock'] }, { rows: ['The mouse ran', 'up the clock.'], key: ['up'] }, { rows: ['The clock', 'struck one,'], key: ['one'] }, { rows: ['The mouse', 'ran down,'], key: ['down'] }, { rows: ['Hickory,', 'dickory, dock.'], key: ['dock'] }] },
  { act: 'bye', say: { en: 'Well done, kids! Tick tock, bye bye!', hi: 'शाबाश बच्चो! टिक टिक, टाटा!' }, day: [0.8, 1], at: { down: 0.5, hole: 3.0, bed: 5.2, warm: 6.55, out: 8.35, alone: 14.2, night: 14.9 }, length: 19 },
];
/** From when it is the child's turn in step `n`, for each language: after its clip, and after what is acted when the line is over. */
const last = (n) => TIMES[`s0${n}`].words.at(-1), OVER = { 2: r2(last(2)[2] + 1.2), 3: r2(last(3)[2] + 1.6), 4: r2(last(4)[1] + 3.6), 5: r2(last(5)[2] + 1.6), 6: r2(last(6)[2] + 2.6), 8: 11.0 };
const yours = (n) => Object.fromEntries(LANGS.map((lang, l) => [lang, OVER[n] ? r2(Math.max(CLIPS[n - 1][l] + 0.4, OVER[n])) : r2(CLIPS[n - 1][l])]));
/** How long a step runs: the longest clip, then the cards rise, about seven seconds to choose, and the joy when it is right. */
const lengthOf = (i) => { const n = i + 1, need = STEPS[i].length ?? (GAME.asks[n] ? Math.max(...Object.values(yours(n))) + 1.35 + 6.2 + 4.5 : longest(n) + 1.5); return Math.max(LEAST[i], Math.ceil(need * 10) / 10); };

/* ------------------------------------------------------------------ the game */

/** Every written sentence of the game: en, hi, mr, or. They are written, never spoken. */
const GAME = {
  /** Step 2 to 6: what is asked, what is said when it is right, the three cards by their number in `names`, and which one is right. */
  asks: {
    2: { ask: ['What says tick tock?', 'टिक टिक कौन करता है?', 'टिक टिक कोण करतं?', 'ଟିକ୍ ଟିକ୍ କିଏ କରେ?'], yes: ['Yes! The clock!', 'हाँ! घड़ी!', 'हो! घड्याळ!', 'ହଁ! ଘଣ୍ଟା!'], cards: [1, 0, 2], right: 1 },
    3: { ask: ['Who ran up the clock?', 'घड़ी पर कौन चढ़ा?', 'घड्याळावर कोण चढलं?', 'ଘଣ୍ଟା ଉପରେ କିଏ ଚଢ଼ିଲା?'], yes: ['The little mouse!', 'छोटा चूहा!', 'छोटा उंदीर!', 'ଛୋଟ ମୂଷା!'], cards: [3, 4, 5], right: 0 },
    4: { ask: ['What time is it?', 'कितने बजे हैं?', 'किती वाजले?', 'କେତେଟା ବାଜିଛି?'], yes: ['One o\'clock!', 'एक बजा है!', 'एक वाजला!', 'ଗୋଟାଏ ବାଜିଛି!'], cards: [7, 8, 6], right: 2 },
    5: { ask: ['Where is the mouse now?', 'चूहा अब कहाँ है?', 'उंदीर आता कुठे आहे?', 'ମୂଷା ଏବେ କେଉଁଠି?'], yes: ['Down on the rug!', 'नीचे, दरी पर!', 'खाली, सतरंजीवर!', 'ତଳେ, ଗାଲିଚା ଉପରେ!'], cards: [10, 9, 11], right: 1 },
    6: { ask: ['Where does the mouse live?', 'चूहा कहाँ रहता है?', 'उंदीर कुठे राहतो?', 'ମୂଷା କେଉଁଠି ରହେ?'], yes: ['In its little hole!', 'अपने छोटे बिल में!', 'आपल्या छोट्या बिळात!', 'ନିଜ ଛୋଟ ଗାତରେ!'], cards: [12, 13, 14], right: 0 },
  },
  wrong: ['Hmm, look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ପୁଣି ଦେଖ!'],
  names: [
    ['Clock', 'घड़ी', 'घड्याळ', 'ଘଣ୍ଟା'], ['Ball', 'गेंद', 'चेंडू', 'ବଲ୍'], ['Flower', 'फूल', 'फूल', 'ଫୁଲ'],
    ['Mouse', 'चूहा', 'उंदीर', 'ମୂଷା'], ['Cat', 'बिल्ली', 'मांजर', 'ବିଲେଇ'], ['Elephant', 'हाथी', 'हत्ती', 'ହାତୀ'],
    ['1', '1', '1', '1'], ['3', '3', '3', '3'], ['6', '6', '6', '6'],
    ['Down', 'नीचे', 'खाली', 'ତଳେ'], ['Up', 'ऊपर', 'वर', 'ଉପରେ'], ['In a cup', 'कप में', 'कपात', 'କପରେ'],
    ['Hole', 'बिल', 'बीळ', 'ଗାତ'], ['Nest', 'घोंसला', 'घरटं', 'ବସା'], ['Pond', 'तालाब', 'तळं', 'ପୋଖରୀ'],
  ],
  /** Step 7: whoever is touched hops or claps. Step 8: the clock itself. */
  sing: ['Sing with us! Touch a friend.', 'साथ गाओ! किसी दोस्त को छुओ।', 'आमच्यासोबत गा! मित्राला हात लाव.', 'ଆମ ସହ ଗାଅ! ସାଙ୍ଗକୁ ଛୁଅଁ।'],
  pat: { ask: ['Touch the clock!', 'घड़ी को छुओ!', 'घड्याळाला हात लाव!', 'ଘଣ୍ଟାକୁ ଛୁଅଁ!'], yes: ['Tick tock, good night!', 'टिक टिक, शुभ रात्रि!', 'टिक टिक, शुभ रात्री!', 'ଟିକ୍ ଟିକ୍, ଶୁଭ ରାତ୍ରି!'] },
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
    'The sitting hall of an old Indian family house, a little before one in the day, for the rhyme "Hickory Dickory Dock". Walls, floor, rug, door, windows, furniture and the courtyard outside are all the play\'s own ' +
    '(app/src/builders/ghadighar-place.js), because the sun that comes through the window is worked out there; the play also turns the colour and the strength of these lights towards evening. WRITTEN BY tools/build/rhymehickory.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Only for the light on things: no sky is seen but through the windows.' },
  sun: { position: '-4.76 3.08 4.06', color: '#ffdfae', intensity: 3, _comment: 'Through the tall window at the left, over the child\'s shoulder: every face is in the light. ghadighar-place.js follows it back through the window.' },
  light: { sky: '#e9e4ee', ground: '#d8a273', intensity: 1.1 },
  fog: { color: '#e8d3b0', near: 20, far: 80 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 2048, centre: '0.1 1.0 -1.9', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

/* ---------------------------------------------------------------- the lesson */

const file = lessonFile(LESSON), { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ say, length, ...s }, i) => ({ number: i + 1, ...s, length: lengthOf(i), yours: yours(i + 1), game: game(i + 1) })) };
const play = { id: 'hickoryPlay', build: 'ghadighar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'The rhyme "Hickory Dickory Dock", a line a step, as one small film in the sitting hall of an old Indian family house (app/stages/ghadighar.json, app/src/builders/ghadighar.js): a tall pendulum clock, a little mouse with a red scarf, and two children. ' +
    'The lines are sung; every act and the pendulum go by the second each word is sung (tools/build/hickory-times.json). In Hindi, Marathi and Odia the meaning is spoken after the sung line and the act is played again, smaller. ' +
    'THE GAME, "Wake the brass stars": after each of the steps 2 to 6 one thing is asked and three picture cards rise (look at one, point at it or tap it); the right one wakes one of five brass stars on the clock. In step 7 whoever is touched hops; in step 8 the clock answers a touch with gold dust. Nobody has to play: after about seven seconds it goes on by itself. ' +
    'The bell that strikes one is in the clip. Words, times and layout come from tools/build/rhymehickory.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`app/stages/${STAGE}.json; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
