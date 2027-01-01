#!/usr/bin/env node
/**
 * "Things in our kitchen" (LKG G.K. of the sheet, "Things in the kitchen"; Nursery Hindi "घर की चीज़ें") as one small film in a real Indian kitchen in the morning.
 *
 *   node tools/build/kitchenthings.js    writes app/stages/rasoighar.json and app/lessons/gk-lkg-kitchen-things.json
 *
 * Grandmother draws the curtains apart and the sun comes in; then each thing does its work as it is named:
 *   stove    a knob is turned, blue flames run round the ring, milk steams;      cooker  rice and dal go in, the lid on, and the weight leaps and whistles;
 *   rolling  the girl rolls a ball of dough into a round roti;                    tawa    the roti is laid on the iron, gets spots and puffs up;
 *   thali    it shines empty and is filled, bowl by bowl;                         matka   her palm on the cool clay, drops run, she shivers;
 *   glass    it is filled from a copper jug, she drinks with both hands;          fridge  the door opens, light and mist, a mango smells fresh.
 * At last they sit on the floor before the thali, each thing gleams as it is named, and the first bite is shared.
 * Only grandmother comes near the fire, the cooker and the hot iron.
 *
 * After five of the things one small question is asked (GAME, below: written, never spoken), with three photographs of the things to choose from
 * (tools/build/rasoighar-cards.js). Each right answer puts a jasmine flower into the vase on the sill. First all is told and shown, then it is asked.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was, and the cooker's whistle keeps its sound and its
 * second: all of it is checked below. When a word is said, in each language, stands in tools/build/kitchen-times.json; every act goes by that.
 *
 * What is seen: app/src/builders/rasoighar.js and its helpers. Their shapes and pictures come from tools/build/rasoighar-make.js and rasoighar-pictures.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'gk-lkg-kitchen-things', STAGE = 'rasoighar', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [8.5, 8, 9.5, 8.5, 8, 7.5, 7, 7.5, 8.5, 14.5];
/** The cooker's whistle is called for at this second of its step: the clip hisses for 1.65 s and then whistles, after the voice. */
const WHISTLE = 5.3, HERO_X = -0.22;
const TIMES = JSON.parse(await fs.readFile(new URL('./kitchen-times.json', import.meta.url), 'utf8'));

/** The question, three cards coming up, time to choose, and then the right card by itself (jadukhel.js: 1.35 and 4.5 seconds). */
const PLAY = 1.35 + 5.4 + 4.5, CARDS = ['stove', 'cooker', 'tawa', 'thali', 'matka', 'glass', 'fridge'];
/** All sentences of the game, in the four languages. */
const GAME = {
  names: { en: ['Stove', 'Cooker', 'Tawa', 'Thali', 'Matka', 'Glass', 'Fridge'], hi: ['चूल्हा', 'कुकर', 'तवा', 'थाली', 'मटका', 'गिलास', 'फ्रिज'], mr: ['शेगडी', 'कुकर', 'तवा', 'ताट', 'माठ', 'ग्लास', 'फ्रिज'], or: ['ଚୁଲି', 'କୁକର', 'ତାୱା', 'ଥାଳି', 'ମାଟି ହାଣ୍ଡି', 'ଗ୍ଲାସ', 'ଫ୍ରିଜ'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  cooker: { cards: ['cooker', 'glass', 'thali'], right: 0, ask: { en: 'What whistles?', hi: 'सीटी कौन बजाता है?', mr: 'शिट्टी कोण वाजवतं?', or: 'ସିଟି କିଏ ବଜାଏ?' }, yes: { en: 'Yes! The cooker!', hi: 'हाँ! कुकर!', mr: 'हो! कुकर!', or: 'ହଁ! କୁକର!' } },
  tawa: { cards: ['fridge', 'tawa', 'matka'], right: 1, ask: { en: 'Where does the roti puff up?', hi: 'रोटी कहाँ फूलती है?', mr: 'पोळी कशावर फुगते?', or: 'ରୁଟି କେଉଁଥିରେ ଫୁଲେ?' }, yes: { en: 'Yes! On the tawa!', hi: 'हाँ! तवे पर!', mr: 'हो! तव्यावर!', or: 'ହଁ! ତାୱା ଉପରେ!' } },
  matka: { cards: ['stove', 'tawa', 'matka'], right: 2, ask: { en: 'What keeps water cool?', hi: 'पानी किसमें ठंडा रहता है?', mr: 'पाणी कशात थंड राहतं?', or: 'ପାଣି କେଉଁଥିରେ ଥଣ୍ଡା ରହେ?' }, yes: { en: 'Yes! The matka!', hi: 'हाँ! मटके में!', mr: 'हो! माठात!', or: 'ହଁ! ମାଟି ହାଣ୍ଡିରେ!' } },
  glass: { cards: ['glass', 'tawa', 'cooker'], right: 0, ask: { en: 'What do we drink from?', hi: 'हम पानी किससे पीते हैं?', mr: 'आपण पाणी कशाने पितो?', or: 'ଆମେ କେଉଁଥିରେ ପାଣି ପିଉ?' }, yes: { en: 'Yes! The glass!', hi: 'हाँ! गिलास से!', mr: 'हो! ग्लासने!', or: 'ହଁ! ଗ୍ଲାସରେ!' } },
  fridge: { cards: ['stove', 'thali', 'fridge'], right: 2, ask: { en: 'What keeps food cold?', hi: 'खाना ठंडा कौन रखता है?', mr: 'अन्न थंड कोण ठेवतं?', or: 'ଖାଦ୍ୟକୁ କିଏ ଥଣ୍ଡା ରଖେ?' }, yes: { en: 'Yes! The fridge!', hi: 'हाँ! फ्रिज!', mr: 'हो! फ्रिज!', or: 'ହଁ! ଫ୍ରିଜ!' } },
};
const gameOf = (act) => { const g = GAME[act]; return { cards: g.cards.map((n) => CARDS.indexOf(n)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) }; };
/** When all is told and shown, by the seconds of the words (as in rasoighar-acts.js and -acts2.js): only then it is asked. */
const TOLD = { cooker: () => 10.7, tawa: (w) => w.puffs + 3.3, matka: (w) => Math.max(w.cool, w.name + 1.1) + 3.1, glass: (w) => Math.max(1.55, w.drink - 0.55) + 4.9, fridge: (w) => Math.max(w.fresh, w.cold + 0.75, w.name + 1.75) + 2.3 };
const timesOf = (i) => TIMES[`s${String(i + 1).padStart(2, '0')}`], yours = (i) => Object.fromEntries(LANGS.map((l, q) => [l, Math.round(100 * Math.max(TOLD[STEPS[i].act](timesOf(i)[l] ?? timesOf(i).en), TIMES.clips[l][i] + 1)) / 100]));
/** How long each step is (seconds): what is done in it has its time, and the game its own. */
const FREE = { hello: 8.5, stove: 8, rolling: 9.6, thali: 9.6, bye: 15.5 }, longOf = (i) => { const { act } = STEPS[i]; return Math.max(LEAST[i], GAME[act] ? Math.ceil((Math.max(...Object.values(yours(i))) + PLAY) * 10) / 10 : FREE[act]); };

/** The steps: what is done (`act`), the word that stands there, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { act: 'hello', word: 'KITCHEN', hindi: 'रसोई', say: { en: 'Hello kids! Today we will see the things in our kitchen.', hi: 'नमस्ते बच्चो! आज हम अपनी रसोई की चीज़ें देखेंगे।' } },
  { act: 'stove', word: 'GAS STOVE', hindi: 'गैस चूल्हा', say: { en: 'This is a gas stove. We cook our food on it.', hi: 'यह गैस चूल्हा है। इस पर हम खाना पकाते हैं।' } },
  { act: 'cooker', word: 'PRESSURE COOKER', hindi: 'प्रेशर कुकर', say: { en: 'This is a pressure cooker. It cooks rice and dal. Listen to its whistle!', hi: 'यह प्रेशर कुकर है। इसमें चावल और दाल पकते हैं। इसकी सीटी सुनो!' } },
  { act: 'rolling', word: 'ROLLING PIN', hindi: 'बेलन', say: { en: 'This is a rolling pin. We roll the roti on the board.', hi: 'यह बेलन है। हम चकले पर रोटी बेलते हैं।' } },
  { act: 'tawa', word: 'TAWA', hindi: 'तवा', say: { en: 'This is a tawa. The roti cooks on the tawa and puffs up.', hi: 'यह तवा है। तवे पर रोटी पकती है और फूल जाती है।' } },
  { act: 'thali', word: 'THALI', hindi: 'थाली', say: { en: 'This is a thali. We eat our food in a thali.', hi: 'यह थाली है। हम थाली में खाना खाते हैं।' } },
  { act: 'matka', word: 'MATKA', hindi: 'मटका', say: { en: 'This is a matka. It keeps our water cool.', hi: 'यह मटका है। इसमें पानी ठंडा रहता है।' } },
  { act: 'glass', word: 'GLASS', hindi: 'गिलास', say: { en: 'This is a glass. We drink water from a glass.', hi: 'यह गिलास है। हम गिलास से पानी पीते हैं।' } },
  { act: 'fridge', word: 'FRIDGE', hindi: 'फ्रिज', say: { en: 'This is a fridge. It keeps our food cold and fresh.', hi: 'यह फ्रिज है। यह हमारा खाना ठंडा और ताज़ा रखता है।' } },
  { act: 'bye', word: 'KITCHEN', hindi: 'रसोई', say: { en: 'Stove, cooker, rolling pin, tawa, thali, matka, glass and fridge. These are the things in our kitchen!', hi: 'चूल्हा, कुकर, बेलन, तवा, थाली, मटका, गिलास और फ्रिज। ये हैं हमारी रसोई की चीज़ें!' } },
];

const stage = {
  id: STAGE,
  _comment:
    "An Indian kitchen in the morning, for the lesson about the things in it. All that is seen is the lesson's own (app/src/builders/rasoighar.js and its helpers). WRITTEN BY tools/build/kitchenthings.js: change the place there, not here.",
  sky: { hdri: 'indriya.jpg', intensity: 0.62, _comment: 'A garden all round, for the soft light from it; what is seen of the garden behind the window is the play\'s own picture.' },
  sun: { position: '-5.04 2.16 2.52', color: '#ffe3c0', intensity: 2.5, _comment: 'Through the tall window at the left, low and warm. Where it falls in the room is worked out in the play\'s own materials (rasoighar-dhoop.js).' },
  light: { sky: '#fff3e2', ground: '#c79a70', intensity: 0.75 },
  shadows: true,
  shadow: { extent: 1.6, mapSize: 2048, centre: '0 0.9 -0.7', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const plan = { steps: STEPS.map(({ act, word, hindi }, i) => ({ act, word, hindi, length: longOf(i), at: timesOf(i), ...(GAME[act] ? { yours: yours(i), game: gameOf(act) } : {}) })) };
const play = { id: 'kitchenPlay', build: 'rasoighar', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
// The cooker's whistle: nothing to see, only its sound, at its second. It is the one part of the old play (kitchenshow.js) that is still heard.
const whistle = { id: 'cookerWhistle', build: 'kitchenshow', params: { whistle: WHISTLE }, sound: 'cookerwhistle.mp3', position: at(HERO_X, 1.5, -1.48), contact: false, castShadow: false };
STEPS.forEach(({ act, say }, i) => add(say, Math.round(longOf(i) * 1000), { show: [play.id, ...(act === 'cooker' ? [whistle.id] : [])] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('gk-lkg-kitchen-things'),
  notes:
    'The things in an Indian kitchen, one at a time, as one small film in the morning (app/stages/rasoighar.json, app/src/builders/rasoighar.js). Grandmother cooks behind a stone counter in a kitchen with indigo lime wash and a door to the yard; a girl of five stands beside her on a sturdy bench, a good step from the fire; a cat sits under the window, a sparrow on its sill. ' +
    'KITCHEN: grandmother draws the curtains apart and the sun comes in; the girl waves. GAS STOVE: a knob is turned, blue flames run round the ring, a second ring warms milk. PRESSURE COOKER: rice and dal go in, the lid on; they listen; the weight leaps and whistles, the cat jumps, the girl covers her ears and laughs. ' +
    'ROLLING PIN: the girl holds it out and rolls a ball of dough into a round roti. TAWA: grandmother lays the roti on the iron; it gets spots and puffs up. THALI: it shines empty and is filled, bowl by bowl. MATKA: beads of water run down cool clay under her palm, she shivers. GLASS: it stands alone and fills from a copper jug, she drinks with both hands. FRIDGE: seen from top to foot, its door wide open and every shelf full; light and cold mist, the girl hugs herself and shivers, grandmother gives her a mango. Last, the two sit on the floor round a low table with the thali, the other things stand in a row on the counter behind them; each of the eight hops, whistles or opens as it is named, and the first bite is shared. ' +
    'THE GAME: after the cooker, the tawa, the matka, the glass and the fridge one question is written, never spoken, and three photographs of the things come up; the right one sends a jasmine flower into the vase on the window sill, a wrong one only shakes its head, and if nobody chooses the right one lights by itself. ' +
    'Only grandmother touches the flame, the cooker and the tawa. Nothing points at a thing: what is named is the nearest, brightest and only moving one. Every thing, both people, cat and sparrow answer a touch, twice in their own way. The cooker\'s whistle is its own sound (`cookerWhistle`). ' +
    'Words, layout and times come from tools/build/kitchenthings.js and tools/build/kitchen-times.json: change them there.',
  objects: [play, whistle],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
