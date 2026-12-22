#!/usr/bin/env node
/**
 * Lay a number lesson out on the counting board.
 *
 *   npm run content:numbers            rewrites app/lessons/math-nur-numbers-1-10.json
 *
 * A number lesson is one pattern ten times: the big number and its word on the
 * left of the board, then that many things into the boxes, one a step. Writing
 * 140 objects and 75 show-lists by hand is how one of them ends up a box to
 * the left, so they are worked out here, from the board's own plan
 * (app/src/builders/board-plan.js) and each model's size in the library.
 *
 * What it keeps from the lesson as it stands: every step's words, clip and
 * length, in order. Those were written, translated and recorded; this only
 * says where things stand and what each step shows. So to change a sentence,
 * edit the lesson; to change the layout, edit this and run it again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { boardPlan } from '../../app/src/builders/board-plan.js';
import { ROOT } from '../lib/paths.js';

const LESSON = path.join(ROOT, 'app', 'lessons', 'math-nur-numbers-1-10.json');
const LIBRARY = path.join(ROOT, 'app', 'assets', 'library.json');

/** Where the land stands the board: its face, as z. Must match app/stages/numberland.json. */
const BOARD_Z = -6;

/**
 * What is counted for each number, and the colour of that number and of its
 * lit boxes. The colour is chosen against the thing: red apples on green,
 * yellow bananas on pink. A red apple in a red box is a red box.
 */
const THINGS = [
  { id: 'gift',     model: 'realgift',       colour: '#7b2fbe' },
  { id: 'football', model: 'realsoccerball', colour: '#1557d6' },
  { id: 'apple',    model: 'realapple',      colour: '#0f8a32' },
  { id: 'banana',   model: 'realbanana',     colour: '#d6156f', tilt: 65 },   // tipped up to show its curve
  { id: 'cup',      model: 'realcup',        colour: '#e25a00' },
  { id: 'mango',    model: 'realmango',      colour: '#00838a' },
  { id: 'orange',   model: 'realorange',     colour: '#1557d6' },
  { id: 'ball',     model: 'realtennisball', colour: '#7b2fbe' },
  { id: 'egg',      model: 'realegg',        colour: '#cf1414' },
  { id: 'coconut',  model: 'realcoconut',    colour: '#0f8a32' },
];
const WORDS = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN'];
const HINDI = ['एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ', 'दस'];

/**
 * How big a thing may be in its box, in metres: clear of the uprights either
 * side, and of the box's own number above it. Every thing is grown or shrunk
 * to fit — an egg and a football end up much the same size, which is wrong
 * for a shop and right for a page that says "count these".
 */
const FIT = { width: 0.62, height: 0.6, depth: 0.6 };

/** A number as the lesson files write one: three places at most, no trailing zeros. */
const n3 = (v) => String(Number(v.toFixed(3)));

const plan = boardPlan();
const library = JSON.parse(await fs.readFile(LIBRARY, 'utf8')).models;
const old = JSON.parse(await fs.readFile(LESSON, 'utf8'));

const objects = [];
const things = [];   // things[n - 1] = the ids counted for n, in order

THINGS.forEach(({ id, model, colour, tilt }, index) => {
  const n = index + 1;
  const size = library[model];
  if (!size) throw new Error(`${model} is not in the library`);

  // A tipped thing is as tall as its depth stood up, and has to be lifted by
  // the part of it that the tip swings below where it stood.
  let { width, height, depth } = size;
  let lift = 0;
  if (tilt) {
    const a = (tilt * Math.PI) / 180;
    [height, depth, lift] = [
      size.depth * Math.sin(a) + size.height * Math.cos(a),
      size.depth * Math.cos(a) + size.height * Math.sin(a),
      (size.depth / 2) * Math.sin(a),
    ];
  }
  const scale = Math.floor(Math.min(FIT.width / width, FIT.height / height, FIT.depth / depth) * 20) / 20;

  // The number, its word, and the word in Hindi, down the clear left of the
  // board. Each a little right of the middle and a little out from the face:
  // seen from the child's seat a thing in front of the board looks further
  // left than it is, and the nudge puts it back in the middle.
  objects.push({
    id: `num${n}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: String(n), height: 1.1, depth: 0.26, drop: 3, color: colour, shadow: false },
    position: `${n3(plan.numberX + 0.085)} ${n3(plan.sill + 1.52)} ${n3(BOARD_Z + 0.32)}`,
  });
  objects.push({
    id: `word${n}`, build: 'letter3d', contact: false, castShadow: false,
    params: { char: WORDS[index], height: 0.34, depth: 0.1, drop: 3, color: colour, float: false, shadow: false, spacing: 0.07 },
    position: `${n3(plan.numberX + 0.045)} ${n3(plan.sill + 0.9)} ${n3(BOARD_Z + 0.25)}`,
  });
  objects.push({
    id: `hindi${n}`, build: 'glyph', contact: false, castShadow: false,
    params: { char: HINDI[index], height: 0.34, card: '#fff3b0' },
    position: `${n3(plan.numberX + 0.02)} ${n3(plan.sill + 0.34)} ${n3(BOARD_Z + 0.12)}`,
    arrive: 'pop',
  });

  things.push([]);
  for (let i = 1; i <= n; i += 1) {
    const box = plan.box(i);
    const thingId = n === 1 ? id : `${id}${i}`;
    things[index].push(thingId);

    const thing = {
      id: thingId, model,
      position: `${n3(box.x)} ${n3(box.y + lift * scale)} ${n3(BOARD_Z + 0.33)}`,
      scale: `${n3(scale)} ${n3(scale)} ${n3(scale)}`,
      arrive: { how: 'fall', from: 0.45, duration: 0.7 },
      ring: Math.round(Math.min(0.31, (size.width * scale) / 2 + 0.02) * 100) / 100,
    };
    if (tilt) thing.rotation = `${tilt} 0 0`;
    objects.push(thing);

    // The box behind it, lit, with its own number: shown with the thing.
    objects.push({
      id: `box${n}_${i}`, build: 'countlit', contact: false, castShadow: false,
      params: { n: i, color: colour },
      position: `${n3(box.x)} ${n3(box.mid)} ${n3(BOARD_Z + 0.012)}`,
      arrive: 'pop',
    });
  }
});

// The steps: for each number, "this is the number", then one step a thing,
// then "n things". The words, clips and lengths are the lesson's own.
const steps = [];
let k = 0;
for (let n = 1; n <= 10; n += 1) {
  const always = [`num${n}`, `word${n}`, `hindi${n}`];
  const upTo = (count) => things[n - 1].slice(0, count).flatMap((id, i) => [id, `box${n}_${i + 1}`]);

  for (let part = 0; part <= n + 1; part += 1) {
    const step = { ...old.steps[k] };
    k += 1;
    const counting = part >= 1 && part <= n;
    step.show = [...always, ...upTo(Math.min(part, n))];
    step.highlight = counting ? things[n - 1][part - 1] : `num${n}`;
    steps.push(step);
  }
}
if (k !== old.steps.length) throw new Error(`the lesson has ${old.steps.length} steps; this lays out ${k}`);

const lesson = {
  id: old.id,
  template: 'count',
  stage: 'numberland',
  notes:
    'Numbers 1 to 10 on the counting board in number land, made the way a counting book is. ' +
    'The big number drops in on the left of the board with its word under it; on the right are ten boxes, ' +
    'two rows of five. That many real things drop into the boxes one at a time, each box lights up with its own ' +
    'number as its thing is counted aloud, and the full row of five makes six to ten read as five and some more. ' +
    'Laid out by `npm run content:numbers` (tools/build/numbers.js), not by hand: change a sentence here, change the layout there.',
  budget: {
    triangles: 200000,
    drawCalls: 140,
    why: 'Every thing for all ten numbers is placed (55 things), but a step shows one number and at most its ten things; the checker counts them all at once, and twice over because the land has sun shadows. Measured in the browser at the heaviest step (ten coconuts): 62 draw calls, 52,000 triangles.',
  },
  objects,
  steps,
};

await fs.writeFile(LESSON, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, LESSON)}: ${objects.length} objects, ${steps.length} steps`);
