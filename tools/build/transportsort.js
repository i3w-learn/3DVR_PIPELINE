#!/usr/bin/env node
/**
 * Lay the transport touch game out on the lake road.
 *
 *   node tools/build/transportsort.js     rewrites app/lessons/eng-lkg-transport-sort.json
 *
 * The lesson before it (tools/build/transport.js) showed each thing in the
 * place it goes. This one asks. It is the `sort` template, the one where the
 * child answers: a thing is shown, the voice asks where it goes, and the
 * child touches the place.
 *
 * The three places are the real ones in front of the child, each marked by
 * its word standing in it: ROAD on the road, WATER on the lake, SKY in the
 * sky. Touching a word (or its Hindi card) is touching the place. The thing
 * asked about is NOT in its place, which would be the answer: it is a toy of
 * itself on a table on the pavement, a step in front of the child, rocking
 * slowly from side to side so it is seen to be a solid thing.
 *
 * "Hello kids!" comes first, as in every lesson: a step with no answer,
 * which the template allows (it shows, and does not ask). The six questions
 * are the ones the game always asked, in the same order, so only the
 * greeting is new; but it is a step more at the front, and a clip is named
 * after its step (eng-lkg-transport-sort-s02.mp3), so every clip's name
 * moves on by one.
 *
 * A wrong touch rings the thing for a moment and nothing else; the right one
 * is ringed and stays. Marathi and Odia come from raw/translations/.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { STAGE, WHY, lakeroad } from '../lib/lakeroad.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-lkg-transport-sort';

const HELLO = {
  en: 'Hello kids! Let us play a game. Where does each one go?',
  hi: 'नमस्ते बच्चो! चलो एक खेल खेलें। कौन सी गाड़ी कहाँ चलती है?',
};

const ASK = {
  en: (a) => `This is ${a}. Where does it go — on the road, on the water, or in the sky? Touch the right place.`,
  hi: (a) => `यह ${a} है। यह कहाँ चलती है — सड़क पर, पानी पर, या आसमान में? सही जगह को छुओ।`,
};

/**
 * The six rounds: the thing, how long its toy is in metres, where it goes,
 * and how it is named in the question. No two that follow each other go to
 * the same place.
 */
const ROUNDS = [
  { key: 'car', long: 0.95, goes: 'road', en: 'a car', hi: 'कार' },
  { key: 'boat', long: 1.0, goes: 'water', en: 'a boat', hi: 'नाव' },
  { key: 'aeroplane', long: 1.1, goes: 'sky', en: 'an aeroplane', hi: 'हवाई जहाज़' },
  { key: 'bus', long: 1.15, goes: 'road', en: 'a bus', hi: 'बस' },
  { key: 'helicopter', long: 1.0, goes: 'sky', en: 'a helicopter', hi: 'हेलीकॉप्टर' },
  { key: 'ship', long: 1.3, goes: 'water', en: 'a ship', hi: 'जहाज़' },
];

/**
 * The table the toy stands on: a wooden table made broad, on the pavement
 * between the child and the kerb. Its top is 0.7 m up, lower than the
 * child's eyes, so they look down on the toy and see its shadow on the wood;
 * and no lower, or a teacher looking straight ahead at a screen would not
 * see the toy at all. It stands a little to the right of the middle, which
 * keeps the toy's end clear of the word ROAD on the child's left.
 */
const TABLE = { model: 'realwoodtable', x: 0.35, z: -1.66, wide: 1.6, top: 0.7, deep: 0.7 };

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 8000, ask: 12000 };

/** Six toys, each counted twice for its shadow, and the place round them. */
const BUDGET = {
  triangles: 230000,
  drawCalls: 120,
  distinctProps: 11,
  why: WHY,
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const { toy, where, ids, strip } = lakeroad({ library, font });

const size = library[TABLE.model];
const table = {
  id: 'table', model: TABLE.model,
  position: at(TABLE.x, 0, TABLE.z),
  rotation: '0 0 0',
  scale: at(TABLE.wide / size.width, TABLE.top / size.height, TABLE.deep / size.depth),
};

const places = { road: where('road'), water: where('water'), sky: where('sky') };
const everywhere = [...Object.values(places).flat(), table];

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

// "Hello kids!": the three places with their words, and the table waiting. No answer: this step shows, it does not ask.
step(HELLO, LENGTH.hello, { show: ids(everywhere) });

const placed = [...everywhere];
for (const round of ROUNDS) {
  // A toy on the table, and a question. Touching the word of the place it goes to (or that word's Hindi card) is the answer.
  const it = toy(round.key, round.key, { x: TABLE.x, y: TABLE.top, z: TABLE.z }, round.long, { ring: 0.7 });
  placed.push(it);
  step(
    { en: ASK.en(round.en), hi: ASK.hi(round.hi) },
    LENGTH.ask,
    { show: ids([...everywhere, it]), answer: ids(places[round.goes]) },
  );
}

const objects = strip(placed);
const lesson = {
  id: old.id,
  template: 'sort',
  stage: STAGE,
  notes:
    'The touch game for the kinds of transport, on the same road beside the lake. "Hello kids!" first. ' +
    'Then six rounds: a toy car, boat, aeroplane, bus, helicopter or ship turns on a low table in front of the child, the voice asks where it goes, ' +
    'and the child touches the place: the word ROAD standing on the road, WATER on the lake, or SKY in the sky (the word or its Hindi card). ' +
    'The thing is shown as a toy and not in its place, because in its place it would be its own answer. ' +
    'Laid out by tools/build/transportsort.js with tools/lib/lakeroad.js.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
