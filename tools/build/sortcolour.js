#!/usr/bin/env node
/**
 * Lay "Sort by colour" out: the great washing day in the court of an old house.
 *
 *   node tools/build/sortcolour.js     writes app/stages/dhulai.json and app/lessons/math-nur-sort-colour.json
 *
 * Three enamel tubs, red, blue and yellow, stand in a row with water and foam. The wind has thrown everything about: one thing a step comes, waits large and near while it is
 * named, and goes into the tub of its own colour, where it can be seen over the rim until the end; a green tub comes on a small cart for the green things.
 *
 * A thing goes to its tub at the word and waits above it, so that a child has at least six seconds after the name to choose; then it goes in by itself. In step 6 the dog
 * brings a slipper that belongs in no tub. After the last words comes a free round: a leaf, a lemon, a rose and a feather, one after another.
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was: both are checked below. When a word is said, in each
 * language, stands in tools/build/sortcolour-times.json; every act goes by that.
 *
 * What is seen: app/src/builders/dhulai.js and its helpers. Shapes and pictures: tools/build/dhulai-*.js.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-nur-sort-colour', STAGE = 'dhulai', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./sortcolour-times.json', import.meta.url), 'utf8'));

/** How long each step stays up in milliseconds (never shorter than it was), and what is said. */
const SAY = [
  [12000, { en: 'Hello kids! Today we will sort things by colour. Look at the tubs: red, blue and yellow.', hi: 'नमस्ते बच्चो! आज हम चीज़ों को रंग से छाँटेंगे। ये टब देखो: लाल, नीला और पीला।' }],
  [10500, { en: 'This is a red shirt. The red shirt goes in the red tub.', hi: 'यह लाल कमीज़ है। लाल कमीज़ लाल टब में जाती है।' }],
  [10500, { en: 'This is a blue bucket. The blue bucket goes in the blue tub.', hi: 'यह नीली बाल्टी है। नीली बाल्टी नीले टब में जाती है।' }],
  [10500, { en: 'This is a yellow towel. The yellow towel goes in the yellow tub.', hi: 'यह पीला तौलिया है। पीला तौलिया पीले टब में जाता है।' }],
  [10500, { en: 'This is a red ball. The red ball goes in the red tub.', hi: 'यह लाल गेंद है। लाल गेंद लाल टब में जाती है।' }],
  [13500, { en: 'This is a blue towel. The blue towel goes in the blue tub.', hi: 'यह नीला तौलिया है। नीला तौलिया नीले टब में जाता है।' }],
  [10500, { en: 'This is a yellow duck. The yellow duck goes in the yellow tub.', hi: 'यह पीली बत्तख है। पीली बत्तख पीले टब में जाती है।' }],
  [12500, { en: 'Here comes a green tub! This is a green shirt. The green shirt goes in the green tub.', hi: 'यह आया हरा टब! यह हरी कमीज़ है। हरी कमीज़ हरे टब में जाती है।' }],
  [10500, { en: 'This is a green mug. The green mug goes in the green tub.', hi: 'यह हरा मग है। हरा मग हरे टब में जाता है।' }],
  [50000, { en: 'All sorted! Red with red, blue with blue, yellow with yellow, green with green. Well done, kids!', hi: 'सब छँट गया! लाल के साथ लाल, नीले के साथ नीला, पीले के साथ पीला, हरे के साथ हरा। शाबाश बच्चो!' }],
];
/** What the steps lasted before; none may become shorter. */
const LEAST = [12000, 7500, 7500, 8500, 7500, 7500, 7500, 9500, 7500, 11500];
/** The question of the free round after the last step, written only. */
const ASK = { en: 'Where does/it go?', hi: 'यह कहाँ/जाएगा?', mr: 'हे कुठे/जाईल?', or: 'ଏହା କେଉଁଠି/ଯିବ?' };
/** The word that stands there (`/` begins a second line), its Hindi, and the colour it names. */
const WORDS = [['SORT BY/COLOUR', 'रंग से छाँटो', 'plain'], ['RED', 'लाल', 'red'], ['BLUE', 'नीला', 'blue'], ['YELLOW', 'पीला', 'yellow'], ['RED', 'लाल', 'red'], ['BLUE', 'नीला', 'blue'], ['YELLOW', 'पीला', 'yellow'], ['GREEN', 'हरा', 'green'], ['GREEN', 'हरा', 'green'], ['ALL/SORTED', 'सब छँट गया', 'plain']];
const plan = { ask: ASK, steps: SAY.map(([long], i) => ({ word: WORDS[i][0], hindi: WORDS[i][1], hue: WORDS[i][2], length: long / 1000, at: TIMES[`s${String(i + 1).padStart(2, '0')}`] })) };

const stage = {
  id: STAGE,
  _comment: 'The court of an old house on washing day. All that is seen is the lesson\'s own (app/src/builders/dhulai.js and its helpers), its sun too goes with the play. WRITTEN BY tools/build/sortcolour.js: change the place there, not here.',
  sky: { hdri: 'dhulai.jpg', intensity: 0.5, _comment: 'The same yard all round, for the soft light from it and for the shine of enamel, water and eyes.' },
  sun: { position: '-5 5 4', color: '#ffe6b8', intensity: 2.7, _comment: 'Low, from the left behind the child: morning. The play turns it with the yard.' },
  light: { sky: '#eaf0ff', ground: '#a89176', intensity: 0.95 },
  fog: { color: '#dcd9cc', near: 30, far: 120 },
  shadows: true,
  shadow: { extent: 2.9, mapSize: 2048, centre: '0 0.6 -1.8', contact: 0 },
  start: { position: '0 1.02 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8')); old.steps.forEach((s, i) => { s.duration = SAY[i][0]; });
const { steps, add } = stepsFor(LESSON, await loadTables(), old);
for (const i of SAY.keys()) for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`));
const play = { id: 'dhulai', build: 'dhulai', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const [length, say] of SAY) add(say, length, { show: [play.id] });
const lesson = {
  id: LESSON, template: 'identify', stage: STAGE, music: musicOf('math-nur-sort-colour'),
  notes: 'Washing day in the court of an old house (app/stages/dhulai.json, app/src/builders/dhulai.js). Chhotu, his grandmother and a small dog bring in what the wind has thrown about: a red shirt, a blue bucket, a yellow towel, a red ball, a blue towel, a yellow duck; then a green tub comes on a cart for a green shirt and a green mug. Each thing waits large and near while it is named; a touch on the tub of its colour sends it there, or it goes by itself at the word; it stays to be seen over the rim. The recorded Marathi clip of step 1 stops before it names the tubs, so in Marathi they are shown just after the voice. Words and times come from tools/build/sortcolour.js and tools/build/sortcolour-times.json: change them there.',
  objects: [play], steps,
};
for (const [i, s] of steps.entries()) { const before = old.steps[i]; if (JSON.stringify(before.script) !== JSON.stringify(s.script) || before.audio !== s.audio) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
