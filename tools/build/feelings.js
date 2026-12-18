#!/usr/bin/env node
/**
 * Lay the feelings lesson out in a child's bedroom.
 *
 *   node tools/build/feelings.js    writes app/stages/feelingroom.json
 *                                   and app/lessons/eng-nur-feelings.json
 *
 * The lesson is six feelings, one at a time, and each is a girl FEELING it,
 * because of something that happens in her room as the voice says it: a
 * gift (happy), her ice cream on the floor (sad), a ball that knocks her
 * tower down (angry), lightning in the window (scared), a jack-in-the-box
 * (surprised), bedtime (sleepy). The name of the feeling hangs in the air
 * over her bed in solid letters, with its Hindi on a card under it, and the
 * face of the feeling, a round picture-card face, hangs beside her: her own
 * face is a model's and cannot change, and a small child reads a feeling
 * from a face first.
 *
 * "Hello kids!" first, and last the six faces side by side and a question
 * to the child: how do YOU feel today?
 *
 * The room is app/stages/feelingroom.json: a downloaded bedroom
 * (`realkidbedroom`), made 1.3 times its size as the girl is, with the walls
 * it lacks added by `feelingwalls`. The girl and what happens to the things
 * round her are `feelinglife` (app/src/builders/feelinglife.js); where
 * everything stands is app/src/builders/feeling-plan.js; the faces are
 * `feelingface`.
 *
 * The lesson's words are written HERE, in English and Hindi (`say`).
 * Marathi and Odia come from raw/translations/, as for every lesson.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FEELING_COLOURS, GROWN, feelingPlan } from '../../app/src/builders/feeling-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';

const LESSON = 'eng-nur-feelings';
const STAGE = 'feelingroom';
const plan = feelingPlan();
const { cause, girl } = plan;

/**
 * The feelings, in the order of the lesson. `say` is the line the voice
 * speaks: what happened, then the feeling's name. `act` is what the girl
 * does (feelinglife.js); `thing` is a model the step puts beside her, if it
 * needs one (the rest of what happens is built in feelinglife.js).
 */
const FEELINGS = [
  {
    id: 'happy', word: 'HAPPY', hindi: 'खुश',
    say: { en: 'She got a gift. She feels happy!', hi: 'उसे एक तोहफ़ा मिला। वह खुश है!' },
    thing: { model: 'realgift', scale: 1.15, turn: -20 },
  },
  {
    id: 'sad', word: 'SAD', hindi: 'उदास',
    say: { en: 'Her ice cream fell down. She feels sad.', hi: 'उसकी आइसक्रीम गिर गई। वह उदास है।' },
    // Lying on its side in the pink splash on the floor.
    thing: { model: 'realicecream', scale: 1.5, turn: 70, tip: 100, lift: 0.05 },
  },
  {
    id: 'angry', word: 'ANGRY', hindi: 'गुस्सा',
    say: { en: 'The ball knocked down her tower. She feels angry!', hi: 'गेंद ने उसका टावर गिरा दिया। उसे गुस्सा आया!' },
  },
  {
    id: 'scared', word: 'SCARED', hindi: 'डर',
    say: { en: 'Thunder and lightning! She feels scared.', hi: 'बादल गरजे, बिजली चमकी! वह डर गई।' },
  },
  {
    id: 'surprised', word: 'SURPRISED', hindi: 'हैरान',
    say: { en: 'A toy jumped out of the box! She feels surprised!', hi: 'डिब्बे से एक खिलौना उछला! वह हैरान है!' },
  },
  {
    id: 'sleepy', word: 'SLEEPY', hindi: 'नींद',
    say: { en: 'It is bedtime. She feels sleepy.', hi: 'सोने का समय हो गया। उसे नींद आ रही है।' },
  },
];

const HELLO = {
  word: 'FEELINGS', hindi: 'भावनाएँ',
  say: { en: 'Hello kids! Today we will learn about feelings.', hi: 'नमस्ते बच्चो! आज हम भावनाओं के बारे में सीखेंगे।' },
};

const ASK = {
  say: {
    en: 'How do you feel today? Happy, sad, angry, scared, surprised or sleepy?',
    hi: 'आज तुम कैसा महसूस कर रहे हो? खुश, उदास, गुस्सा, डर, हैरान या नींद?',
  },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 7000, feeling: 8500, ask: 10000 };

/** What the girl does on each step, in step order: the one thing the place and the lesson must agree on. */
const acts = ['hello', ...FEELINGS.map((f) => f.id), 'ask'].join(' ');

/* ------------------------------------------------------- the place -- */

const { model } = plan;
const props = [
  // The bedroom: a red wall with a window on the left, a blue wall behind the bed, a desk, a wardrobe.
  { model: 'realkidbedroom', position: at(model.x, model.y, model.z), scale: at(GROWN, GROWN, GROWN), contact: false, castShadow: false },
  // The two walls it lacks, the ceiling and the rest of the floor.
  { build: 'feelingwalls', position: '0 0 0', contact: false, castShadow: false },
  // Her own things: a teddy on the bed, the penguin clock on the bedside table, a chest of drawers and her toy shelf on the right.
  { model: 'realteddy', position: at(0.5, (0.73 - 0.26) * GROWN, -4.35), rotation: '0 -20 0', scale: '1.3 1.3 1.3', contact: false },
  { model: 'realpenguinclock', position: at(-1.75, (0.89 - 0.26) * GROWN, -1.35), rotation: '0 60 0', scale: '1.2 1.2 1.2', contact: false },
  { model: 'realkiddresser', position: at(plan.room.right - 0.36, 0, -1.0), rotation: '0 -90 0', scale: '1.05 1.05 1.05', contact: false },
  { model: 'realtoyshelf', position: at(plan.room.right - 0.3, 0, 0.35), rotation: '0 -90 0', scale: '0.9 0.9 0.9', contact: false },
  { model: 'realrug', position: at(0, 0.015, -0.3), rotation: '0 90 0', scale: '1.1 0.5 1.1', contact: false, castShadow: false },
  { build: 'feelinglife', position: '0 0 0', params: { acts }, contact: false },
];

const stage = {
  id: STAGE,
  _comment:
    'A child\'s bedroom, for the feelings lesson: a red wall with a curtained window on the left, a blue wall behind the bed with three small paintings, a white desk and a wardrobe, a teddy on the bed and a penguin clock by it. ' +
    'The room is a downloaded model (`realkidbedroom`) made 1.3 times its size, as the girl in it is, so she and her bed agree; `feelingwalls` adds the wall on the right, the wall behind the child, the ceiling and the floor out to it. ' +
    'The girl and what happens round her (a ball and a tower, a jack-in-the-box, lightning, tears) are `feelinglife`, and `acts` is what she does on each step, in step order. ' +
    'Where everything stands is app/src/builders/feeling-plan.js. WRITTEN BY tools/build/feelings.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.4, _comment: 'Dimmed so the sun, not the sky, lights the room: that is what makes a shadow dark.' },
  ground: { color: 'paving_color.jpg', normal: 'paving_normal.jpg', rough: 'paving_rough.jpg', ao: 'paving_ao.jpg', repeat: 40 },
  sun: {
    position: '-7 9 3.5', color: '#fff1dc', intensity: 2.1,
    _comment: 'From the window side, the child\'s left, high and a little behind them: the girl and her things each throw a clear shadow to the right and away. The walls throw none, so the sun comes in as if through the window wall.',
  },
  light: { sky: '#eef0f2', ground: '#c99a72', intensity: 0.42 },
  fog: { color: '#d6dfe4', near: 40, far: 160 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0 -2.5', contactLift: 0.02, _comment: 'Only the room: a small box, so the shadow of a hand is sharp.' },
  start: { position: '0 1.15 0', facing: 0 },
  props,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);

/* ------------------------------------------------------ the lesson -- */

const BUDGET = {
  distinctProps: 8,
  why:
    'Eight different models stand in the bedroom (the room itself, teddy, penguin clock, chest of drawers, toy shelf, rug, and the gift and the ice cream of two steps) where a place is allowed four: ' +
    'a child\'s room is known by her things, and a room with a bed alone is a box. Not in the checker\'s sum, because they are built and not placed: the girl (5,900 triangles), the tower, the ball, the jack-in-the-box, the tears, the Zs and the six faces (a few hundred each).',
};

const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan.sign);

/** The face of a feeling, in the air beside the girl. */
const face = (mood, key) => ({
  id: `face${key}`, build: 'feelingface', contact: false, castShadow: false,
  params: { mood, size: plan.face.size },
  position: at(plan.face.x, plan.face.y, plan.face.z),
  arrive: 'pop',
});

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);
const objects = [];
const { steps, add: step } = stepsFor(LESSON, tables, old);
const ids = (list) => list.map((made) => made.id);

// "Hello kids!": the title over the bed, and the girl waving.
const title = sign('Hello', HELLO.word, HELLO.hindi, FEELING_COLOURS.hello);
objects.push(...title);
step(HELLO.say, LENGTH.hello, { show: ids(title) });

// One feeling a step: its name, its face, and what caused it.
for (const feeling of FEELINGS) {
  const key = cap(feeling.id);
  const shown = [...sign(key, feeling.word, feeling.hindi, FEELING_COLOURS[feeling.id]), face(feeling.id, key)];
  if (feeling.thing) {
    const { model: id, scale, turn, tip = 0, lift = 0 } = feeling.thing;
    shown.push({
      id: `thing${key}`, model: id,
      position: at(cause.x, lift, cause.z),
      rotation: `${tip} ${turn} 0`,
      scale: at(scale, scale, scale),
      arrive: 'pop',
    });
  }
  objects.push(...shown);
  step(feeling.say, LENGTH.feeling, { show: ids(shown) });
}

// "How do you feel today?": the title again, and the six faces side by side under it.
const { faces } = plan;
const row = FEELINGS.map((feeling, i) => {
  const x = girl.x + (i - (FEELINGS.length - 1) / 2) * (faces.size + faces.gap);
  return {
    id: `row${cap(feeling.id)}`, build: 'feelingface', contact: false, castShadow: false,
    params: { mood: feeling.id, size: faces.size },
    position: at(x, faces.y, faces.z),
    arrive: 'pop',
  };
});
objects.push(...row);
step(ASK.say, LENGTH.ask, { show: [...ids(title), ...ids(row)] });

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'Feelings, in a child\'s bedroom, one at a time, and each one is a girl FEELING it because of something that happens as the voice says it. ' +
    '"Hello kids!": she waves. Happy: a gift at her feet, she jumps for joy and claps. Sad: her ice cream is on the floor, head down, rubbing her eyes, tears running. ' +
    'Angry: a ball rolls in and knocks her tower of blocks down, fists on her hips, stamping. Scared: lightning flashes in the window, she shrinks down with her hands over her face. ' +
    'Surprised: a jack-in-the-box springs open, she jumps back with her hands on her cheeks. Sleepy: bedtime, a long yawn, rubbing her eyes, Zs floating up. ' +
    'The name of each feeling hangs over the bed in solid letters with its Hindi on a card, and its face (a round picture-card face, feelingface.js) beside her: her own face is a model\'s and cannot change. ' +
    'Last, the six faces side by side and the question "How do you feel today?". ' +
    `What she does on each step is \`acts\` in app/stages/${STAGE}.json ("${acts}"). ` +
    'Words, layout and the place all come from tools/build/feelings.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}: ${props.length} props`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
