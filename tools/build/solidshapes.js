#!/usr/bin/env node
/**
 * 3D shapes as a small film on the morning of a birthday, and its place.
 *
 *   node tools/build/solidshapes.js     writes app/stages/thos.json and app/lessons/math-ukg-3d-shapes.json
 *
 * The place and the play are app/src/builders/thos.js and its helpers: a verandah with a long table, a girl of six whose birthday it is, her brother of four, a
 * puppy, and five heavy wooden blocks in one clear colour each.
 *
 *   1 3D SHAPES  both wave, the five light one after the other; she lifts the cube, he the ball          2 CUBE      dice; six faces light and are counted; it slides and tips
 *   3 CUBOID     gift box; two cubes together are as long as one cuboid; "Which shape?" a brick           4 SPHERE    ball; rolls down the plank and bounces; an orange
 *   5 CYLINDER   drum; top and foot leave two equal rounds in dough; it rolls, it stands; a tin            6 CONE      party hat; round foot, a point that pricks a bubble; an ice cream
 *   7 3D SHAPES  each lights at its name; the candle is blown out; a dice
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia come from raw/translations/. The clips exist: no spoken word may change, and no step
 * may become shorter than it was. When each word is spoken: tools/build/solids-times.json.
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-3d-shapes', STAGE = 'thos', LANGS = ['en', 'hi', 'mr', 'or'];

/** The act that plays it, the least a step lasts (seconds), the word that stands in the picture, what is said. */
const STEPS = [
  { act: 'hello', least: 10.0, word: ['3D SHAPES', 'ठोस आकार'], say: { en: 'Hello kids! Today we will learn 3D shapes. We can hold them in our hands.', hi: 'नमस्ते बच्चो! आज हम ठोस आकार सीखेंगे। इन्हें हम हाथ में पकड़ सकते हैं।' } },
  { act: 'cube', least: 10.0, word: ['CUBE', 'घन'], say: { en: 'This is a cube. A dice is a cube. It has six square faces.', hi: 'यह घन है। पासा एक घन है। इसके छह चौकोर मुख होते हैं।' } },
  { act: 'cuboid', least: 10.0, word: ['CUBOID', 'घनाभ'], say: { en: 'This is a cuboid. A gift box is a cuboid. It is like a long box.', hi: 'यह घनाभ है। उपहार का डिब्बा एक घनाभ है। यह लंबे डिब्बे जैसा होता है।' } },
  { act: 'sphere', least: 10.0, word: ['SPHERE', 'गोला'], say: { en: 'This is a sphere. A ball is a sphere. It is round all over, so it can roll and bounce.', hi: 'यह गोला है। गेंद एक गोला है। यह चारों ओर से गोल है, इसलिए लुढ़कती और उछलती है।' } },
  { act: 'cylinder', least: 11.0, word: ['CYLINDER', 'बेलन'], say: { en: 'This is a cylinder. A drum is a cylinder. It is round at the top and round at the bottom.', hi: 'यह बेलन है। ढोल एक बेलन है। यह ऊपर से गोल और नीचे से भी गोल है।' } },
  { act: 'cone', least: 10.5, word: ['CONE', 'शंकु'], say: { en: 'This is a cone. A party hat is a cone. It is round at the bottom and has a point at the top.', hi: 'यह शंकु है। पार्टी टोपी एक शंकु है। यह नीचे से गोल और ऊपर से नुकीली होती है।' } },
  { act: 'bye', least: 10.5, word: ['3D SHAPES', 'ठोस आकार'], say: { en: 'Cube, cuboid, sphere, cylinder and cone. These are 3D shapes!', hi: 'घन, घनाभ, गोला, बेलन और शंकु। ये हैं ठोस आकार!' } },
];

/** The questions, all of their words in one place (written, never spoken): the three cards of a step and which is right. */
const ASK = { en: 'Which shape?', hi: 'कौन-सा आकार?', mr: 'कोणता आकार?', or: 'କେଉଁ ଆକୃତି?' };
const GAME = {
  names: {
    en: { cube: 'CUBE', cuboid: 'CUBOID', sphere: 'SPHERE', cylinder: 'CYLINDER', cone: 'CONE' },
    hi: { cube: 'घन', cuboid: 'घनाभ', sphere: 'गोला', cylinder: 'बेलन', cone: 'शंकु' },
    mr: { cube: 'घन', cuboid: 'इष्टिकाचिती', sphere: 'गोल', cylinder: 'वृत्तचिती', cone: 'शंकू' },
    or: { cube: 'ଘନ', cuboid: 'ଆୟତଘନ', sphere: 'ଗୋଲକ', cylinder: 'ବେଲନ', cone: 'ଶଙ୍କୁ' },
  },
  steps: {
    cuboid: { cards: ['cuboid', 'sphere', 'cone'], right: 0 }, sphere: { cards: ['cube', 'cone', 'sphere'], right: 2 }, cylinder: { cards: ['sphere', 'cylinder', 'cuboid'], right: 1 },
    cone: { cards: ['cone', 'cube', 'cylinder'], right: 0 }, bye: { cards: ['cylinder', 'cube', 'sphere'], right: 1 },
  },
};
/** From the question to the end of a step: time to choose, then the answer comes by itself, and its joy. */
const ANSWERS = 7.0;

const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'solids-times.json'), 'utf8')), r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(ROOT, 'app', 'assets', 'audio', lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** So long a scene needs after its last mark when no question follows. */
const PLAY = { cube: 6.1 };
const lengthOf = (i) => { const t = TIMES[`s${two(i + 1)}`]; return r2(Math.max(STEPS[i].least, Math.max(...HEARD[i]) + 1.2, t.ask ? Math.max(...Object.values(t.ask)) + ANSWERS : 0, PLAY[STEPS[i].act] ? Math.max(...Object.values(t.cut)) + PLAY[STEPS[i].act] : 0)); };
const timesOf = (i) => Object.fromEntries(LANGS.map((lang) => [lang, Object.fromEntries(Object.entries(TIMES[`s${two(i + 1)}`]).map(([k, v]) => [k, v[lang]]))]));

const stage = {
  id: STAGE,
  _comment: 'The verandah of a small house on the morning of a birthday, with a garden in low sun, for "3D shapes". House, garden, air, children and shapes are all the play\'s own (app/src/builders/thos.js and its helpers). WRITTEN BY tools/build/solidshapes.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine on polished wood, in eyes and on wet noses: the sky that is seen is the play\'s.' },
  sun: { position: '4.4 3.1 3.6', color: '#ffc888', intensity: 2.85, _comment: 'Low and golden from the right and before: every block has a bright, a middle and a shaded side, and the shadows are long.' },
  light: { sky: '#c8cfe0', ground: '#9a6a3c', intensity: 0.86 },
  shadows: true,
  shadow: { extent: 3.6, mapSize: 2048, centre: '0 0.9 -2.2', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word }, i) => ({ number: i + 1, act, word, length: lengthOf(i), cut: Boolean(TIMES[`s${two(i + 1)}`].cut), at: timesOf(i), ...(GAME.steps[act] ? { game: { ...GAME.steps[act], ask: ASK } } : {}) })), game: { names: GAME.names } };
const play = { id: 'solidPlay', build: 'thos', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i) * 1000), { show: [play.id] }));

// The voice was recorded for these lines: nothing about them may change, and no step may be shorter than it ever was.
const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
if (old && old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
for (const [i, s] of steps.entries()) {
  const was = old?.steps[i];
  if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} does not say what its clip says`);
  if (s.duration < STEPS[i].least * 1000) throw new Error(`step ${i + 1} is shorter than it was`);
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('math-ukg-3d-shapes'),
  notes:
    'The five 3D shapes as a small film on the morning of a birthday (app/stages/thos.json, app/src/builders/thos.js): a girl of six, her brother and a puppy at a long table, and five heavy wooden blocks. ' +
    'Each block comes up and turns once, becomes its real thing in one soft change (dice, gift box, ball, drum, party hat), and then shows what it is: six faces light and are counted, two cubes together are one cuboid, the ball rolls and bounces, both ends of the cylinder leave the same round in dough, the point of the cone pricks a soap bubble. ' +
    'On the plank each goes as its form lets it. Small questions, in writing only, with three picture cards; the right one lights by itself after a while. At the end each shape lights at its name, and the candle is blown out. ' +
    'Everything lies on its spoken word in every language (tools/build/solids-times.json). Blocks, children and puppy answer when they are touched. ' +
    'Covers the sheet\'s UKG maths "3D shapes". Words, layout and times come from tools/build/solidshapes.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
