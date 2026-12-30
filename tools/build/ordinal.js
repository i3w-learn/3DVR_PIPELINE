#!/usr/bin/env node
/**
 * "First to fifth: the race" as a toy play on one plain page.
 *
 *   node tools/build/ordinal.js     writes app/stages/melapage.json
 *                                   and app/lessons/math-lkg-ordinal-numbers.json
 *
 * ## The one rule
 *
 * The race is always seen from the SIDE, and runs from the child's left to
 * their right: at every moment it is plain who is ahead. (Seen from the front,
 * as it once was, nobody can tell, and that is the one thing this lesson has
 * to show. The version after that ran far away across a realistic fair ground,
 * and nothing in it was bigger than a thumb.)
 *
 * ## What is seen
 *
 *   1  "Hello kids!"  the five stand in a row before a tiny fair (a striped
 *      tent, a big wheel, flags); at "five animals" each hops; then they trot
 *      to the start line                                                RACE
 *   2  "Ready, steady, go!"  they crouch, and gallop; the ground goes by under
 *      them and the gaps between them open; at the end the finish comes in
 *      from the right                                                     GO
 *   3–7  each one crosses the finish line at the word that says it "comes
 *      first" (second …), comes round to the front, big, and hops as it "is
 *      first"; then its own block rises from the ground, and it
 *      jumps up. No block is there before, so that nobody is ever seen at a
 *      number that is not its own                           FIRST … FIFTH
 *      (at 7 LAST comes beside FIFTH, at the word)
 *   8  the horse lights and hops at "first", the duck at "last"  FIRST  LAST
 *   9  the five in their order, each at its word; then all cheer
 *
 * The horse, the camel, the donkey, the goat and the duck, and all they do, are
 * in app/src/builders/melarace.js and melarace-animals.js. The duck is last,
 * and as glad as the rest.
 *
 * ## The voice
 *
 * The nine lines are as they were recorded, word for word, and no step is
 * shorter. The four voices say a line at different moments, so `TIMES` holds
 * the second of each word that is acted, for each language, read off the clips.
 * If a clip is ever recorded again, read them again and change them here.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { letterHeight, loadFont, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-lkg-ordinal-numbers';
const STAGE = 'melapage';
const round = (v) => Math.round(v * 1000) / 1000;

/* -------------------------------------------------------- lines and times -- */

const STEPS = [
  { long: 9000, say: { en: 'Hello kids! It is race day at the village fair. Five animals will run a race.', hi: 'नमस्ते बच्चो! आज गाँव के मेले में दौड़ है। पाँच जानवर दौड़ लगाएँगे।' } },
  { long: 13000, say: { en: 'Ready, steady, go! Who will come first?', hi: 'एक, दो, तीन... दौड़ो! कौन पहले आएगा?' } },
  { long: 8500, say: { en: 'The horse comes first. The horse is first!', hi: 'घोड़ा सबसे पहले आया। घोड़ा पहला है!' } },
  { long: 8500, say: { en: 'The camel comes second. The camel is second.', hi: 'ऊँट दूसरे नंबर पर आया। ऊँट दूसरा है।' } },
  { long: 8500, say: { en: 'The donkey comes third. The donkey is third.', hi: 'गधा तीसरे नंबर पर आया। गधा तीसरा है।' } },
  { long: 8500, say: { en: 'The goat comes fourth. The goat is fourth.', hi: 'बकरी चौथे नंबर पर आई। बकरी चौथी है।' } },
  { long: 8500, say: { en: 'The duck comes fifth. The duck is last.', hi: 'बत्तख पाँचवें नंबर पर आई। बत्तख सबसे आख़िरी है।' } },
  { long: 9000, say: { en: 'The horse is first. The duck is last. First and last!', hi: 'घोड़ा पहला है। बत्तख आख़िरी है। पहला और आख़िरी!' } },
  { long: 9500, say: { en: 'First, second, third, fourth, fifth. Well done, kids!', hi: 'पहला, दूसरा, तीसरा, चौथा, पाँचवाँ। शाबाश बच्चो!' } },
];

/**
 * The second of each acted word in each voice's clip, a step at a time.
 *   1  race: "race day"; five: "five animals"; run: "will run"
 *   2  ready, steady, go
 *   3–7  cross: the "first" of "comes first"; name: the "first" of "is first"
 *   8  first, last, and the two again
 *   9  each of the five; well: "well done"
 */
const crossing = (list) => list.map(([cross, name]) => ({ cross, name }));
const TIMES = {
  en: [
    { race: 1.75, five: 3.45, run: 4.4 }, { ready: 0.45, steady: 0.95, go: 1.45 },
    ...crossing([[1.4, 2.8], [1.25, 2.7], [1.4, 3.05], [1.28, 2.6], [1.35, 2.72]]),
    { first: 1.12, last: 2.32, first2: 3.32, last2: 3.86 }, { each: [0.45, 0.95, 1.5, 1.93, 2.45], well: 3.12 },
  ],
  hi: [
    { race: 3.0, five: 4.2, run: 5.3 }, { ready: 0.3, steady: 0.74, go: 1.58 },
    ...crossing([[1.2, 2.82], [0.8, 2.94], [1.0, 3.3], [1.05, 3.0], [1.0, 3.4]]),
    { first: 0.68, last: 2.2, first2: 3.24, last2: 3.9 }, { each: [0.3, 1.5, 2.17, 2.8, 3.68], well: 4.6 },
  ],
  mr: [
    { race: 2.9, five: 4.3, run: 5.4 }, { ready: 0.22, steady: 1.22, go: 2.45 },
    ...crossing([[1.28, 2.82], [0.85, 3.05], [1.1, 3.4], [0.95, 3.75], [0.9, 3.5]]),
    { first: 1.17, last: 3.28, first2: 4.45, last2: 5.45 }, { each: [0.22, 1.22, 2.1, 2.88, 3.65], well: 4.95 },
  ],
  or: [
    { race: 3.2, five: 4.05, run: 5.4 }, { ready: 0.32, steady: 1.08, go: 2.12 },
    ...crossing([[1.32, 3.48], [0.8, 2.87], [0.98, 3.36], [1.15, 3.88], [1.02, 3.8]]),
    { first: 0.99, last: 2.12, first2: 2.84, last2: 3.6 }, { each: [0.35, 1.18, 2.22, 3.0, 4.05], well: 4.95 },
  ],
};

/* ------------------------------------------------------------- the words -- */

const font = await loadFont();
const tables = await loadTables();
const SPACE = 0.07;

/** Each place's own colour: its block, and its written word. */
const INKS = ['#e0322d', '#1766cf', '#238a3a', '#7d3cb5', '#e2590a'];
const PLACES = [['FIRST', 'पहला'], ['SECOND', 'दूसरा'], ['THIRD', 'तीसरा'], ['FOURTH', 'चौथा'], ['FIFTH', 'पाँचवाँ']];

/** Where a word stands (one far to the side is thin, or its edge is seen as a second word): high in the middle, its Hindi under it. In step 9 five smaller ones stand in a row, each over its own block. */
const HIGH = { y: 3.1, z: -2.9, tall: 0.34, deep: 0.05, card: 0.5, under: 0.37 };
const ROW = { y: 3.24, z: -2.9, tall: 0.205, deep: 0.014, card: 0.57, under: 0.285 };
const SIDES = { ...HIGH, y: 3.17, tall: 0.31, under: 0.3 };

const objects = [], words = [];
function word(step, key, id, text, hindi, ink, { x = 0, place = HIGH, again } = {}) {
  const ids = [`word${id}`, `hindi${id}`];
  objects.push({
    id: ids[0], build: 'letter3d', contact: false, castShadow: false,
    params: { char: text, height: Math.min(place.tall, letterHeight(font, text, place.tall, 9)), depth: x ? Math.min(0.018, place.deep) : place.deep, drop: 0, color: ink, float: false, shadow: false, halo: 0, spacing: SPACE, curves: place === ROW ? 4 : 6, bevels: place === ROW ? 1 : 2 },
    position: at(round(x), place.y, place.z),
  }, {
    id: ids[1], build: 'melahindi', contact: false, castShadow: false,
    params: { char: hindi, height: place.card, ink },
    position: at(round(x), round(place.y - place.under), place.z),
  });
  words.push({ ids, step, key, ...(again ? { again } : {}) });
}
word(1, 'race', 'Race', 'RACE', 'दौड़', INKS[0]);
word(2, 'go', 'Go', 'GO', 'दौड़ो', INKS[2]);
PLACES.forEach(([en, hi], i) => word(i + 3, 'cross', en[0] + en.slice(1).toLowerCase(), en, hi, INKS[i], i < 4 ? { again: 'name' } : {}));
word(7, 'name', 'Last', 'LAST', 'आख़िरी', INKS[4], { x: 2.3, place: SIDES });
/** The middles of the five blocks as they stand in steps 8 and 9, brought to where the words hang. */
const OVER = [-2, -1, 0, 1, 2].map((k) => (k * 1.19 * 2.9) / 2.73);
word(8, 'first', 'BestFirst', 'FIRST', 'पहला', INKS[0], { x: OVER[0], place: SIDES, again: 'first2' });
word(8, 'last', 'BestLast', 'LAST', 'आख़िरी', INKS[4], { x: OVER[4], place: SIDES, again: 'last2' });
PLACES.forEach(([en, hi], i) => word(9, `each${i}`, `All${i + 1}`, en, hi, INKS[i], { x: OVER[i], place: ROW }));

/**
 * The animals' own voices, at the second of their step they were always heard.
 * Each belongs to its step's word, so that the player finds the sound there.
 */
const CALLS = { 3: ['wordFirst', 'horse.mp3', 4], 5: ['wordThird', 'donkey.mp3', 4], 6: ['wordFourth', 'goat.mp3', 4], 7: ['wordFifth', 'duck.mp3', 5.2] };
for (const [id, sound] of Object.values(CALLS)) objects.find((o) => o.id === id).sound = sound;

/* ------------------------------------------------------------- the lesson -- */

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const { steps, add } = stepsFor(LESSON, tables, old);
STEPS.forEach((one, i) => add(one.say, one.long, { show: ['race', ...words.filter((w) => w.step === i + 1).flatMap((w) => w.ids)] }));

const play = {
  id: 'race', build: 'racefair', contact: false, position: '0 0 0',
  params: {
    lengths: JSON.stringify(steps.map((s) => s.duration / 1000)),
    times: JSON.stringify(TIMES),
    words: JSON.stringify(words),
    inks: JSON.stringify(INKS),
    calls: JSON.stringify(Object.fromEntries(Object.entries(CALLS).map(([step, [id, , second]]) => [step, { id, at: second }]))),
  },
};

const stage = {
  id: STAGE,
  _comment:
    'The page of "First to fifth": one calm sky blue all round, a pale round of light, and close to the child one long low stand of grass with a straight earth race track along it, seen from the side. Nothing else: the racers, the little fair, the finish and the blocks are the lesson\'s. ' +
    'Drawn by app/src/builders/studio.js and melarace.js (`racefairground`). WRITTEN BY tools/build/ordinal.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42 },
  sun: { position: '-2.6 7 5', color: '#fff4e2', intensity: 1.2, _comment: 'High and in front, a little to the left: every face is in the light, and a soft shadow lies under each foot.' },
  light: { sky: '#ffffff', ground: '#e6e2c8', intensity: 0.6 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0.6 -2.6', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#a9d9f1', shade: '#4a7a94', strength: 0.2, floor: 0.1 } },
    { build: 'racefairground', position: '0 0 0', contact: false, castShadow: false, params: { light: '#cfeaf7' } },
  ],
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'First, second, third, fourth, fifth, and first and last, as a toy race on one plain page, always seen from the side and run from left to right (app/src/builders/melarace.js). Five soft toy animals of one make: a horse, a camel, a donkey, a goat and a duck. ' +
    'They stand in a row before a tiny fair and each hops at "five animals"; they crouch side by side on one straight start line, nobody ahead, and swing round into the straight and gallop at "go", the ground goes by and the gaps between them open; the finish comes in from the right. Then one step each: the next one crosses the finish line at the very word that says so, comes round to the front, hops as it is named again, and jumps up onto its own block, which rises only then (so that nobody is ever seen at a number that is not its own), 1st to 5th from left to right, while FIRST … FIFTH stands in one fixed place with its Hindi under it, in the colour of the block; and LAST comes beside FIFTH as the duck "is last". ' +
    'Then the horse lights at "first" and the duck at "last"; and the five light in order, each under its own word, and all cheer. The duck is last and as glad as the rest. ' +
    'It is one play, not nine: each step begins exactly where the last one ended. The acts go by the second of each spoken word in each of the four languages (`TIMES` in tools/build/ordinal.js). The sentences are the old ones, so the clips are too. Page, words and times come from `node tools/build/ordinal.js`: change them there.',
  objects: [play, ...objects],
  steps,
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${lesson.objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
