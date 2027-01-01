#!/usr/bin/env node
/**
 * Animals and their babies as a small film in an Indian farm yard, at the first sun after a night's light rain, and its place.
 *
 *   node tools/build/youngones.js    writes app/stages/mamta.json
 *                                    and app/lessons/evs-lkg-animal-babies.json
 *
 * The place and the play are app/src/builders/mamta.js and its helpers: a mud house with a painted door, a shed with straw, a neem tree,
 * marigolds, a brass bucket, wet earth, mist over the fields. Everybody in it is made for this lesson.
 *
 *   1 the yard wakes; five small things give five babies away: two ears and two eyes in the straw, a face over the shed's low wall, a head
 *     over the rim of the bucket, one over the basket, a yellow one under a leaf
 *   2 COW     she comes up big, calls, looks for hers        3 CALF     out of the shed, in leaps; she licks it; then it leans on her
 *   4 SHEEP   she trots up and calls                         5 LAMB     out of the straw on four stiff legs, nose to nose; then under her chin
 *   6 DOG     from behind the shed; she sniffs the ground    7 PUPPY    over the rim and over its own ears; licks her chin; then on its back
 *   8 CAT     past the tree, tail up                         9 KITTEN   hunts a straw, is afraid of it; then it is washed
 *  10 HEN     she calls and spreads her wings               11 CHICK    pecks beside her; then under her wing. All five families are seen
 *
 * In each of the steps 3, 5, 7, 9 and 11 the baby then steps aside and looks at the child: "Whose baby is this?" (GAME, and
 * app/src/builders/mamta-khel.js). At the answer it runs to its mother, and flowers open at the family's place, and stay.
 *
 * Every act lies on its SPOKEN word, in four languages: when each word is said stands in tools/build/babies-times.json, and
 * nowhere else.
 *
 * (An older play of this lesson, on the page younglawn.json, is still in the history of this tool; the lesson no longer uses it.)
 *
 * What the voice says is written HERE, in English and Hindi; Marathi and Odia come from raw/translations/ (keyed by the
 * English). A clip is named after its step. The voice was recorded for these lines: they are kept word for word.
 */

import { musicOf } from '../lib/lesson-music.js';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { loadTables, stepsFor } from '../lib/board.js';
import { AUDIO_DIR, ROOT, lessonFile } from '../lib/paths.js';

const LESSON = 'evs-lkg-animal-babies';
const STAGE = 'mamta';
const LANGS = ['en', 'hi', 'mr', 'or'];

/** What is said, the act that plays it, the word that stands in the picture, the least a step lasts (seconds); `by`: the step whose word stays beside this one. */
const STEPS = [
  { act: 'wake', least: 11, word: ['WHOSE BABY?', 'किसका बच्चा?'], at: 'whose', say: { en: 'Hello kids! Every animal has a baby. Let us see whose baby is whose.', hi: 'नमस्ते बच्चो! हर जानवर का एक बच्चा होता है। चलो देखें किसका बच्चा कौन है।' } },
  { act: 'cow', least: 8, word: ['COW', 'गाय'], say: { en: 'This is a cow.', hi: 'यह गाय है।' } },
  { act: 'calf', least: 22.8, word: ['CALF', 'बछड़ा'], by: 1, say: { en: 'And this is her baby — a calf.', hi: 'और यह उसका बच्चा — बछड़ा।' } },
  { act: 'sheep', least: 8.5, word: ['SHEEP', 'भेड़'], say: { en: 'This is a sheep.', hi: 'यह भेड़ है।' } },
  { act: 'lamb', least: 22.6, word: ['LAMB', 'मेमना'], by: 3, say: { en: 'And this is her baby — a lamb.', hi: 'और यह उसका बच्चा — मेमना।' } },
  { act: 'dog', least: 9, word: ['DOG', 'कुत्ता'], say: { en: 'This is a dog.', hi: 'यह कुत्ता है।' } },
  { act: 'puppy', least: 23.2, word: ['PUPPY', 'पिल्ला'], by: 5, say: { en: 'And this is her baby — a puppy.', hi: 'और यह उसका बच्चा — पिल्ला।' } },
  { act: 'cat', least: 9, word: ['CAT', 'बिल्ली'], say: { en: 'This is a cat.', hi: 'यह बिल्ली है।' } },
  { act: 'kitten', least: 22.8, word: ['KITTEN', 'बिल्ली का बच्चा'], by: 7, say: { en: 'And this is her baby — a kitten.', hi: 'और यह उसका बच्चा — बिल्ली का बच्चा।' } },
  { act: 'hen', least: 9, word: ['HEN', 'मुर्गी'], say: { en: 'This is a hen.', hi: 'यह मुर्गी है।' } },
  { act: 'chick', least: 29, word: ['CHICK', 'चूज़ा'], by: 9, say: { en: 'And this is her baby — a chick.', hi: 'और यह उसका बच्चा — चूज़ा।' } },
];

/**
 * The game, all of its words in one place: what is asked (written, never spoken), the names under the heads, and for each baby its three cards and
 * which of them is right. The question is the same each time and does not name the baby: in Marathi and Odia the baby's name would give its mother away.
 */
const GAME = {
  ask: { en: 'Whose baby is this?', hi: 'यह किसका बच्चा है?', mr: 'हे कोणाचं पिल्लू आहे?', or: 'ଏ କାହାର ଛୁଆ?' },
  names: {
    en: { cow: 'COW', ewe: 'SHEEP', dog: 'DOG', cat: 'CAT', hen: 'HEN' },
    hi: { cow: 'गाय', ewe: 'भेड़', dog: 'कुत्ता', cat: 'बिल्ली', hen: 'मुर्गी' },
    mr: { cow: 'गाय', ewe: 'मेंढी', dog: 'कुत्रा', cat: 'मांजर', hen: 'कोंबडी' },
    or: { cow: 'ଗାଈ', ewe: 'ମେଣ୍ଢା', dog: 'କୁକୁର', cat: 'ବିଲେଇ', hen: 'କୁକୁଡ଼ା' },
  },
  steps: { calf: { cards: ['dog', 'cow', 'hen'], right: 1 }, lamb: { cards: ['cat', 'cow', 'ewe'], right: 2 }, puppy: { cards: ['dog', 'hen', 'cow'], right: 0 }, kitten: { cards: ['ewe', 'cat', 'dog'], right: 1 }, chick: { cards: ['cow', 'cat', 'hen'], right: 2 } },
};

/** When each word is spoken, and how long each clip is. */
const TIMES = JSON.parse(await fs.readFile(path.join(ROOT, 'tools', 'build', 'babies-times.json'), 'utf8'));
const r2 = (n) => Math.round(n * 100) / 100, two = (n) => String(n).padStart(2, '0'), run = promisify(execFile);
const HEARD = await Promise.all(STEPS.map((_, i) => Promise.all(LANGS.map(async (lang) => Number((await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(AUDIO_DIR, lang, `${LESSON}-s${two(i + 1)}.mp3`)])).stdout)))));
/** A step lasts at least as long as it always did, and until its longest clip has been heard and a breath more. */
const lengthOf = (n) => r2(Math.max(STEPS[n - 1].least, Math.max(...HEARD[n - 1]) + 1.4));
/** The times of a step, by language; `word` is when its written word comes. */
const timesOf = (n, at = 'name') => Object.fromEntries(LANGS.map((lang) => [lang, { ...Object.fromEntries(Object.entries(TIMES[`s${two(n)}`]).map(([k, v]) => [k, v[lang]])), word: TIMES[`s${two(n)}`][at][lang] }]));

const stage = {
  id: STAGE,
  _comment:
    'An Indian farm yard at the first sun after a night of light rain, for "Animals and their babies". Earth, air, fields, house, shed, tree and everybody in it are all the play\'s own (app/src/builders/mamta.js and its helpers). WRITTEN BY tools/build/youngones.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.34, _comment: 'Only for the shine in eyes, on wet noses, on brass and on the bell: the sky that is seen is the play\'s.' },
  sun: { position: '-4.6 2.45 2.7', color: '#ffce8a', intensity: 3.35, _comment: 'The low gold sun of the morning, from the left and a little from before: every face is clear and has a shadow side, and the shadows are long.' },
  light: { sky: '#bcd4f4', ground: '#a87c48', intensity: 0.80 },
  shadows: true,
  shadow: { extent: 4.2, mapSize: 2048, centre: '0 0.6 -2.6', contact: 0 },
  start: { position: '0 1.26 0.22', facing: 0 },
  props: [],
};

const { steps, add: step } = stepsFor(LESSON, await loadTables(), null);
const plan = { steps: STEPS.map(({ act, word, at, by = null }, i) => ({ number: i + 1, act, word, by, length: lengthOf(i + 1), at: timesOf(i + 1, at), ...(GAME.steps[act] ? { game: GAME.steps[act] } : {}) })), game: { ask: GAME.ask, names: GAME.names } };
const play = { id: 'babiesPlay', build: 'mamta', contact: false, params: { plan: JSON.stringify(plan) }, position: '0 0 0' };
STEPS.forEach(({ say }, i) => step(say, Math.round(lengthOf(i + 1) * 1000), { show: [play.id] }));

// The voice was recorded for these lines: nothing about them may change, and no step may be shorter than it ever was.
const LEAST = [9000, 6500, 7500, 6500, 7500, 6500, 7500, 6500, 7500, 6500, 7500], file = lessonFile(LESSON), old = JSON.parse(await fs.readFile(file, 'utf8').catch(() => 'null'));
if (old && old.steps.length !== steps.length) throw new Error(`${steps.length} steps, where the voice has ${old.steps.length}`);
for (const [i, s] of steps.entries()) {
  const was = old?.steps[i];
  if (was && (JSON.stringify(was.script) !== JSON.stringify(s.script) || was.audio !== s.audio)) throw new Error(`step ${i + 1} does not say what its clip says`);
  if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} is shorter than it was`);
}

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('evs-lkg-animal-babies'),
  notes:
    'Animals and their babies as one small film in an Indian farm yard at the first sun after light rain (app/stages/mamta.json, app/src/builders/mamta.js). ' +
    'First the yard wakes and five babies look out of five hiding places: straw, shed, brass bucket, basket, leaf. ' +
    'Then each mother comes up big, calls and looks for her baby (COW, SHEEP, DOG, CAT, HEN), and in the next step the baby comes out of its own hiding place, in its own way of running, and is greeted as such animals do (CALF, LAMB, PUPPY, KITTEN, CHICK). ' +
    'It steps aside and the child is asked, in writing only, "Whose baby is this?": three cards with heads, or the mother herself, can be touched; one that does not fit makes a funny face; the right one lights by itself after a while. Then mother and baby are tender with each other, flowers open at their place, and they stay in the yard; at the end all five families are seen together. ' +
    'The mother\'s word stays beside the baby\'s. ' +
    'Each act lies on its spoken word in every language (tools/build/babies-times.json). Animals, hiding places, flowers, door, puddles and bird answer when they are touched. ' +
    'Covers the sheet\'s LKG EVS "Animals and their young ones". Words, layout and times come from tools/build/youngones.js: change them there.',
  objects: [play],
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
