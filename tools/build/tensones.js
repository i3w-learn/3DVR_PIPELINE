#!/usr/bin/env node
/**
 * Lays out "Tens and ones": a boy of six at his grandfather's bench, on the veranda where they split bamboo, puts sticks into a tray of two halves.
 *
 *   node tools/build/tensones.js     writes app/stages/baans.json and app/lessons/math-ukg-tens-ones.json
 *
 *   1 one stick stands up: ONE; ten in a bundle stand up: TEN        2 ten sticks are laid down, one on every number that is said
 *   3 he pushes the ten together, a rubber band snaps round them, the bundle goes over from the ONES to the TENS
 *   4 to 8: 13, 20, 25, 31, 47, first the bundles, then the loose sticks; after 13, 25 and 47 the child builds 14, 23 and 32    9 the five numbers in a row; the lantern of such sticks is lit
 *
 * What is said and its recordings are the lesson's own and are not changed here; no step is shorter than it was. When a word is said, in each language, stands in
 * tools/build/tensones-times.json. Veranda, tray, sticks and people: app/src/builders/baans.js and its helpers; their shapes and pictures: tools/build/baans-*.js.
 * (The stage "teelighar", where this lesson was before, still belongs to the countdown.)
 */
import { musicOf } from '../lib/lesson-music.js';
import fs from 'node:fs/promises';
import path from 'node:path';

import { loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile, stageFile } from '../lib/paths.js';

const LESSON = 'math-ukg-tens-ones', STAGE = 'baans';
const TIMES = JSON.parse(await fs.readFile(new URL('./tensones-times.json', import.meta.url), 'utf8'));
/** The second at which the longest of the four recordings of a step ends. */
const SAID = [13.7, 14.0, 12.9, 4.7, 5.4, 7.4, 5.8, 5.7, 12.0];
const NUMBERS = [13, 20, 25, 31, 47];
const HINDI_N = { 13: 'तेरह', 20: 'बीस', 25: 'पच्चीस', 31: 'इकतीस', 47: 'सैंतालीस', 14: 'चौदह', 23: 'तेईस', 32: 'बत्तीस' };
const EN_N = { 13: 'Thirteen', 20: 'Twenty', 25: 'Twenty-five', 31: 'Thirty-one', 47: 'Forty-seven', 14: 'Fourteen', 23: 'Twenty-three', 32: 'Thirty-two' };
const EN_COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const HI_COUNT = ['', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'];

const file = lessonFile(LESSON), old = await fs.readFile(file, 'utf8').then(JSON.parse, () => null), { steps, add } = stepsFor(LESSON, await loadTables(), old), LEAST = [];
const say = (length, en, hi) => { LEAST.push(length); add({ en, hi }, length, { show: ['bench'] }); };

/* ----------------------------------------------------------- the lines -- */

say(15000,
  'Hello kids! Today we learn tens and ones, with sticks. One stick is a one. A bundle of ten sticks is a ten.',
  'नमस्ते बच्चो! आज हम तीलियों से दहाई और इकाई सीखेंगे। एक तीली एक इकाई है। दस तीलियों का बंडल एक दहाई है।');
say(15500,
  'Here are some sticks. Each stick is a one. Let us count them: one, two, three, four, five, six, seven, eight, nine, ten!',
  'ये कुछ तीलियाँ हैं। हर तीली एक इकाई है। चलो गिनें: एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!');
say(14500,
  'Ten ones make one ten! We tie the ten sticks together with a rubber band. Now they are a bundle. One bundle is one ten.',
  'दस इकाई मिलकर एक दहाई बनती है! हम दस तीलियों को रबर बैंड से बाँधते हैं। अब यह एक बंडल है। एक बंडल एक दहाई है।');

/** After 13, 25 and 47 the child builds a number of its own: `yours` the second at which that begins (all is said, all have clapped), `build` the number. A step is as long as it was and the game after it. */
const GAME = { 13: { yours: 6.6, build: 14 }, 25: { yours: 8.0, build: 23 }, 47: { yours: 7.8, build: 32 } }, PLAY = 17.5;
const LENGTH = { 13: 7500, 20: 7000, 25: 9000, 31: 7500, 47: 9000 };
for (const n of NUMBERS) {
  const t = Math.floor(n / 10);
  const o = n % 10;
  const tensEn = `${EN_COUNT[t][0].toUpperCase()}${EN_COUNT[t].slice(1)} ${t === 1 ? 'ten' : 'tens'}`;
  const onesEn = o === 0 ? 'no ones' : `${EN_COUNT[o]} ${o === 1 ? 'one' : 'ones'}`;
  const onesHi = o === 0 ? 'कोई इकाई नहीं' : `${HI_COUNT[o]} इकाई`;
  say(GAME[n] ? Math.max(LENGTH[n], Math.round((GAME[n].yours + PLAY) * 1000)) : LENGTH[n], `${EN_N[n]}. ${tensEn} and ${onesEn}. ${EN_N[n]}!`, `${HINDI_N[n]}। ${HI_COUNT[t]} दहाई और ${onesHi}। ${HINDI_N[n]}!`);
}

say(13500,
  'Well done! A bundle of ten sticks is one ten. A loose stick is one. Tens and ones make our numbers!',
  'शाबाश! दस तीलियों का बंडल एक दहाई है। एक अकेली तीली एक इकाई है। दहाई और इकाई से संख्याएँ बनती हैं!');

/* ----------------------------------------------------------- the play -- */

/** The words that come up: `ink` blue for tens, amber for ones, red for a number. */
const WORDS = { both: { en: 'TENS & ONES', hi: 'दहाई और इकाई', ink: 'red' }, one: { en: 'ONE', hi: 'एक इकाई', ink: 'ones' }, ten: { en: 'TEN', hi: 'एक दहाई', ink: 'tens' }, build: { en: 'BUILD IT!', hi: 'बनाओ!', ink: 'red' }, ...Object.fromEntries(Object.values(GAME).map(({ build: n }) => [`n${n}`, { en: EN_N[n].toUpperCase(), hi: HINDI_N[n], ink: 'red' }])), ...Object.fromEntries(NUMBERS.map((n) => [`n${n}`, { en: EN_N[n].toUpperCase(), hi: HINDI_N[n], ink: 'red' }])) };
const plan = { words: WORDS, numbers: NUMBERS, steps: steps.map((s, i) => ({ length: s.duration / 1000, said: SAID[i], ...(i >= 3 && i < 8 && GAME[NUMBERS[i - 3]] ? { game: GAME[NUMBERS[i - 3]] } : {}), at: TIMES[`s${String(i + 1).padStart(2, '0')}`] })) };

const stage = {
  id: STAGE,
  _comment: 'The veranda of a bamboo worker with a garden round it, for "Tens and ones". All that is seen is the lesson\'s own (app/src/builders/baans.js and its helpers); it also turns the sun and the light of the sky and puts them back when it ends. WRITTEN BY tools/build/tensones.js: change the place there, not here.',
  sky: { hdri: 'field.jpg', intensity: 0.35, _comment: 'Only for a little shine in eyes and on the skin of the bamboo: the sky that is seen is the lesson\'s.' },
  sun: { position: '-6 5 6', color: '#ffc988', intensity: 3.3, _comment: 'Turned by the lesson.' },
  light: { sky: '#b9c6ea', ground: '#c09a6a', intensity: 0.86 },
  fog: { color: '#ecdcc0', near: 9, far: 75 },
  shadows: true,
  shadow: { extent: 4.4, mapSize: 2048, centre: '0 0.9 -1.7', contact: 0 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [],
};
const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE, music: musicOf('math-ukg-tens-ones'),
  notes: 'UKG Maths "Tens and ones" (place value) as a play on the veranda of a bamboo worker (app/src/builders/baans.js). A boy of six stands at a low bench with a tray of two halves, TENS दहाई blue on the left and ONES इकाई yellow on the right, a board for its figure over each; his grandfather makes a lantern. '
    + 'A split stick of bamboo is a one; ten of them in a rubber band are a ten. 2: ten sticks are laid down, one on each number said. 3: he pushes the ten together, stretches the band, it snaps tight, the bundle goes over to the TENS and the figures change from 0 10 to 1 0. Then 13, 20, 25, 31 and 47 come together from bundles and sticks as the voice names the tens and the ones. After 13, 25 and 47 the child builds a number itself (14, 23, 32) with touches on two baskets, bundles and sticks; a piece too many is given back with a smile, and if nobody plays the boy does it; each built number lights a lantern on the shelf. '
    + 'Words, times and the place come from tools/build/tensones.js and tools/build/tensones-times.json: change them there.',
  objects: [{ id: 'bench', build: 'baans', contact: false, position: '0 0 0', params: { plan: JSON.stringify(plan) } }],
  steps,
};
for (const [i, s] of steps.entries()) { const before = old?.steps?.[i]; if (before && (JSON.stringify(before.script) !== JSON.stringify(s.script) || JSON.stringify(before.audio) !== JSON.stringify(s.audio))) throw new Error(`step ${i + 1} would change what is said`); if (s.duration < LEAST[i]) throw new Error(`step ${i + 1} would be shorter than it was`); }
await fs.writeFile(stageFile(STAGE), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, stageFile(STAGE))}; ${path.relative(ROOT, file)}: ${steps.length} steps (${steps.map((s) => s.duration).join(' ')})`);
