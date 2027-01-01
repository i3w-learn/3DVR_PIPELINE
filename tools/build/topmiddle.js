#!/usr/bin/env node
/**
 * Lay the "top, middle, bottom; before, after, between" lesson out on the verandah of a wooden house at a lake, and write its place.
 *
 *   node tools/build/topmiddle.js     writes app/stages/baramda.json and app/lessons/math-lkg-top-middle-bottom.json
 *
 * One shoe shelf with three boards: the cat takes the top one and will not leave it, Chiku puts his chappals on the middle one and his shoes on the bottom one.
 * Each word stands beside its board, as high as the board. Then three boats with the numbers 4, 5 and 6 on their sails, always in this order from the left:
 * before is left, after is right, between is the middle.
 *
 * After the shelf, and after each question about the boats, the child is asked with three cards (GAME); those steps are longer for it.
 *
 * When each word is spoken, in each of the four languages, stands in tools/build/topmiddle-times.json; every act goes by that file. What is said and its
 * recordings are the lesson's own: they are read out of the lesson file as it stands and written back (checked below). No step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-lkg-top-middle-bottom', STAGE = 'baramda', LANGS = ['en', 'hi', 'mr', 'or'];
/** What is said, in English: the lesson must agree. How long each step was before; it never gets shorter. */
const SAYS = ['Hello kids! Today we will learn top, middle and bottom.', 'The cat jumps up. Now the cat is on the top shelf. Top!', 'The chappals go on the middle shelf. Middle!', 'The shoes go on the bottom shelf. Bottom!', 'The cat is on the top. The chappals are in the middle. The shoes are at the bottom.', 'Look at these boats. Their numbers are four, five and six.', 'Which number comes before five? Four! Four comes before five.', 'Which number comes after five? Six! Six comes after five.', 'Which number is between four and six? Five! Five is in between.', 'Well done, kids! Top, middle, bottom. Before, after, between.'];
const ACTS = ['hello', 'top', 'middle', 'bottom', 'all', 'boats', 'before', 'after', 'between', 'bye'], LEAST = [8, 9, 9, 9, 10, 9, 9, 9, 9, 8.5];
const TIMES = JSON.parse(await fs.readFile(new URL('./topmiddle-times.json', import.meta.url), 'utf8'));
/** What is asked and written on cards (never spoken): `cards` in their order, `right` counted from 0. */
const NAMES = { cat: ['cat', 'बिल्ली', 'मांजर', 'ବିରାଡ଼ି'], chappals: ['chappals', 'चप्पलें', 'चपला', 'ଚପଲ'], shoes: ['shoes', 'जूते', 'बूट', 'ଜୋତା'], 3: ['three', 'तीन', 'तीन', 'ତିନି'], 4: ['four', 'चार', 'चार', 'ଚାରି'], 5: ['five', 'पाँच', 'पाच', 'ପାଞ୍ଚ'], 6: ['six', 'छह', 'सहा', 'ଛଅ'], 7: ['seven', 'सात', 'सात', 'ସାତ'] };
const WRONG = ['Look again!', 'फिर से देखो!', 'पुन्हा बघा!', 'ପୁଣି ଦେଖ!'];
const GAME = {
  5: [{ cards: ['cat', 'shoes', 'chappals'], right: 0, ask: ['What is on the top?', 'सबसे ऊपर क्या है?', 'सगळ्यात वर काय आहे?', 'ସବୁଠୁ ଉପରେ କ’ଣ ଅଛି?'], yes: ['Yes! The cat is on the top!', 'हाँ! बिल्ली ऊपर है!', 'हो! मांजर वर आहे!', 'ହଁ! ବିରାଡ଼ି ଉପରେ ଅଛି!'] },
    { cards: ['chappals', 'cat', 'shoes'], right: 2, ask: ['What is at the bottom?', 'सबसे नीचे क्या है?', 'सगळ्यात खाली काय आहे?', 'ସବୁଠୁ ତଳେ କ’ଣ ଅଛି?'], yes: ['Yes! The shoes are at the bottom!', 'हाँ! जूते नीचे हैं!', 'हो! बूट खाली आहेत!', 'ହଁ! ଜୋତା ତଳେ ଅଛି!'] }],
  7: [{ cards: [4, 6, 3], right: 0, ask: ['What comes before five?', 'पाँच से पहले क्या आता है?', 'पाचच्या आधी काय येते?', 'ପାଞ୍ଚ ଆଗରୁ କ’ଣ ଆସେ?'], yes: ['Yes! Four comes before five!', 'हाँ! चार, पाँच से पहले आता है!', 'हो! चार पाचच्या आधी येतो!', 'ହଁ! ଚାରି ପାଞ୍ଚ ଆଗରୁ ଆସେ!'] }],
  8: [{ cards: [6, 4, 7], right: 0, ask: ['What comes after five?', 'पाँच के बाद क्या आता है?', 'पाचच्या नंतर काय येते?', 'ପାଞ୍ଚ ପରେ କ’ଣ ଆସେ?'], yes: ['Yes! Six comes after five!', 'हाँ! छह, पाँच के बाद आता है!', 'हो! सहा पाचच्या नंतर येतो!', 'ହଁ! ଛଅ ପାଞ୍ଚ ପରେ ଆସେ!'] }],
  9: [{ cards: [5, 7, 3], right: 0, ask: ['What is between four and six?', 'चार और छह के बीच में क्या है?', 'चार आणि सहाच्या मध्ये काय आहे?', 'ଚାରି ଓ ଛଅ ମଝିରେ କ’ଣ ଅଛି?'], yes: ['Yes! Five is in between!', 'हाँ! पाँच बीच में है!', 'हो! पाच मध्ये आहे!', 'ହଁ! ପାଞ୍ଚ ମଝିରେ ଅଛି!'] }],
};
/** When the voice has ended in each language (en, hi, mr, or), and how long there is to play: a round nobody plays answers itself. */
const SPOKEN = { 5: [6.16, 4.39, 4.72, 5.39], 7: [5.22, 5.82, 5.57, 5.44], 8: [5.23, 6.15, 6.58, 5.10], 9: [5.54, 5.60, 5.58, 6.67] }, PLAY = { 5: 22.3, 7: 12.6, 8: 12.6, 9: 12.6 };
const roundsOf = (n) => (GAME[n] ? { yours: Object.fromEntries(LANGS.map((l, q) => [l, Math.round((SPOKEN[n][q] + (n === 5 ? 1.2 : 0.7)) * 100) / 100])), rounds: GAME[n].map((g) => ({ cards: g.cards, right: g.right, ...Object.fromEntries(LANGS.map((l, q) => [l, { ask: g.ask[q], yes: g.yes[q], wrong: WRONG[q], names: g.cards.map((c) => NAMES[c][q]) }])) })) } : {});
const lengthOf = (i) => (GAME[i + 1] ? Math.max(LEAST[i], Math.ceil((Math.max(...Object.values(roundsOf(i + 1).yours)) + PLAY[i + 1]) * 10) / 10) : LEAST[i]);
const plan = { steps: ACTS.map((act, i) => ({ number: i + 1, act, length: lengthOf(i), ...roundsOf(i + 1), times: TIMES[`s${String(i + 1).padStart(2, '0')}`] })) };
for (const s of plan.steps) for (const lang of LANGS) if (!s.times?.[lang]) throw new Error(`step ${s.number}: no times for ${lang}`);

const stage = {
  id: STAGE,
  _comment: 'The verandah of a wooden house at a lake, just after rain, for "Top, middle, bottom; before, after, between". House, lake, sky and everybody in it are the play\'s own (app/src/builders/baramda.js and its helpers); the play also turns the direction and the colour of these lights and puts them back when it ends. WRITTEN BY tools/build/topmiddle.js: change the place there, not here.',
  sky: { hdri: 'beachsunset.jpg', intensity: 0.32, _comment: 'Only for a little shine in eyes, brass and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-6 5 5.6', color: '#ffd6a2', intensity: 2.75, _comment: 'Low and golden, from the lake at our left.' },
  light: { sky: '#c3d8ea', ground: '#7d5f45', intensity: 1.12 },
  fog: { color: '#c9d8e4', near: 200, far: 2000 },
  shadows: true, shadow: { extent: 4.4, mapSize: 2048, centre: '0 0.5 -1.4', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 }, props: [],
};
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'baramdaPlay', build: 'baramda', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); return { duration: Math.round(plan.steps[i].length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-lkg-top-middle-bottom'),
  notes: 'Top, middle and bottom on a shoe shelf, then before, after and between on three boats, on the verandah of a wooden house at a lake after rain. The cat leaps on to the TOP board and stays there; Chiku puts his chappals on the MIDDLE board and his shoes on the BOTTOM one; each word stands beside its board, as high as the board, and the board lights up. The boats 4, 5 and 6 lie from left to right and never change places: 4 comes BEFORE five (left), 6 AFTER it (right), 5 BETWEEN (the middle). The place is app/stages/baramda.json, the play app/src/builders/baramda.js. When each word is spoken stands in tools/build/topmiddle-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/topmiddle.js: change them there. Covers the sheet\'s LKG Maths "Top, middle and bottom" and "Before, after, between".',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.map((s) => s.duration).join(' ')}`);
