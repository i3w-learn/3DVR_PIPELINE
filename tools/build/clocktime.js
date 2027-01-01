#!/usr/bin/env node
/**
 * "What time is it? O'clock" (math-ukg-time-oclock) as one day in the square of a small hill town, before its clock tower.
 *
 *   node tools/build/clocktime.js
 *     writes app/stages/samaychowk.json and app/lessons/math-ukg-time-oclock.json
 *
 * Everything that is seen is built and played by `samay` (app/src/builders/samay.js and its helpers samay-*.js). Here is
 * written what it plays: the acts, their words, the questions, and the second of every word (clock-times.json, measured on the
 * recordings). The pictures of stone, hills and people are made by tools/build/samay-*.js.
 *
 * What is said, and its recordings, are the lesson's own and are not changed here: they are read out of the lesson file as it
 * stands and written back. No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-time-oclock', STAGE = 'samaychowk', TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/clock-times.json'), 'utf8')).steps;

const NAMED = { 1: 'one', 3: 'three', 4: 'four' };
/** Said, kindly, when a clock is chosen that is not it: the short hand tells the hour. */
/** What the cards of step 6 show, in one short word. */
const DOES = { en: ['Wake up', 'Sleep', 'Play'], hi: ['जागना', 'सोना', 'खेलना'], mr: ['उठणे', 'झोपणे', 'खेळणे'], or: ['ଉଠିବା', 'ଶୋଇବା', 'ଖେଳିବା'] };
const MORNING = { en: 'Look, it is morning!', hi: 'देखो, सुबह है!', mr: 'बघा, सकाळ आहे!', or: 'ଦେଖ, ସକାଳ ହେଲାଣି!' }, MOON = { en: 'Look for the moon!', hi: 'चाँद को ढूँढो!', mr: 'चंद्र शोधा!', or: 'ଜହ୍ନକୁ ଖୋଜ!' };
const LOOK = { en: 'Look at the red hand!', hi: 'लाल सुई को देखो!', mr: 'लाल काटा बघा!', or: 'ଲାଲ କଣ୍ଟାକୁ ଦେଖ!' };
/** "Where is three o'clock?" and what is said when it is found, in the four languages. */
const whereIs = (n, [hi, mr, or]) => ({ en: [`Where is ${NAMED[n]} o'clock?`, `Yes! ${n} o'clock!`], hi: [`${hi} वाली घड़ी कौन सी है?`, `हाँ! ${n} ${n === 1 ? 'बजा' : 'बजे'}!`], mr: [`${mr} घड्याळ कोणते?`, `हो! ${n} ${n === 1 ? 'वाजला' : 'वाजले'}!`], or: [`${or} ବାଜିଥିବା ଘଣ୍ଟା କେଉଁଟି?`, `ହଁ! ${n}ଟା!`] });
/**
 * `en`: what the voice says, only to be sure that this and the lesson are the same; `word`: the big word, its rows with r (red,
 * the short hand) or b (blue, the long hand) or k (dark) before each; `hindi` under it; `ask`: the question of the game, three
 * cards from left to right (an hour on a small true clock, or something one does) which of them is right, what is asked and answered (`say`), and what is said to a card that does not fit (`no`; else: look at the red hand).
 */
const STEPS = [
  { en: 'Hello kids! Look at the big clock. Today we will learn to tell the time.', word: ['k:TIME'], hindi: 'समय' },
  { en: 'A clock has twelve numbers, from one to twelve.', word: ['k:1 to 12'], hindi: '1 से 12' },
  { en: 'This is the short hand. It tells the hour.', word: ['r:SHORT', 'r:HAND'], hindi: 'छोटी सुई' },
  { en: 'This is the long hand. It goes all the way round.', word: ['b:LONG', 'b:HAND'], hindi: 'बड़ी सुई' },
  { en: "The long hand is on twelve. The short hand is on three. It is three o'clock.", word: ['r:3', "b:O'CLOCK"], hindi: '3 बजे', ask: { cards: [3, 6, 9], right: 0, say: whereIs(3, ['3 बजे', '3 वाजलेले', '3ଟା']) } },
  { en: "It is seven o'clock. Time to wake up and brush our teeth.", word: ['r:7', "b:O'CLOCK"], hindi: '7 बजे', ask: { cards: ['wake', 'sleep', 'play'], names: DOES, right: 0, no: MORNING, say: { en: ["7 o'clock: what do we do?", 'Yes! We wake up!'], hi: ['7 बजे हम क्या करते हैं?', 'हाँ! हम जागते हैं!'], mr: ['7 वाजता आपण काय करतो?', 'हो! आपण उठतो!'], or: ['7ଟା ବେଳେ ଆମେ କ’ଣ କରୁ?', 'ହଁ! ଆମେ ଉଠୁ!'] } } },
  { en: "It is eight o'clock. Time to go to school.", word: ['r:8', "b:O'CLOCK"], hindi: '8 बजे' },
  { en: "It is one o'clock. Time to eat lunch.", word: ['r:1', "b:O'CLOCK"], hindi: '1 बजा', ask: { cards: [12, 1, 5], right: 1, wait: 2.7, say: whereIs(1, ['1 बजे', '1 वाजलेले', '1ଟା']) } },
  { en: "It is four o'clock. Time to play.", word: ['r:4', "b:O'CLOCK"], hindi: '4 बजे', ask: { cards: [10, 8, 4], right: 2, wait: 2.9, say: whereIs(4, ['4 बजे', '4 वाजलेले', '4ଟା']) } },
  { en: "It is nine o'clock. Time to sleep. Good night!", word: ['r:9', "b:O'CLOCK"], hindi: '9 बजे', ask: { cards: [8, 9, 1], badges: ['school', 'moon', 'lunch'], right: 1, no: MOON, say: { en: ['What time do we sleep?', "Yes! At 9 o'clock!"], hi: ['हम कितने बजे सोते हैं?', 'हाँ! 9 बजे!'], mr: ['आपण किती वाजता झोपतो?', 'हो! 9 वाजता!'], or: ['ଆମେ କେତେଟା ବେଳେ ଶୋଉ?', 'ହଁ! 9ଟା ବେଳେ!'] } } },
  { en: "Both hands are on twelve. It is twelve o'clock. Well done, kids!", word: ['r:12', "b:O'CLOCK"], hindi: '12 बजे' },
];

const plan = { steps: STEPS.map(({ word, hindi, ask }, i) => ({ act: TIMES[i].act, length: TIMES[i].long, words: TIMES[i].words, word, hindi, ...(ask && { ask: { ...ask, no: undefined, say: Object.fromEntries(Object.entries(ask.say).map(([l, two]) => [l, [...two, (ask.no ?? LOOK)[l]]])) } }) })) };

const stage = {
  id: STAGE,
  _comment:
    "The square of a small hill town with its clock tower, for \"What time is it? O'clock\". Tower, houses, tree, hills and sky are all the play's own (app/src/builders/samay.js and its helpers), because they change with the hour on the dial; " +
    'the play also turns the colour, the strength and the direction of these lights through the day and puts them back when it ends. WRITTEN BY tools/build/clocktime.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in brass, enamel and eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-4 5 5', color: '#ffe9c4', intensity: 3.4, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#c2d6f2', ground: '#ae9e7e', intensity: 1 },
  shadows: true,
  shadow: { extent: 4.4, mapSize: 2048, centre: '0 1.4 -2.8', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
if (old.steps.length !== STEPS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${STEPS.length} here`);
const steps = old.steps.map((was, i) => {
  if (was.script.en !== STEPS[i].en) throw new Error(`${LESSON} step ${i + 1}: the lesson says "${was.script.en}", and this says "${STEPS[i].en}"`);
  if (TIMES[i].long * 1000 < was.duration) throw new Error(`${LESSON} step ${i + 1} would be shorter than it was`);
  return { duration: Math.round(TIMES[i].long * 1000), script: was.script, audio: was.audio, show: ['clockDay'] };
});
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-ukg-time-oclock'),
  notes:
    "Telling the time, o'clock (sheet topic 165): one day in the square of a small hill town, before its clock tower. The deep red SHORT hand and the deep blue LONG hand are the lesson's two colours, on the dial, in the words and on the little clocks of the game. " +
    'Both hands, the wheels under the dial, the sun, the moon and the lamps follow from one single number, the hour (app/src/builders/samay-hours.js), so the dial is true at every moment and the light always says the same time as the clock. ' +
    'Step 1, the morning mist opens on the tower. 2, the twelve numbers light up one after the other. 3, the red hand goes from number to number and rests on each. 4, the blue hand goes once all the way round, with the myna riding on it, and the red one has gone on by one. 5, three o\'clock. ' +
    'Then a girl lives by the clock: 7 she wakes and brushes her teeth, 8 school, 1 lunch under the tree, 4 play, 9 sleep; between them the hands run on and the day with them. 11, both hands on twelve, and everybody cheers. ' +
    'After steps 5, 6, 8, 9 and 10 comes a question with three cards; each right answer lights a window of the tower. The words said are kept from the lesson as it stands; the layout comes from tools/build/clocktime.js: change it there.',
  objects: [{ id: 'clockDay', build: 'samay', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } }], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
