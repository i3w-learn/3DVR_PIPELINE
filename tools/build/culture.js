#!/usr/bin/env node
/**
 * Lay the "people of India" lesson out in the chaupal.
 *
 *   node tools/build/culture.js     rewrites app/lessons/evs-ukg-india-culture.json
 *
 * The place is app/stages/chaupal.json: the open place in the middle of a
 * village, where people meet. "Hello kids!" with three people standing
 * together; then ONE at a time, at their real height, two and a half metres
 * from the child: a woman with her hands joined in a namaste, an old man in
 * a turban, a woman in a saree. Then a tabla on a rug, a rangoli on the
 * swept earth, diyas lit at its corners, and the three people together
 * again: "we are all different, and still we are one."
 *
 * All three people are free realistic figures. The woman who says namaste
 * is the woman in the yellow saree with her arms bent by
 * tools/build/namaste.js, because no free figure stood that way.
 *
 * Nothing in the place or the lesson is the mark of one faith or one part of
 * the country: the place has no temple, mosque, church or gurdwara, and a
 * turban, a saree, a rangoli and a lamp are each worn, drawn or lit in many
 * states and by people of many faiths, which is what the sentences say.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every sentence after the greeting is the one
 * the lesson always had, in the same order, so only the first line is
 * recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { CULTURE_COLOURS, chaupalPlan } from '../../app/src/builders/india-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { lawnKit } from '../lib/lawn.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'evs-ukg-india-culture';
const plan = chaupalPlan();

/** Every word hung in the air. */
const WORDS = {
  our: { word: 'OUR', hindi: 'हमारा भारत', color: CULTURE_COLOURS.title, style: 'name' },
  india: { word: 'INDIA', hindi: 'हमारा भारत', color: CULTURE_COLOURS.title, style: 'name' },
  namaste: { word: 'NAMASTE', hindi: 'नमस्ते', color: CULTURE_COLOURS.namaste, style: 'name' },
  turban: { word: 'TURBAN', hindi: 'पगड़ी', color: CULTURE_COLOURS.turban, style: 'name' },
  saree: { word: 'SAREE', hindi: 'साड़ी', color: CULTURE_COLOURS.saree, style: 'name' },
  tabla: { word: 'TABLA', hindi: 'तबला', color: CULTURE_COLOURS.tabla, style: 'name' },
  rangoli: { word: 'RANGOLI', hindi: 'रंगोली', color: CULTURE_COLOURS.rangoli, style: 'name' },
  diya: { word: 'DIYA', hindi: 'दीया', color: CULTURE_COLOURS.diya, style: 'name' },
  we: { word: 'WE', hindi: 'हम सब एक हैं', color: CULTURE_COLOURS.one, style: 'name' },
  are: { word: 'ARE', hindi: 'हम सब एक हैं', color: CULTURE_COLOURS.one, style: 'name' },
  one: { word: 'ONE', hindi: 'हम सब एक हैं', color: CULTURE_COLOURS.one, style: 'name' },
};

/**
 * The things, and how tall each stands (`tall`, in metres). The people are
 * their real height. The tabla, the rangoli and the lamps are a good deal
 * larger than life, or they would be specks on the ground.
 */
const THINGS = {
  namaste: { model: 'realnamaste', tall: 1.6 },
  turban: { model: 'realturbanman', tall: 1.68 },
  saree: { model: 'realsareewoman', tall: 1.6 },
  rug: { model: 'realrug', tall: 0.03 },
  // A tabla is two drums: the small one (dayan) and the big one (bayan). The library has one drum, so the big one is the same drum made wider.
  dayan: { model: 'realtabla', tall: 0.78 },
  bayan: { model: 'realtabla', tall: 0.72, stretch: [1.3, 1, 1.3] },
  rangoli: { model: 'realrangoli', tall: 0.01 },
  lamp: { model: 'realdiyaone', tall: 0.36 },
};

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 13500, person: 8500, thing: 9000, rangoli: 11000, one: 11500 };

/** The checker counts everything placed, twice over for the sun shadows; a step shows one thing. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 170,
  distinctProps: 9,
  why:
    'The checker counts everything the lesson places at once, and twice over because the ground has sun shadows; a step shows one person or one thing and its name, and three people together only at the start and the end. ' +
    'Nine models stand round the place (two kinds of mango tree, three houses, the pump and its pots, a bench, banana plants, a fence) where a place is allowed four: ' +
    'a village is its houses, its pump and its tree, and with four it is a bare field. All are small: the heaviest is the pump, at five thousand triangles.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { thing, label, title, ids, strip } = lawnKit({ library, font, plan, words: WORDS, things: THINGS });

const { alone, row, floor } = plan;

/** A place for a name to hang with nothing under it: `top` is the height its card's foot is measured from. */
const over = (x, z, top) => ({ position: at(x, 0, z), top });

// One person at a time, in the middle.
const namaste = thing('namaste', 'namaste', alone);
const turban = thing('turbanMan', 'turban', alone);
const saree = thing('sareeWoman', 'saree', alone);

// The three together, for the first step and the last. Each is turned a little towards the middle.
const together = [
  thing('allTurban', 'turban', row[0], { rotation: '0 14 0' }),
  thing('allNamaste', 'namaste', row[1]),
  thing('allSaree', 'saree', row[2], { rotation: '0 -14 0' }),
];

// The tabla: its two drums side by side on a rug on the ground, as it is played.
const rug = thing('rug', 'rug', { x: floor.x, y: 0.03, z: floor.z + 0.3 }, { rotation: '0 90 0', scale: '1.3 1.3 1.3', castShadow: false, turn: undefined });
const dayan = thing('tablaSmall', 'dayan', { x: floor.x + 0.62, y: 0.05, z: floor.z + 0.3 });
const bayan = thing('tablaBig', 'bayan', { x: floor.x - 0.6, y: 0.05, z: floor.z + 0.3 }, { rotation: '0 150 0' });
// Its name hangs a little higher than the drums need, clear of the houses' roofs.
const tablaName = label('Tabla', 'tabla', over(floor.x, floor.z + 0.3, 1.5));

// The rangoli is drawn on the floor; its name hangs behind it, low.
const RANGOLI_WIDE = 3;
const rangoli = {
  id: 'rangoli', model: THINGS.rangoli.model,
  position: at(floor.x, 0.03, floor.z - 0.4), scale: at(RANGOLI_WIDE, RANGOLI_WIDE, RANGOLI_WIDE),
  arrive: 'pop', castShadow: false,
};
const behind = floor.z - 0.4 - RANGOLI_WIDE / 2 - 0.2;
const rangoliName = label('Rangoli', 'rangoli', over(floor.x, behind, plan.flatName - plan.word.name.gap));

// A lamp at each corner of the rangoli, and the lamps' name where the rangoli's was.
const corner = RANGOLI_WIDE / 2 - 0.05;
const lamps = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz], i) =>
  thing(`lamp${i + 1}`, 'lamp', { x: floor.x + sx * corner, y: 0.03, z: floor.z - 0.4 + sz * corner }, { rotation: `0 ${i * 90} 0`, arrive: { how: 'fall', from: 0.6, duration: 0.6 } }),
);
const diyaName = label('Diya', 'diya', over(floor.x, behind, plan.flatName - plan.word.name.gap));

const STEPS = [
  {
    say: { en: 'Hello kids! Many kinds of people live in India. Each has their own language, their own dress and their own festivals.', hi: 'नमस्ते बच्चो! भारत में बहुत तरह के लोग रहते हैं। सबकी अपनी भाषा, अपना पहनावा और अपने त्योहार हैं।' },
    length: LENGTH.hello, show: [...title('Title', { words: ['our', 'india'], hindi: 'हमारा भारत' }), ...together],
  },
  {
    say: { en: 'We join our hands and say namaste.', hi: 'हम हाथ जोड़कर नमस्ते करते हैं।' },
    length: LENGTH.person, show: [...label('Namaste', 'namaste', namaste), namaste],
  },
  {
    say: { en: 'In many places, people wear a turban on their head.', hi: 'कई जगह लोग सिर पर पगड़ी पहनते हैं।' },
    length: LENGTH.person, show: [...label('Turban', 'turban', turban), turban],
  },
  {
    say: { en: 'Many women wear a saree.', hi: 'बहुत-सी महिलाएँ साड़ी पहनती हैं।' },
    length: LENGTH.person, show: [...label('Saree', 'saree', saree), saree],
  },
  {
    say: { en: 'Our music is very old. This is the tabla.', hi: 'हमारा संगीत बहुत पुराना है। यह तबला है।' },
    length: LENGTH.thing, show: [...tablaName, rug, bayan, dayan],
  },
  {
    say: { en: 'At festivals we draw a rangoli in the courtyard…', hi: 'त्योहारों पर हम आँगन में रंगोली बनाते हैं…' },
    length: LENGTH.rangoli, show: [...rangoliName, rangoli],
  },
  {
    say: { en: '…and we light diyas.', hi: '…और दीये जलाते हैं।' },
    length: LENGTH.thing, show: [...diyaName, rangoli, ...lamps],
  },
  {
    say: { en: 'We are all different, and still we are one. We are all Indian.', hi: 'हम अलग-अलग हैं, फिर भी हम सब एक हैं। हम सब भारतीय हैं।' },
    length: LENGTH.one, show: [...title('One', { words: ['we', 'are', 'one'], hindi: 'हम सब एक हैं' }), ...together],
  },
];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const placed = new Map();
const keep = (list) => { for (const one of list) placed.set(one.id, one); return ids(list); };
for (const each of STEPS) step(each.say, each.length, { show: keep(each.show) });

const objects = strip([...placed.values()]);
const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'chaupal',
  notes:
    'The people of India, in the open place in the middle of a village (app/stages/chaupal.json). "Hello kids!" with three people standing together; then one at a time, at their real height: ' +
    'a woman with her hands joined in a namaste, an old man in a turban, a woman in a saree; then a tabla (both its drums, on a rug), a rangoli on the swept earth, diyas lit at its corners, and the three people together again. ' +
    'All three people are free realistic figures; the woman who says namaste is the woman in the yellow saree with her arms bent by tools/build/namaste.js. ' +
    'Nothing here is the mark of one faith or one part of the country, and the place has no place of worship in it: keep it so. ' +
    'Every sentence after the greeting is the old one. Words and layout both come from tools/build/culture.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
