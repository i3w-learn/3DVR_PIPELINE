#!/usr/bin/env node
/**
 * Lay out the Hindi words of three letters as a morning on the river, and write its place.
 *
 *   node tools/build/teenakshar.js     writes app/stages/nauka.json and app/lessons/hin-ukg-teen-akshar.json
 *
 * A boatman's boy, six years old, stands at the bow of a small wooden boat. Letters of lacquered wood swim in the river. Each word is two steps:
 *
 *   "Look: क, म, ल."                    the three letters come up out of the water, each at its sound
 *   "Together they make कमल, a lotus."  they slide together and click, a light runs along their one top line, the word lifts out of the water, dripping,
 *                                       and the thing it names comes true under it
 *
 * Each word has its own place on the bank and its own hour (app/src/builders/nauka-jagah.js, nauka-gagan.js): the lotus bay at sunrise, the white salt pans, the duck
 * pond at noon, the sand bank of the crocodile, the honey tree in late gold, the palace at dusk.
 *
 * When each letter and word is spoken, in each of the four languages, stands in tools/build/teenakshar-times.json. What is said and its recordings are the
 * lesson's own: they are read out of the lesson file as it stands and written back (checked below). No step is shorter than it was. The play is
 * app/src/builders/nauka.js with its helpers. (The page before this one was app/stages/teenmanch.json with app/src/builders/wordjoin.js; those files are kept.)
 */
import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { AUDIO_DIR, ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'hin-ukg-teen-akshar', STAGE = 'nauka', LANGS = ['en', 'hi', 'mr', 'or'], r2 = (v) => Math.round(v * 100) / 100;
/** The words, what each means, and what is said (the lesson must agree). `place`: where on the bank, `kind`: what happens . */
const WORDS = [
  { word: 'कमल', means: 'lotus', place: 0, kind: 'kamal', look: 'Look: क, म, ल.', join: 'Together they make कमल — a lotus.', ask: { missing: 1, cards: ['श', 'म', 'ब'], right: 1, lamp: 0 } },
  { word: 'नमक', means: 'salt', place: 1, kind: 'namak', look: 'Look: न, म, क.', join: 'Together they make नमक — salt.' },
  { word: 'बतख', means: 'duck', place: 2, kind: 'batakh', look: 'Look: ब, त, ख.', join: 'Together they make बतख — a duck.', ask: { missing: 2, cards: ['ख', 'म', 'भ'], right: 0, lamp: 1 } },
  { word: 'मगर', means: 'crocodile', place: 3, kind: 'magar', look: 'Look: म, ग, र.', join: 'Together they make मगर — a crocodile.', ask: { missing: 0, cards: ['ल', 'ख', 'म'], right: 2, lamp: 2 } },
  { word: 'शहद', means: 'honey', place: 4, kind: 'shahad', look: 'Look: श, ह, द.', join: 'Together they make शहद — honey.', ask: { missing: 1, cards: ['ल', 'ह', 'ख'], right: 1, lamp: 3 } },
  { word: 'भवन', means: 'building', place: 5, kind: 'bhavan', look: 'Look: भ, व, न.', join: 'Together they make भवन — a building.', ask: { missing: 1, cards: ['व', 'ग', 'श'], right: 0, lamp: 4 }, finale: true },
];
const SAYS = ['Hello kids! Let us make words with three letters.', ...WORDS.flatMap((w) => [w.look, w.join])];
/** When something falls into his hand and when he tastes it, seconds after the word. */
const TASTE = { namak: [1.9, 3.9], shahad: [3.3, 5.3] };
/** How long each step was before; it never gets shorter. */
const LEAST = [7.5, ...WORDS.flatMap(() => [6.5, 8])];
/** The game: written, never spoken. */
const ASK = { en: { ask: 'Which letter?', yes: 'Yes!', wrong: 'Look once more!' }, hi: { ask: 'कौन सा अक्षर?', yes: 'हाँ!', wrong: 'फिर से देखो!' }, mr: { ask: 'कोणते अक्षर?', yes: 'हो!', wrong: 'पुन्हा बघ!' }, or: { ask: 'କେଉଁ ଅକ୍ଷର?', yes: 'ହଁ!', wrong: 'ଆଉଥରେ ଦେଖ!' } };

const TIMES = JSON.parse(await fs.readFile(new URL('./teenakshar-times.json', import.meta.url), 'utf8')), at = (n) => TIMES[`s${String(n).padStart(2, '0')}`], run = promisify(execFile);
const CLIPS = await Promise.all(SAYS.map((_, i) => Promise.all(LANGS.map((lang) => run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${String(i + 1).padStart(2, '0')}.mp3`)]).then(({ stdout }) => r2(Number(stdout)))))));
const each = (fn) => Object.fromEntries(LANGS.map((l, q) => [l, fn(l, q)]));

const plan = { words: WORDS.map(({ word, means }) => ({ word, means })), steps: SAYS.map((_, i) => {
  const T = at(i + 1), clip = Math.max(...CLIPS[i]);
  if (!i) return { kind: 'hello', place: 0, word: 0, length: 9.5, say: each((l, q) => ({ three: T.three[l], end: CLIPS[i][q] })) };
  const n = (i - 1) >> 1, w = WORDS[n]; if (i % 2) return { kind: 'look', place: w.place, word: n, length: Math.max(LEAST[i], clip + 4.6), say: each((l) => ({ beats: T.beats[l] })) };
  /* salt falls into his hand when the hill stands, and he tastes it a moment later */ const say = each((l) => ({ word: T.word[l], means: T.means[l], ...(TASTE[w.kind] && { palm: r2(T.word[l] + TASTE[w.kind][0]), taste: r2(T.word[l] + TASTE[w.kind][1]) }), ...(T.duck && { calls: T.duck }) })), step = { kind: w.kind, place: w.place, word: n, say, length: Math.max(LEAST[i], clip + 2, w.kind === 'namak' ? Math.max(...LANGS.map((l) => say[l].taste)) + 4.4 : 0) };
  if (T.duck) step.calls = T.duck;
  if (w.ask) { const { lamp, ...g } = w.ask, yours = each((l, q) => r2(Math.max(CLIPS[i][q] + 0.4, T.word[l] + 4.2, w.kind === 'batakh' ? T.duck + 1.8 : w.kind === 'magar' ? T.means[l] + 4.6 : TASTE[w.kind] ? T.word[l] + TASTE[w.kind][1] + 2.2 : 0))); Object.assign(step, { lamp, yours, ...(w.finale && { finale: true }), game: { ...g, ...each((l) => ({ ...ASK[l], cards: g.cards })) } }); step.length = Math.max(...Object.values(yours)) + 1.35 + 6.6 + 4.5; /* the last picture comes after the last answer: it needs nine seconds more */ if (w.finale) { step.asks = Math.ceil(step.length * 10) / 10; step.length = step.asks - 4.5 + 0.9 + 2.4 + 11.2; } }
  return step;
}).map((s) => ({ ...s, length: Math.ceil(s.length * 10) / 10 })) };

const stage = {
  id: STAGE,
  _comment: 'A river bank for the Hindi words of three letters. Sky, river, bank, boat and everything in it are the play\'s own (app/src/builders/nauka.js and its helpers); the play also turns the colour, strength and direction of these lights from hour to hour and puts them back when it ends. WRITTEN BY tools/build/teenakshar.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in lacquer, eyes and wet things: the sky that is seen is the play\'s.' },
  sun: { position: '-7 5 3.6', color: '#ffdcae', intensity: 2.5, _comment: 'Turned by the play from hour to hour.' },
  light: { sky: '#cfe0e6', ground: '#6e7a52', intensity: 1 },
  fog: { color: '#ecdcbc', near: 60, far: 600 },
  shadows: true, shadow: { extent: 3.4, mapSize: 2048, centre: '-0.5 0.5 -2.7', contact: 0 },
  start: { position: '0 1.15 0', facing: 0 }, props: [],
};

const old = JSON.parse(await fs.readFile(lessonFile(LESSON), 'utf8')); if (old.steps.length !== SAYS.length) throw new Error(`${LESSON} has ${old.steps.length} steps, and there are ${SAYS.length} here`);
const play = { id: 'naukaPlay', build: 'nauka', contact: false, sound: 'duck.mp3', params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
const steps = old.steps.map((was, i) => { if (was.script.en !== SAYS[i]) throw new Error(`step ${i + 1}: the lesson says "${was.script.en}", and this says "${SAYS[i]}"`); const { length } = plan.steps[i]; if (length < LEAST[i] || length < Math.max(...CLIPS[i])) throw new Error(`step ${i + 1} would be too short`); return { duration: Math.round(length * 1000), script: was.script, audio: was.audio, show: [play.id] }; });
const lesson = {
  id: LESSON, template: 'match', stage: STAGE, music: musicOf('hin-ukg-teen-akshar'), link: false, ...(old.next ? { next: old.next } : {}),
  notes: 'Hindi words of three letters, with no matra, on a river bank. A boatman\'s boy stands at the bow of his small boat; letters of lacquered wood swim in the river. "Look: क, म, ल.": the three letters come up out of the water, each at its sound. "Together they make कमल — a lotus.": they slide together and click, a light runs along their one top line, the word lifts out of the water and the thing it names comes true under it: a lotus opens, salt trickles into a white hill and the boy tastes it, a duck comes with her young and shakes herself, an old crocodile yawns, honey runs into the boy\'s hand, a palace lights its windows. The boy fishes every letter out with his net. After each word one letter is missing and the child finds it; at the end all six words hang there with their things. Nothing is ringed. Runs on into the words of four letters. The place is app/stages/nauka.json, the play app/src/builders/nauka.js; when each letter is spoken stands in tools/build/teenakshar-times.json. The words said are kept from the lesson as it stands; layout and times come from tools/build/teenakshar.js: change them there.',
  objects: [play], steps,
};
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`); await fs.writeFile(lessonFile(LESSON), `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, lessonFile(LESSON))}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); ${path.relative(ROOT, stageFile(STAGE))}`);
