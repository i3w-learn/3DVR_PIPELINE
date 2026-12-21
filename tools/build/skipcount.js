#!/usr/bin/env node
/**
 * Lay the skip-counting lesson out at a cobbler's corner of a small town.
 *
 *   node tools/build/skipcount.js   rewrites app/stages/mochichowk.json
 *                                   and app/lessons/math-ukg-skip-counting.json
 *
 * The child stands in a little square of packed earth (मोची चौक): a
 * whitewashed wall straight ahead with an old house and a neem tree behind
 * it, the cobbler's corner on the left (his umbrella, his shoe rack, a stool),
 * a cycle and a charpai on the right, and the houses of the town round about.
 * In front of the wall stands the chappal seller's wooden step display.
 *
 * Three runs of counting, each a jump at a time:
 *
 *   in twos   pairs of chappals land on the steps, one pair as each number is
 *             said: 2, 4, 6 … 20.
 *   in fives  children's handprints come up in paint on the wall, five
 *             fingers each: 5, 10, 15 … 50.
 *   in tens   ten-rupee notes stand up on the steps: 10, 20, 30 … 100.
 *
 * Every number is its own step: the voice says it, the new group pops up at
 * that moment, and the number stands over it in solid figures with its Hindi
 * name on a card. Each run starts with a step that says what one group is
 * ("One pair has two chappals.") and ends with the whole run said in one
 * breath over everything counted.
 *
 * The sheet asked for: UKG Maths "Skip counting (2s, 5s, 10s)".
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/, as they do for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/nature.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, n3 } from '../lib/shelf.js';

const LESSON = 'math-ukg-skip-counting';
const STAGE = 'mochichowk';

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };
const round = (v) => Number(v.toFixed(3));
const scale = (k) => at(k, k, k);

/* ------------------------------------------------------- the place -- */

/** The whitewashed wall straight ahead: its middle, and how tall it is. */
const WALL = { z: -4.4, height: 2.3, thickness: 0.3, length: 7.2 };
/** Its face, where the paint goes. */
const FACE = WALL.z + WALL.thickness / 2;

/** Houses round the square, left, behind and right of the child, 14 m out, each turned to face it. */
const RING = [
  ['realshophouse', 58], ['realverandahouse', 82], ['realmudhouse', 106], ['realbrickshop', 130],
  ['realoldhouse', 156], ['realshophouse', 182], ['realthatchhouse', 206], ['realverandahouse', 230],
  ['realbrickshop', 254], ['realmudhouse', 278], ['realshophouse', 302],
];
function ring() {
  return RING.map(([model, deg]) => {
    const a = (deg * Math.PI) / 180;
    const far = 14;
    const x = far * Math.sin(a), z = -far * Math.cos(a);
    const yaw = (Math.atan2(-x, -z) * 180) / Math.PI;
    return { model: need(model), position: at(x, 0, z), rotation: `0 ${n3(yaw)} 0`, contact: false };
  });
}

const props = [
  {
    build: 'wall', position: at(0, 0, WALL.z), contact: false,
    _comment: 'The whitewashed wall the children press their painted hands on: the count in fives comes up here. Pillars only at its two ends, so none stands in front of a handprint.',
    params: { length: WALL.length, height: WALL.height, thickness: WALL.thickness, pillarEvery: WALL.length, gate: 0, wall: '#f2ede2', trim: '#b5532f' },
  },
  // Behind the wall: an old house whose upper floor and roof show over it, and a neem tree.
  { model: need('realoldhouse'), position: at(-1.2, 0, -10.5), rotation: '0 0 0', contact: false },
  { model: need('realneem'), position: at(5.2, 0, -8.4), rotation: '0 40 0', contact: false },

  // The cobbler's corner, on the left: his big umbrella, his shoe rack with a few pairs on it, and his rope cot.
  { model: need('realumbrella'), position: at(-4.3, 0, -2.6), rotation: '0 30 0', scale: scale(1.25), contact: false },
  { model: need('realshoerack'), position: at(-4.6, 0, -4.0), rotation: '0 35 0', scale: scale(1.2), contact: false },
  { model: need('realshoes'), position: at(-4.6, 0.9, -4.0), rotation: '0 35 0', scale: scale(1.2), contact: false },
  { model: need('realshoes'), position: at(-4.25, 0.9, -3.75), rotation: '0 50 0', scale: scale(1.2), contact: false },

  // On the right: a cycle on its stand and a charpai in the sun.
  { model: need('realbicyclelight'), position: at(4.2, 0, -3.1), rotation: '0 -70 0', contact: false },
  { model: need('realcharpai'), position: at(4.4, 0, 0.6), rotation: '0 80 0', scale: scale(1.15), contact: false },

  ...ring(),
];

const stage = {
  id: STAGE,
  _comment:
    'A cobbler\'s corner of a small town (मोची चौक): a square of packed earth with a whitewashed wall straight ahead, an old house and a neem tree behind it; ' +
    'on the left the cobbler\'s umbrella, his shoe rack and a few pairs of shoes; on the right a cycle and a charpai; the town\'s houses round about. ' +
    'Dry mud underfoot, no lawn and no hills (Manas, 16 December 2026). Made for the skip-counting lesson: the chappal seller\'s step display stands in front of the wall, and the handprints go on the wall. ' +
    'WRITTEN BY tools/build/skipcount.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.32, turn: -100, _comment: 'Dimmed so the sun, not the sky, lights the square: that is what makes a shadow dark.' },
  ground: { color: 'drymud_color.jpg', normal: 'drymud_normal.jpg', rough: 'drymud_rough.jpg', ao: 'drymud_ao.jpg', repeat: 60, _comment: 'Dry packed mud, swept. (The earth texture reads as grass from the seat.)' },
  sun: {
    position: '-9 10 7', color: '#fff1da', intensity: 2.35,
    _comment: 'To the child\'s left and a little behind: the step display, the chappals and the notes throw clear dark shadows to the right and on to the wall.',
  },
  light: { sky: '#dfe8ee', ground: '#a8937a', intensity: 0.24 },
  fog: { color: '#dcdfe0', near: 36, far: 120 },
  shadows: true,
  shadow: { extent: 11, mapSize: 3072, centre: '0 0 -3', contactLift: 0.015, _comment: 'A small box round the display and the wall, so their shadows are sharp.' },
  start: { position: '0 1.2 0.2', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

/** Where the number hangs: over the display, in front of the top of the wall. */
const WHERE = {
  word: { x: 0, y: 2.72, z: -3.5, most: 0.62, widest: 3.0 },
  hindi: { y: 2.2, height: 0.34 },
};

/** The step display: two steps, the back one higher; its middle 2.6 m ahead. */
/** Dark polished wood: on the pale wood it had, the brown ten-rupee notes were lost, wood on wood. */
const STAND = { z: -2.15, width: 2.9, tiers: [[0.34, 0.5], [0.72, 0.5]], wood: '#3d2716', edge: '#22140a' };
const DEEP = STAND.tiers.reduce((sum, [, d]) => sum + d, 0);
/** Where a thing stands on step `row` (0 front, 1 back): the middle of that step's top. */
const onStep = (row) => {
  const [high, d] = STAND.tiers[row];
  const front = STAND.z + DEEP / 2 - STAND.tiers.slice(0, row).reduce((sum, [, dd]) => sum + dd, 0);
  return { y: high, z: round(front - d / 2) };
};
/** Five across a step. */
const ACROSS = [-1.12, -0.56, 0, 0.56, 1.12];

const INK = { title: '#7b2fb5', twos: '#c2410c', fives: '#be185d', tens: '#1d6b45' };

/** The numbers, in each language's words. */
const WORDS = {
  2: ['Two', 'दो'], 4: ['Four', 'चार'], 6: ['Six', 'छह'], 8: ['Eight', 'आठ'], 10: ['Ten', 'दस'],
  12: ['Twelve', 'बारह'], 14: ['Fourteen', 'चौदह'], 16: ['Sixteen', 'सोलह'], 18: ['Eighteen', 'अठारह'], 20: ['Twenty', 'बीस'],
  5: ['Five', 'पाँच'], 15: ['Fifteen', 'पंद्रह'], 25: ['Twenty-five', 'पच्चीस'], 30: ['Thirty', 'तीस'], 35: ['Thirty-five', 'पैंतीस'],
  40: ['Forty', 'चालीस'], 45: ['Forty-five', 'पैंतालीस'], 50: ['Fifty', 'पचास'], 60: ['Sixty', 'साठ'], 70: ['Seventy', 'सत्तर'],
  80: ['Eighty', 'अस्सी'], 90: ['Ninety', 'नब्बे'], 100: ['One hundred', 'सौ'],
};
const said = (n) => ({ en: `${WORDS[n][0]}.`, hi: `${WORDS[n][1]}।` });

const RUNS = [
  {
    key: 'twos', by: 2, word: 'TWOS', hindi: 'दो-दो', ink: INK.twos,
    intro: { en: 'Look, chappals! One pair has two chappals. Let us count in twos.', hi: 'देखो, चप्पलें! एक जोड़ी में दो चप्पलें होती हैं। चलो दो-दो करके गिनें।' },
    recap: { en: 'Two, four, six, eight, ten, twelve, fourteen, sixteen, eighteen, twenty! Twenty chappals.', hi: 'दो, चार, छह, आठ, दस, बारह, चौदह, सोलह, अठारह, बीस! बीस चप्पलें।' },
  },
  {
    key: 'fives', by: 5, word: 'FIVES', hindi: 'पाँच-पाँच', ink: INK.fives,
    intro: { en: 'Now look at the wall. Each handprint has five fingers. Let us count in fives.', hi: 'अब दीवार देखो। हर हाथ के छापे में पाँच उँगलियाँ हैं। चलो पाँच-पाँच करके गिनें।' },
    recap: { en: 'Five, ten, fifteen, twenty, twenty-five, thirty, thirty-five, forty, forty-five, fifty! Fifty fingers.', hi: 'पाँच, दस, पंद्रह, बीस, पच्चीस, तीस, पैंतीस, चालीस, पैंतालीस, पचास! पचास उँगलियाँ।' },
  },
  {
    key: 'tens', by: 10, word: 'TENS', hindi: 'दस-दस', ink: INK.tens,
    intro: { en: 'Here are ten rupee notes. Each note is ten rupees. Let us count in tens.', hi: 'ये दस रुपये के नोट हैं। हर नोट दस रुपये का है। चलो दस-दस करके गिनें।' },
    recap: { en: 'Ten, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety, one hundred! One hundred rupees.', hi: 'दस, बीस, तीस, चालीस, पचास, साठ, सत्तर, अस्सी, नब्बे, सौ! सौ रुपये।' },
  },
];

const HELLO = { en: 'Hello kids! Today we will skip count. We jump over numbers, and count in twos, fives and tens!', hi: 'नमस्ते बच्चो! आज हम छलांग लगाकर गिनेंगे। हम दो-दो, पाँच-पाँच और दस-दस करके गिनेंगे!' };
const BYE = { en: 'Well done, kids! We counted in twos, in fives and in tens.', hi: 'शाबाश बच्चो! हमने दो-दो, पाँच-पाँच और दस-दस करके गिना।' };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, intro: 7500, count: 2600, recap: 9500, bye: 6500 };

/* ------------------------------------------------------ the groups -- */

/** A pair of chappals: the library's pair, made twice life size so each pair reads as two chappals from the seat, leaning back on its step to face the child. */
const CHAPPAL = { model: need('realchappal'), size: 0.5, lean: 55 };
const chappalScale = round(CHAPPAL.size / Math.max(library.realchappal.width, library.realchappal.depth));

/** A ten-rupee note, stood up on its step and leaning back, three times its real size. */
const NOTE = { model: need('realnote10'), scale: 3.8, lean: -22 };

/** The handprints on the wall: two rows of five, red kumkum and yellow haldi in turn. */
const PRINT = { size: 0.62, rows: [1.7, 0.98], across: [-1.9, -0.95, 0, 0.95, 1.9], colours: ['#c8261e', '#e0a10b'] };

/** Where group `i` (0–9) goes: the first five across the front or top row, the next five behind or below. */
function group(run, i) {
  const row = i < 5 ? 0 : 1;
  const col = i % 5;
  if (run.key === 'twos') {
    const { y, z } = onStep(1 - row);
    return {
      id: `pair${i + 1}`, model: CHAPPAL.model, contact: false, arrive: 'pop',
      position: at(ACROSS[col], y + 0.005, z), rotation: `${CHAPPAL.lean} ${(i * 37) % 11 - 5} 0`, scale: scale(chappalScale),
    };
  }
  if (run.key === 'tens') {
    const { y, z } = onStep(1 - row);
    return {
      id: `note${i + 1}`, model: NOTE.model, contact: false, arrive: 'pop',
      position: at(ACROSS[col], y + 0.004, z + 0.08), rotation: `${NOTE.lean} 0 ${(i % 3) - 1}`, scale: scale(NOTE.scale),
    };
  }
  return {
    id: `hand${i + 1}`, build: 'handprint', contact: false, castShadow: false, arrive: 'pop',
    params: { size: PRINT.size, color: PRINT.colours[(i + row) % 2], tilt: ((i * 7) % 13) - 6 },
    position: at(PRINT.across[col], PRINT.rows[row], round(FACE + 0.006)),
  };
}

/* ------------------------------------------------------ the steps -- */

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, WHERE);
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const ids = (list) => list.map((one) => one.id);

const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);

const stand = {
  id: 'stand', build: 'tierstand', contact: false, position: at(0, 0, STAND.z),
  params: { width: STAND.width, tiers: STAND.tiers.map(([h, d]) => `${h} ${d}`).join(', '), wood: STAND.wood, edge: STAND.edge },
};
objects.push(stand);

const title = sign('Title', 'SKIP COUNTING', 'छलांग वाली गिनती', INK.title);
objects.push(...title);
step(HELLO, LENGTH.hello, { show: [...ids(title), stand.id] });

const signed = new Map();

for (const run of RUNS) {
  const groups = Array.from({ length: 10 }, (_, i) => group(run, i));
  // Each run has its own number signs (20 is said in twos and in fives, in different colours), so their ids carry the run's key.
  objects.push(...groups);
  const onDisplay = run.key === 'fives' ? [] : [stand.id];

  const head = sign(run.key, run.word, run.hindi, run.ink);
  objects.push(...head);
  step(run.intro, LENGTH.intro, { show: [...ids(head), ...onDisplay] });

  groups.forEach((_, i) => {
    const n = run.by * (i + 1);
    const key = `${run.key}${n}`;
    if (!signed.has(key)) {
      const made = sign(key, String(n), WORDS[n][1], run.ink);
      objects.push(...made);
      signed.set(key, ids(made));
    }
    step(said(n), LENGTH.count, { show: [...signed.get(key), ...onDisplay, ...ids(groups.slice(0, i + 1))] });
  });

  step(run.recap, LENGTH.recap, { show: [...signed.get(`${run.key}${run.by * 10}`), ...onDisplay, ...ids(groups)] });
}

const done = sign('Done', 'WELL DONE', 'शाबाश', INK.title);
objects.push(...done);
step(BYE, LENGTH.bye, { show: [...ids(done), stand.id] });

// `stepsFor` remembers a step's fitted length by its sentence, and "Ten." and "Twenty." are said in more than one run,
// each with its own clip. Give every step back the length its own place in the lesson had, so a rebuild changes nothing.
steps.forEach((made, i) => {
  const was = old?.steps?.[i];
  if (was && was.script?.en === made.script.en && was.audio === made.audio) made.duration = was.duration;
});

/** The checker allows a place four different models; this square has more. */
const BUDGET = {
  triangles: 170000,
  drawCalls: 150,
  distinctProps: 14,
  why:
    'A cobbler\'s corner is known by what stands in it: his umbrella, his shoe rack with shoes on it, a cycle, a charpai, a neem tree and the houses of the town round the square. ' +
    'The heaviest are the neem (9,000 triangles), the shoes (6,800 a pair, two pairs) and the cycle (4,500). The lesson\'s own things are light: twenty chappal pairs at 256 triangles, ten notes at 12, ten flat handprints.',
};

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Skip counting, at a cobbler\'s corner of a small town. "Hello kids!" under SKIP COUNTING. Then three runs: in twos, a pair of chappals lands on the seller\'s step display as each number is said (2 … 20); ' +
    'in fives, a child\'s painted handprint comes up on the whitewashed wall for each number (5 … 50), five fingers each; in tens, a ten-rupee note stands up on the display for each number (10 … 100). ' +
    'Every number is its own step, its figures over the display with its Hindi name on a card. Each run opens by saying what one group is and closes by saying the whole run over everything counted. ' +
    'Covers the sheet\'s UKG Maths "Skip counting". Words, layout and the place all come from tools/build/skipcount.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
