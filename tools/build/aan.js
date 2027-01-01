#!/usr/bin/env node
/**
 * Lay out "A or an": an old carpenter's yard under an apple tree with two gates, a yellow one for A, a blue one for AN.
 *
 *   node tools/build/aan.js    writes app/stages/kiwaad.json and app/lessons/eng-ukg-a-an.json
 *
 * One play (app/src/builders/kiwaad.js and its helpers) does everything; what it needs to know stands here: what is said, which thing belongs to which gate, how long each step is, and the seconds at which each of the
 * four voices says a name, a letter, A or AN (tools/build/aan-times.json, measured in the clips). The words said are what the lesson has always said, so the clips are the old ones; no step is shorter than it was.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { lasts } from '../../app/src/builders/kiwaad-raah.js';
import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';
import { lessonText } from '../lib/score.js';

const LESSON = 'eng-ukg-a-an';
const STAGE = 'kiwaad';
const tables = await loadTables();
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools/build/aan-times.json'), 'utf8'));

/** The eight things in the order they come: the article, its meaning in Hindi, how long the step was at least. */
const THINGS = [
  { kind: 'apple', art: 'AN', mean: 'एक सेब', least: 9000 }, { kind: 'ball', art: 'A', mean: 'एक गेंद', least: 9000 }, { kind: 'egg', art: 'AN', mean: 'एक अंडा', least: 9000 }, { kind: 'cat', art: 'A', mean: 'एक बिल्ली', least: 9000 },
  { kind: 'umbrella', art: 'AN', mean: 'एक छाता', least: 9500 }, { kind: 'dog', art: 'A', mean: 'एक कुत्ता', least: 9000 }, { kind: 'owl', art: 'AN', mean: 'एक उल्लू', least: 9500 }, { kind: 'kite', art: 'A', mean: 'एक पतंग', least: 9000 },
];
const lines = ({ kind, art, mean }) => { const An = art === 'AN' ? 'An' : 'A', Name = kind[0].toUpperCase() + kind.slice(1), first = Name[0]; return { en: `${An} ${kind}. ${Name} begins with ${first}, so we say ${art}.`, hi: `${An} ${kind} — ${mean}। ${Name}, ${first} से शुरू होता है, इसलिए हम ${art} कहते हैं।` }; };
const STEPS = [
  { act: 'hello', times: TIMES.hello, length: 11500, say: { en: 'Hello kids! Before a naming word we say A or AN. Let\'s learn when!', hi: 'नमस्ते बच्चो! संज्ञा शब्द से पहले हम A या AN कहते हैं। चलो सीखें, कब!' } },
  { act: 'rule', times: TIMES.rule, length: 12000, say: { en: 'When a word begins with A, E, I, O or U, we say AN. With the other letters, we say A.', hi: 'जब कोई शब्द A, E, I, O या U से शुरू होता है, तो हम AN कहते हैं। बाकी अक्षरों के साथ हम A कहते हैं।' } },
  ...THINGS.map((q) => { const times = TIMES[q.kind], late = Math.max(...Object.values(times.beat).map((b) => b[1])) * 1000; return { act: 'thing', thing: q.kind, art: q.art, word: q.kind.toUpperCase(), times, length: Math.max(q.least, Math.ceil((late + lasts(q.kind) * 1000) / 100) * 100), say: lines(q) }; }),
  { act: 'goodbye', times: TIMES.bye, order: TIMES.bye.order, length: 13000, say: { en: 'A ball, a cat, a dog, a kite. An apple, an egg, an umbrella, an owl. Well done, kids!', hi: 'A ball, A cat, A dog, A kite. An apple, An egg, An umbrella, An owl. शाबाश बच्चो!' } },
];

const stage = {
  id: STAGE,
  _comment:
    'An old carpenter\'s yard under an apple tree in the low gold of a late afternoon, for "A or an" (किवाड़: a door). All that is seen is the lesson\'s own (app/src/builders/kiwaad.js and its helpers); it also turns the sun and the light of the sky ' +
    'and puts them back when it ends. WRITTEN BY tools/build/aan.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes, brass and wet things: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 8 5', color: '#ffd9a4', intensity: 2.9, _comment: 'Turned by the lesson.' },
  light: { sky: '#d5e0f5', ground: '#b09a68', intensity: 1.3 },
  fog: { color: '#f0d8b0', near: 16, far: 190 },
  shadows: true,
  shadow: { extent: 4, mapSize: 2048, centre: '0 1.2 -3', contact: 0 },
  start: { position: '0 1.12 0', facing: 0 },
  props: [],
};

const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null);
const { steps, add: step } = stepsFor(LESSON, tables, old);
const plan = { steps: STEPS.map(({ say, length, ...s }) => ({ ...s, length: length / 1000 })) };
const play = { id: 'kiwaadPlay', build: 'kiwaad', contact: false, castShadow: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
for (const s of STEPS) step(s.say, s.length, { show: [play.id] });

/* nothing that is said may change, no step may become shorter */
if (old) for (const [i, s] of steps.entries()) { const o = old.steps[i]; if (JSON.stringify(o.script) !== JSON.stringify(s.script) || o.audio !== s.audio) throw new Error(`step ${i + 1}: the words or the clip would change`); if (s.duration < o.duration) throw new Error(`step ${i + 1}: shorter than before (${s.duration} < ${o.duration})`); }

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('eng-ukg-a-an'),
  ...(old?.next ? { next: old.next } : {}),
  notes:
    '"A or an" as a play in an old carpenter\'s yard (app/src/builders/kiwaad.js): two gates, a yellow one for A, a blue one for AN, each with lanterns that carry its letters. A thing comes on the cart and does something of its own; the first letter of its word lights, ' +
    'the light runs to the right gate, the gate opens, A or AN comes out and stands before the word with one clear gap. After the letter there is a free moment: a child who touches the right gate opens it; the wrong one only rattles; without a touch it opens in time. ' +
    'The words said are what the lesson has always said, so the clips are the old ones; the moments of each voice are in tools/build/aan-times.json. Words, times and layout come from tools/build/aan.js: change them there.',
  objects: [play],
  steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, lessonText(lesson));
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
