#!/usr/bin/env node
/**
 * Lays out "Trees around us": a grandfather and a girl of five go down the lane of their village, from tree to tree, from the first sun to the gold of the evening.
 *
 *   node tools/build/trees.js     writes app/stages/chhaon.json and app/lessons/evs-nur-trees.json
 *
 *   1 the lane in the morning, over the pond stand six trees          2 MANGO: he shakes a bough, a ripe one falls into her hands, she bites
 *   3 NEEM: he breaks a twig, both brush their teeth                  4 BANYAN: out of the white heat into cool shade; she swings on a hanging root
 *   5 COCONUT: a nut glides down a rope, a straw, she drinks          6 BANANA: she peels and eats one; a leaf is their umbrella
 *   7 PEEPAL: two nests, the mother feeds three chicks                8 PLANT A TREE: she plants and waters it, it grows a hand higher
 *   9 SAVE TREES: all six in half a ring round the small one          After 2, 3, 5, 7 and 8 one thing is asked; each answer opens a flower
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was. When a word is said, in each language, stands
 * in tools/build/trees-times.json. The village, the trees and the people: app/src/builders/chhaon.js and its helpers; their shapes and pictures: tools/build/chhaon-*.js
 * (trees: chhaon-trees.js; leaves: chhaon-leaf.js, chhaon-spray.js; bark: chhaon-bark.js; ground: chhaon-land.js; people: chhaon-make.js).
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'evs-nur-trees', STAGE = 'chhaon', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./trees-times.json', import.meta.url), 'utf8'));
/** The second at which the longest of the four recordings of a step ends. */
const SAID = [7.7, 4.9, 5.8, 6.2, 6.3, 4.3, 5.4, 5.2, 7.1];

/** The steps, in order: the name that comes up, the least time a step may take (milliseconds), and what is said. */
const STEPS = [
  { word: 'TREES', hindi: 'पेड़', length: 9000, say: { en: 'Hello kids! Let us walk down the lane and meet the trees around us.', hi: 'नमस्ते बच्चो! चलो गली में चलें और अपने आसपास के पेड़ों से मिलें।' } },
  { word: 'MANGO', hindi: 'आम का पेड़', length: 12757, say: { en: 'This is a mango tree. It gives us sweet mangoes.', hi: 'यह आम का पेड़ है। यह हमें मीठे आम देता है।' } },
  { word: 'NEEM', hindi: 'नीम का पेड़', length: 16807, say: { en: 'This is a neem tree. Its twig cleans our teeth.', hi: 'यह नीम का पेड़ है। इसकी दातुन से हम दाँत साफ़ करते हैं।' } },
  { word: 'BANYAN', hindi: 'बरगद का पेड़', length: 17040, say: { en: 'This is a banyan tree. It is very big and gives us cool shade.', hi: 'यह बरगद का पेड़ है। यह बहुत बड़ा है और हमें ठंडी छाया देता है।' } },
  { word: 'COCONUT', hindi: 'नारियल का पेड़', length: 16608, say: { en: 'This is a coconut tree. It is very tall and gives us coconuts.', hi: 'यह नारियल का पेड़ है। यह बहुत ऊँचा है और हमें नारियल देता है।' } },
  { word: 'BANANA', hindi: 'केले का पेड़', length: 15557, say: { en: 'This is a banana plant. It gives us bananas.', hi: 'यह केले का पेड़ है। यह हमें केले देता है।' } },
  { word: 'PEEPAL', hindi: 'पीपल का पेड़', length: 15154, say: { en: 'This is a peepal tree. Birds make their nests in it.', hi: 'यह पीपल का पेड़ है। इस पर चिड़ियाँ घोंसला बनाती हैं।' } },
  { word: 'PLANT A TREE', hindi: 'पेड़ लगाओ', length: 14029, say: { en: 'Let us plant a tree and give it water every day.', hi: 'चलो एक पेड़ लगाएँ और रोज़ उसे पानी दें।' } },
  { word: 'SAVE TREES', hindi: 'पेड़ बचाओ', length: 9000, say: { en: 'Trees give us fruit, shade and fresh air. Let us save trees!', hi: 'पेड़ हमें फल, छाया और ताज़ी हवा देते हैं। चलो पेड़ बचाएँ!' } },
];

/** A question takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a flower opens. */
const PLAY = 1.35 + 5.4 + 4.5;
/** What is on the sheet of pictures (tools/build/chhaon-cards.js), in its order. */
const CARDS = ['mango', 'coconut', 'banana', 'twig', 'stone', 'feather', 'palm', 'kela', 'plant', 'birds', 'fish', 'cow', 'water', 'shoe', 'ball'];
/** The questions, by the number of the step. `cards`: from the left; `right`: which of them it is; `from`: the second at which it is asked. Every sentence is written on the screen, never spoken. */
const GAME = {
  names: {
    en: ['Mango', 'Coconut', 'Banana', 'Neem twig', 'Stone', 'Feather', 'Coconut', 'Banana', 'Plant', 'Birds', 'Fish', 'Cow', 'Water', 'Shoe', 'Ball'],
    hi: ['आम', 'नारियल', 'केला', 'दातुन', 'पत्थर', 'पंख', 'नारियल', 'केला', 'पौधा', 'चिड़ियाँ', 'मछली', 'गाय', 'पानी', 'जूता', 'गेंद'],
    mr: ['आंबा', 'नारळ', 'केळं', 'काडी', 'दगड', 'पीस', 'नारळ', 'केळ', 'रोप', 'पक्षी', 'मासा', 'गाय', 'पाणी', 'बूट', 'चेंडू'],
    or: ['ଆମ୍ବ', 'ନଡ଼ିଆ', 'କଦଳୀ', 'ଦାନ୍ତକାଠି', 'ପଥର', 'ପର', 'ନଡ଼ିଆ', 'କଦଳୀ', 'ଚାରା', 'ଚଢ଼େଇ', 'ମାଛ', 'ଗାଈ', 'ପାଣି', 'ଜୋତା', 'ବଲ୍'],
  },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  2: { from: 9.9, cards: ['mango', 'coconut', 'banana'], right: 0, ask: { en: 'What does the mango tree give?', hi: 'आम का पेड़ क्या देता है?', mr: 'आंब्याचं झाड काय देतं?', or: 'ଆମ୍ବ ଗଛ କ’ଣ ଦିଏ?' }, yes: { en: 'Yes! Mangoes!', hi: 'हाँ! आम!', mr: 'हो! आंबे!', or: 'ହଁ! ଆମ୍ବ!' } },
  3: { from: 12.2, cards: ['stone', 'twig', 'feather'], right: 1, ask: { en: 'What cleans our teeth?', hi: 'दाँत किससे साफ़ होते हैं?', mr: 'दात कशाने स्वच्छ होतात?', or: 'ଦାନ୍ତ କେଉଁଥିରେ ସଫା ହୁଏ?' }, yes: { en: 'Yes! The neem twig!', hi: 'हाँ! नीम की दातुन!', mr: 'हो! कडुलिंबाची काडी!', or: 'ହଁ! ନିମ ଦାନ୍ତକାଠି!' } },
  5: { from: 15.2, cards: ['plant', 'kela', 'palm'], right: 2, ask: { en: 'Which tree is very tall?', hi: 'बहुत ऊँचा पेड़ कौन सा है?', mr: 'खूप उंच झाड कोणतं?', or: 'ବହୁତ ଉଚ୍ଚ ଗଛ କେଉଁଟି?' }, yes: { en: 'Yes! The coconut tree!', hi: 'हाँ! नारियल का पेड़!', mr: 'हो! नारळाचं झाड!', or: 'ହଁ! ନଡ଼ିଆ ଗଛ!' } },
  7: { from: 10.6, cards: ['fish', 'birds', 'cow'], right: 1, ask: { en: 'Who lives in the peepal?', hi: 'पीपल पर कौन रहता है?', mr: 'पिंपळावर कोण राहतं?', or: 'ଅଶ୍ୱତ୍ଥ ଗଛରେ କିଏ ରହେ?' }, yes: { en: 'Yes! Birds!', hi: 'हाँ! चिड़ियाँ!', mr: 'हो! पक्षी!', or: 'ହଁ! ଚଢ଼େଇ!' } },
  8: { from: 11.6, cards: ['water', 'shoe', 'ball'], right: 0, ask: { en: 'What does a small tree need?', hi: 'छोटे पेड़ को क्या चाहिए?', mr: 'छोट्या झाडाला काय हवं?', or: 'ଛୋଟ ଗଛକୁ କ’ଣ ଦରକାର?' }, yes: { en: 'Yes! Water!', hi: 'हाँ! पानी!', mr: 'हो! पाणी!', or: 'ହଁ! ପାଣି!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { yours: Object.fromEntries(LANGS.map((l) => [l, g.from])), game: { cards: g.cards.map((c) => CARDS.indexOf(c)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } }; };
/** No step is shorter than it was; one with a question is as long as the question needs. */
const lengthOf = (i) => Math.max(STEPS[i].length, GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY) * 10) * 100 : 0);

const plan = { steps: STEPS.map(({ word, hindi }, i) => ({ word, hindi, length: lengthOf(i) / 1000, said: SAID[i], at: TIMES[`s${String(i + 1).padStart(2, '0')}`], ...(GAME[i + 1] ? gameOf(i + 1) : {}) })) };

const stage = {
  id: STAGE,
  _comment: 'A village lane round a pond with six great trees, for "Trees around us". All that is seen is the lesson\'s own (app/src/builders/chhaon.js and its helpers); it also turns the sun and the light of the sky from hour to hour and puts them back when it ends. WRITTEN BY tools/build/trees.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe4b8', intensity: 2.9, _comment: 'Turned by the lesson from step to step.' },
  light: { sky: '#d5e6f5', ground: '#a99a68', intensity: 1.45 },
  fog: { color: '#ecebd2', near: 13, far: 120 },
  shadows: true,
  shadow: { extent: 7.2, mapSize: 2048, centre: '0 1.2 -4.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};
const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add } = stepsFor(LESSON, await loadTables(), old);
const play = { id: 'treePlay', build: 'chhaon', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } };
for (const [i, s] of STEPS.entries()) add(s.say, lengthOf(i), { show: [play.id] });
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-nur-trees'),
  notes: 'A grandfather with his stick and a girl of five walk down the lane of their village, round a pond, from tree to tree; a small squirrel runs ahead up every one (app/src/builders/chhaon.js). Six trees, each known by its own shape, bark, leaf and fruit. '
    + '1: morning; over the pond stand the six trees. 2: he shakes a bough of the mango tree, a ripe one falls into her hands and she bites into it. 3: a neem twig each; both brush their teeth and show them. 4: out of the white heat into the cool shade of the banyan; she swings on a hanging root, low, and he holds her. 5: a coconut glides down a rope into his hands; he opens it and she drinks through a straw. 6: he breaks off a banana, she peels and eats it, the peel goes into the basket; a leaf is their umbrella. 7: two nests of mynas; the mother brings a fig for three chicks. 8: the girl plants a small mango tree, presses the earth and waters it; days pass and it grows. 9: all six trees in half a ring, lit when fruit, shade and fresh air are named. After 2, 3, 5, 7 and 8 one question with three pictures; each right answer opens a flower. '
    + 'Covers the sheet\'s Nursery EVS "Trees around us" and the trees half of UKG EVS "Save water, save trees". Words, times and the place come from tools/build/trees.js and tools/build/trees-times.json: change them there.',
  objects: [play],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || JSON.stringify(before.audio) !== JSON.stringify(s.audio))) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < STEPS[i].length) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
