#!/usr/bin/env node
/**
 * Stand the birds and animals of the "sounds" lesson round the bird garden.
 *
 *   npm run content:sounds     rewrites app/lessons/eng-nur-bird-animal-sounds.json
 *
 * The lesson where the child leads (template `explore`): eight birds and
 * animals stand in the garden at once (app/stages/birdgarden.json), and the
 * one the child looks at says its name and makes its sound. So there is no
 * one thing in the middle: they stand in an arc in front of the child, each
 * far enough from the next that a gaze picks one, and each on the lawn in the
 * sun with its own shadow.
 *
 * Nobody stands straight ahead, and nobody sits on the tree stump there: a
 * look that rests on an animal for a moment chooses it, and a child begins
 * the lesson looking straight ahead, so an owl on the stump would hoot over
 * "Hello kids!" every time.
 *
 * Each animal keeps its own line, clip and sound from the lesson file; this
 * tool only says where it stands and how big it is. The four step lines are
 * written HERE in English and Hindi; the first now greets ("Hello kids!"), so
 * it alone is recorded again.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'eng-nur-bird-animal-sounds';

/**
 * Where each stands: `angle` degrees right of straight ahead (minus is left),
 * `away` metres from the child, and `long`, its longest side in metres. All
 * are bigger than life, the birds most of all, or a sparrow four metres off
 * is a dot; the dog is still the biggest and the sparrow the smallest.
 */
const PLACES = {
  // The crow's longest side is its spread wings; with them folded it is half that.
  crow: { angle: -68, away: 3.7, long: 2.1 },
  duck: { angle: -51, away: 4.2, long: 1.05 },
  dog: { angle: -34, away: 4.9, long: 1.9 },
  sparrow: { angle: -17, away: 2.9, long: 0.75 },
  cat: { angle: 17, away: 3.5, long: 1 },
  pigeon: { angle: 32, away: 4, long: 0.9 },
  parrot: { angle: 49, away: 3.7, long: 1.25 },
  owl: { angle: 66, away: 4, long: 1.1 },
};

/** How far past facing the child each is turned, so the child sees its side as well as its face. */
const SIDE_ON = 30;

/** The four lines the teacher plays. Each is an invitation; the animals do the talking. */
const LINES = [
  {
    length: 12500,
    say: { en: 'Hello kids! Every bird and animal has its own voice. Look at one, and listen.', hi: 'नमस्ते बच्चो! हर पक्षी और जानवर की अपनी आवाज़ होती है। किसी को देखो, और सुनो।' },
  },
  { length: 10000, say: { en: 'What does the crow say? Find it and see.', hi: 'कौआ कैसे बोलता है? उसे ढूँढ़ो।' } },
  { length: 10000, say: { en: 'Now find the cat.', hi: 'अब बिल्ली को ढूँढ़ो।' } },
  { length: 10000, say: { en: 'Who says hoo, hoo? Find out!', hi: 'कौन हू-हू करता है? ढूँढ़ो!' } },
];

/** The checker counts everything placed, twice over because the garden has sun shadows; the garden itself needs more than four models. */
const BUDGET = {
  triangles: 330000,
  drawCalls: 160,
  distinctProps: 11,
  why:
    'Eight birds and animals stand in the garden at once, because the child chooses which to look at; the checker counts them twice over because the garden has sun shadows. ' +
    'The garden is the bird lesson\'s (tree stump, mango tree, bird bath, bird table, lotus, boulder, fern, fence, sunflower, bamboo, far trees), more than the four models a place is allowed: a garden of one kind of thing is a lawn.',
};

const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const tables = await loadTables();

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));

const objects = old.objects.map((animal) => {
  const place = PLACES[animal.id];
  if (!place) throw new Error(`no place in the garden for ${animal.id}`);
  const size = library[animal.model];
  if (!size) throw new Error(`${animal.model} is not in the library`);

  const grown = Math.round((place.long / Math.max(size.width, size.depth, size.height)) * 100) / 100;
  const turn = (place.angle * Math.PI) / 180;
  const stood = {
    position: at(place.away * Math.sin(turn), 0, -place.away * Math.cos(turn)),
    rotation: `0 ${Math.round(-place.angle - Math.sign(place.angle) * SIDE_ON)} 0`,
  };
  // The ring that lights round the one the child chose: a little wider than the animal.
  const ring = Math.round(((Math.max(size.width, size.depth) * grown) / 2 + 0.1) * 100) / 100;
  // A walker keeps to a patch no wider than the gap to its neighbours.
  const wander = animal.wander ? { ...animal.wander, radius: Math.min(animal.wander.radius, 0.7) } : undefined;

  const { position, rotation, scale, ring: was, wander: walked, ...kept } = animal;
  return { ...kept, ...stood, scale: at(grown, grown, grown), ring, ...(wander ? { wander } : {}) };
});

const { steps, add: step } = stepsFor(LESSON, tables, old);
for (const line of LINES) step(line.say, line.length, {});

const lesson = {
  id: old.id,
  template: 'explore',
  stage: 'birdgarden',
  notes:
    'Eight birds and animals in the bird garden at once, in an arc in front of the child; the one the child looks at says its name and makes its sound. ' +
    '"Hello kids!" first, then three invitations ("What does the crow say? Find it and see."). All stand on the lawn in the sun, and nobody stands straight ahead, where a child\'s first look would choose it before the greeting ends. ' +
    'Each animal\'s own line, clip and sound are kept in this file; where it stands and how big it is come from `npm run content:sounds` (tools/build/sounds.js).',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
