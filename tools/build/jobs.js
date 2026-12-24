#!/usr/bin/env node
/**
 * Lay the "jobs and their tools" lesson out in the town square.
 *
 *   node tools/build/jobs.js     rewrites app/lessons/evs-lkg-professions.json
 *
 * The second lesson taught in the square of a small town
 * (app/stages/townsquare.json; the people who help us are the first, see
 * tools/build/helpers.js). "Hello kids!" first, with all five people standing
 * in the square together. Then each of them twice: alone in the middle with
 * their name over them ("This is a doctor."), and then with the tool of their
 * job beside them and the name of the tool in the air ("The doctor listens
 * to our heartbeat with a stethoscope.").
 *
 * A small tool (the stethoscope, the book, the letter) is shown much bigger
 * than life, leaning on a low stand beside the person so the child sees its
 * face and it throws a shadow. A tractor and a fire engine stand on the
 * paving behind the person, at their real size.
 *
 * The words are written HERE, in English and Hindi (`say`); Marathi and Odia
 * come from raw/translations/. Every line after the greeting is the old
 * lesson's line, word for word, so it keeps the voice already recorded for it.
 * A clip is named after its step (evs-lkg-professions-s03.mp3), so adding or
 * moving a step means recording again from that step on.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { SQUARE_COLOURS, squarePlan } from '../../app/src/builders/square-plan.js';
import { loadFont, loadTables, stepsFor } from '../lib/board.js';
import { signs } from '../lib/clearing.js';
import { LIBRARY_FILE, ROOT, lessonFile } from '../lib/paths.js';
import { at, cap } from '../lib/shelf.js';
import { PEOPLE, people, rows } from '../lib/square.js';

const LESSON = 'evs-lkg-professions';

/**
 * The five jobs, in the order the lesson says them: who does it, the line
 * that names them, and their tool with the line that says what it is for.
 *
 * A tool on the stand is `long` metres on its longest side and leans back
 * `lean` degrees from lying flat, so its face is towards the child; `across`
 * turns it first so that its long side runs from left to right, and `settle`
 * lowers one whose underside is not flat, by that many metres. A tool on the
 * ground stands `right` and `near` metres from the middle of the square,
 * turned `face` degrees, at `grown` times its real size.
 */
const JOBS = [
  {
    who: 'doctor',
    say: { en: 'This is a doctor.', hi: 'यह डॉक्टर हैं।' },
    tool: {
      // `settle`: its tubes curl up off the flat the sum below takes it for, so it hung 3 cm over the stand.
      id: 'stethoscope', model: 'realstethoscope', word: 'STETHOSCOPE', hindi: 'स्टेथोस्कोप', long: 0.95, lean: 62, across: true, settle: 0.03,
      say: { en: 'The doctor listens to our heartbeat with a stethoscope.', hi: 'डॉक्टर स्टेथोस्कोप से हमारी धड़कन सुनते हैं।' },
    },
  },
  {
    who: 'teacher',
    say: { en: 'This is a teacher.', hi: 'यह शिक्षिका हैं।' },
    tool: {
      id: 'book', model: 'realbook', word: 'BOOK', hindi: 'किताब', long: 0.72, lean: 72,
      say: { en: 'The teacher teaches from a book.', hi: 'शिक्षिका किताब से पढ़ाती हैं।' },
    },
  },
  {
    who: 'postman',
    say: { en: 'This is a postman.', hi: 'यह डाकिया हैं।' },
    tool: {
      id: 'letter', model: 'realenvelope', word: 'LETTER', hindi: 'चिट्ठी', long: 0.9, lean: 66,
      say: { en: 'The postman brings letters.', hi: 'डाकिया चिट्ठियाँ लाते हैं।' },
    },
  },
  {
    who: 'farmer',
    say: { en: 'This is a farmer.', hi: 'यह किसान हैं।' },
    tool: {
      id: 'tractor', model: 'realtractor', word: 'TRACTOR', hindi: 'ट्रैक्टर', right: 3.2, near: -3.3, face: 42, grown: 1,
      say: { en: 'The farmer ploughs the field with a tractor.', hi: 'किसान ट्रैक्टर से खेत जोतते हैं।' },
    },
  },
  {
    who: 'firefighter',
    say: { en: 'This is a firefighter.', hi: 'यह दमकलकर्मी हैं।' },
    tool: {
      id: 'fireengine', model: 'realfiretruck', word: 'FIRE ENGINE', hindi: 'दमकल', right: 4.3, near: -5.6, face: 60, grown: 0.85,
      say: { en: 'The firefighter goes to put out fires in a fire engine.', hi: 'दमकलकर्मी दमकल की गाड़ी से आग बुझाने जाते हैं।' },
    },
  },
];

/** "Hello kids!": the title, and all five standing in the square together. */
const HELLO = {
  word: 'JOBS',
  hindi: 'काम',
  say: {
    en: 'Hello kids! Everybody has a job to do, and every job has its own tools.',
    hi: 'नमस्ते बच्चो! हर कोई अपना काम करता है, और हर काम का अपना औज़ार होता है।',
  },
};

/** The low wooden stand a small tool leans on. */
const STAND = 'realchowki';

/** How long a step stays up, in milliseconds; `content:timing` lengthens any its clip outlasts. */
const LENGTH = { hello: 10500, person: 6000, tool: 8000 };

/** Every person is placed twice (alone, and in the row of five) and a step shows five at most; the square needs thirteen models. */
const BUDGET = {
  triangles: 420000,
  drawCalls: 200,
  distinctProps: 13,
  why:
    'Each of the five people is placed twice, alone in the middle and in the row of five, and all five tools are placed, but a step shows five people at most and usually one person and one tool; ' +
    'the checker counts everything at once, and twice over because the square has sun shadows. ' +
    'The firefighter is seventeen pieces and the tractor nine, which is most of what takes the count of pieces past the helpers lesson in the same square. ' +
    'Thirteen models stand round the square (five different houses, a yard wall, mango trees near and far, a palm, a snack cart, an auto, a hand pump and potted plants) ' +
    'where a place is allowed four: a town square whose houses are all one house is a film set, and the child can look all the way round. ' +
    'The houses are a few hundred to two thousand triangles each, and the thirteen together are under 6 MB.',
};

const plan = squarePlan();
const library = JSON.parse(await fs.readFile(LIBRARY_FILE, 'utf8')).models;
const font = await loadFont();
const tables = await loadTables();
const sign = signs(font, plan);
const person = people(library, plan);
const row = rows(library, plan);

const sized = (model) => {
  if (!library[model]) throw new Error(`${model} is not in the library`);
  return library[model];
};

/** The stand, to the right of the person. */
const stand = {
  id: 'stand', model: STAND,
  position: at(plan.stool.x, plan.stand.top, plan.stool.z),
  rotation: '0 -8 0',
  scale: at(plan.stool.scale, plan.stool.scale, plan.stool.scale),
  arrive: 'pop',
};
const standTop = sized(STAND).height * plan.stool.scale;

/** A tool: leaning on the stand, or standing on the paving behind the person. */
function tool(spec) {
  const size = sized(spec.model);
  if (spec.long == null) {
    return {
      id: spec.id, model: spec.model,
      position: at(plan.stand.x + spec.right, plan.stand.top, plan.stand.z + spec.near),
      rotation: `0 ${spec.face} 0`,
      scale: at(spec.grown, spec.grown, spec.grown),
      arrive: 'pop',
    };
  }
  const grown = Math.floor((spec.long / Math.max(size.width, size.depth)) * 100) / 100;
  // The side that is lifted as the tool leans back: its depth, or its width if it was turned across first.
  const lifted = (spec.across ? size.width : size.depth) * grown;
  const lean = (spec.lean * Math.PI) / 180;
  return {
    id: spec.id, model: spec.model,
    // Its near edge rests on the stand, a little in front of the stand's middle, and the rest leans back from there.
    position: at(plan.stool.x, standTop + (lifted / 2) * Math.sin(lean) - (spec.settle ?? 0), plan.stool.z + 0.02),
    rotation: spec.across ? `0 90 ${spec.lean}` : `${spec.lean} 0 0`,
    scale: at(grown, grown, grown),
    arrive: 'pop',
  };
}

const file = lessonFile(LESSON);
const old = JSON.parse(await fs.readFile(file, 'utf8'));
const { steps, add: step } = stepsFor(LESSON, tables, old);

const together = row('row', JOBS.map((job) => job.who));
const title = sign('Hello', HELLO.word, HELLO.hindi, SQUARE_COLOURS.hello);
const objects = [...title, ...together, stand];

// "Hello kids!": the title, and the five together.
step(HELLO.say, LENGTH.hello, { show: [...title, ...together].map((thing) => thing.id) });

for (const job of JOBS) {
  const name = cap(job.who);
  const label = sign(name, PEOPLE[job.who].word, PEOPLE[job.who].hindi, SQUARE_COLOURS[job.who]);
  const toolLabel = sign(cap(job.tool.id), job.tool.word, job.tool.hindi, SQUARE_COLOURS[job.who]);
  objects.push(...label, person(job.who, job.who), ...toolLabel, tool(job.tool));

  // "This is a doctor.": the one person, and their name over them.
  step(job.say, LENGTH.person, { show: [...label.map((thing) => thing.id), job.who] });

  // "The doctor listens to our heartbeat with a stethoscope.": the person, their tool beside them, and the tool's name.
  const beside = job.tool.long == null ? [job.tool.id] : ['stand', job.tool.id];
  step(job.tool.say, LENGTH.tool, { show: [...toolLabel.map((thing) => thing.id), job.who, ...beside] });
}

const lesson = {
  id: old.id,
  template: 'identify',
  stage: 'townsquare',
  notes:
    'Five jobs and the tool of each, in the square of a small town. "Hello kids!" first, with all five people standing in the square together. ' +
    'Then each person alone in the middle with their name in the air (DOCTOR, TEACHER, POSTMAN, FARMER, FIREFIGHTER), ' +
    'and then with their tool beside them and the name of the tool in the air (STETHOSCOPE, BOOK, LETTER, TRACTOR, FIRE ENGINE): ' +
    'a small tool much bigger than life, leaning on a low stand; the tractor and the fire engine on the paving behind. ' +
    'Words and layout both come from tools/build/jobs.js: change them there.',
  budget: BUDGET,
  objects,
  steps,
};
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps`);
