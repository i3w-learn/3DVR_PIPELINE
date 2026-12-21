#!/usr/bin/env node
/**
 * Lay the measurement lesson out on the paved front of a market row: a
 * carpenter's shop and a grocer's shop side by side.
 *
 *   node tools/build/measurement.js   writes app/stages/naapbazaar.json
 *                                     and app/lessons/math-ukg-measurement.json
 *
 * Not "which is longer" or "which is heavier" (the nursery lessons do that):
 * this one MEASURES, and counts as it goes. A girl measures a low table with
 * hand spans (five); a boy walks a durrie step by step (six); Didi lays a
 * metre ruler along the carpenter's plank (one metre); Didi puts a melon on a
 * hanging balance against a feather, and the melon's side goes down; then she
 * puts apples on the other pan one by one until the beam is level (four);
 * and the girl fills a jug cup by cup (four). Each count comes up as a number
 * in the air where it was counted.
 *
 * The sheet asked for: UKG Maths "Measurement".
 *
 * The people, what they do and the things they measure are
 * app/src/builders/naaplife.js. Where everything stands, and WHEN each
 * thing happens (`BEAT`), is app/src/builders/naap-plan.js; the voice is
 * written to that beat. If a recorded line runs slower or faster, change the
 * beat there, not the words.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`); Marathi
 * and Odia come from raw/translations/. A clip is named after its step
 * (math-ukg-measurement-s04.mp3): adding or moving a step means recording
 * again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ACTS, NAAP_COLOURS, naapPlan } from '../../app/src/builders/naap-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-measurement';
const STAGE = 'naapbazaar';
const plan = naapPlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const need = (id) => { if (!library[id]) throw new Error(`${id} is not in the library`); return id; };

/**
 * The steps, in order, one for each act in naap-plan.js. `where` is which
 * part of the row the name hangs over; `word` and `hindi` are the name.
 */
const STEPS = [
  {
    act: 'hello', where: 'middle', word: 'MEASURE', hindi: 'नापना', colour: NAAP_COLOURS.title, length: 8500,
    say: { en: 'Hello kids! Today we will measure things. How long is it? How heavy is it? How much does it hold?', hi: 'नमस्ते बच्चो! आज हम चीज़ें नापेंगे। यह कितना लंबा है? कितना भारी है? इसमें कितना आता है?' },
  },
  {
    act: 'span', where: 'table', word: 'SPAN', hindi: 'बित्ता', colour: NAAP_COLOURS.span, length: 10000,
    say: { en: 'We can measure with our hand. This is a hand span. One. Two. Three. Four. Five. The table is five spans long!', hi: 'हम अपने हाथ से नाप सकते हैं। इसे बित्ता कहते हैं। एक। दो। तीन। चार। पाँच। मेज़ पाँच बित्ते लंबी है!' },
  },
  {
    act: 'steps', where: 'durrie', word: 'STEPS', hindi: 'कदम', colour: NAAP_COLOURS.steps, length: 10500,
    say: { en: 'We can measure with our feet too. One. Two. Three. Four. Five. Six. The mat is six steps long!', hi: 'हम अपने पैरों से भी नाप सकते हैं। एक। दो। तीन। चार। पाँच। छह। चटाई छह कदम लंबी है!' },
  },
  {
    act: 'ruler', where: 'plank', word: 'RULER', hindi: 'स्केल', colour: NAAP_COLOURS.ruler, length: 10000,
    say: { en: 'But hands and feet are not the same for everyone. So we use a ruler. The plank is one metre long!', hi: 'पर सबके हाथ-पैर एक जैसे नहीं होते। इसलिए हम स्केल से नापते हैं। यह तख़्ता एक मीटर लंबा है!' },
  },
  {
    act: 'balance', where: 'counter', word: 'BALANCE', hindi: 'तराज़ू', colour: NAAP_COLOURS.balance, length: 10000,
    say: { en: 'This is a balance. The melon is heavy, so its side goes down. The feather is light, so its side goes up.', hi: 'यह तराज़ू है। तरबूज़ भारी है, इसलिए उसका पलड़ा नीचे जाता है। पंख हल्का है, इसलिए उसका पलड़ा ऊपर रहता है।' },
  },
  {
    act: 'weigh', where: 'counter', word: 'WEIGH', hindi: 'तौलना', colour: NAAP_COLOURS.weigh, length: 11500,
    say: { en: 'How many apples weigh the same as the melon? One. Two. Three. Four. Now both sides are level. The melon weighs as much as four apples!', hi: 'कितने सेब तरबूज़ के बराबर तुलेंगे? एक। दो। तीन। चार। अब दोनों पलड़े बराबर हैं। तरबूज़ चार सेब के बराबर भारी है!' },
  },
  {
    act: 'cups', where: 'table', word: 'CUPS', hindi: 'कप', colour: NAAP_COLOURS.cups, length: 12000,
    say: { en: 'How much water does the jug hold? Let us fill it cup by cup. One. Two. Three. Four. The jug holds four cups of water!', hi: 'जग में कितना पानी आता है? चलो इसे कप से भरें। एक। दो। तीन। चार। जग में चार कप पानी आता है!' },
  },
  {
    act: 'bye', where: 'middle', word: 'MEASURE', hindi: 'नापना', colour: NAAP_COLOURS.title, length: 12000,
    say: { en: 'Spans, steps and a ruler tell us how long. A balance tells us how heavy. Cups tell us how much. Well done, kids!', hi: 'बित्ता, कदम और स्केल बताते हैं कि कितना लंबा। तराज़ू बताता है कि कितना भारी। कप बताते हैं कि कितना आता है। शाबाश बच्चो!' },
  },
];
if (STEPS.map((step) => step.act).join(' ') !== ACTS.join(' ')) throw new Error('The steps here and ACTS in naap-plan.js are not in the same order.');

/* ------------------------------------------------------- the place -- */

const house = (model, x, z, turn, scale = 1) => ({
  model: need(model), position: at(x, 0, z), rotation: `0 ${turn} 0`, contact: false,
  ...(scale !== 1 ? { scale: at(scale, scale, scale) } : {}),
});

const { durrie, basket, counter } = plan;
const rug = library[need('realjutemat')];

const props = [
  { build: 'naaplife', position: '0 0 0', params: { acts: ACTS.join(' ') }, contact: false },

  // The durrie the boy walks, long across the view.
  {
    model: 'realjutemat', position: at(durrie.x, 0.005, durrie.z), rotation: '0 90 0', contact: false,
    scale: at(durrie.deep / rug.width, 1, durrie.long / rug.depth),
  },
  // The grocer's basket of apples on the counter.
  { model: need('realbasket'), position: at(basket.x, counter.top, basket.z), scale: '1.15 1.15 1.15', contact: false },

  // The market row across the back: the grocer's shop on the right, the carpenter's on the left, shops between.
  house('realkiranashop', 4.6, -8.6, 0),
  house('realshophouse', -4.2, -9.4, 0),
  house('realbrickshop', -11.6, -10.5, 15, 0.9),
  house('realverandahouse', 11.8, -9.5, -25),
  // Down both sides, their fronts to the open ground.
  house('realoldhouse', -10.5, -1.5, 90),
  house('realshophouse', 10.2, -1.2, -90),
  // Behind the child: a yard wall, a house each side of it.
  { model: need('realyardwall'), position: '-3.13 0 5.4', rotation: '0 180 0', contact: false },
  { model: need('realyardwall'), position: '3.13 0 5.4', rotation: '0 180 0', contact: false },
  house('realverandahouse', -9.6, 8.0, 90),
  house('realoldhouse', 10.4, 8.2, -90),
  // What a market row has: a neem for shade, a street light, a bicycle, pots, sacks of grain by the grocer.
  house('realneem', -7.2, -5.2, 40, 0.75),
  house('realroadlight', 6.8, -4.6, -90),
  house('realbicyclelight', -2.9, -6.4, 20),
  house('realmatka', -3.7, -4.3, 0),
  house('realpottedplant', 3.6, -4.9, 0),
];

const stage = {
  id: STAGE,
  _comment:
    'The paved front of a market row (बाज़ार): the carpenter\'s shop on the left, the grocer\'s (a kirana) on the right, shops and houses round the open ground, a yard wall behind the child. ' +
    'In front on the left, a low wooden table with a jug and four cups of water; in the middle, a durrie; behind it, the carpenter\'s plank on two trestles; on the right, the grocer\'s counter with a hanging balance, a melon and a basket of apples. ' +
    'The people and what they measure on each step, and the things they measure with, are `naaplife` (app/src/builders/naaplife.js); `acts` is what they do, in step order. Where everything stands is `naapPlan` in app/src/builders/naap-plan.js. ' +
    'Paved ground, no lawn. WRITTEN BY tools/build/measurement.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, turn: -116 },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-6 10.5 9', color: '#fff3e0', intensity: 2.3,
    _comment: 'Behind the child and to the left: everyone and everything in front throws a clear dark shadow forward and to the right, across the pale paving.',
  },
  light: { sky: '#e2e9ee', ground: '#a69c8c', intensity: 0.22 },
  fog: { color: '#d6dfe4', near: 34, far: 115 },
  shadows: true,
  shadow: { extent: 9, mapSize: 3072, centre: '0 0 -3.2', contactLift: 0.02, _comment: 'A small box round the table, the durrie, the plank and the counter, so their shadows are sharp.' },
  start: { position: '0 1.15 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BUDGET = {
  distinctProps: 14,
  why:
    'Thirteen different models stand round the market row (the kirana, three kinds of shop and house, a yard wall, a neem, a street light, a bicycle, a pot, a plant, the jute mat and the basket) where a place is allowed four: ' +
    'a market row is known by its shops. The heaviest are the basket (9,500 triangles) and the neem (9,200). ' +
    'Not in the checker\'s sum, because they are built and not placed: the three people (about 6,000 triangles each), the table, plank, counter and balance (one mesh), the jug, cups and ruler, and the melon, feather and four apples (about 11,000 together).',
};

const font = await loadFont();
const tables = await loadTables();
/**
 * The names over the grocer's counter (BALANCE, WEIGH) hang higher than the plan has them: where the plan puts them they
 * stood right across the grocer's own signboard behind, two sets of words on top of each other. Up here they are against the sky.
 */
const SIGN_UP = { counter: 0.45 };
const lifted = (where, one) => {
  const up = SIGN_UP[where] ?? 0;
  return { ...one, word: { ...one.word, y: one.word.y + up }, hindi: { ...one.hindi, y: one.hindi.y + up } };
};
const sign = Object.fromEntries(Object.entries(plan.signs).map(([where, one]) => [where, signs(font, lifted(where, one))]));

const old = await fs.readFile(lessonFile(LESSON), 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const objects = [];
const made = new Map();
for (const each of STEPS) {
  // A name used twice (MEASURE at the start and the end) is made once.
  const key = `${each.word}${each.where}`;
  if (!made.has(key)) {
    const name = each.act[0].toUpperCase() + each.act.slice(1);
    const things = sign[each.where](name, each.word, each.hindi, each.colour);
    objects.push(...things);
    made.set(key, things.map((thing) => thing.id));
  }
  step(each.say, each.length, { show: made.get(key) });
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Measurement, on the paved front of a market row (app/stages/naapbazaar.json): measuring and counting, not comparing. ' +
    '"Hello kids!": a girl, a boy and Didi wave. Then: the girl measures a low table with hand spans, one, two, three, four, five, a pink mark and a number coming up at each span; ' +
    'the boy walks a durrie, one, two … six, an orange footprint and a number at each step; Didi lays a metre ruler along the carpenter\'s plank and runs her finger from 0 to 100, and "1 metre" comes up; ' +
    'Didi puts a melon on one pan of a hanging balance, with a feather on the other, and the melon\'s side goes down; then she puts apples on the feather\'s pan one by one, one, two, three, four, until the beam is level; ' +
    'the girl fills a jug cup by cup, one, two, three, four, the water rising to a mark for each; and all three wave goodbye. ' +
    'The name of each hangs over its part of the row in solid letters, with its Hindi on a card under it. ' +
    `What the people do on each step is \`acts\` in app/stages/${STAGE}.json ("${ACTS.join(' ')}"); they are app/src/builders/naaplife.js, and WHEN each count lands is \`BEAT\` in app/src/builders/naap-plan.js. ` +
    'Covers the sheet\'s UKG Maths "Measurement". Words, layout and the place come from tools/build/measurement.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${objects.length} objects, ${steps.length} steps`);
