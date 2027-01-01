#!/usr/bin/env node
/**
 * Lay the "five senses" lesson out: grandmother's garden wakes the five senses of a small girl, one after the other.
 *
 *   node tools/build/fivesenses.js     writes app/stages/indriya.json and app/lessons/evs-lkg-five-senses.json
 *
 * She sits on a wide jhoola behind a low table, in the soft light of the morning, and fills the picture: the lesson is about her eyes, ears, nose, tongue
 * and skin, so they are large. One sense at a time the view goes nearer, a soft light rests on the part that is named, and its own wonder comes:
 *   eyes    a blue butterfly is mirrored in them and sits down on her finger;
 *   ears    her hair goes back behind the ear, and a sparrow sings on the jhoola;
 *   nose    she draws a rose to her, bends to it and breathes in; there is pollen on the tip of her nose;
 *   tongue  a slice of ripe mango: a bite, a drop on her chin, she licks her lips;
 *   skin    a teddy whose fur gives under her fingers; she holds him to her cheek.
 * In the last step all five are named, and each part and its thing shine as they are. Nothing is drawn round a part, no ring and no arrow.
 *
 * After each sense one small thing is asked (GAME, below: written, never spoken): three cards with cuts of her own face. Each right answer adds a flower to the
 * string she wears; nobody has to play, the right card lights by itself.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below.
 * When a word is said, in each language, stands in tools/build/senses-times.json; every act goes by that.
 *
 * The girl, the place and what lives in it: app/src/builders/indriya.js and its helpers. Their shapes and pictures come from tools/build/indriya-face.js,
 * -skin.js, -hair.js, -body.js and -garden.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-five-senses', STAGE = 'indriya', LANGS = ['en', 'hi', 'mr', 'or'];
/** No step is ever shorter than this (seconds). */
const LEAST = [9, 8.5, 8.5, 8.5, 8.5, 8.5, 9];
/** How long each recording is (seconds), in each language: a question comes when the voice has ended. */
const CLIP = [[4.94, 5.49, 6.77, 7.6], [5.13, 5.6, 6.48, 6.11], [5.88, 5.19, 6.96, 6.36], [5.77, 6.43, 6.62, 6.88], [5.47, 5.7, 6.72, 5.38], [5.42, 6.61, 6.3, 5.92], [6.1, 6.11, 7.75, 5.92]];
/** The question starts this long after the voice, and takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a flower flies. */
const PAUSE = [0, 1.3, 1.2, 2.0, 2.2, 2.0, 1.6], PLAY = 1.35 + 5.4 + 4.5;
const TIMES = JSON.parse(await fs.readFile(new URL('./senses-times.json', import.meta.url), 'utf8'));

/** The steps: what is done (`act`), the word that stands there, what is said (English and Hindi; the other languages keep what they have). */
const STEPS = [
  { act: 'hello', word: 'FIVE\nSENSES', hindi: 'पाँच इंद्रियाँ', say: { en: 'Hello kids! We have five senses. Let us learn about them.', hi: 'नमस्ते बच्चो! हमारी पाँच इंद्रियाँ हैं। चलो इनके बारे में सीखें।' } },
  { act: 'eyes', word: 'EYES', hindi: 'आँखें', say: { en: 'These are our eyes. We see with our eyes. Look, a butterfly!', hi: 'ये हमारी आँखें हैं। आँखों से हम देखते हैं। देखो, एक तितली!' } },
  { act: 'ears', word: 'EARS', hindi: 'कान', say: { en: 'These are our ears. We hear with our ears. Listen, a bird is singing!', hi: 'ये हमारे कान हैं। कानों से हम सुनते हैं। सुनो, चिड़िया गा रही है!' } },
  { act: 'nose', word: 'NOSE', hindi: 'नाक', say: { en: 'This is our nose. We smell with our nose. The rose smells so sweet!', hi: 'यह हमारी नाक है। नाक से हम सूँघते हैं। गुलाब की खुशबू कितनी अच्छी है!' } },
  { act: 'tongue', word: 'TONGUE', hindi: 'जीभ', say: { en: 'This is our tongue. We taste with our tongue. The mango tastes sweet!', hi: 'यह हमारी जीभ है। जीभ से हम स्वाद लेते हैं। आम मीठा लगता है!' } },
  { act: 'skin', word: 'SKIN', hindi: 'त्वचा', say: { en: 'This is our skin. We feel with our skin. The teddy is soft!', hi: 'यह हमारी त्वचा है। त्वचा से हम छूकर महसूस करते हैं। टेडी मुलायम है!' } },
  { act: 'all', word: 'FIVE\nSENSES', hindi: 'पाँच इंद्रियाँ', say: { en: 'Eyes, ears, nose, tongue and skin. These are our five senses!', hi: 'आँखें, कान, नाक, जीभ और त्वचा। ये हैं हमारी पाँच इंद्रियाँ!' } },
];

const PARTS = ['eyes', 'ears', 'nose', 'tongue', 'skin'];
/** The game. `cards`: which three of PARTS are shown, from the left; `right`: which of them it is. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: { en: ['Eyes', 'Ears', 'Nose', 'Tongue', 'Skin'], hi: ['आँखें', 'कान', 'नाक', 'जीभ', 'त्वचा'], mr: ['डोळे', 'कान', 'नाक', 'जीभ', 'त्वचा'], or: ['ଆଖି', 'କାନ', 'ନାକ', 'ଜିଭ', 'ଚର୍ମ'] },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  eyes: { cards: ['eyes', 'ears', 'nose'], right: 0, ask: { en: 'What do we see with?', hi: 'हम किससे देखते हैं?', mr: 'आपण कशाने बघतो?', or: 'ଆମେ କେଉଁଥିରେ ଦେଖୁ?' }, yes: { en: 'Yes! Our eyes!', hi: 'हाँ! हमारी आँखें!', mr: 'हो! आपले डोळे!', or: 'ହଁ! ଆମର ଆଖି!' } },
  ears: { cards: ['tongue', 'skin', 'ears'], right: 2, ask: { en: 'What do we hear with?', hi: 'हम किससे सुनते हैं?', mr: 'आपण कशाने ऐकतो?', or: 'ଆମେ କେଉଁଥିରେ ଶୁଣୁ?' }, yes: { en: 'Yes! Our ears!', hi: 'हाँ! हमारे कान!', mr: 'हो! आपले कान!', or: 'ହଁ! ଆମର କାନ!' } },
  nose: { cards: ['eyes', 'nose', 'skin'], right: 1, ask: { en: 'What do we smell with?', hi: 'हम किससे सूँघते हैं?', mr: 'आपण कशाने वास घेतो?', or: 'ଆମେ କେଉଁଥିରେ ବାସନା ଶୁଙ୍ଘୁ?' }, yes: { en: 'Yes! Our nose!', hi: 'हाँ! हमारी नाक!', mr: 'हो! आपले नाक!', or: 'ହଁ! ଆମର ନାକ!' } },
  tongue: { cards: ['tongue', 'ears', 'eyes'], right: 0, ask: { en: 'What do we taste with?', hi: 'हम किससे स्वाद लेते हैं?', mr: 'आपण कशाने चव घेतो?', or: 'ଆମେ କେଉଁଥିରେ ସ୍ୱାଦ ନେଉ?' }, yes: { en: 'Yes! Our tongue!', hi: 'हाँ! हमारी जीभ!', mr: 'हो! आपली जीभ!', or: 'ହଁ! ଆମର ଜିଭ!' } },
  skin: { cards: ['nose', 'eyes', 'skin'], right: 2, ask: { en: 'What do we feel with?', hi: 'हम किससे छूकर महसूस करते हैं?', mr: 'आपण कशाने स्पर्श ओळखतो?', or: 'ଆମେ କେଉଁଥିରେ ଛୁଇଁ ଅନୁଭବ କରୁ?' }, yes: { en: 'Yes! Our skin!', hi: 'हाँ! हमारी त्वचा!', mr: 'हो! आपली त्वचा!', or: 'ହଁ! ଆମର ଚର୍ମ!' } },
  all: { cards: ['ears', 'nose', 'tongue'], right: 1, ask: { en: 'A rose! Which sense?', hi: 'गुलाब! कौन सी इंद्रिय?', mr: 'गुलाब! कोणते इंद्रिय?', or: 'ଗୋଲାପ! କେଉଁ ଇନ୍ଦ୍ରିୟ?' }, yes: { en: 'Yes! Our nose!', hi: 'हाँ! हमारी नाक!', mr: 'हो! आपले नाक!', or: 'ହଁ! ଆମର ନାକ!' } },
};
/** The game of one step as the play reads it: for each language its sentences and names; numbers for the cards. */
const gameOf = (act) => { const g = GAME[act]; return g ? { cards: g.cards.map((n) => PARTS.indexOf(n)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } : undefined; };
/** When the question begins, in each language; and how long a step is: long enough for the slowest, never shorter than it was. */
const yours = (i) => Object.fromEntries(LANGS.map((l, q) => [l, Math.round((CLIP[i][q] + PAUSE[i]) * 100) / 100])), lengthOf = (i) => (GAME[STEPS[i].act] ? Math.max(LEAST[i], Math.ceil((Math.max(...Object.values(yours(i))) + PLAY + (i === 6 ? 1.5 : 0)) * 10) / 10) : LEAST[i]);

const stage = {
  id: STAGE,
  _comment:
    "The veranda of grandmother's house with its garden, in the soft light of the morning, for the lesson about our five senses. All that is seen is the lesson's own (app/src/builders/indriya.js and its helpers). WRITTEN BY tools/build/fivesenses.js: change the place there, not here.",
  sky: { hdri: 'indriya.jpg', intensity: 0.62, _comment: 'The same garden all round, for the soft light from it and for the shine in brass, eyes and hair; what is seen of it is the play\'s own picture.' },
  sun: { position: '6.5 5.7 -0.75', color: '#ffd796', intensity: 4.2, _comment: 'Low, from the right and a little behind her, where it stands in the picture of the garden. The light of the open sky on her face, from the left before the veranda, is the play\'s own.' },
  light: { sky: '#e6efe6', ground: '#b98f62', intensity: 0.75 },
  fog: { color: '#b4c882', near: 14, far: 60 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 2048, centre: '0.1 1.3 -2.3', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const [i] of STEPS.entries()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s0${i + 1}.mp3`));
const plan = { steps: STEPS.map(({ act, word, hindi }, i) => ({ act, word, hindi, length: lengthOf(i), at: TIMES[`s0${i + 1}`], ...(GAME[act] ? { yours: yours(i), game: gameOf(act) } : {}) })) }, play = { id: 'sensesPlay', build: 'indriya', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => add(say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-lkg-five-senses'),
  notes:
    "The five senses, as one small story on the veranda of grandmother's garden in the morning (app/stages/indriya.json, app/src/builders/indriya.js). A small girl with two plaits sits on a wide jhoola behind a low table and fills the picture. She opens her eyes, waves, and shows five fingers: five lights come to rest on her eyes, ears, nose, mouth and hand (FIVE SENSES). " +
    'EYES: the view goes to her eyes; she looks left and right; a blue butterfly comes, is mirrored in them, and sits down on her finger. EARS: she puts her hair behind the ear and her hand beside it; a sparrow sings on the back of the jhoola, the leaves tremble, and she sways with it. ' +
    'NOSE: she draws a rose to her by its stalk, bends to it, breathes in, and there is pollen on the tip of her nose. TONGUE: a slice of mango, a bite, a drop on her chin, she licks her lips. SKIN: a warm light runs over her hand and arm; she strokes a teddy whose fur gives under her fingers, and holds him to her cheek. In the last step each part and its thing shine as they are named. After each sense three cards ask for it (written, never spoken); each right answer adds a flower to the string she wears, and the right card lights by itself. ' +
    'Nothing is drawn round a part, no ring and no arrow: a soft light rests on it. Each part of her and each thing answers a touch, twice in its own way. Covers the sheet\'s LKG EVS "Five senses" and UKG EVS "Our sense organs". Words, layout and times come from tools/build/fivesenses.js and tools/build/senses-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio)) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i] * 1000 - 1) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
