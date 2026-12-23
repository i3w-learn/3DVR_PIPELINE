#!/usr/bin/env node
/**
 * Lay out the feelings lesson: one girl, six feelings, each with its reason.
 *
 *   node tools/build/feelings.js    writes app/stages/manrang.json
 *                                   and app/lessons/eng-nur-feelings.json
 *
 * The lesson is a little play with one player (`manbhav`,
 * app/src/builders/manbhav.js) on one plain page. It was a real-looking bedroom
 * with a photo-real girl a third of the picture high, whose face could not
 * change, so a yellow button beside her had to do the feeling. Now her FACE is
 * the lesson: she is over half the picture high, and as the voice says it a
 * thing happens to her and then she feels it.
 *
 *   1 FEELINGS   she walks in and waves; six small faces of hers peep up
 *   2 HAPPY      a gift floats down into her hands; a huge smile, a hug, a jump
 *   3 SAD        the scoop falls off her cone; mouth down, one tear
 *   4 ANGRY      a ball knocks her tower down; brows down, red cheeks, arms crossed, a stamp
 *   5 SCARED     one small dark cloud, one soft zigzag; wide eyes, her teddy held tight
 *   6 SURPRISED  a bunny springs out of a box; round eyes, a big "o", then a laugh
 *   7 SLEEPY     night clothes, a moon and three stars; a yawn, a rubbed eye, z z z
 *   8            an open hand to the child; six face cards, each lights as it is named
 *
 * The page (app/stages/manrang.json) is one colour all round; `manbhav` tints it
 * for each feeling. The names stand on the left, in one place, at one letter
 * height; the girl a little left of the middle; the reason on the right.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`). Marathi and
 * Odia come from raw/translations/, as for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SPACING, letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'eng-nur-feelings';
const STAGE = 'manrang';

/** Each step in order: its line, its name with the Hindi, the colour of the name (a deep shade of that step's page) and how long it is. */
const STEPS = [
  {
    id: 'hello', word: 'FEELINGS', hindi: 'भावनाएँ', ink: '#e8622c', long: 7000,
    say: { en: 'Hello kids! Today we will learn about feelings.', hi: 'नमस्ते बच्चो! आज हम भावनाओं के बारे में सीखेंगे।' },
  },
  {
    id: 'happy', word: 'HAPPY', hindi: 'खुश', ink: '#c4560a', long: 8500,
    say: { en: 'She got a gift. She feels happy!', hi: 'उसे एक तोहफ़ा मिला। वह खुश है!' },
  },
  {
    id: 'sad', word: 'SAD', hindi: 'उदास', ink: '#1f5fb8', long: 8500,
    say: { en: 'Her ice cream fell down. She feels sad.', hi: 'उसकी आइसक्रीम गिर गई। वह उदास है।' },
  },
  {
    id: 'angry', word: 'ANGRY', hindi: 'गुस्सा', ink: '#c92a1c', long: 8500,
    say: { en: 'The ball knocked down her tower. She feels angry!', hi: 'गेंद ने उसका टावर गिरा दिया। उसे गुस्सा आया!' },
  },
  {
    id: 'scared', word: 'SCARED', hindi: 'डर', ink: '#552f9e', long: 8500,
    say: { en: 'Thunder and lightning! She feels scared.', hi: 'बादल गरजे, बिजली चमकी! वह डर गई।' },
  },
  {
    id: 'surprised', word: 'SURPRISED', hindi: 'हैरान', ink: '#077a5b', long: 8500,
    say: { en: 'A toy jumped out of the box! She feels surprised!', hi: 'डिब्बे से एक खिलौना उछला! वह हैरान है!' },
  },
  {
    id: 'sleepy', word: 'SLEEPY', hindi: 'नींद', ink: '#c3d2ff', long: 8500,
    say: { en: 'It is bedtime. She feels sleepy.', hi: 'सोने का समय हो गया। उसे नींद आ रही है।' },
  },
  {
    id: 'ask', long: 10000,
    say: {
      en: 'How do you feel today? Happy, sad, angry, scared, surprised or sleepy?',
      hi: 'आज तुम कैसा महसूस कर रहे हो? खुश, उदास, गुस्सा, डर, हैरान या नींद?',
    },
  },
];

/**
 * When the words each step goes by are said, in seconds from the start of the
 * step, read off the loudness of each clip. The last of a row is the feeling's
 * own word (step 8: the six names).
 *   1 feelings · 2 gift, happy · 3 fell, sad · 4 the ball, knocked, angry
 *   5 thunder, lightning, scared · 6 jumped, surprised · 7 bedtime, sleepy
 */
const CUES = {
  en: [[2.95], [0.95, 2.5], [1.45, 2.9], [0.3, 0.95, 2.8], [0.3, 0.95, 2.35], [0.8, 2.75], [0.7, 2.45], [1.8, 2.25, 2.75, 3.1, 3.85, 4.6]],
  hi: [[2.6], [0.65, 1.7], [1.5, 2.55], [0.3, 1.45, 2.9], [0.3, 1.4, 2.85], [1.2, 2.4], [0.5, 2.4], [2.75, 3.75, 4.4, 5.15, 5.65, 6.4]],
  mr: [[2.6], [0.75, 2.35], [1.3, 2.55], [0.3, 1.6, 3.0], [0.3, 2.0, 2.85], [1.35, 3.75], [0.6, 2.55], [2.35, 3.35, 4.75, 5.85, 6.95, 7.5]],
  or: [[2.75], [0.85, 2.85], [1.4, 2.9], [0.3, 1.4, 3.0], [0.3, 1.9, 3.5], [1.55, 3.55], [0.6, 2.7], [2.7, 3.25, 4.05, 4.4, 5.2, 6.2]],
};

/* ------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'One plain page, for the feelings lesson: a single soft colour all round, overhead and underfoot, and nothing in it. The lesson stands a low round stand and one girl on it, and tints the page for each feeling ' +
    '(app/src/builders/manbhav.js). Drawn by app/src/builders/studio.js. WRITTEN BY tools/build/feelings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.36, _comment: 'Low: a little fill and a little shine on the solid letters.' },
  sun: { position: '-2.6 5.5 5', color: '#fff2e0', intensity: 1.2, _comment: 'From in front, above and a little to the left: her face is in the light, and her shadow falls behind her on the stand.' },
  light: { sky: '#ffffff', ground: '#f0d8c4', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 0.8 -2.4', contact: 0, _comment: 'Only the stand.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#ffe9cf', shade: '#7a4a00', strength: 0, floor: 0.1 } },
  ],
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

/** The names: on the left of the picture, beside her head, over nothing. One letter height: the longest is as wide as `widest`. */
const NAME = { x: -1.92, z: -2.6, foot: 2.19, card: 0.3, gap: 0.07, widest: 1.72 };
const LETTERS = Math.min(...STEPS.filter((s) => s.word).map((s) => letterHeight(font, s.word, 0.3, NAME.widest)));

const named = ({ id, word, hindi, ink }) => [
  {
    id: `word${cap(id)}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: word, height: LETTERS, depth: 0.03, drop: 0, color: ink, float: false, shadow: false, spacing: SPACING },
    position: at(NAME.x, NAME.foot, NAME.z),
  },
  {
    id: `hindi${cap(id)}`, build: 'glyph', contact: false, castShadow: false,
    // A space at each end: the card is as wide as its letters are many, and a wide word ran to its edge.
    params: { char: ` ${hindi} `, height: NAME.card, card: '#fffaf0' },
    position: at(NAME.x, NAME.foot - NAME.gap - NAME.card, NAME.z),
  },
];

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);

const names = STEPS.map((s) => (s.word ? named(s) : []));
const shown = names.map((own) => (own.length ? own : names[0]).map((o) => o.id));
const play = { id: 'feelingsPlay', build: 'manbhav', contact: false, params: {}, position: '0 0 0' };
STEPS.forEach((s, i) => step(s.say, s.long, { show: [play.id, ...shown[i]] }));
play.params = { cues: JSON.stringify(CUES), lengths: JSON.stringify(steps.map((s) => s.duration / 1000)), words: JSON.stringify(shown) };
const objects = [play, ...names.flat()];

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Feelings, as a little play with one girl on one plain page (app/stages/manrang.json, app/src/builders/manbhav.js), one feeling a step: something happens to her as the voice says it, and then her big round face, drawn to act, feels it. The page takes a soft tint for each. ' +
    '"Hello kids!": she walks in and waves, and six small faces of hers peep up. Happy: a gift floats into her hands, she hugs it and jumps. Sad: the scoop falls off her ice cream cone, her mouth turns down, one tear. ' +
    'Angry: a ball knocks down her tower, brows down, red cheeks, arms crossed, a stamp. Scared: one small cloud and one soft zigzag, she hugs her teddy, and the cloud goes away. ' +
    'Surprised: a bunny springs out of a box, eyes and mouth round, then she laughs. Sleepy: night clothes, a moon and three stars, a yawn, a rubbed eye, z z z. ' +
    'Last, "How do you feel today?": an open hand to the child, and six face cards that light as they are named while her own face shows each. ' +
    'Each act and each name comes at the second its word is said, in each of the four languages (`cues`). ' +
    'Words, layout and times come from tools/build/feelings.js: change them there.',
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); letters ${LETTERS} m; ${path.relative(ROOT, stageFile(STAGE))}`);
