#!/usr/bin/env node
/**
 * Lay the "save water" lesson out: a day in a sunny yard with a brass tap, a tank whose glass shows how much water the house has, and a drop with a face.
 *
 *   node tools/build/savewater.js     writes app/stages/boond.json and app/lessons/evs-lkg-save-water.json
 *
 * Gudiya, her small brother Chhotu and their Nani drink, cook, bathe the puppy, wash, and water the plants; then a bucket runs over and the glass of the tank goes down:
 * she closes the tap. A dripping tap is mended; a bucket and a mug do what the hose did with a flood; peels go into the GREEN bin and paper into the BLUE one.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is said, in
 * each language, stands in tools/build/savewater-times.json; every act goes by that.
 *
 * What is seen: app/src/builders/boond.js and its helpers. Shapes and pictures: tools/build/boond-make.js, boond-ghar-pictures.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-save-water', STAGE = 'boond', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [9, 8.5, 8, 8.5, 9, 8, 8, 9, 9.5, 9, 8];
const TIMES = JSON.parse(await fs.readFile(new URL('./savewater-times.json', import.meta.url), 'utf8'));

/** The steps: the word that stands there (`/` begins a second line), its Hindi, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { word: 'WATER', hindi: 'पानी', long: 9.4, say: { en: 'Hello kids! Water is very precious. Let us see how we use it.', hi: 'नमस्ते बच्चो! पानी बहुत कीमती है। चलो देखें, हम पानी का उपयोग कैसे करते हैं।' } },
  { word: 'DRINK', hindi: 'पीना', long: 8.5, say: { en: 'We drink water when we are thirsty.', hi: 'प्यास लगने पर हम पानी पीते हैं।' } },
  { word: 'COOK', hindi: 'खाना पकाना', long: 8, say: { en: 'We use water to cook our food.', hi: 'हम पानी से खाना पकाते हैं।' } },
  { word: 'BATHE', hindi: 'नहाना', long: 8.8, say: { en: 'We use water to take a bath.', hi: 'हम पानी से नहाते हैं।' } },
  { word: 'WASH', hindi: 'कपड़े धोना', long: 9, say: { en: 'We use water to wash our clothes.', hi: 'हम पानी से कपड़े धोते हैं।' } },
  { word: 'PLANTS', hindi: 'पौधों को पानी', long: 8, say: { en: 'We give water to the plants.', hi: 'हम पौधों को पानी देते हैं।' } },
  { word: 'CLOSE/THE TAP', hindi: 'नल बंद करो', long: 9, say: { en: 'The tap is running and the bucket is full. Close the tap!', hi: 'नल चल रहा है और बाल्टी भर गई है। नल बंद करो!' } },
  { word: 'DRIP', hindi: 'टपकता नल', long: 9, say: { en: 'Drip, drip, drip! A dripping tap wastes water. Get it fixed.', hi: 'टप, टप, टप! टपकता नल पानी बर्बाद करता है। उसे ठीक कराओ।' } },
  { word: 'BUCKET/AND MUG', hindi: 'बाल्टी और मग', long: 9.5, say: { en: 'A pipe wastes water. Use a bucket and a mug.', hi: 'पाइप से पानी बर्बाद होता है। बाल्टी और मग से पानी डालो।' } },
  { word: 'DUSTBIN', hindi: 'कूड़ेदान', long: 9, say: { en: 'Keep our home clean. Peels go in the green dustbin, paper in the blue dustbin.', hi: 'घर को साफ़ रखो। छिलके हरे कूड़ेदान में, कागज़ नीले कूड़ेदान में।' } },
  { word: 'SAVE/WATER', hindi: 'पानी बचाओ', long: 8, say: { en: 'Save water and keep our home clean. Well done, kids!', hi: 'पानी बचाओ और घर को साफ़ रखो। शाबाश बच्चो!' } },
];
/** The game, by the number of the step. `cards`: which pictures (tools/build/boond-cards.js), from the left; `right`: which of them it is; `from`: the second at which it is asked. Every sentence is written on the screen, never spoken. */
const CARDS = ['water', 'soap', 'broom', 'paper', 'shoe', 'close', 'open', 'go', 'green', 'blue', 'floor'], PLAY = 1.35 + 5.4 + 4.5;
const GAME = {
  names: { en: ['Water', 'Soap', 'Broom', 'Paper', 'Shoe', 'Close', 'Open', 'Go away', 'Green', 'Blue', 'Floor'], hi: ['पानी', 'साबुन', 'झाड़ू', 'कागज़', 'जूता', 'बंद करो', 'खोलो', 'चले जाओ', 'हरा', 'नीला', 'ज़मीन'], mr: ['पाणी', 'साबण', 'झाडू', 'कागद', 'बूट', 'बंद करा', 'उघडा', 'निघून जा', 'हिरवा', 'निळा', 'जमीन'], or: ['ପାଣି', 'ସାବୁନ', 'ଝାଡ଼ୁ', 'କାଗଜ', 'ଜୋତା', 'ବନ୍ଦ କର', 'ଖୋଲ', 'ଚାଲିଯାଅ', 'ସବୁଜ', 'ନୀଳ', 'ତଳ'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: [{ from: 7.7, cards: ['soap', 'water', 'broom'], right: 1, ask: { en: 'We are thirsty. What helps?', hi: 'प्यास लगी है। क्या चाहिए?', mr: 'तहान लागली. काय हवे?', or: 'ଶୋଷ ଲାଗୁଛି। କଣ ଦରକାର?' }, yes: { en: 'Yes! Water!', hi: 'हाँ! पानी!', mr: 'हो! पाणी!', or: 'ହଁ! ପାଣି!' } }],
  6: [{ from: 7.3, cards: ['water', 'paper', 'shoe'], right: 0, ask: { en: 'What do plants need?', hi: 'पौधों को क्या चाहिए?', mr: 'झाडांना काय हवे?', or: 'ଗଛକୁ କଣ ଦରକାର?' }, yes: { en: 'Yes! Water!', hi: 'हाँ! पानी!', mr: 'हो! पाणी!', or: 'ହଁ! ପାଣି!' } }],
  7: [{ from: 7.7, cards: ['open', 'go', 'close'], right: 2, ask: { en: 'The bucket is full. What now?', hi: 'बाल्टी भर गई। अब क्या करें?', mr: 'बादली भरली. आता काय?', or: 'ବାଲଟି ଭରିଗଲା। ଏବେ କଣ?' }, yes: { en: 'Yes! Close the tap!', hi: 'हाँ! नल बंद करो!', mr: 'हो! नळ बंद करा!', or: 'ହଁ! ନଳ ବନ୍ଦ କର!' } }],
  10: [{ from: 7.9, cards: ['green', 'floor', 'blue'], right: 0, ask: { en: 'Where do peels go?', hi: 'छिलके कहाँ डालें?', mr: 'साली कुठे टाकायच्या?', or: 'ଚୋପା କେଉଁଠି ପକାଇବା?' }, yes: { en: 'Yes! The green bin!', hi: 'हाँ! हरे कूड़ेदान में!', mr: 'हो! हिरव्या कचराकुंडीत!', or: 'ହଁ! ସବୁଜ ଡଷ୍ଟବିନ୍‌ରେ!' } }, { cards: ['floor', 'blue', 'green'], right: 1, ask: { en: 'Where does paper go?', hi: 'कागज़ कहाँ डालें?', mr: 'कागद कुठे टाकायचा?', or: 'କାଗଜ କେଉଁଠି ପକାଇବା?' }, yes: { en: 'Yes! The blue bin!', hi: 'हाँ! नीले कूड़ेदान में!', mr: 'हो! निळ्या कचराकुंडीत!', or: 'ହଁ! ନୀଳ ଡଷ୍ଟବିନ୍‌ରେ!' } }],
};
const gamesOf = (n) => { const out = {}; let from = 0; (GAME[n] ?? []).forEach((g, k) => { from = k ? from + PLAY : g.from; out[k ? 'game2' : 'game'] = { from, until: Math.ceil((from + PLAY) * 10) / 10, cards: g.cards.map((w) => CARDS.indexOf(w)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) }; }); return out; };
const plan = { steps: STEPS.map(({ word, hindi, long }, i) => { const g = gamesOf(i + 1); return { word, hindi, length: Math.max(LEAST[i], long, (g.game2 ?? g.game)?.until ?? 0), at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...g }; }) };

const stage = {
  id: STAGE,
  _comment: 'The sunny yard of a house in an Indian town, for the lesson about water. All that is seen is the lesson\'s own (app/src/builders/boond.js and its helpers), its sun too goes with the play. WRITTEN BY tools/build/savewater.js: change the place there, not here.',
  sky: { hdri: 'boond.jpg', intensity: 0.62, _comment: 'The same yard all round, for the soft light from it and for the shine in brass and eyes.' },
  sun: { position: '-4 7 4', color: '#fff1d6', intensity: 2.9, _comment: 'From the left behind the child; the play turns it with the yard and lets it sink.' },
  light: { sky: '#b8d6ff', ground: '#9e8060', intensity: 0.95 },
  fog: { color: '#d3dfe4', near: 30, far: 120 },
  shadows: true,
  shadow: { extent: 2.9, mapSize: 2048, centre: '0 0.6 -1.8', contact: 0 },
  start: { position: '0 1.02 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = (old?.steps?.forEach((s, i) => { s.duration = LEAST[i] * 1000; /* the length is set here, not kept from the last time */ }), stepsFor)(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'waterPlay', build: 'boond', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(plan.steps[i].length * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON, template: old?.template ?? 'identify', stage: STAGE, music: musicOf('evs-lkg-save-water'),
  notes: 'A day in a sunny yard (app/stages/boond.json, app/src/builders/boond.js). A drop of clear water with a gentle face comes out of the brass tap and goes with Gudiya, her small brother Chhotu and their Nani: they drink, cook, bathe the puppy, wash and water the plants. Then a bucket runs over and the glass of the tank goes down; the tap is closed, a dripping one is mended, a bucket and a mug take the place of the hose; peels go into the GREEN bin, paper into the BLUE one. Words, layout and times come from tools/build/savewater.js and tools/build/savewater-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
