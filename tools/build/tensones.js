#!/usr/bin/env node
/**
 * Tens and ones, with ice-cream sticks, as a little play on a plain page.
 *
 *   node tools/build/tensones.js    writes app/stages/teelighar.json and
 *                                   app/lessons/math-ukg-tens-ones.json
 *
 * The sheet asked for: UKG Maths "Tens and ones": ten sticks tie into one
 * bundle.
 *
 * One pale page, one low wide stand close to the child, and on it two soft
 * cloths that keep their places: TENS (orange, left) and ONES (blue, right; it
 * unrolls right across while ten ones are counted, then rolls back). A stick
 * is a one. Ten sticks in a red rubber band are a ten. A number is so many
 * bundles and so many sticks, and its two digits wear the colours of the two
 * cloths. A girl in green ties the band, claps, and opens her empty hands
 * when there are no ones.
 *
 * What is drawn and how it moves: app/src/builders/teeliyan.js. Where things
 * stand, and when each word is said in each language:
 * app/src/builders/teeliyan-plan.js. This tool writes the page, the words on
 * the cloths and the script.
 *
 * The spoken lines are what the lesson has always said, word for word, so the
 * recorded clips still belong to them.
 *
 * (The lesson was first laid on number land's counting board; that stage and
 * its sticks, app/src/builders/tensticks.js, are left as they were.)
 */

import fs from 'node:fs/promises';
import path from 'node:path';

import { FRONT, MATS, NUMBERS, TOP, middle } from '../../app/src/builders/teeliyan-plan.js';
import { SPACING, loadTables, stepsFor } from '../lib/board.js';
import { ROOT, lessonFile } from '../lib/paths.js';
import { at } from '../lib/shelf.js';

const LESSON = 'math-ukg-tens-ones';
const STAGE = 'teelighar';
const PAGE = '#d3ebe6';

const HINDI_N = { 13: 'तेरह', 20: 'बीस', 25: 'पच्चीस', 31: 'इकतीस', 47: 'सैंतालीस' };
const EN_N = { 13: 'Thirteen', 20: 'Twenty', 25: 'Twenty-five', 31: 'Thirty-one', 47: 'Forty-seven' };
const EN_COUNT = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const HI_COUNT = ['', 'एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह', 'सात', 'आठ', 'नौ'];

const tables = await loadTables();
const file = lessonFile(LESSON);
const old = await fs.readFile(file, 'utf8').then(JSON.parse).catch(() => null);

/* ----------------------------------------------------------- the place -- */

const stage = {
  id: STAGE,
  _comment:
    'The page for "Tens and ones": one pale colour all round and nothing in it. The arch of light, the stand, the cloths, the sticks and the girl are app/src/builders/teeliyan.js. ' +
    'WRITTEN BY tools/build/tensones.js: change the place there, not here.',
  sky: { hdri: 'cloudy.jpg', intensity: 0.38, _comment: 'Low: only a little shine on the solid numbers.' },
  sun: { position: '-3.5 7.5 6', color: '#fff6e8', intensity: 1.0, _comment: 'From the child\'s left, in front and above: faces and sticks are in the light, and shadows fall back on the cloths.' },
  light: { sky: '#ffffff', ground: '#f3ead8', intensity: 0.5 },
  shadows: true,
  shadow: { extent: 5, mapSize: 3072, centre: '0 0.6 -2.4', contact: 0.3, contactLift: 0.012 },
  start: { position: '0 1.25 0', facing: 0 },
  props: [
    { build: 'studio', position: '0 0 0', contact: false, castShadow: false, params: { color: PAGE, shade: '#4f7f78', strength: 0 } },
  ],
};

/* ---------------------------------------------------------- the things -- */

/** The name of a cloth, on the part that hangs over the front: white solid letters. The Hindi beside them is drawn with the cloth (teeliyan.js). */
function heading(key, word) {
  const x = middle(MATS[key]);
  const z = FRONT + 0.034;
  return [
    {
      id: `word${key === 'tens' ? 'Tens' : 'Ones'}`, build: 'letter3d', contact: false, castShadow: false,
      params: { char: word, height: 0.125, depth: 0.006, drop: 0, color: '#ffffff', side: '#ffffff', float: false, shadow: false, spacing: SPACING },
      position: at(x - 0.2, TOP - 0.193, z),
    },
  ];
}

const objects = [
  { id: 'teeliyan', build: 'teeliyan', contact: false, params: {}, position: at(0, 0, 0) },
  ...heading('tens', 'TENS'),
  ...heading('ones', 'ONES'),
];
const show = objects.map((o) => o.id);

/* ----------------------------------------------------------- the lines -- */

const { steps, add } = stepsFor(LESSON, tables, old);
const say = (length, en, hi) => add({ en, hi }, length, { show });

say(15000,
  'Hello kids! Today we learn tens and ones, with sticks. One stick is a one. A bundle of ten sticks is a ten.',
  'नमस्ते बच्चो! आज हम तीलियों से दहाई और इकाई सीखेंगे। एक तीली एक इकाई है। दस तीलियों का बंडल एक दहाई है।');
say(15500,
  'Here are some sticks. Each stick is a one. Let us count them: one, two, three, four, five, six, seven, eight, nine, ten!',
  'ये कुछ तीलियाँ हैं। हर तीली एक इकाई है। चलो गिनें: एक, दो, तीन, चार, पाँच, छह, सात, आठ, नौ, दस!');
say(14500,
  'Ten ones make one ten! We tie the ten sticks together with a rubber band. Now they are a bundle. One bundle is one ten.',
  'दस इकाई मिलकर एक दहाई बनती है! हम दस तीलियों को रबर बैंड से बाँधते हैं। अब यह एक बंडल है। एक बंडल एक दहाई है।');

const LENGTH = { 13: 7500, 20: 7000, 25: 9000, 31: 7500, 47: 9000 };
for (const n of NUMBERS) {
  const t = Math.floor(n / 10);
  const o = n % 10;
  const tensEn = `${EN_COUNT[t][0].toUpperCase()}${EN_COUNT[t].slice(1)} ${t === 1 ? 'ten' : 'tens'}`;
  const onesEn = o === 0 ? 'no ones' : `${EN_COUNT[o]} ${o === 1 ? 'one' : 'ones'}`;
  const onesHi = o === 0 ? 'कोई इकाई नहीं' : `${HI_COUNT[o]} इकाई`;
  say(LENGTH[n], `${EN_N[n]}. ${tensEn} and ${onesEn}. ${EN_N[n]}!`, `${HINDI_N[n]}। ${HI_COUNT[t]} दहाई और ${onesHi}। ${HINDI_N[n]}!`);
}

say(13500,
  'Well done! A bundle of ten sticks is one ten. A loose stick is one. Tens and ones make our numbers!',
  'शाबाश! दस तीलियों का बंडल एक दहाई है। एक अकेली तीली एक इकाई है। दहाई और इकाई से संख्याएँ बनती हैं!');

const lesson = {
  id: LESSON,
  template: 'identify',
  stage: STAGE,
  notes:
    'UKG Maths "Tens and ones" (place value) as a little play on a plain page (app/src/builders/teeliyan.js). One low wide stand close to the child with two cloths that keep their places: TENS दहाई, orange, on the left, and ONES इकाई, blue, on the right. ' +
    'A loose ice-cream stick is a one; ten of them in a fat red rubber band are a ten. In step 2 the ONES cloth unrolls right across the stand and ten sticks are counted in on it, one on each spoken number; in step 3 they slide together, the cloth rolls back, a girl puts the band round them and the bundle hops over to the TENS cloth under a 10; ' +
    'then 13, 20, 25, 31 and 47 are built from bundles and sticks as the voice names the tens and the ones, the digit lighting with its cloth (for 20 the ONES cloth stays empty and she opens her empty hands); last, the five numbers stand in a row. ' +
    'When each word is said, in each of the four languages, is in app/src/builders/teeliyan-plan.js; words and page come from tools/build/tensones.js: change them there.',
  objects,
  steps,
};

await fs.writeFile(path.join(ROOT, 'app', 'stages', `${STAGE}.json`), `${JSON.stringify(stage, null, 2)}\n`);
await fs.writeFile(file, `${JSON.stringify(lesson, null, 2)}\n`);
console.log(`${path.relative(ROOT, file)}: ${objects.length} objects, ${steps.length} steps (${steps.map((s) => s.duration).join(' ')}); app/stages/${STAGE}.json`);
