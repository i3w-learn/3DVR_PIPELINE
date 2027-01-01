#!/usr/bin/env node
/**
 * "Sight words": one fresh morning on the way to school; ten little words that come again and again.
 *
 *   node tools/build/sightwords.js    rewrites app/stages/savera.json and app/lessons/eng-ukg-sight-words.json
 *
 * The child is to know the little word when it comes back. A wide green notice board always hangs at the same place; on it stands the sentence that is said, and
 * every word lights as the voice says it. At "Read the word" the little word leaves the sentence, whose gap stays to be seen, grows large, stands still and goes
 * home. Then the same word, chalked on the lane, begins to glow: there it is again.
 *
 *   1 the ten words, again and again    2 a red ball rolls out of the gate    3 the cat lies down on the mat    4 the dog runs    5 the girl jumps over the puddle
 *   6 the kite    7 they clap    8 through the gate of the school    9 the bag on the bench    10 they wave    11 a paper plane flies    12 all ten, one by one
 *
 * What is said is not changed by this tool and no step is shorter than it was: both are checked below. When a word is said stands in sightwords-times.json. After
 * steps 3, 5, 7, 9 and 11 the word is missing in the sentence and three look-alikes wait (GAME); that is written, never spoken. Place, people, animals:
 * app/src/builders/savera.js and its helpers.
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'eng-ukg-sight-words', STAGE = 'savera', LANGS = ['en', 'hi', 'mr', 'or'];
const TIMES = JSON.parse(await fs.readFile(new URL('./sightwords-times.json', import.meta.url), 'utf8'));
/** What each step had before this tool, in thousandths of a second: none may be shorter. The steps with a question are longer. */
const LEAST = [12000, 8500, 9000, 9000, 8000, 8500, 8000, 9000, 10500, 9500, 8000, 12000];
/** The sentence of each step as it is printed, and which of its words is the little one. */
const LINES = [null, ['The ball is red.', 0], ['The cat is on the mat.', 2], ['A dog runs.', 0], ['I can jump.', 0], ['I see the kite.', 1], ['We can clap.', 1], ['We go to school.', 1], ['My bag is on the bench.', 0], ['We wave to you.', 0], ['It can fly.', 0], null];
const TEN = ['the', 'is', 'a', 'I', 'see', 'can', 'go', 'my', 'we', 'it'], TITLE = 'Sight words';
/** After which step: the three words, which look alike, and which one is right. */
const GAME = { 3: [['in', 'is', 'it'], 1], 5: [['is', 'I', 'a'], 1], 7: [['see', 'the', 'can'], 2], 9: [['go', 'my', 'see'], 1], 11: [['it', 'is', 'a'], 0] };
const SAYS = { en: { ask: 'Which word is missing?', yes: 'Yes!', wrong: 'Look again!' }, hi: { ask: 'कौन सा शब्द छूट गया?', yes: 'हाँ!', wrong: 'फिर से देखो!' }, mr: { ask: 'कोणता शब्द राहिला?', yes: 'हो!', wrong: 'पुन्हा बघा!' }, or: { ask: 'କେଉଁ ଶବ୍ଦ ଛାଡ଼ିଗଲା?', yes: 'ହଁ!', wrong: 'ପୁଣି ଦେଖ!' } };
/** How long after its name the word is home again, and how long the question may take. */
const HOME = 3.7, ASKS = 8.2, REST = 1.2;

const by = (fn) => Object.fromEntries(LANGS.map((l) => [l, fn(l)])), said = (i, l) => TIMES.said[l][i - 1], up = (v) => Math.ceil(v * 2) / 2;
const LENGTH = LEAST.map((least, i) => { if (i === 0) return least; if (i === 11) return Math.max(least, 1000 * up(Math.max(...LANGS.map((l) => TIMES.end[l])) + 3)); const home = Math.max(...LANGS.map((l) => said(i, l))) + HOME; return Math.max(least, 1000 * up(home + (GAME[i + 1] ? ASKS + 0.3 : REST))); });
const plan = { title: TITLE, ten: TEN, steps: LEAST.map((_, i) => {
  if (i === 0) return { length: LENGTH[i] / 1000, at: by((l) => ({ little: TIMES.first[l][0], again: TIMES.first[l][1], learn: TIMES.first[l][2] })) }; if (i === 11) return { length: LENGTH[i] / 1000, at: by((l) => ({ each: TIMES.last[l], end: TIMES.end[l] })) };
  const [text, n] = LINES[i], g = GAME[i + 1], at = by((l) => ({ line: TIMES.line[TEN[i - 1]][l], read: TIMES.read[l][i - 1], said: said(i, l) })); for (const l of LANGS) if (at[l].line.length !== text.split(' ').length) throw new Error(`step ${i + 1}, ${l}: a time for every word`);
  return { length: LENGTH[i] / 1000, text, n, word: TEN[i - 1], at, ...(g ? { yours: by((l) => Number((at[l].said + HOME + 0.2).toFixed(2))), game: { cards: g[0], right: g[1], ...by((l) => SAYS[l]) } } : {}) };
}) };

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8'));
const stage = {
  id: STAGE,
  _comment: 'A lane between hedges on a fresh morning, from the gate of a cottage past a field to the gate of a school, for the lesson about sight words. All that is seen is the lesson\'s own (app/src/builders/savera.js and its helpers), which also turns the light and puts it back when it ends. WRITTEN BY tools/build/sightwords.js: change the place there, not here.',
  sky: { hdri: 'kutumb.jpg', intensity: 0.4, _comment: 'Only for the shine in eyes: the sky that is seen is the play\'s.' },
  sun: { position: '-7 5 6', color: '#ffd6a0', intensity: 3, _comment: 'Turned by the play.' },
  light: { sky: '#c4d2f2', ground: '#a8a878', intensity: 0.8 },
  shadows: true, shadow: { extent: 7, mapSize: 2048, centre: '0 1 -4', contact: 0 }, start: { position: '0 1.15 0', facing: 0 }, props: [],
};
const play = { id: 'sightPlay', build: STAGE, contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' }, steps = [];
for (const [i, s] of old.steps.entries()) { for (const lang of LANGS) await fs.access(path.join(AUDIO_DIR, lang, s.audio)); if (s.audio !== `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`) throw new Error(`step ${i + 1} would change what is said`); if (LENGTH[i] < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); steps.push({ ...s, duration: LENGTH[i], show: [play.id] }); }
const lesson = {
  ...old, stage: STAGE, music: musicOf('eng-ukg-sight-words'),
  notes:
    'One fresh morning on the way to school (app/stages/savera.json, app/src/builders/savera.js). A wide green notice board always hangs at the same place. On it stands the sentence that is said; every word lights as the voice says it. At "Read the word" the little word leaves the sentence, whose gap stays to be seen, grows large, stands still and goes home; then the same word, chalked on the lane, begins to glow. ' +
    'Each sentence happens: a red ball rolls out of the gate, the cat turns once and lies down on the mat, the dog runs, the girl jumps over a puddle, the two look up at their kite, they clap, they go through the gate of the school, the bag stands on the bench, they wave, a paper plane flies. In the last step the ten words stand on two boards and each lights as it is read. ' +
    'After steps 3, 5, 7, 9 and 11 the little word is missing in its sentence and three words that look alike can be chosen (written, never spoken); the right one answers by itself if nobody chooses. Words, layout and times come from tools/build/sightwords.js and tools/build/sightwords-times.json: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
