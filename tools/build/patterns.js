#!/usr/bin/env node
/**
 * "Patterns" (math-nur-patterns) as the morning before Diwali in the courtyard of an old haveli.
 *
 *   node tools/build/patterns.js
 *     writes app/stages/rangoli.json and app/lessons/math-nur-patterns.json
 *
 * Everything that is seen is built and played by `rangolichowk` (app/src/builders/rangoli.js and its helpers rangoli-*.js). Here is
 * written what it plays: the rows, their big words, the things the child may choose from and what is asked and answered, and
 * the second of every word (pattern-times.json, measured on the recordings). The pictures of stone and people are made by
 * tools/build/rangoli-*.js.
 *
 * What is said, and its recordings, are the lesson's own and are not changed here: they are read out of the lesson file as it
 * stands and written back. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-nur-patterns', STAGE = 'rangoli', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/pattern-times.json'), 'utf8')).steps;

const NEXT = { en: 'What comes next?', hi: 'आगे क्या आएगा?', mr: 'पुढे काय येईल?', or: 'ପରେ କ’ଣ ଆସିବ?' };
/** Said, kindly, to a thing that does not fit: look at the row once more. */
const LOOK = { en: 'Look at the row again!', hi: 'पंक्ति को फिर से देखो!', mr: 'ओळ पुन्हा बघा!', or: 'ଧାଡ଼ିକୁ ଆଉ ଥରେ ଦେଖ!' };
const yes = (en, hi, mr, or) => ({ en: `Yes! ${en}!`, hi: `हाँ! ${hi}!`, mr: `हो! ${mr}!`, or: `ହଁ! ${or}!` });
/**
 * `en`: what the voice says, only to be sure that this and the lesson are the same; `word`: the big word, its rows, each a list
 * of [text, colour, and how large if not 1]; `hindi` under it, in the same way; `row`: the things in their places from left to right, the last one is
 * the answer (`open`: how many of the last ones the child lays); `then`: the big word once the answer is there; `cards`: what lies ready for the child, and `yes`: what is said when the right one is laid.
 */
const STEPS = [
  { en: 'Hello kids! Today we will learn patterns. A pattern goes on again and again.', word: [['PATTERN', 'red']], hindi: [['पैटर्न', 'dark']] },
  { en: 'Red ball, blue ball, red ball, blue ball, red ball. What comes next? A blue ball!', word: [['RED', 'red'], ['BLUE', 'blue']], hindi: [['लाल', 'red'], ['नीली', 'blue']], row: ['red', 'blue', 'red', 'blue', 'red', 'blue'], cards: ['red', 'green', 'blue'], yes: yes('A blue ball', 'नीली गेंद', 'निळा चेंडू', 'ନୀଳ ବଲ') },
  { en: 'Big pot, small pot, big pot, small pot, big pot. What comes next? A small pot!', word: [['BIG', 'dark', 1.25], ['SMALL', 'dark', 0.68]], hindi: [['बड़ा', 'dark', 1.15], ['छोटा', 'dark', 0.85]], row: ['big', 'small', 'big', 'small', 'big', 'small'], cards: ['small', 'big'], yes: yes('A small pot', 'छोटा गमला', 'छोटी कुंडी', 'ଛୋଟ ଟବ') },
  { en: 'Apple, banana, apple, banana, apple. What comes next? A banana!', word: [['APPLE', 'red'], ['BANANA', 'gold']], hindi: [['सेब', 'red'], ['केला', 'gold']], row: ['apple', 'banana', 'apple', 'banana', 'apple', 'banana'], cards: ['apple', 'banana'], yes: yes('A banana', 'केला', 'केळे', 'କଦଳୀ') },
  { en: 'Orange, red, red. Orange, red. What comes next? Another red flower!', word: [['FLOWERS', 'red']], hindi: [['फूल', 'dark']], row: ['marigold', 'rose', 'rose', 'marigold', 'rose', 'rose'], cards: ['marigold', 'rose'], yes: yes('A red flower', 'लाल फूल', 'लाल फूल', 'ନାଲି ଫୁଲ') },
  { en: 'Teddy, car, duck. Teddy, car. What comes next? The duck!', word: [['TOYS', 'red']], hindi: [['खिलौने', 'dark']], row: ['teddy', 'car', 'duck', 'teddy', 'car', 'duck'], cards: ['duck', 'teddy', 'car'], yes: yes('The duck', 'बत्तख', 'बदक', 'ବତକ') },
  { en: 'One block, two blocks, three blocks, four blocks. What comes next? Five blocks! This pattern grows.', word: [['1', 'dark'], ['2', 'dark'], ['3', 'dark'], ['4', 'dark']], hindi: [['बढ़ता पैटर्न', 'dark']], then: [['1', 'dark'], ['2', 'dark'], ['3', 'dark'], ['4', 'dark'], ['5', 'red']], row: ['b1', 'b2', 'b3', 'b4', 'b5'], cards: ['b5', 'b2', 'b3'], yes: yes('Five blocks', 'पाँच ब्लॉक', 'पाच ठोकळे', 'ପାଞ୍ଚଟି ବ୍ଲକ୍') },
  { en: 'Patterns are everywhere! This garland goes orange, yellow, orange, yellow. Can you make a pattern?', word: [['PATTERNS', 'red']], hindi: [['पैटर्न', 'dark']], row: ['orange', 'yellow', 'orange', 'yellow', 'orange', 'yellow'], open: 2, cards: ['orange', 'yellow', 'orange'], yes: yes('A pattern', 'पैटर्न', 'पॅटर्न', 'ପ୍ୟାଟର୍ନ') },
];

const plan = { steps: STEPS.map(({ word, hindi, then, row, open = 1, cards, yes: good }, i) => ({ act: TIMES[i].act, length: TIMES[i].long, words: TIMES[i].words, word, hindi, ...(then && { then }), ...(row && { row }), ...(cards && { ask: { cards, open, say: Object.fromEntries(Object.keys(NEXT).map((l) => [l, [NEXT[l], good[l], LOOK[l]]])) } }) })) };

const stage = {
  id: STAGE,
  _comment:
    'The courtyard of an old haveli on the morning before Diwali, for "Patterns": arch, pillar, arch, pillar; a light tile, a dark tile. Courtyard, bench, sky and people are all the play\'s own (app/src/builders/rangoli.js and its helpers); ' +
    'the play also turns the colour, the strength and the direction of these lights from the morning to the dusk and puts them back when it ends. WRITTEN BY tools/build/patterns.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.4, _comment: 'Only for the shine in paint, brass and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '7.2 4 5.6', color: '#ffd9a0', intensity: 3.2, _comment: 'Low, from the right and a little before the row. Turned by the play.' },
  light: { sky: '#c6d6f0', ground: '#c08a5e', intensity: 1 },
  shadows: true,
  shadow: { extent: 2.7, mapSize: 2048, centre: '0 1.4 -2.0', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const steps = old.steps.map((was, i) => {
  if (was.script.en !== STEPS[i].en) throw new Error(`${LESSON} step ${i + 1}: the lesson says "${was.script.en}", and this says "${STEPS[i].en}"`);
  if (TIMES[i].long * 1000 < was.duration) throw new Error(`${LESSON} step ${i + 1} would be shorter than it was`);
  return { duration: Math.round(TIMES[i].long * 1000), script: was.script, audio: was.audio, show: ['patternDay'] };
});
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-nur-patterns'),
  notes:
    'Patterns (Nursery Maths "Simple patterns", LKG and UKG Maths "Patterns"): the morning before Diwali in the courtyard of an old haveli, where everything is a pattern: arch, pillar, arch, pillar; a light tile, a dark tile. A girl and her small brother lay rows for the festival on a long stone bench with six round hollows. ' +
    'Step 1, a light runs along the arches, the tiles and the lamps, again and again. 2, balls of painted wood roll to their places, red, blue. 3, clay pots, big, small. 4, apple, banana. 5, flowers, orange, red, red. 6, toys, teddy, car, duck. 7, stairs of blocks, one to five. 8, a marigold garland, orange, yellow, and all the lamps burn. ' +
    'Each thing comes at its word. After the line the row asks once more, and the child lays the last thing; left alone, it goes there by itself. The words said are kept from the lesson as it stands; the layout comes from tools/build/patterns.js: change it there.',
  objects: [{ id: 'patternDay', build: 'rangolichowk', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } }], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
