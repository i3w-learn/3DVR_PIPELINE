#!/usr/bin/env node
/**
 * Lay "Numbers 1 to 100" out as one walk along a path of a hundred stones.
 *
 *   node tools/build/numberpath.js     writes app/stages/numberpath.json and the
 *                                      three counting lessons:
 *
 *   math-nur-count-1-20      "1." … "20."
 *   math-nur-count-21-50     "21 to 25.", "21." … "50."
 *   math-nur-count-51-100    "51 to 55.", "51." … "100."
 *
 * Asked for on the sheet as UKG Maths "Numbers 1 to 100": "A number path
 * through a park; the child walks along it." Every one of the hundred numbers
 * has the same layout, drawn and played by app/src/builders/hundredpath.js:
 *
 *   left     a smiling girl who hops on to the next stone as its number is said
 *   middle   the number, big and solid: its tens in blue, its ones in orange-red
 *   right    a frame of ten rows of ten, with one more bead for every number;
 *            a full row turns into a blue rod of ten
 *
 * The second lesson begins with her on stone 20 and twenty beads in the frame,
 * the third on stone 50 with fifty, so the three are one walk; each has its own
 * soft colour of page.
 *
 * 1 to 20 stands by itself and does not run on: the counting land goes to twenty
 * and no further. The second lesson runs on into the third, and that into the
 * touch game.
 *
 * What a step shows is read from what it says, so the two cannot differ. Every
 * step's words, clip and length are kept as they stand in the lesson: they were
 * written, translated and recorded (math-nur-numbers-1-10 plays some of these
 * clips). They used to be laid out on the counting board of number land by
 * tools/build/counting.js, which still makes math-nur-count-check.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { ROOT, lessonFile } from '../lib/paths.js';

const STAGE = 'numberpath';

/** The three lessons: the page (its colour overhead and at eye level) and what each runs on into. */
const LESSONS = [
  { id: 'math-nur-count-1-20', from: 1, upto: 20, page: ['#ffe9c2', '#fff3dc'] },
  { id: 'math-nur-count-21-50', from: 21, upto: 50, page: ['#cfe6fb', '#e6f3ff'], next: 'math-nur-count-51-100' },
  { id: 'math-nur-count-51-100', from: 51, upto: 100, page: ['#e2d6f8', '#f1eafd'], next: 'math-nur-count-check' },
];

const stage = {
  id: STAGE,
  _comment:
    'The page the walk from 1 to 100 is played on: one soft colour all round and nothing in it but a low lawn with a path of stepping stones, a girl, the number and a frame of beads. ' +
    'All of that, and the colour of the page (a warm cream, a pale sky, a pale lilac: one for each lesson), is drawn by `hundredpath` (app/src/builders/hundredpath.js); the studio here is only the wall behind it. ' +
    'WRITTEN BY tools/build/numberpath.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.42, _comment: 'Low: it is kept for a little shine on the digits and the beads; a bright sky washes their colours out.' },
  sun: { position: '-3.5 8 6', color: '#fff4e2', intensity: 1.35, _comment: 'To the child\'s left, in front and above: her face and the front of every stone are in the light, and shadows fall short, back and to the right.' },
  light: { sky: '#fffaf0', ground: '#e8e4d0', intensity: 0.7 },
  shadows: true,
  shadow: { extent: 6, mapSize: 2048, centre: '0 0 -2.4', contact: 0.3, contactLift: 0.012, _comment: 'Everything is on one lawn 5.2 m long.' },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: '#fff3dc', shade: '#8a7a5a', strength: 0, floor: 0.1 } },
  ],
};

/** One word for a step, from its English: "7." is 7, "21 to 25." is h21-25, the opening line is o21-50. */
function word(step, lesson) {
  const text = step.script.en.trim();
  let m = text.match(/^(\d+)\.$/);
  if (m) return m[1];
  m = text.match(/^(\d+) to (\d+)\.$/);
  if (m) return `h${m[1]}-${m[2]}`;
  if (/^Now let us count from /.test(text)) return `o${lesson.from}-${lesson.upto}`;
  throw new Error(`${lesson.id}: "${text}" is not a number, a line of five or the opening`);
}

for (const lesson of LESSONS) {
  const file = lessonFile(lesson.id);
  const old = JSON.parse(await fs.readFile(file, 'utf8'));
  const says = old.steps.map((step) => word(step, lesson));

  // Every number once, in order, none left out.
  const numbers = says.filter((w) => /^\d/.test(w)).map(Number);
  const want = Array.from({ length: lesson.upto - lesson.from + 1 }, (_, i) => lesson.from + i);
  if (numbers.join() !== want.join()) throw new Error(`${lesson.id} does not count ${lesson.from} to ${lesson.upto}`);

  const made = {
    id: lesson.id,
    template: 'identify',
    notes:
      `Counting from ${lesson.from} to ${lesson.upto}: part of one walk from 1 to 100 along a path of stepping stones (app/src/builders/hundredpath.js). ` +
      'A girl hops on to the next stone as its number is said; the number pops in, big and solid, its tens in blue and its ones in orange-red; and one more bead drops into a frame of ten rows of ten. ' +
      'The open row is orange-red like the ones; its tenth bead turns it into a blue rod, one ten. Every ten is a golden stone with a flag, a high jump and petals' +
      `${lesson.upto === 100 ? '; at a hundred the path ends at a garland gate, the whole square of beads shines and she dances' : ''}. ` +
      `${lesson.from > 1 ? `The lesson opens with her on stone ${lesson.from - 1} and ${lesson.from - 1} beads in the frame, as the lesson before it ended. A line such as "${lesson.from} to ${lesson.from + 4}." lights the next five stones one after another, each with its number on a card above. ` : ''}` +
      'Laid out by tools/build/numberpath.js, which keeps every step\'s words, clip and length: change the layout there.',
    stage: STAGE,
    objects: [{
      id: 'numberPath', build: 'hundredpath', contact: false, position: '0 0 0',
      params: { says: says.join(' '), top: lesson.page[0], low: lesson.page[1] },
    }],
    steps: old.steps.map(({ script, audio, duration }) => ({ show: ['numberPath'], duration, script, audio })),
    ...(lesson.next ? { next: lesson.next } : {}),
  };
  await fs.writeFile(file, `${JSON.stringify(made, null, 2)}\n`);
  console.log(`${path.relative(ROOT, file)}: ${made.steps.length} steps, ${says.join(' ')}`);
}
await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
