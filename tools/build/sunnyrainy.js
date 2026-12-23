#!/usr/bin/env node
/**
 * Lay the sunny-day and rainy-day lesson out as a little play, and write its place.
 *
 *   node tools/build/sunnyrainy.js     writes app/stages/dhoopbaarish.json
 *                                      and app/lessons/evs-nur-sunny-rainy.json
 *
 * "Weather changes around the child: sun, clouds, rain, rainbow." So there is
 * one child, and the weather changes round them, through one day.
 *
 * ## One page, one stand, one child
 *
 * The place is one plain page whose colour IS the day: bright blue in the
 * sun, soft grey-blue as the clouds come, deeper in the rain, and bright
 * again at the end. On it is one low round grassy stand close to the class
 * with one child on it. All of it is drawn and played by `dhoopbaarish`
 * (app/src/builders/dhoopbaarish.js), each line at its own word in each of
 * the four languages; what happens on each step is written at the top of that
 * file.
 *
 * ## The words
 *
 * One name a step, in one fixed place up on the left: solid letters of one
 * height with the Hindi on a card under them. The play writes them itself, so
 * that each comes in as the voice says it. The hello and the last step have
 * no name: there the small rain cloud stands in that place.
 *
 * ## The sound
 *
 * The frog's own noise is heard twice on step 10, as it always was: as it
 * comes in, and at 5.6 seconds. It belongs to the lesson's one object
 * (`frog`), which draws nothing; the play draws the frog and puffs its throat
 * at those moments and at each "croak" of the voice.
 *
 * The lesson's sentences are written HERE, in English and Hindi; Marathi and
 * Odia come from raw/translations/. A clip is named after its step, so adding
 * or moving a step means recording again from that step on. No sentence and
 * no step's length has changed.
 *
 * The courtyard the lesson used to stand in (app/stages/societyyard.json) is
 * left as it was; this lesson no longer uses it.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-nur-sunny-rainy';
const STAGE = 'dhoopbaarish';

/**
 * What each step says, how long it stays up (milliseconds; `content:timing`
 * lengthens any its clip outlasts), and its name: English in rows, Hindi, colour.
 */
const STEPS = [
  { say: { en: 'Hello kids! Today we will see a sunny day and a rainy day.', hi: 'नमस्ते बच्चो! आज हम धूप वाला दिन और बारिश वाला दिन देखेंगे।' }, long: 7500 },
  { say: { en: 'Look, the sun is shining. It is a sunny day!', hi: 'देखो, सूरज चमक रहा है। आज धूप वाला दिन है!' }, long: 7500, name: [['SUNNY'], 'धूप', '#f06400'] },
  { say: { en: 'On a sunny day, we wear a cap.', hi: 'धूप में हम टोपी पहनते हैं।' }, long: 7500, name: [['CAP'], 'टोपी', '#1c5fd0'] },
  { say: { en: 'The sun dries our wet clothes.', hi: 'धूप हमारे गीले कपड़े सुखाती है।' }, long: 7500, name: [['CLOTHES'], 'कपड़े', '#d81f78'] },
  { say: { en: 'Oh! Dark clouds are coming.', hi: 'अरे! काले बादल आ रहे हैं।' }, long: 7500, name: [['CLOUDS'], 'बादल', '#5a2bb8'] },
  { say: { en: 'Now it is raining. Drip, drop, splash!', hi: 'अब बारिश हो रही है। टप, टप, छप!' }, long: 7500, name: [['RAIN'], 'बारिश', '#0b4fc0'] },
  { say: { en: 'In the rain, we open an umbrella.', hi: 'बारिश में हम छाता खोलते हैं।' }, long: 7500, name: [['UMBRELLA'], 'छाता', '#cf1a1f'] },
  { say: { en: 'We can wear a raincoat, too.', hi: 'हम रेनकोट भी पहन सकते हैं।' }, long: 7500, name: [['RAINCOAT'], 'रेनकोट', '#ffd21c'] },
  { say: { en: 'Let us sail a paper boat in the puddle!', hi: 'चलो, पानी में कागज़ की नाव चलाएँ!' }, long: 10000, name: [['PAPER', 'BOAT'], 'कागज़ की नाव', '#0b4fc0'] },
  { say: { en: 'A frog hops in the rain. Croak, croak!', hi: 'बारिश में मेंढक कूदता है। टर्र, टर्र!' }, long: 10000, name: [['FROG'], 'मेंढक', '#127a22'] },
  { say: { en: 'The rain stops. The sun comes out, and look, a rainbow!', hi: 'बारिश रुक गई। सूरज निकल आया, और देखो, इंद्रधनुष!' }, long: 9000, name: [['RAINBOW'], 'इंद्रधनुष', 'rainbow'] },
  { say: { en: 'A sunny day and a rainy day. Both are fun!', hi: 'धूप वाला दिन और बारिश वाला दिन। दोनों में मज़ा है!' }, long: 8000 },
];
const FROG_STEP = 10;

/** The eyes of whoever is watching on a screen; the stand's top; how far its middle is from the child. */
const EYE = 1.25, TOP = 0.45, AWAY = 2.7;

const tables = await loadTables();
const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));

/* --------------------------------------------------------------- lesson -- */

/** The frog's noise: first as it comes in (when its `pop` is done), then at 5.6 seconds. */
const frog = {
  id: 'frog', build: 'mendhakawaz', contact: false, castShadow: false,
  position: at(0.6, TOP + 0.3, -AWAY + 0.7),
  sound: 'frog.mp3',
  arrive: 'pop',
  perform: { calls: 5.6, path: [{ t: 0, at: [0.6, TOP + 0.3, -AWAY + 0.7], stop: true }] },
};

const { steps, add } = stepsFor(LESSON, tables, old);
STEPS.forEach(({ say, long }, i) => add(say, long, { show: i + 1 === FROG_STEP ? [frog.id] : [] }));

// No line may change, and no step may be shorter than the lesson had it.
steps.forEach((step, i) => {
  const was = old.steps[i];
  if (step.duration < was.duration) throw new Error(`${LESSON}: step ${i + 1} would be shorter than it was`);
  if (step.audio !== was.audio || JSON.stringify(step.script) !== JSON.stringify(was.script)) throw new Error(`${LESSON}: the words of step ${i + 1} are not what was recorded`);
});

const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'A sunny day and a rainy day: the weather changes round one child through one day (sheet: sun, clouds, rain, rainbow). ' +
    'One plain page whose colour is the weather, one low grassy stand, one child: all drawn and played by `dhoopbaarish` (app/src/builders/dhoopbaarish.js), each line at its word in each language. ' +
    'The sun rises; the child puts on a cap; wet clothes dry on a line; dark clouds cover the sun; drip, drop, splash; an umbrella springs open; a yellow raincoat goes on; a paper boat sails over the puddle; ' +
    'a frog hops into it and croaks; the rain stops and a rainbow grows over the child; and last the cap for the sun, the umbrella for the rain, and a jump. ' +
    'The names are written by the play. The one object, `frog`, only carries the frog\'s noise. Words and layout both come from tools/build/sunnyrainy.js: change them there.',
  objects: [frog],
  steps,
};

/* ---------------------------------------------------------------- stage -- */

const stage = {
  id: STAGE,
  _comment:
    'The place of the sunny-day and rainy-day lesson: one plain page whose colour is the weather, and one low round grassy stand in front of the class with one child on it. ' +
    '`dhoopbaarish` (app/src/builders/dhoopbaarish.js) draws all of it and plays the lesson a sentence a step. The stand\'s top is 0.45 m up and its middle 2.7 m off. ' +
    'The light comes from the right, where the smiling sun hangs, and from in front, so faces are lit and shadows fall to the left. ' +
    'WRITTEN BY tools/build/sunnyrainy.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.28, _comment: 'Kept only for its light: the plain page is all that is seen.' },
  sun: { position: '5.5 9 6.5', color: '#fffaf0', intensity: 1.12 },
  light: { sky: '#f6fbff', ground: '#e3f4d6', intensity: 0.7, _comment: 'Soft and even: a side in shade is still its own colour.' },
  shadows: true,
  shadow: { extent: 8, mapSize: 3072, centre: at(0, 0, -AWAY), contact: 0.26, contactLift: 0.014, _comment: 'The stand and all that is on it.' },
  start: { position: at(0, EYE, 0), facing: 0 },
  props: [
    {
      build: 'studio', position: at(0, 0, 0), contact: false, castShadow: false,
      params: { color: '#9ddcfc', radius: 45, floor: 0.1 },
      _comment: 'The plain page. `dhoopbaarish` paints the weather\'s colour over it.',
    },
    {
      build: 'dhoopbaarish', position: at(0, TOP, -AWAY), contact: false,
      params: {
        eye: { x: 0, y: EYE - TOP, z: AWAY },
        names: JSON.stringify(STEPS.map(({ name }) => (name ? { en: name[0], hi: name[1], colour: name[2] } : null))),
        long: JSON.stringify(steps.map((step) => step.duration / 1000)),
      },
      _comment: 'The stand, the child, the sky and everything that happens.',
    },
  ],
};

await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps: ${steps.map((s) => s.duration).join(' ')}`);
