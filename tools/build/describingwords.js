#!/usr/bin/env node
/**
 * Lays out "Describing words": a picnic at the edge of an open animal park, where a girl of six and her grandmother see, touch and taste what nine words mean.
 *
 *   node tools/build/describingwords.js     writes app/stages/vanbhoj.json and app/lessons/eng-ukg-describing-words.json
 *
 *   1 the picnic, a magnifying glass          2 BIG: the elephant comes to the gate, she stands beside his foot
 *   3 SMALL: a mouse in her palm              4 TALL: the giraffe's neck comes down and goes up and up
 *   5 RED: an apple wiped till it shines      6 HOT: tea out of the kettle steams              7 COLD: ice cream, cold mist
 *   8 SOFT: the pillow gives way              9 HARD: the stone does not move                 10 HAPPY: the girl herself      11 all nine once more
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was. When a word is said, in each language, stands in
 * tools/build/describingwords-times.json. Meadow, animals and people: app/src/builders/vanbhoj.js and its helpers; their shapes and pictures: tools/build/vanbhoj-*.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-describing-words', STAGE = 'vanbhoj', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./describingwords-times.json', import.meta.url), 'utf8'));
/** The least time each step may take: none is ever shorter. */
const LEAST = [10500, 10000, 8000, 8500, 7500, 8000, 8000, 8000, 8000, 9000, 12000];
const word = (n) => ({ word: Object.fromEntries(LANGS.map((l) => [l, TIMES.words[l][n]])) }), ROLL = ['big', 'small', 'tall', 'red', 'hot', 'cold', 'soft', 'hard', 'happy', 'these'];
/** The steps, in order: the word that comes up, and what is said. */
const STEPS = [
  { word: 'DESCRIBING WORDS', hindi: 'विशेषण शब्द', at: TIMES.hello, say: { en: 'Hello kids! Describing words tell us how something looks or feels. Let\'s look!', hi: 'नमस्ते बच्चो! विशेषण शब्द बताते हैं कि कोई चीज़ कैसी दिखती है या कैसी लगती है। चलो देखें!' } },
  { word: 'BIG', hindi: 'बड़ा', at: word(0), say: { en: 'The elephant is big. Big!', hi: 'हाथी बड़ा है। बड़ा!' } },
  { word: 'SMALL', hindi: 'छोटा', at: word(1), say: { en: 'The mouse is small. Small!', hi: 'चूहा छोटा है। छोटा!' } },
  { word: 'TALL', hindi: 'लंबा', at: word(2), say: { en: 'The giraffe is tall. Tall!', hi: 'जिराफ़ लंबा है। लंबा!' } },
  { word: 'RED', hindi: 'लाल', at: word(3), say: { en: 'The apple is red. Red!', hi: 'सेब लाल है। लाल!' } },
  { word: 'HOT', hindi: 'गरम', at: word(4), say: { en: 'The tea is hot. Hot!', hi: 'चाय गरम है। गरम!' } },
  { word: 'COLD', hindi: 'ठंडी', at: word(5), say: { en: 'The ice cream is cold. Cold!', hi: 'आइसक्रीम ठंडी है। ठंडी!' } },
  { word: 'SOFT', hindi: 'नरम', at: word(6), say: { en: 'The pillow is soft. Soft!', hi: 'तकिया नरम है। नरम!' } },
  { word: 'HARD', hindi: 'कठोर', at: word(7), say: { en: 'The stone is hard. Hard!', hi: 'पत्थर कठोर है। कठोर!' } },
  { word: 'HAPPY', hindi: 'खुश', at: word(8), say: { en: 'The girl is happy. Happy!', hi: 'लड़की खुश है। खुश!' } },
  { word: 'DESCRIBING WORDS', hindi: 'विशेषण शब्द', at: Object.fromEntries(ROLL.map((n, i) => [n, Object.fromEntries(LANGS.map((l) => [l, TIMES.roll[l][i]]))])), say: { en: 'Big, small, tall, red, hot, cold, soft, hard, happy. These are describing words!', hi: 'बड़ा, छोटा, लंबा, लाल, गरम, ठंडा, नरम, कठोर, खुश। ये विशेषण शब्द हैं!' } },
];

/** A question takes this long: the cards rise, a child looks and chooses, the right one lights by itself, a flower opens. */
const PLAY = 1.35 + 5.4 + 4.5;
/** What is on the sheet of pictures (tools/build/vanbhoj-cards.js), in its order. */
const CARDS = ['elephant', 'mouse', 'giraffe', 'leaf', 'apple', 'tea', 'icecream', 'pillow', 'stone', 'nut'];
/** The questions, by the number of the step: each asks for a describing word. `cards`: from the left; `right`: which of them it is; `from`: the second at which it is asked. They are written on the screen, never spoken. */
const GAME = {
  names: {
    en: ['Elephant', 'Mouse', 'Giraffe', 'Leaf', 'Apple', 'Tea', 'Ice cream', 'Pillow', 'Stone', 'Nut'],
    hi: ['हाथी', 'चूहा', 'जिराफ़', 'पत्ता', 'सेब', 'चाय', 'आइसक्रीम', 'तकिया', 'पत्थर', 'अखरोट'],
    mr: ['हत्ती', 'उंदीर', 'जिराफ', 'पान', 'सफरचंद', 'चहा', 'आईस्क्रीम', 'उशी', 'दगड', 'अक्रोड'],
    or: ['ହାତୀ', 'ମୂଷା', 'ଜିରାଫ', 'ପତ୍ର', 'ସେଓ', 'ଚା', 'ଆଇସକ୍ରିମ', 'ତକିଆ', 'ପଥର', 'ଅଖରୋଟ'],
  },
  wrong: { en: 'Look again!', hi: 'फिर से देखो!', mr: 'पुन्हा बघा!', or: 'ପୁଣି ଦେଖ!' },
  3: { from: 7.4, cards: ['elephant', 'mouse', 'giraffe'], right: 1, ask: { en: 'Which one is small?', hi: 'छोटा कौन है?', mr: 'लहान कोण आहे?', or: 'ଛୋଟ କିଏ?' }, yes: { en: 'Yes! The mouse is small!', hi: 'हाँ! चूहा छोटा है!', mr: 'हो! उंदीर लहान आहे!', or: 'ହଁ! ମୂଷା ଛୋଟ!' } },
  5: { from: 6.9, cards: ['leaf', 'tea', 'apple'], right: 2, ask: { en: 'Which one is red?', hi: 'लाल क्या है?', mr: 'लाल काय आहे?', or: 'ନାଲି କ’ଣ?' }, yes: { en: 'Yes! The apple is red!', hi: 'हाँ! सेब लाल है!', mr: 'हो! सफरचंद लाल आहे!', or: 'ହଁ! ସେଓ ନାଲି!' } },
  7: { from: 7.9, cards: ['tea', 'icecream', 'apple'], right: 0, ask: { en: 'Which one is hot?', hi: 'गरम क्या है?', mr: 'गरम काय आहे?', or: 'ଗରମ କ’ଣ?' }, yes: { en: 'Yes! The tea is hot!', hi: 'हाँ! चाय गरम है!', mr: 'हो! चहा गरम आहे!', or: 'ହଁ! ଚା ଗରମ!' } },
  9: { from: 7.4, cards: ['stone', 'pillow', 'nut'], right: 1, ask: { en: 'Which one is soft?', hi: 'नरम क्या है?', mr: 'मऊ काय आहे?', or: 'ନରମ କ’ଣ?' }, yes: { en: 'Yes! The pillow is soft!', hi: 'हाँ! तकिया नरम है!', mr: 'हो! उशी मऊ आहे!', or: 'ହଁ! ତକିଆ ନରମ!' } },
};
const gameOf = (n) => { const g = GAME[n]; return { plays: LEAST[n - 1] / 1000, yours: Object.fromEntries(LANGS.map((l) => [l, g.from])), game: { cards: g.cards.map((c) => CARDS.indexOf(c)), right: g.right, ...Object.fromEntries(LANGS.map((l) => [l, { ask: g.ask[l], yes: g.yes[l], wrong: GAME.wrong[l], names: GAME.names[l] }])) } }; };
/** No step is shorter than it was; one with a question is as long as the question needs. */
const lengthOf = (i) => Math.max(LEAST[i], GAME[i + 1] ? Math.ceil((GAME[i + 1].from + PLAY) * 10) * 100 : 0);

const stage = {
  id: STAGE,
  _comment: 'A shady meadow at the edge of an open animal park, with a low wooden fence, umbrella trees and a pond, for "Describing words". All that is seen is the lesson\'s own (app/src/builders/vanbhoj.js and its helpers); it also turns the sun and the light of the sky from hour to hour and puts them back when it ends. WRITTEN BY tools/build/describingwords.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffe4b8', intensity: 2.9, _comment: 'Turned by the lesson from step to step.' },
  light: { sky: '#c0ccee', ground: '#b8a468', intensity: 0.95 },
  fog: { color: '#ecebd2', near: 13, far: 120 },
  shadows: true,
  shadow: { extent: 7.2, mapSize: 2048, centre: '0 1.2 -4.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};

const tables = await loadTables(), file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add } = stepsFor(LESSON, tables, old);
const play = { id: 'vanbhojPlay', build: 'vanbhoj', contact: false, params: { plan: JSON.stringify({ steps: STEPS.map((s, i) => ({ word: s.word, hindi: s.hindi, length: lengthOf(i) / 1000, at: s.at, ...(GAME[i + 1] ? gameOf(i + 1) : {}) })) }) }, position: '0 0 0' };
STEPS.forEach((s, i) => { if (old?.steps?.[i] && (old.steps[i].script.en !== s.say.en || old.steps[i].script.hi !== s.say.hi)) throw new Error(`step ${i + 1}: what is said must stay as it is`); if (old?.steps?.[i] && lengthOf(i) < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); add(s.say, lengthOf(i), { show: [play.id] }); });

const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('eng-ukg-describing-words'),
  notes: 'A picnic at the edge of an open animal park (app/src/builders/vanbhoj.js). Each describing word is seen by comparing: a grown elephant beside a girl of six, a mouse in her palm, a giraffe whose neck goes up out of her reach, a red apple between green leaves, tea that steams, ice cream in cold mist, a pillow that gives way, a stone that does not, and the girl herself, happy. The solid word does what it says at the moment the voice says it. Written by tools/build/describingwords.js.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
