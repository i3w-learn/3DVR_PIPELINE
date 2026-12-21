#!/usr/bin/env node
/**
 * Lay "Things in my classroom" out in a real school room.
 *
 *   node tools/build/classthings.js   writes app/stages/gaonshala.json
 *                                     and app/lessons/eng-nur-classroom-things.json
 *
 * The room is a real model of a classroom (`realplayroom`: blue walls, wooden
 * posts, a plank floor, windows with curtains on the left, a blackboard on
 * the far wall), with real wooden desks and benches down its two sides, the
 * teacher's table under the map, toy shelves, a plant, and trees outside the
 * windows. Twelve things in it, one a step, each named in solid letters over
 * it with its Hindi on a yellow card, and each shown being used: the teacher
 * writes on the blackboard with chalk and wipes it with the duster; the boy
 * pats his desk, sits on his bench and takes a book out of his bag; the girl
 * opens her book, writes in it with her pencil and rubs it out with her
 * eraser, and throws a paper in the dustbin; the clock ticks; the fans spin.
 *
 * The child is walked to each thing (`stand`): to the board, to the boy's
 * desk, to the girl's, and back. A stick of chalk, a duster, a pencil and an
 * eraser are too small to see across a room, so a big one of each hangs in
 * the air beside its name on its own step.
 *
 * Everything that moves is app/src/builders/classthings.js; where everything
 * stands is `classPlanOf` in app/src/builders/classthings-plan.js.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (eng-nur-classroom-things-s04.mp3): adding or moving a step means
 * recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, CLASS_COLOURS, classPlanOf, fromPod } from '../../app/src/builders/classthings-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';
import { at, n3 } from '../lib/shelf.js';
import { wordSign } from '../lib/wordcards.js';

const LESSON = 'eng-nur-classroom-things';
const STAGE = 'gaonshala';
const plan = classPlanOf();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (model) => { if (!library[model]) throw new Error(`${model} is not in the library`); return model; };

/** Where the child stands on a step (see `stands` in the plan). */
const standOf = (act) => plan.stands[act];

/** A sign over a place (x, z), turned to face the child where they stand on that step. `base` is how high its lowest card is; `k` how big it is. */
const over = (act, x, z, base, k = 0.7) => {
  const [sx, sz] = standOf(act);
  return { x, z, base, k, widest: 2.0, turn: Math.round((Math.atan2(-(x - sx), -(z - sz)) * 180) / Math.PI) };
};
/** The names of the things at the far wall hang a little way off it, over the top of the board, where nothing is written. */
const FAR = { z: -4.3, base: 1.76, k: 0.55 };
/** The names of the things at a desk hang over the desk, clear of the heads. */
const NEAR = { base: 1.1, k: 0.55 };

const { clock, dustbin, fans, pods } = plan;
const boyDesk = pods.boy.at, girlDesk = pods.girl.at;
const STEPS = [
  {
    act: 'hello', spot: over('hello', 0, -3.4, 1.95, 0.85), word: 'CLASSROOM', hindi: 'कक्षा', length: 8000,
    say: { en: 'Hello kids! This is our classroom. Let\'s see the things in it!', hi: 'नमस्ते बच्चो! यह हमारी कक्षा है। चलो इसकी चीज़ें देखें!' },
  },
  {
    act: 'blackboard', spot: over('blackboard', 0, FAR.z, FAR.base, FAR.k), word: 'BLACKBOARD', hindi: 'श्यामपट्ट', length: 8000,
    say: { en: 'This is the blackboard. The teacher writes on it.', hi: 'यह श्यामपट्ट है। टीचर इस पर लिखती हैं।' },
  },
  {
    act: 'chalk', spot: over('chalk', 0, FAR.z, FAR.base, FAR.k), word: 'CHALK', hindi: 'चॉक', length: 9500,
    say: { en: 'This is chalk. The teacher writes A, B, C with the chalk.', hi: 'यह चॉक है। टीचर चॉक से A, B, C लिखती हैं।' },
  },
  {
    act: 'duster', spot: over('duster', 0, FAR.z, FAR.base, FAR.k), word: 'DUSTER', hindi: 'डस्टर', length: 9000,
    say: { en: 'This is a duster. It wipes the blackboard clean.', hi: 'यह डस्टर है। यह श्यामपट्ट को साफ़ करता है।' },
  },
  {
    act: 'desk', spot: over('desk', boyDesk[0], boyDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'DESK', hindi: 'डेस्क', length: 8000,
    say: { en: 'This is a desk. We keep our books on the desk.', hi: 'यह डेस्क है। हम अपनी किताबें डेस्क पर रखते हैं।' },
  },
  {
    act: 'bench', spot: over('bench', boyDesk[0], boyDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'BENCH', hindi: 'बेंच', length: 8000,
    say: { en: 'This is a bench. The boy sits on the bench.', hi: 'यह बेंच है। लड़का बेंच पर बैठता है।' },
  },
  {
    act: 'bag', spot: over('bag', boyDesk[0], boyDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'BAG', hindi: 'बस्ता', length: 9000,
    say: { en: 'This is a school bag. The boy takes out his book.', hi: 'यह बस्ता है। लड़का अपनी किताब निकालता है।' },
  },
  {
    act: 'book', spot: over('book', girlDesk[0], girlDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'BOOK', hindi: 'किताब', length: 8500,
    say: { en: 'This is a book. The girl opens her book.', hi: 'यह किताब है। लड़की अपनी किताब खोलती है।' },
  },
  {
    act: 'pencil', spot: over('pencil', girlDesk[0], girlDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'PENCIL', hindi: 'पेंसिल', length: 8500,
    say: { en: 'This is a pencil. She writes with her pencil.', hi: 'यह पेंसिल है। वह पेंसिल से लिखती है।' },
  },
  {
    act: 'eraser', spot: over('eraser', girlDesk[0], girlDesk[1] - 0.2, NEAR.base, NEAR.k), word: 'ERASER', hindi: 'रबड़', length: 8500,
    say: { en: 'This is an eraser. It rubs out the pencil marks.', hi: 'यह रबड़ है। यह पेंसिल के निशान मिटाता है।' },
  },
  {
    // In front of the slate's empty right-hand end, beside the clock: higher and nearer the clock it lay over the number chart.
    act: 'clock', spot: over('clock', clock.x - 1.62, -4.5, 1.5, 0.55), word: 'CLOCK', hindi: 'घड़ी', length: 8500,
    say: { en: 'This is a clock. Tick, tock! It tells us the time.', hi: 'यह घड़ी है। टिक, टिक! यह हमें समय बताती है।' },
  },
  {
    act: 'dustbin', spot: over('dustbin', dustbin.room.x - 0.5, dustbin.room.z, 0.66, 0.6), word: 'DUSTBIN', hindi: 'कूड़ेदान', length: 8500,
    say: { en: 'This is a dustbin. The girl throws paper in the dustbin.', hi: 'यह कूड़ेदान है। लड़की कागज़ कूड़ेदान में डालती है।' },
  },
  {
    act: 'fan', spot: over('fan', 0, fans.at[0][1], 1.72, 0.7), word: 'FAN', hindi: 'पंखा', length: 8000,
    say: { en: 'This is a fan. Whirr! The fan goes round and round.', hi: 'यह पंखा है। सर्र! पंखा गोल-गोल घूमता है।' },
  },
  {
    act: 'bye', spot: over('bye', 0, -3.4, 1.95, 0.85), word: 'CLASSROOM', hindi: 'कक्षा', length: 12500,
    say: {
      en: 'Blackboard, chalk, duster, desk, bench, bag, book, pencil, eraser, clock, dustbin and fan. Bye bye, kids!',
      hi: 'श्यामपट्ट, चॉक, डस्टर, डेस्क, बेंच, बस्ता, किताब, पेंसिल, रबड़, घड़ी, कूड़ेदान और पंखा। बाय-बाय, बच्चो!',
    },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in classthings-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const { room, table, desk } = plan;
const size = (id) => library[need(id)];
/** A model stood at a place, turned, and made `scale` times its size (one number, or three: across, up, front to back). */
const model = (id, x, y, z, turn = 0, scale = 1, more = {}) => {
  const [sx, sy, sz] = Array.isArray(scale) ? scale : [scale, scale, scale];
  return {
    model: need(id), position: at(x, y, z), rotation: `0 ${n3(turn)} 0`, contact: false,
    ...(sx !== 1 || sy !== 1 || sz !== 1 ? { scale: at(sx, sy, sz) } : {}),
    ...more,
  };
};
/** A model made exactly `wide` across, `high` up and `deep` front to back. */
const fitted = (id, x, z, turn, wide, high, deep, more = {}) => {
  const real = size(id);
  return model(id, x, room.floor, z, turn, [wide / real.width, high / real.height, deep / real.depth], more);
};
/** One kind of model stood in many places with one stroke: `spots` are [x, z, scale, turn, height]. */
const planted = (id, spots, more = {}) => ({
  build: 'planted', position: '0 0 0', contact: false, ...more,
  params: { model: need(id), spots: spots.map((spot) => spot.map(n3).join(' ')).join(', ') },
});

/** The desks and benches of the four pods: real low wooden tables, made the size of a desk and of a bench. */
const desks = Object.values(pods).flatMap((pod) => {
  const [dx, dz] = pod.at;
  const [bx, bz] = fromPod(pod, pod.pivot[0], pod.pivot[1] + desk.gap);
  return [
    fitted('realchowki', dx, dz, pod.yaw, desk.wide, desk.high, desk.deep),
    fitted('realchowki', bx, bz, pod.yaw, desk.wide, desk.bench, desk.benchDeep),
  ];
});
/** The bags of the two on the far desks, on the floor at the end of their benches. */
const bags = [pods.other0, pods.other1].map((pod, i) => {
  const [x, z] = fromPod(pod, pod.pivot[0] + (i ? 0.78 : -0.78), pod.pivot[1] + desk.gap + 0.05);
  return model('schoolbag', x, room.floor, z, pod.yaw + (i ? -100 : 80), 0.8);
});

/** The toy shelves by the right wall, and what stands on them. The heights are the shelves of `realtoyshelf` at this size. */
const SHELF = { x: 4.17, scale: 1.2, turn: -90, levels: [0.09, 0.48, 0.86, 1.27, 1.65] };
const shelfAt = [-4.25, -0.95];
const onShelf = (z, along, level, scale, turn = SHELF.turn) => [SHELF.x, z + along, scale, turn, SHELF.levels[level]];

const props = [
  // The room: a real classroom. It throws no shadow, so the sun reaches in over the window wall.
  model('realplayroom', room.model[0], room.model[1], room.model[2], 180, 1, { castShadow: false, _comment: 'The room: blue walls, dark wooden posts and rails, a plank floor, windows with green curtains on the child\'s left, the blackboard straight ahead with the door beside it, a map on the right wall, a book cupboard behind.' }),
  // Our slate over its blackboard, the charts, the clock, the fans, the bin, the bag, the books, the class and the teacher.
  { build: 'classthings', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },
  ...desks,
  // The teacher's table by the right wall, under the map, and her chair behind it.
  fitted('realwoodtable', table.x, table.z, table.yaw, table.wide, table.high, table.deep),
  model('realplasticchair', table.x + 0.62, room.floor, table.z, table.yaw, 1.05),
  ...bags,
  // Two toy shelves by the right wall, with a few toys on them.
  planted('realtoyshelf', shelfAt.map((z) => [SHELF.x, z, SHELF.scale, SHELF.turn, room.floor])),
  planted('realteddylight', [onShelf(shelfAt[0], -0.25, 3, 0.95), onShelf(shelfAt[1], 0.2, 2, 0.95)], { castShadow: false }),
  planted('realduckplush', [onShelf(shelfAt[0], 0.22, 2, 0.9), onShelf(shelfAt[1], -0.22, 3, 0.9)], { castShadow: false }),
  planted('realblueball', [onShelf(shelfAt[0], 0.25, 4, 1), onShelf(shelfAt[1], -0.2, 1, 1)], { castShadow: false }),
  planted('realstackrings', [onShelf(shelfAt[0], -0.2, 1, 1), onShelf(shelfAt[1], 0.2, 4, 1)], { castShadow: false }),
  planted('realtoycar', [onShelf(shelfAt[0], 0.2, 0, 1.1), onShelf(shelfAt[1], -0.15, 0, 1.1)], { castShadow: false }),
  // A plant in the corner by the door.
  model('realpottedplant', 2.95, room.floor, -4.8, 20, 0.85),
  // Behind the child: a carpet with a children's table and chairs, for reading.
  model('realrug', 0.3, room.floor + 0.012, 3.3, 90, [1.5, 1, 1.3], { castShadow: false }),
  model('realkidstable', 0.3, room.floor, 3.3, 20, 1.3, { castShadow: false }),
  // The school garden, seen through the windows.
  model('realmangotree', -9.5, 0, -4.5, 30, 1.05, { castShadow: false }),
  model('realmangotree', -11, 0, 2.5, 150, 1.0, { castShadow: false }),
];

const stage = {
  id: STAGE,
  _comment:
    'A school room: the place "Things in my classroom" is taught in. The room is a real model of a classroom (`realplayroom`): blue walls with dark wooden posts, a plank floor, windows with green curtains on the child\'s left, a blackboard on the far wall with the door beside it, a map on the right wall. ' +
    'In it: four real wooden desks with benches, down the two sides and turned in to the middle, so every face and every desk top is seen; the teacher\'s table and chair under the map; an alphabet chart, a number chart and a big clock on the far wall; two ceiling fans; toy shelves; a plant; a reading corner behind; mango trees outside the windows. ' +
    'Our slate over the blackboard, the class, the teacher and all they do are `classthings` (app/src/builders/classthings.js); `acts` is what happens, in step order. Where everything stands is `classPlanOf` in app/src/builders/classthings-plan.js. ' +
    'The room throws no shadow: the sun comes in from the window side, so every desk, bench, child and the teacher throws a dark one on the floor. ' +
    'WRITTEN BY tools/build/classthings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.34, turn: 5, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'grass_color.jpg', normal: 'grass_normal.jpg', rough: 'grass_rough.jpg', ao: 'grass_ao.jpg', repeat: 44, _comment: 'The school garden, seen through the windows.' },
  sun: {
    position: '-11.8 11.7 7', color: '#fff3e0', intensity: 2.2,
    _comment: 'From the window side, the child\'s left, and a little behind them: every desk, child and the teacher throws a clear dark shadow to the right and away, and the side of each the child sees is lit.',
  },
  light: { sky: '#e6edf2', ground: '#c79a80', intensity: 0.26, _comment: 'The soft light of a room: its pale walls and wooden floor throw light back.' },
  fog: { color: '#d6dfe4', near: 60, far: 200 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0.8 0 -1', contactLift: 0.02, _comment: 'The box is the room and no more, so a shadow is drawn sharp.' },
  start: { position: at(0, plan.eye, 0), facing: 0, _comment: 'The eyes of a child sitting in class: level with the other children, and near enough to a desk top to see what is on it.' },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const font = await loadFont();
const tables = await loadTables();

const BUDGET = {
  triangles: 330000,
  drawCalls: 150,
  distinctProps: 16,
  why:
    'A real room is many kinds of thing: the room itself (20,000 triangles), one kind of low wooden table used eight times as the four desks and four benches, the teacher\'s table and chair, two school bags, a toy shelf drawn twice with five kinds of toy on it, a plant, a carpet with a children\'s table, and two mango trees outside the windows. ' +
    'Everything in the sun is counted twice by the checker, for its shadow. ' +
    'The class and the teacher (about 6,000 triangles a child and 8,000 the teacher), the slate, the clock, the fans, the bin, the bag and the books are built, not placed.',
};

/** How long the walk to each step's place takes, to the next half second: the voice waits for it, so the step is that much longer. */
const walkOf = (act) => Math.ceil(plan.walks[act] * 2) * 500;

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
for (const each of STEPS) {
  const key = each.act[0].toUpperCase() + each.act.slice(1);
  const things = wordSign(font, key, each.spot, each.word, null, each.hindi, CLASS_COLOURS[each.act]);
  objects.push(...things);
  const [sx, sz] = standOf(each.act);
  step(each.say, each.length + walkOf(each.act), { show: things.map((thing) => thing.id), stand: at(sx, 0, sz) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Things in my classroom, in a real school room (app/stages/gaonshala.json). One thing a step, each named over it in solid letters with its Hindi, and each shown being used. The child is walked to each thing (`stand`); a step with a walk is longer by the time the walk takes. ' +
    'BLACKBOARD: the teacher runs her hand along it. CHALK: she writes A, B, C. DUSTER: she wipes it clean, row by row. DESK: the boy pats his desk. BENCH: he sits down on it. BAG: his bag opens and he takes his book out. ' +
    'BOOK: the girl opens her book and turns a page. PENCIL: she writes a b c. ERASER: she rubs it out. CLOCK: the teacher points at it; it ticks. DUSTBIN: the girl throws a paper in. FAN: the two fans start and spin. ' +
    'On the chalk, duster, pencil and eraser steps a big one hangs in the air beside the name, because the real one is too small to see across a room. ' +
    `What happens on each step is \`acts\` in app/stages/${STAGE}.json; it is app/src/builders/classthings.js. Words, layout and the place all come from tools/build/classthings.js: change them there.`,
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), lessonText(lesson));
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
