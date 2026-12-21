#!/usr/bin/env node
/**
 * Lay "Things in my classroom" out in a village school room.
 *
 *   node tools/build/classthings.js   writes app/stages/gaonshala.json
 *                                     and app/lessons/eng-nur-classroom-things.json
 *
 * A bright village school room (गाँव की पाठशाला): lime-washed walls with a
 * blue band below, a red floor, a tin roof on steel trusses, barred windows.
 * Twelve things in it, one a step, each named in solid letters over it with
 * its Hindi on a yellow card, and each shown being used: the teacher writes
 * on the blackboard with chalk and wipes it with the duster; the boy pats his
 * desk, sits on his bench and takes a book out of his bag; the girl opens her
 * book, writes in it with her pencil and rubs it out with her eraser, and
 * throws a paper in the dustbin; the clock ticks; the fans spin.
 *
 * Everything in the room and everything that moves is
 * app/src/builders/classthings.js; where everything stands is `classPlanOf`
 * in app/src/builders/classthings-plan.js.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-classroom-things-s04.mp3): adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, CLASS_COLOURS, classPlanOf } from '../../app/src/builders/classthings-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-nur-classroom-things';
const STAGE = 'gaonshala';
const plan = classPlanOf();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/**
 * Where the child stands, for every step: a little way into the room from its
 * back wall, just behind the near benches. From the very back the things on
 * the desks and at the board were too small to see. It is the same place on
 * every step, so nobody is walked anywhere.
 */
const SEAT = { x: 0, z: -0.8 };

/** A sign over a thing at (x, z), turned to face the child. `base` is how high its lowest card is; `k` how big it is. */
const over = (x, z, base, k = 0.7) => ({ x, z, base, k, widest: 2.0, turn: Math.round((Math.atan2(-(x - SEAT.x), -(z - SEAT.z)) * 180) / Math.PI) });
/** The names of the things at the far wall hang half way down the room, big enough to read, their feet just over the top of the board as the child sees it. */
const FAR = { z: -3.4, base: 1.36, k: 0.7 };
/** The names of the things on the near desks hang low over them: the child is close, and a high sign would be over their head. */
const NEAR = { base: 1.0, k: 0.55 };

const { board, clock, dustbin, girl, boy, bag, fans } = plan;
/** The names of the things on the girl's desk hang this far to the left of it: straight over the desk they hung across the wall clock and the number chart. */
const BOOK_LEFT = 0.62;
const nearDesk = plan.rows[0].desk;
const STEPS = [
  {
    act: 'hello', spot: over(0, FAR.z, FAR.base, 0.8), word: 'CLASSROOM', hindi: 'कक्षा', length: 8000,
    say: { en: 'Hello kids! This is our classroom. Let\'s see the things in it!', hi: 'नमस्ते बच्चो! यह हमारी कक्षा है। चलो इसकी चीज़ें देखें!' },
  },
  {
    act: 'blackboard', spot: over(0, FAR.z, FAR.base, FAR.k), word: 'BLACKBOARD', hindi: 'श्यामपट्ट', length: 8000,
    say: { en: 'This is the blackboard. The teacher writes on it.', hi: 'यह श्यामपट्ट है। टीचर इस पर लिखती हैं।' },
  },
  {
    act: 'chalk', spot: over(-0.2, FAR.z, FAR.base, FAR.k), word: 'CHALK', hindi: 'चॉक', length: 9500,
    say: { en: 'This is chalk. The teacher writes A, B, C with the chalk.', hi: 'यह चॉक है। टीचर चॉक से A, B, C लिखती हैं।' },
  },
  {
    act: 'duster', spot: over(0.2, FAR.z, FAR.base, FAR.k), word: 'DUSTER', hindi: 'डस्टर', length: 9000,
    say: { en: 'This is a duster. It wipes the blackboard clean.', hi: 'यह डस्टर है। यह श्यामपट्ट को साफ़ करता है।' },
  },
  {
    act: 'desk', spot: over(plan.columns[0], nearDesk - 0.1, NEAR.base, NEAR.k), word: 'DESK', hindi: 'डेस्क', length: 8000,
    say: { en: 'This is a desk. We keep our books on the desk.', hi: 'यह डेस्क है। हम अपनी किताबें डेस्क पर रखते हैं।' },
  },
  {
    act: 'bench', spot: over(boy.x - 0.1, boy.z - 0.25, NEAR.base + 0.1, NEAR.k), word: 'BENCH', hindi: 'बेंच', length: 8000,
    say: { en: 'This is a bench. The boy sits on the bench.', hi: 'यह बेंच है। लड़का बेंच पर बैठता है।' },
  },
  {
    act: 'bag', spot: over(bag.x, bag.z - 0.1, NEAR.base, NEAR.k), word: 'BAG', hindi: 'बस्ता', length: 9000,
    say: { en: 'This is a school bag. The boy takes out his book.', hi: 'यह बस्ता है। लड़का अपनी किताब निकालता है।' },
  },
  {
    act: 'book', spot: over(plan.book.x - BOOK_LEFT, nearDesk - 0.15, NEAR.base, NEAR.k), word: 'BOOK', hindi: 'किताब', length: 8500,
    say: { en: 'This is a book. The girl opens her book.', hi: 'यह किताब है। लड़की अपनी किताब खोलती है।' },
  },
  {
    act: 'pencil', spot: over(plan.book.x - BOOK_LEFT, nearDesk - 0.15, NEAR.base, NEAR.k), word: 'PENCIL', hindi: 'पेंसिल', length: 8500,
    say: { en: 'This is a pencil. She writes with her pencil.', hi: 'यह पेंसिल है। वह पेंसिल से लिखती है।' },
  },
  {
    act: 'eraser', spot: over(plan.book.x - BOOK_LEFT, nearDesk - 0.15, NEAR.base, NEAR.k), word: 'ERASER', hindi: 'रबड़', length: 8500,
    say: { en: 'This is an eraser. It rubs out the pencil marks.', hi: 'यह रबड़ है। यह पेंसिल के निशान मिटाता है।' },
  },
  {
    act: 'clock', spot: over(clock.x * 0.6, FAR.z, 1.6, 0.7), word: 'CLOCK', hindi: 'घड़ी', length: 8500,
    say: { en: 'This is a clock. Tick, tock! It tells us the time.', hi: 'यह घड़ी है। टिक, टिक! यह हमें समय बताती है।' },
  },
  {
    act: 'dustbin', spot: over(dustbin.x, dustbin.z - 0.25, 0.3, 0.45), word: 'DUSTBIN', hindi: 'कूड़ेदान', length: 8500,
    say: { en: 'This is a dustbin. The girl throws paper in the dustbin.', hi: 'यह कूड़ेदान है। लड़की कागज़ कूड़ेदान में डालती है।' },
  },
  {
    act: 'fan', spot: over(0, fans.at[0][1], 1.35, 0.7), word: 'FAN', hindi: 'पंखा', length: 8000,
    say: { en: 'This is a fan. Whirr! The fan goes round and round.', hi: 'यह पंखा है। सर्र! पंखा गोल-गोल घूमता है।' },
  },
  {
    act: 'bye', spot: over(0, FAR.z, FAR.base, 0.8), word: 'CLASSROOM', hindi: 'कक्षा', length: 12500,
    say: {
      en: 'Blackboard, chalk, duster, desk, bench, bag, book, pencil, eraser, clock, dustbin and fan. Bye bye, kids!',
      hi: 'श्यामपट्ट, चॉक, डस्टर, डेस्क, बेंच, बस्ता, किताब, पेंसिल, रबड़, घड़ी, कूड़ेदान और पंखा। बाय-बाय, बच्चो!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in classthings-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const { room, table, rows, columns } = plan;
const model = (id, x, y, z, turn = 0, scale = 1, more = {}) => ({
  model: need(id), position: at(x, y, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
  ...more,
});

const props = [
  // The room, the desks, the board, the clock, the fans, the bin, and the class.
  { build: 'classthings', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
  // The teacher's chair behind her table.
  { build: 'chair', position: at(table.x, 0.02, table.z - 0.5), rotation: '0 0 0', contact: false },
  // A water pot on its stand in the far left corner; a plant in the far right one.
  { build: 'waterpot', position: at(room.left + 0.45, 0.02, room.back + 0.45), rotation: '0 45 0', contact: false },
  model('realpottedplant', room.right - 0.5, 0.02, room.back + 0.5, 20, 0.75),
  // The bags of the two on the far row, on the floor by their benches.
  model('schoolbag', columns[0] - 0.75, 0.02, rows[1].bench + 0.05, 80, 0.7),
  model('schoolbag', columns[1] + 0.75, 0.02, rows[1].bench + 0.05, -100, 0.7),
];

const stage = {
  id: STAGE,
  _comment:
    'A bright village school room (गाँव की पाठशाला): the place "Things in my classroom" is taught in. ' +
    'Lime-washed walls with a blue band below, a polished red floor, a tin roof on steel trusses, barred windows with blue shutters on the left, a door on the right. The blackboard across the far wall with an alphabet chart on its left and the clock and a number chart on its right; the teacher\'s table at the front on the left; two rows of desks and benches; a water pot and a plant in the corners. ' +
    'The room, the class, the teacher and all they do are `classthings` (app/src/builders/classthings.js); `acts` is what happens, in step order. Where everything stands is `classPlanOf` in app/src/builders/classthings-plan.js. ' +
    'The walls and the roof throw no shadow: the sun comes in from behind the child, so every desk, bench, child and the teacher throws a dark one on the red floor. ' +
    'WRITTEN BY tools/build/classthings.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.36, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 40 },
  sun: {
    position: '4 9 8', color: '#fff2de', intensity: 2.2,
    _comment: 'High, behind the child and to their right: every desk, child and the teacher throws a clear dark shadow forward and to the left on the red floor.',
  },
  light: { sky: '#f3efe2', ground: '#b9876a', intensity: 0.42 },
  fog: { color: '#e6e2d6', near: 40, far: 160 },
  shadows: true,
  shadow: { extent: 6.5, mapSize: 2048, centre: '0 0 -2.8', contactLift: 0.02 },
  start: { position: '0 1.1 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

const BUDGET = {
  distinctProps: 2,
  why:
    'Almost everything here is built, not placed: the room, the desks and benches, the board, the clock, the fans, the bin, the bag, the books, and the five people (about 6,000 triangles a child and 8,000 the teacher). ' +
    'The only models are a small plant and two school bags on the floor (4,000 triangles each).',
};

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = wordSign(font, key, each.spot, each.word, null, each.hindi, CLASS_COLOURS[each.act]);
  objects.push(...things);
  step(each.say, each.length, { show: things.map((thing) => thing.id), stand: at(SEAT.x, 0, SEAT.z) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things in my classroom, in a village school room (app/stages/gaonshala.json). One thing a step, each named over it in solid letters with its Hindi, and each shown being used. ' +
    'BLACKBOARD: the teacher runs her hand along it. CHALK: she writes A, B, C. DUSTER: she wipes it clean, row by row. DESK: the boy pats his desk. BENCH: he sits down on it. BAG: his bag opens and he takes his book out. ' +
    'BOOK: the girl opens her book and turns a page. PENCIL: she writes a b c. ERASER: she rubs it out. CLOCK: the teacher points at it; it ticks. DUSTBIN: the girl throws a paper in. FAN: the two fans start and spin. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json; it is app/src/builders/classthings.js. Words, layout and the place all come from tools/build/classthings.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
