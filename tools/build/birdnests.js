#!/usr/bin/env node
/**
 * "Birds and their nests" as a walk through a golden morning.
 *
 *   node tools/build/birdnests.js    writes app/stages/tinka.json and app/lessons/gk-ukg-birds-nests.json
 *
 * A feather sails down before a brother and a sister; they follow it from bird to bird, and every bird builds its own nest, fibre by fibre: the sparrow in a hole of a brick wall, the
 * crow of sticks in a high fork, the weaver bird a long flask of grass over the water, and so on. The children look, whisper and are glad; they never climb and never touch a nest.
 * The play is app/src/builders/tinka.js; who does what, and when: tinka-natak.js; the place: tinka-gaon.js.
 *
 * When each bird is named, and the other moments of each line in each language, are in nests-times.json, read off the loudness of the clips. If a clip is recorded again, measure it again.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`), and are what the lesson has always said, so the clips recorded for them still belong to them. Marathi and Odia come
 * from raw/translations/. This tool stops when a line would change or a step would become shorter.
 *
 * Before it, the lesson stood on one plain page (stage ghonslamanch, builders ghonsla*.js), and before that on a rocky path (chattanpath): both are left in place.
 */

import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'gk-ukg-birds-nests';
const STAGE = 'tinka';

const tables = await loadTables();
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/nests-times.json'), 'utf8'));

/** The steps: what is played, the word, its Hindi, its colour, how long, what is said. `sound`: the bird's own call, as the step begins. */
const STEPS = [
  { act: 'hello', ink: '#8a2f86', word: 'NESTS', hindi: 'घोंसले', length: 11000, say: { en: 'Hello kids! Let us walk along the path and see where birds make their homes.', hi: 'नमस्ते बच्चो! चलो रास्ते पर चलें और देखें कि पक्षी अपना घर कहाँ बनाते हैं।' } },
  { act: 'nest', ink: '#a5471a', word: 'NEST', hindi: 'घोंसला', length: 9000, say: { en: 'This is a nest. A nest is a bird\'s home. Birds lay their eggs in it.', hi: 'यह घोंसला है। घोंसला पक्षी का घर है। पक्षी इसमें अंडे देते हैं।' } },
  { act: 'sparrow', game: 'sparrow', ink: '#8a3f14', word: 'SPARROW', hindi: 'गौरैया', sound: 'sparrow.mp3', length: 15600, say: { en: 'The sparrow makes its nest in a hole in the wall. It brings twigs and straw.', hi: 'गौरैया दीवार के छेद में घोंसला बनाती है। वह तिनके लाती है।' } },
  { act: 'crow', ink: '#3a3f9c', word: 'CROW', hindi: 'कौआ', sound: 'crow.mp3', length: 15773, say: { en: 'The crow makes its nest of sticks, high up in a tree.', hi: 'कौआ पेड़ पर ऊँचाई पर लकड़ियों से घोंसला बनाता है।' } },
  { act: 'weaver', game: 'weaver', ink: '#2c7f2c', word: 'WEAVER BIRD', hindi: 'बया', length: 18600, say: { en: 'The weaver bird weaves a long nest of grass. It hangs from a branch.', hi: 'बया घास से लंबा घोंसला बुनती है। यह डाल से लटकता है।' } },
  { act: 'woodpecker', game: 'woodpecker', ink: '#c0291f', word: 'WOODPECKER', hindi: 'कठफोड़वा', length: 16500, say: { en: 'The woodpecker pecks a hole in a tree. Tap, tap, tap! The hole is its nest.', hi: 'कठफोड़वा पेड़ में छेद करता है। ठक, ठक, ठक! यह छेद उसका घोंसला है।' } },
  { act: 'tailorbird', ink: '#5a7d12', word: 'TAILORBIRD', hindi: 'दर्जिन चिड़िया', length: 15574, say: { en: 'The tailorbird sews leaves together with its beak, to make its nest.', hi: 'दर्जिन चिड़िया अपनी चोंच से पत्तों को सिलकर घोंसला बनाती है।' } },
  { act: 'pigeon', game: 'pigeon', ink: '#2f6f9c', word: 'PIGEON', hindi: 'कबूतर', sound: 'pigeon.mp3', length: 15639, say: { en: 'The pigeon makes its nest on a ledge of an old building.', hi: 'कबूतर पुरानी इमारत की मुँडेर पर घोंसला बनाता है।' } },
  { act: 'eagle', ink: '#8a5a10', word: 'EAGLE', hindi: 'चील', length: 18218, say: { en: 'The eagle makes a very big nest, high up on a cliff.', hi: 'चील ऊँची चट्टान पर बहुत बड़ा घोंसला बनाती है।' } },
  { act: 'chicks', game: 'chicks', ink: '#d8641a', word: 'CHICKS', hindi: 'चूज़े', length: 14494, say: { en: 'Baby birds come out of the eggs. The mother bird brings them food.', hi: 'अंडों से छोटे बच्चे निकलते हैं। माँ चिड़िया उनके लिए खाना लाती है।' } },
  { act: 'bye', ink: '#8a2f86', word: 'NESTS', hindi: 'घोंसले', length: 9000, say: { en: 'Birds work hard to make their nests. Never break a bird\'s nest!', hi: 'पक्षी मेहनत से घोंसला बनाते हैं। कभी किसी का घोंसला मत तोड़ना!' } },
];

/** The questions, written and never spoken: which three birds are on the cards, which is right, how many seconds after the end of the line it is asked. */
const LANGS = ['en', 'hi', 'mr', 'or'];
const NAMES = {
  sparrow: ['sparrow', 'गौरैया', 'चिमणी', 'ଘରଚଟିଆ'], crow: ['crow', 'कौआ', 'कावळा', 'କାଉ'], eagle: ['eagle', 'चील', 'गरुड', 'ଚିଲ'], weaver: ['weaver bird', 'बया', 'सुगरण', 'ବାୟା ଚଢ଼େଇ'],
  woodpecker: ['woodpecker', 'कठफोड़वा', 'सुतारपक्षी', 'କାଠହଣା'], tailorbird: ['tailorbird', 'दर्जिन', 'शिंपी', 'ଦରଜି ଚଢ଼େଇ'], pigeon: ['pigeon', 'कबूतर', 'कबुतर', 'ପାରା'], food: ['food', 'खाना', 'खाऊ', 'ଖାଇବା'], shoe: ['shoe', 'जूता', 'बूट', 'ଜୋତା'], ball: ['ball', 'गेंद', 'चेंडू', 'ବଲ୍'],
};
const WRONG = ['Look again!', 'फिर से देखो!', 'पुन्हा बघ!', 'ଆଉ ଥରେ ଦେଖ!'], WHOSE = ['Whose nest is this?', 'यह घोंसला किसका है?', 'हे घरटं कोणाचं आहे?', 'ଏହି ବସା କାହାର?'];
const GAME = {
  sparrow: { after: 2.0, acts: ['crow', 'sparrow', 'eagle'], right: 1, ask: WHOSE, yes: ['Yes! The sparrow\'s nest.', 'हाँ! गौरैया का घोंसला।', 'हो! चिमणीचं घरटं.', 'ହଁ! ଘରଚଟିଆର ବସା।'] },
  weaver: { after: 5.2, acts: ['weaver', 'eagle', 'crow'], right: 0, ask: WHOSE, yes: ['Yes! The weaver bird\'s nest.', 'हाँ! बया का घोंसला।', 'हो! सुगरणीचं घरटं.', 'ହଁ! ବାୟା ଚଢ଼େଇର ବସା।'] },
  woodpecker: { after: 1.0, acts: ['pigeon', 'weaver', 'woodpecker'], right: 2, ask: WHOSE, yes: ['Yes! The woodpecker\'s nest.', 'हाँ! कठफोड़वे का घोंसला।', 'हो! सुतारपक्ष्याचं घरटं.', 'ହଁ! କାଠହଣାର ବସା।'] },
  pigeon: { after: 2.6, acts: ['pigeon', 'crow', 'tailorbird'], right: 0, ask: WHOSE, yes: ['Yes! The pigeon\'s nest.', 'हाँ! कबूतर का घोंसला।', 'हो! कबुतराचं घरटं.', 'ହଁ! ପାରାର ବସା।'] },
  chicks: { after: 1.2, acts: ['shoe', 'food', 'ball'], right: 1, ask: ['What does the chick want?', 'बच्चे को क्या चाहिए?', 'पिल्लाला काय हवं?', 'ଛୁଆକୁ କଣ ଦରକାର?'], yes: ['Yes! Food.', 'हाँ! खाना।', 'हो! खाऊ.', 'ହଁ! ଖାଇବା।'] },
};
const each = (fn) => Object.fromEntries(LANGS.map((lang, k) => [lang, fn(k, lang)]));
const gameOf = (s) => { const g = GAME[s.game]; return g ? { yours: each((k, lang) => +(TIMES[s.act][lang].end + g.after).toFixed(2)), game: { acts: g.acts, right: g.right, words: each((k) => ({ ask: g.ask[k], yes: g.yes[k], wrong: WRONG[k], cards: g.acts.map((a) => NAMES[a][k]) })) } } : {}; };

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'A village path by a pond in the first gold of a misty morning, for "Birds and their nests" (तिनका: a straw). All that is seen is the lesson\'s own (app/src/builders/tinka.js and its helpers); it also turns the sun and the light of the sky ' +
    'and puts them back when it ends. WRITTEN BY tools/build/birdnests.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe4b8', intensity: 2.9, _comment: 'Turned by the lesson from step to step.' },
  light: { sky: '#d5e6f5', ground: '#a99a68', intensity: 1.45 },
  fog: { color: '#f0dcb4', near: 6, far: 85 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 1.2 -3', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 },
  props: [],
};

/* ---------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const plan = { steps: STEPS.map((s) => ({ act: s.act, length: s.length / 1000, word: s.word, hindi: s.hindi, ink: s.ink, says: TIMES[s.act], ...gameOf(s) })) };
const play = { id: 'tinkaPlay', build: 'tinka', contact: false, castShadow: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
/* the calls of three birds sound as their steps begin, as they always have: each from a small thing nobody sees */
const calls = STEPS.filter((s) => s.sound).map((s) => ({ id: `call${s.act[0].toUpperCase()}${s.act.slice(1)}`, build: 'tinka-call', contact: false, castShadow: false, sound: s.sound, position: '0.3 1.2 -1.6' }));
for (const s of STEPS) step(s.say, s.length, { show: [play.id, ...calls.filter((c) => c.id.toLowerCase() === `call${s.act}`).map((c) => c.id)] });

/* nothing that is said may change, no step may become shorter */
if (old) for (const [i, s] of steps.entries()) { const o = old.steps[i]; if (JSON.stringify(o.script) !== JSON.stringify(s.script) || o.audio !== s.audio) throw new Error(`step ${i + 1}: the words or the clip would change`); if (s.duration < o.duration) throw new Error(`step ${i + 1}: shorter than before (${s.duration} < ${o.duration})`); }

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('gk-ukg-birds-nests'),
  notes:
    'Birds and their nests as a walk through a golden morning (app/src/builders/tinka.js): brother and sister follow a feather from bird to bird, and every bird builds its own nest before them, fibre by fibre. ' +
    'The children look, whisper and are glad; they never climb and never touch a nest or an egg. In the free seconds after each line a straw, a stick or a blade lies glowing: touched, the bird comes for it and works it in; without a touch it comes by itself. ' +
    'The words said are what the lesson has always said, so the clips are the old ones; the moments of each line are in tools/build/nests-times.json. Words, times and layout come from tools/build/birdnests.js: change them there.',
  objects: [play, ...calls],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
