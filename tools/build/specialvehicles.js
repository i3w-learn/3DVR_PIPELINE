#!/usr/bin/env node
/**
 * Lay the "vehicles that do a special job" lesson out on the lake road.
 *
 *   node tools/build/specialvehicles.js     rewrites app/lessons/evs-lkg-special-vehicles.json
 *
 * The same road beside the lake the kinds of transport are taught on
 * (app/stages/lakeroad.json, tools/build/transport.js). "Hello kids!", then
 * ONE vehicle at a time: it drives up along the road and stops in front of
 * the child, alone, with its name in solid letters and in Hindi over it,
 * while the voice says what its job is. Police car, ambulance, fire engine,
 * school bus, bulldozer. The last step is the one rule the lesson teaches:
 * the ambulance and the fire engine come along the road together, and
 * everybody makes way for them.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. A clip is named after its step
 * (evs-lkg-special-vehicles-s03.mp3). Every sentence but the first is the
 * one the lesson always had, in the same order, so only the greeting is
 * recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, WHY, lakeroad } from '../lib/lakeroad.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-special-vehicles';

/** "Hello kids!": the title over the empty road. */
const HELLO = {
  word: 'SPECIAL VEHICLES',
  hindi: 'ख़ास गाड़ियाँ',
  color: '#c62828',
  say: { en: 'Hello kids! Some vehicles do a special job. Let us look at them.', hi: 'नमस्ते बच्चो! कुछ गाड़ियाँ ख़ास काम करती हैं। चलो उन्हें देखें।' },
};

/** The five vehicles, in the order the lesson says them, and what is said of each. */
const VEHICLES = [
  { key: 'policecar', say: { en: 'This is a police car. The police come in it to help us.', hi: 'यह पुलिस की गाड़ी है। पुलिस इसमें हमारी मदद के लिए आती है।' } },
  { key: 'ambulance', say: { en: 'This is an ambulance. It takes sick people to hospital quickly.', hi: 'यह एम्बुलेंस है। यह बीमार लोगों को जल्दी अस्पताल ले जाती है।' } },
  { key: 'fireengine', say: { en: 'This is a fire engine. It goes to put out fires.', hi: 'यह दमकल है। यह आग बुझाने जाती है।' } },
  { key: 'schoolbus', say: { en: 'This is a school bus. It takes children to school.', hi: 'यह स्कूल बस है। यह बच्चों को स्कूल ले जाती है।' } },
  { key: 'bulldozer', say: { en: 'And this is a bulldozer. It pushes earth and helps to build roads.', hi: 'और यह बुलडोज़र है। यह मिट्टी हटाता है और सड़क बनाने में मदद करता है।' } },
];

/**
 * The last step: the two that sound a siren, coming along the far lane one
 * behind the other, the ambulance in front. `x` is where each stops.
 */
const SIREN = {
  say: { en: 'When an ambulance or a fire engine sounds its siren, everybody makes way.', hi: 'जब एम्बुलेंस या दमकल का सायरन बजे, तो सब उसे रास्ता देते हैं।' },
  pair: [
    { key: 'ambulance', as: 'ambulanceToo', x: 3.9 },
    { key: 'fireengine', as: 'fireengineToo', x: -3.3 },
  ],
};

/**
 * How long a step stays up, in milliseconds; `content:timing` lengthens any
 * its clip outlasts. A vehicle takes three or four seconds to drive up, and
 * the steps the lesson always had are longer than these and keep their time.
 */
const LENGTH = { hello: 9500, vehicle: 8500, siren: 10000 };

/** Five vehicles and a second ambulance and fire engine, all on the road with shadows, and the place round them. */
const BUDGET = {
  triangles: 275000,
  drawCalls: 105,
  distinctProps: 11,
  why: WHY,
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, name, title, ids, strip } = lakeroad({ library, font });

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the title, over the road the vehicles will come along.
const heading = title('Title', HELLO.word, HELLO.hindi, HELLO.color);
const placed = [...heading];
step(HELLO.say, LENGTH.hello, { show: ids(heading) });

for (const { key, say } of VEHICLES) {
  // "This is a police car.": the one vehicle, driven up and stopped, and its name over it.
  const it = thing(key, key);
  const named = [it, ...name(key, it)];
  placed.push(...named);
  step(say, LENGTH.vehicle, { show: ids(named) });
}

// "…everybody makes way.": the ambulance and the fire engine together, each under its name.
const pair = SIREN.pair.flatMap(({ key, as, x }) => {
  const it = thing(as, key);
  // Moved along the road from the middle to where this one of the two stops.
  const [, y, z] = it.position.split(' ');
  const moved = { ...it, position: `${x} ${y} ${z}`, x };
  return [moved, ...name(key, moved, as)];
});
placed.push(...pair);
step(SIREN.say, LENGTH.siren, { show: ids(pair) });

const objects = strip(placed);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: STAGE,
  notes:
    'Vehicles that do a special job, on the road beside the lake the kinds of transport are taught on. "Hello kids!" first, under the title. ' +
    'Then one vehicle at a time drives up along the road and stops in front of the child, alone, with its name over it in solid letters and in Hindi, while the voice says its job: ' +
    'police car, ambulance, fire engine, school bus, bulldozer. Last, the ambulance and the fire engine come along together: when they sound a siren, everybody makes way. ' +
    'Laid out by tools/build/specialvehicles.js with tools/lib/lakeroad.js: change words and places there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
